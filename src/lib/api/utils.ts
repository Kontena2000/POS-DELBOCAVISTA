/**
 * API utility functions
 */

import { NextApiRequest, NextApiResponse } from 'next';
import { ZodSchema, ZodError } from 'zod';
import { captureException } from '@/lib/sentry';
import {
  ApiResponse,
  ApiError,
  ApiErrorCode,
  HttpStatus,
} from './types';

/**
 * Success response helper
 */
export function successResponse<T>(
  res: NextApiResponse,
  data: T,
  status: HttpStatus = HttpStatus.OK,
  meta?: ApiResponse['meta']
): void {
  const response: ApiResponse<T> = {
    success: true,
    data,
    meta: meta || { timestamp: new Date().toISOString() },
  };
  res.status(status).json(response);
}

/**
 * Error response helper
 */
export function errorResponse(
  res: NextApiResponse,
  error: ApiError,
  status: HttpStatus = HttpStatus.BAD_REQUEST
): void {
  const response: ApiResponse = {
    success: false,
    error,
  };
  res.status(status).json(response);
}

/**
 * Create an API error
 */
export function createApiError(
  code: ApiErrorCode,
  message: string,
  details?: Record<string, any>,
  field?: string
): ApiError {
  return { code, message, details, field };
}

/**
 * Validate request body with Zod schema
 */
export function validateRequestBody<T>(
  schema: ZodSchema<T>,
  body: any
): { success: true; data: T } | { success: false; errors: ZodError } {
  try {
    const data = schema.parse(body);
    return { success: true, data };
  } catch (error) {
    if (error instanceof ZodError) {
      return { success: false, errors: error };
    }
    throw error;
  }
}

/**
 * Handle Zod validation errors
 */
export function handleValidationError(
  res: NextApiResponse,
  error: ZodError
): void {
  const firstError = error.errors[0];
  const field = firstError.path.join('.');
  
  errorResponse(
    res,
    createApiError(
      ApiErrorCode.VALIDATION_ERROR,
      firstError.message,
      { errors: error.errors },
      field
    ),
    HttpStatus.BAD_REQUEST
  );
}

/**
 * Handle API errors
 */
export function handleApiError(
  res: NextApiResponse,
  error: unknown,
  defaultMessage: string = 'An error occurred'
): void {
  console.error('API Error:', error);

  // Capture in Sentry
  captureException(error as Error);

  if (error instanceof ZodError) {
    handleValidationError(res, error);
    return;
  }

  // Database errors
  if (error && typeof error === 'object' && 'code' in error) {
    const dbError = error as any;
    
    // PostgreSQL unique constraint violation
    if (dbError.code === '23505') {
      errorResponse(
        res,
        createApiError(
          ApiErrorCode.DUPLICATE_ENTRY,
          'A record with this value already exists',
          { constraint: dbError.constraint }
        ),
        HttpStatus.CONFLICT
      );
      return;
    }
    
    // PostgreSQL foreign key violation
    if (dbError.code === '23503') {
      errorResponse(
        res,
        createApiError(
          ApiErrorCode.VALIDATION_ERROR,
          'Referenced record does not exist',
          { constraint: dbError.constraint }
        ),
        HttpStatus.BAD_REQUEST
      );
      return;
    }
  }

  // Generic error
  errorResponse(
    res,
    createApiError(
      ApiErrorCode.INTERNAL_SERVER_ERROR,
      defaultMessage,
      error instanceof Error ? { message: error.message } : undefined
    ),
    HttpStatus.INTERNAL_SERVER_ERROR
  );
}

/**
 * Get pagination params from request
 */
export function getPaginationParams(req: NextApiRequest) {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

/**
 * Check if request method is allowed
 */
export function checkMethod(
  req: NextApiRequest,
  res: NextApiResponse,
  allowedMethods: string[]
): boolean {
  if (!req.method || !allowedMethods.includes(req.method)) {
    res.setHeader('Allow', allowedMethods.join(', '));
    errorResponse(
      res,
      createApiError(
        ApiErrorCode.INVALID_INPUT,
        `Method ${req.method} not allowed`
      ),
      HttpStatus.BAD_REQUEST
    );
    return false;
  }
  return true;
}

/**
 * Extract user ID from request (assuming auth middleware sets it)
 */
export function getUserId(req: NextApiRequest): string | null {
  return (req as any).userId || null;
}

/**
 * Require authentication
 */
export function requireAuth(
  req: NextApiRequest,
  res: NextApiResponse
): string | null {
  const userId = getUserId(req);
  
  if (!userId) {
    errorResponse(
      res,
      createApiError(
        ApiErrorCode.UNAUTHORIZED,
        'Authentication required'
      ),
      HttpStatus.UNAUTHORIZED
    );
    return null;
  }
  
  return userId;
}

/**
 * API route wrapper with error handling
 */
export function withApiHandler(
  handler: (req: NextApiRequest, res: NextApiResponse) => Promise<void>
) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    try {
      await handler(req, res);
    } catch (error) {
      handleApiError(res, error);
    }
  };
}

/**
 * CORS helper
 */
export function setCorsHeaders(res: NextApiResponse) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader(
    'Access-Control-Allow-Methods',
    'GET,OPTIONS,PATCH,DELETE,POST,PUT'
  );
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );
}

/**
 * Rate limiting helper (basic implementation)
 */
const requestCounts = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(
  identifier: string,
  maxRequests: number = 100,
  windowMs: number = 60000
): boolean {
  const now = Date.now();
  const record = requestCounts.get(identifier);

  if (!record || now > record.resetAt) {
    requestCounts.set(identifier, {
      count: 1,
      resetAt: now + windowMs,
    });
    return true;
  }

  if (record.count >= maxRequests) {
    return false;
  }

  record.count++;
  return true;
}

