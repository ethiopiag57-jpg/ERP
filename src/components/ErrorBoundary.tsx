import { Component, type ReactNode, type ErrorInfo } from 'react';

interface Props {
  children: ReactNode;
  /** Optional custom fallback. Receives the error and a reset callback. */
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Catches JavaScript errors in its child tree and renders a graceful fallback
 * instead of crashing the whole app.
 *
 * Usage:
 *   <ErrorBoundary>
 *     <SomeDangerousComponent />
 *   </ErrorBoundary>
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  private static isChunkLoadError(error: Error): boolean {
    const msg = error?.message || '';
    return (
      error?.name === 'ChunkLoadError' ||
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Importing a module script failed') ||
      msg.includes('Loading chunk')
    );
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Log to the console (replace with your error reporting service if needed)
    console.error('[ErrorBoundary]', error, info.componentStack);

    // After a new Vercel deploy, an already-open tab may request an old chunk hash;
    // reload once automatically so the browser fetches the new index.html & chunks.
    if (ErrorBoundary.isChunkLoadError(error)) {
      const key = 'abh_chunk_reload';
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, '1');
        window.location.reload();
      }
    }
  }

  reset = () => {
    if (this.state.error && ErrorBoundary.isChunkLoadError(this.state.error)) {
      window.location.reload();
      return;
    }
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    const { children, fallback } = this.props;

    if (error) {
      if (fallback) return fallback(error, this.reset);

      return (
        <div className="min-h-[40vh] flex items-center justify-center p-8">
          <div className="text-center max-w-md">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-red-500 text-2xl">!</span>
            </div>
            <h2 className="font-primary text-2xl mb-2 text-primary">Something went wrong</h2>
            <p className="text-gray-400 text-sm mb-6 leading-relaxed">
              An unexpected error occurred. Our team has been notified.
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={this.reset}
                className="btn btn-primary px-8"
              >
                Try Again
              </button>
              <button
                onClick={() => window.location.assign('/')}
                className="btn btn-secondary px-8"
              >
                Go Home
              </button>
            </div>
            {import.meta.env.DEV && (
              <details className="mt-6 text-left bg-red-50 border border-red-200 p-4 text-xs text-red-700 rounded">
                <summary className="cursor-pointer font-semibold mb-2">Error details (dev only)</summary>
                <pre className="whitespace-pre-wrap break-words">{error.message}</pre>
                <pre className="whitespace-pre-wrap break-words mt-2 text-red-400">{error.stack}</pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return children;
  }
}
