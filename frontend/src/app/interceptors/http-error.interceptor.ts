import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApiErrorDetail } from '../models/dashboard.model';

export function parseHttpError(error: unknown): ApiErrorDetail {
  if (!(error instanceof HttpErrorResponse)) {
    return {
      status: 0,
      title: 'Unexpected Error',
      message: error instanceof Error ? error.message : 'An unexpected error occurred.',
    };
  }

  if (error.status === 0) {
    return {
      status: 0,
      title: 'Backend Connection Error',
      message:
        'Unable to connect to the Spring Boot server. Please verify the backend is running at the configured API URL.',
    };
  }

  const body = error.error;
  let message = error.message || 'Request failed.';
  const fieldErrors: Record<string, string> = {};

  if (typeof body === 'string' && body.trim()) {
    message = body.trim();
  } else if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;
    if (typeof record['message'] === 'string' && record['message'].trim()) {
      message = record['message'];
    } else if (typeof record['detail'] === 'string' && record['detail'].trim()) {
      message = record['detail'];
    } else if (typeof record['error'] === 'string' && record['error'].trim()) {
      message = record['error'];
    }

    const rawErrors = record['errors'] ?? record['fieldErrors'];
    if (Array.isArray(rawErrors)) {
      const parts: string[] = [];
      for (const item of rawErrors) {
        if (item && typeof item === 'object') {
          const entry = item as Record<string, unknown>;
          const field = String(entry['field'] ?? 'field');
          const msg = String(entry['defaultMessage'] ?? entry['message'] ?? 'Invalid value');
          fieldErrors[field] = msg;
          parts.push(`${field}: ${msg}`);
        } else if (typeof item === 'string') {
          parts.push(item);
        }
      }
      if (parts.length > 0 && message === (error.message || 'Request failed.')) {
        message = parts.join(' | ');
      }
    } else if (rawErrors && typeof rawErrors === 'object') {
      const errMap = rawErrors as Record<string, unknown>;
      const parts: string[] = [];
      for (const key of Object.keys(errMap)) {
        const val = String(errMap[key] ?? 'Invalid value');
        fieldErrors[key] = val;
        parts.push(`${key}: ${val}`);
      }
      if (parts.length > 0) {
        message = parts.join(' | ');
      }
    }
  }

  const titleByStatus: Record<number, string> = {
    400: 'Validation Error (400)',
    404: 'Resource Not Found (404)',
    409: 'Conflict / Business Rule Violation (409)',
    422: 'Unprocessable Entity (422)',
    500: 'Internal Server Error (500)',
  };

  return {
    status: error.status,
    title: titleByStatus[error.status] ?? `HTTP Error (${error.status})`,
    message,
    fieldErrors: Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
  };
}

export const httpErrorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    catchError((error: unknown) => {
      const parsed = parseHttpError(error);
      return throwError(() => parsed);
    }),
  );
};
