import { Request, Response, NextFunction } from 'express';
import { AppError } from '../lib/errors';
import {
  PrismaClientInitializationError,
  PrismaClientKnownRequestError,
  PrismaClientValidationError,
} from '@prisma/client/runtime/library';

interface ErrorResponse {
  success: false;
  error: {
    message: string;
    code?: string;
    details?: any;
  };
  timestamp: string;
  path: string;
}

export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars
  _next: NextFunction
): void => {
  let statusCode = 500;
  let message = 'Internal Server Error';
  let code: string | undefined;
  let details: any;

  // Handle custom application errors (your defined errors)
  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  }
  // Handle Prisma database errors
  else if (error instanceof PrismaClientKnownRequestError) {
    const prismaError = handlePrismaError(error);
    statusCode = prismaError.statusCode;
    message = prismaError.message;
    code = error.code;
  }
  // Handle Prisma validation errors
  else if (error instanceof PrismaClientValidationError) {
    statusCode = 400;
    message = 'Invalid data provided';
    details = error.message;
  }
  // Handle Prisma connection errors
  else if (error instanceof PrismaClientInitializationError) {
    statusCode = 500;
    message = 'Database connection failed';
  }
  // Handle JSON parsing errors
  else if (error instanceof SyntaxError && 'body' in error) {
    statusCode = 400;
    message = 'Invalid JSON format';
  }
  // Handle validation errors (e.g., from express-validator)
  else if (error.name === 'ValidationError') {
    statusCode = 400;
    message = error.message;
  }
  // Handle JWT errors (if using JWT authentication)
  else if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  } else if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }
  // Handle MongoDB errors (if using MongoDB)
  else if (error.name === 'MongoError' || error.name === 'MongoServerError') {
    statusCode = 500;
    message = 'Database operation failed';
  }
  // Handle Mongoose validation errors (if using Mongoose)
  else if (error.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid data format';
  }
  // Handle file upload errors (if using multer)
  else if (error.name === 'MulterError') {
    statusCode = 400;
    message = 'File upload error';
  }
  // Handle rate limiting errors
  else if (error.name === 'TooManyRequestsError') {
    statusCode = 429;
    message = 'Too many requests';
  }
  // Handle any other error (fallback for unknown errors)
  else {
    // Log unexpected errors for debugging
    console.error('Unexpected error type:', error.constructor.name);
    statusCode = 500;
    message = 'Something went wrong';
  }

  // Log error for debugging (in production, use proper logging)
  console.error('Error occurred:', {
    message: error.message,
    stack: error.stack,
    statusCode,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString(),
  });

  const errorResponse: ErrorResponse = {
    success: false,
    error: {
      message,
      ...(code && { code }),
      ...(details && { details }),
    },
    timestamp: new Date().toISOString(),
    path: req.path,
  };

  res.status(statusCode).json(errorResponse);
};

function handlePrismaError(error: PrismaClientKnownRequestError): {
  statusCode: number;
  message: string;
} {
  switch (error.code) {
    case 'P2002': {
      // Unique constraint violation
      const field = error.meta?.target as string[];
      return {
        statusCode: 409,
        message: `${field ? field.join(', ') : 'Field'} already exists`,
      };
    }

    case 'P2025':
      // Record not found
      return {
        statusCode: 404,
        message: 'Record not found',
      };

    case 'P2003':
      // Foreign key constraint violation
      return {
        statusCode: 400,
        message: 'Invalid reference to related record',
      };

    case 'P2023':
      // Inconsistent column data
      return {
        statusCode: 400,
        message: 'Inconsistent column data',
      };

    case 'P2014':
      // Required relation violation
      return {
        statusCode: 400,
        message: 'Required relation is missing',
      };

    case 'P2016':
      // Query interpretation error
      return {
        statusCode: 400,
        message: 'Query interpretation error',
      };

    default:
      return {
        statusCode: 500,
        message: 'Database operation failed',
      };
  }
}

// Async error wrapper
export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// 404 handler for undefined routes
export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    error: {
      message: `Route ${req.originalUrl} not found`,
    },
    timestamp: new Date().toISOString(),
    path: req.path,
  });
};
