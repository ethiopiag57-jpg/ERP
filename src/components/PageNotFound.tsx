import { Link } from 'react-router-dom';

/**
 * Fallback for unmatched routes (Route path="*" in App). Shown when user hits a URL that doesn't match any route.
 */
export default function PageNotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-24">
      <div className="text-center px-4">
        <p className="font-tertiary uppercase tracking-[6px] text-accent text-sm mb-4">Bloom Addis Hotel</p>
        <h1 className="font-primary text-[120px] lg:text-[180px] leading-none text-gray-200 select-none">404</h1>
        <h2 className="font-primary text-3xl lg:text-4xl mt-4 mb-4">Page Not Found</h2>
        <p className="text-gray-500 max-w-md mx-auto mb-10">
          We couldn't find the page you were looking for. It may have been moved, deleted, or perhaps never existed.
        </p>
        <Link to="/" className="btn btn-primary btn-lg inline-flex px-12">
          Return to Home
        </Link>
      </div>
    </div>
  );
}
