/**
 * Comprehensive Error Handling Utilities
 * Centralized error handling for API calls and validation
 */

export interface ApiError {
  message: string;
  field?: string;
  code?: string;
  details?: Record<string, string[]>;
}

export interface ErrorResponse {
  error: string;
  errors?: Record<string, string[]>;
  detail?: string;
  message?: string;
}

/**
 * Parse API error response into user-friendly messages
 */
export function parseApiError(error: unknown): ApiError[] {
  // Handle network errors
  if (error instanceof TypeError && error.message === 'Failed to fetch') {
    return [{
      message: 'Network error. Please check your internet connection.',
      code: 'NETWORK_ERROR'
    }];
  }

  // Handle axios-style errors
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const axiosError = error as { response?: { data?: ErrorResponse; status?: number } };
    
    if (axiosError.response?.data) {
      const data = axiosError.response.data;
      const errors: ApiError[] = [];

      // Handle Django validation errors (field-specific)
      if (data.errors && typeof data.errors === 'object') {
        Object.entries(data.errors).forEach(([field, messages]) => {
          if (Array.isArray(messages)) {
            messages.forEach(msg => {
              errors.push({ message: msg, field });
            });
          }
        });
      }

      // Handle simple error message
      if (data.error) {
        errors.push({ message: data.error });
      }

      // Handle detail message (DRF standard)
      if (data.detail) {
        errors.push({ message: data.detail });
      }

      // Handle generic message
      if (data.message) {
        errors.push({ message: data.message });
      }

      if (errors.length > 0) {
        return errors;
      }

      // Handle HTTP status codes
      if (axiosError.response?.status) {
        return [{ 
          message: getHttpErrorMessage(axiosError.response.status),
          code: `HTTP_${axiosError.response.status}`
        }];
      }
    }
  }

  // Handle Error objects
  if (error instanceof Error) {
    return [{ message: error.message, code: 'ERROR' }];
  }

  // Handle string errors
  if (typeof error === 'string') {
    return [{ message: error }];
  }

  // Fallback for unknown errors
  return [{ message: 'An unexpected error occurred. Please try again.', code: 'UNKNOWN' }];
}

/**
 * Get user-friendly message for HTTP status codes
 */
function getHttpErrorMessage(status: number): string {
  const messages: Record<number, string> = {
    400: 'Invalid request. Please check your input.',
    401: 'Authentication required. Please log in.',
    403: 'You do not have permission to perform this action.',
    404: 'The requested resource was not found.',
    409: 'This record already exists or conflicts with existing data.',
    422: 'The data provided is invalid. Please check all fields.',
    429: 'Too many requests. Please try again later.',
    500: 'Server error. Please contact support if this persists.',
    502: 'Service temporarily unavailable. Please try again.',
    503: 'Service under maintenance. Please try again later.',
  };

  return messages[status] || `Request failed with status ${status}`;
}

/**
 * Format multiple errors into a single display message
 */
export function formatErrorMessage(errors: ApiError[]): string {
  if (errors.length === 0) {
    return 'An error occurred';
  }

  if (errors.length === 1) {
    return errors[0].message;
  }

  // Group errors by field
  const fieldErrors: Record<string, string[]> = {};
  const generalErrors: string[] = [];

  errors.forEach(error => {
    if (error.field) {
      if (!fieldErrors[error.field]) {
        fieldErrors[error.field] = [];
      }
      fieldErrors[error.field].push(error.message);
    } else {
      generalErrors.push(error.message);
    }
  });

  const messages: string[] = [];

  // Add general errors first
  if (generalErrors.length > 0) {
    messages.push(...generalErrors);
  }

  // Add field-specific errors
  Object.entries(fieldErrors).forEach(([field, fieldMessages]) => {
    const fieldName = field.charAt(0).toUpperCase() + field.slice(1).replace(/_/g, ' ');
    messages.push(`${fieldName}: ${fieldMessages.join(', ')}`);
  });

  return messages.join('\n');
}

/**
 * Display error using browser alert (can be replaced with toast notification)
 */
export function showError(error: unknown): void {
  const errors = parseApiError(error);
  const message = formatErrorMessage(errors);
  alert(message);
}

/**
 * Display success message
 */
export function showSuccess(message: string): void {
  // For now using alert, can be replaced with toast
  alert(message);
}

/**
 * Retry logic for failed API calls
 */
export async function retryApiCall<T>(
  apiCall: () => Promise<T>,
  maxRetries: number = 3,
  delayMs: number = 1000
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await apiCall();
    } catch (error) {
      lastError = error;

      // Don't retry on client errors (4xx)
      if (typeof error === 'object' && error !== null && 'response' in error) {
        const axiosError = error as { response?: { status?: number } };
        if (axiosError.response?.status && axiosError.response.status >= 400 && axiosError.response.status < 500) {
          throw error;
        }
      }

      // Wait before retry (exponential backoff)
      if (attempt < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, delayMs * attempt));
      }
    }
  }

  throw lastError;
}

/**
 * Validate file upload
 */
export function validateFileUpload(file: File, options: {
  maxSizeMB?: number;
  allowedTypes?: string[];
}): string | null {
  const { maxSizeMB = 20, allowedTypes } = options;

  // Check file size
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return `File size exceeds ${maxSizeMB}MB. Current size: ${(file.size / (1024 * 1024)).toFixed(2)}MB`;
  }

  // Check file type
  if (allowedTypes && allowedTypes.length > 0) {
    const fileExt = file.name.split('.').pop()?.toLowerCase();
    if (!fileExt || !allowedTypes.includes(fileExt)) {
      return `File type not allowed. Allowed types: ${allowedTypes.join(', ')}`;
    }
  }

  return null;
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Debounce function for input validation
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  waitMs: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(() => {
      func(...args);
    }, waitMs);
  };
}

/**
 * Check if error is a specific type
 */
export function isNetworkError(error: unknown): boolean {
  return error instanceof TypeError && error.message === 'Failed to fetch';
}

export function isAuthError(error: unknown): boolean {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const axiosError = error as { response?: { status?: number } };
    return axiosError.response?.status === 401 || axiosError.response?.status === 403;
  }
  return false;
}

export function isValidationError(error: unknown): boolean {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const axiosError = error as { response?: { status?: number } };
    return axiosError.response?.status === 400 || axiosError.response?.status === 422;
  }
  return false;
}

/**
 * Log error for debugging (can be sent to error tracking service)
 */
export function logError(error: unknown, context?: string): void {
  const timestamp = new Date().toISOString();
  const errors = parseApiError(error);
  
  console.error(`[${timestamp}] Error${context ? ` in ${context}` : ''}:`, {
    errors,
    originalError: error
  });

  // In production, send to error tracking service (e.g., Sentry)
  // if (process.env.NODE_ENV === 'production') {
  //   Sentry.captureException(error, { contexts: { custom: { context } } });
  // }
}

/**
 * Safe JSON parse with error handling
 */
export function safeJSONParse<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}

/**
 * Format currency (Ethiopian Birr)
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-ET', {
    style: 'currency',
    currency: 'ETB',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}

/**
 * Format date for display
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Format time for display
 */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(':');
  const h = parseInt(hours, 10);
  const period = h >= 12 ? 'PM' : 'AM';
  const displayHour = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${displayHour}:${minutes} ${period}`;
}

/**
 * Calculate duration between two times
 */
export function calculateDuration(startTime: string, endTime: string): number {
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  
  const startMinutes = startH * 60 + startM;
  let endMinutes = endH * 60 + endM;
  
  // Handle overnight shifts
  if (endMinutes < startMinutes) {
    endMinutes += 24 * 60;
  }
  
  return (endMinutes - startMinutes) / 60; // Return hours
}
