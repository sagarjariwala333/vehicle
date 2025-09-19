import {
  body,
  param,
  query,
  ValidationChain,
  validationResult,
} from 'express-validator';
import { Request, Response, NextFunction } from 'express';
import { ValidationError } from '../lib/errors';

// Validation result handler
export const handleValidationErrors = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map((error) => {
      // Handle different types of validation errors
      if ('path' in error) {
        return {
          field: error.path,
          message: error.msg,
          value: 'value' in error ? error.value : undefined,
        };
      } else {
        return {
          field: 'unknown',
          message: error.msg,
          value: undefined,
        };
      }
    });

    throw new ValidationError(
      `Validation failed: ${errorMessages.map((e) => `${e.field}: ${e.message}`).join(', ')}`
    );
  }

  next();
};

// UUID validation
export const validateUUIDParam = (paramName: string): ValidationChain => {
  return param(paramName)
    .isUUID(4)
    .withMessage(`${paramName} must be a valid UUID`);
};

// User validation rules
export const validateCreateUser = [
  body('first_name')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('First name must be between 1 and 100 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('First name can only contain letters and spaces'),

  body('last_name')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Last name must be between 1 and 100 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Last name can only contain letters and spaces'),

  body('email')
    .optional()
    .isEmail()
    .withMessage('Must be a valid email address')
    .normalizeEmail()
    .isLength({ max: 255 })
    .withMessage('Email must not exceed 255 characters'),

  body('phone')
    .optional()
    .matches(/^\+?[\d\s\-()]{10,20}$/)
    .withMessage(
      'Phone number must be between 10-20 characters and contain only digits, spaces, hyphens, parentheses, and optional + prefix'
    ),

  handleValidationErrors,
];

export const validateUpdateUser = [
  body('first_name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('First name must be between 1 and 100 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('First name can only contain letters and spaces'),

  body('last_name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Last name must be between 1 and 100 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Last name can only contain letters and spaces'),

  body('email')
    .optional()
    .isEmail()
    .withMessage('Must be a valid email address')
    .normalizeEmail()
    .isLength({ max: 255 })
    .withMessage('Email must not exceed 255 characters'),

  body('phone')
    .optional()
    .matches(/^\+?[\d\s\-()]{10,20}$/)
    .withMessage('Phone number must be between 10-20 characters'),

  handleValidationErrors,
];

// Vehicle Type validation rules
export const validateCreateVehicleType = [
  body('name')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Vehicle type name must be between 1 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Vehicle type name can only contain letters and spaces'),

  body('wheels')
    .isInt({ min: 2, max: 4 })
    .withMessage('Wheels must be either 2 or 4'),

  handleValidationErrors,
];

export const validateUpdateVehicleType = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Vehicle type name must be between 1 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Vehicle type name can only contain letters and spaces'),

  body('wheels')
    .optional()
    .isInt({ min: 2, max: 4 })
    .withMessage('Wheels must be either 2 or 4'),

  handleValidationErrors,
];

// Vehicle validation rules
export const validateCreateVehicle = [
  body('type_id').isUUID(4).withMessage('Vehicle type ID must be a valid UUID'),

  body('model_name')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Model name must be between 1 and 100 characters'),

  body('registration_number')
    .trim()
    .matches(/^[A-Z]{2}[0-9]{2}[A-Z]{1,2}[0-9]{4}$/)
    .withMessage(
      'Registration number must follow Indian format (e.g., GJ01HX1234)'
    )
    .isLength({ max: 50 })
    .withMessage('Registration number must not exceed 50 characters'),

  body('is_active')
    .optional()
    .isBoolean()
    .withMessage('is_active must be a boolean value'),

  handleValidationErrors,
];

export const validateUpdateVehicle = [
  body('type_id')
    .optional()
    .isUUID(4)
    .withMessage('Vehicle type ID must be a valid UUID'),

  body('model_name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Model name must be between 1 and 100 characters'),

  body('registration_number')
    .optional()
    .trim()
    .matches(/^[A-Z]{2}[0-9]{2}[A-Z]{1,2}[0-9]{4}$/)
    .withMessage(
      'Registration number must follow Indian format (e.g., GJ01HX1234)'
    )
    .isLength({ max: 50 })
    .withMessage('Registration number must not exceed 50 characters'),

  body('is_active')
    .optional()
    .isBoolean()
    .withMessage('is_active must be a boolean value'),

  handleValidationErrors,
];

// Booking validation rules
export const validateCreateBooking = [
  body('user_id').isUUID(4).withMessage('User ID must be a valid UUID'),

  body('vehicle_id').isUUID(4).withMessage('Vehicle ID must be a valid UUID'),

  body('start_date')
    .isISO8601()
    .withMessage('Start date must be a valid ISO 8601 date')
    .custom((value) => {
      const startDate = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (startDate < today) {
        throw new Error('Start date cannot be in the past');
      }
      return true;
    }),

  body('end_date')
    .isISO8601()
    .withMessage('End date must be a valid ISO 8601 date')
    .custom((value, { req }) => {
      const startDate = new Date(req.body.start_date);
      const endDate = new Date(value);

      if (endDate <= startDate) {
        throw new Error('End date must be after start date');
      }

      // Check if booking duration is reasonable (max 30 days)
      const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays > 30) {
        throw new Error('Booking duration cannot exceed 30 days');
      }

      return true;
    }),

  body('status')
    .optional()
    .isIn(['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'])
    .withMessage(
      'Status must be one of: PENDING, CONFIRMED, CANCELLED, COMPLETED'
    ),

  handleValidationErrors,
];

export const validateUpdateBooking = [
  body('start_date')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid ISO 8601 date'),

  body('end_date')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid ISO 8601 date'),

  body('status')
    .optional()
    .isIn(['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'])
    .withMessage(
      'Status must be one of: PENDING, CONFIRMED, CANCELLED, COMPLETED'
    ),

  // Custom validation for date range if both dates are provided
  body().custom((body) => {
    if (body.start_date && body.end_date) {
      const startDate = new Date(body.start_date);
      const endDate = new Date(body.end_date);

      if (endDate <= startDate) {
        throw new Error('End date must be after start date');
      }
    }
    return true;
  }),

  handleValidationErrors,
];

// Query parameter validation
export const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),

  query('sort')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort must be either "asc" or "desc"'),

  handleValidationErrors,
];

// Search validation
export const validateSearch = [
  query('search')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search term must be between 1 and 100 characters')
    .escape(), // Sanitize for security

  handleValidationErrors,
];
// Form validation rules
export const validateFormSubmission = [
  body('first_name')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('First name must be between 1 and 100 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('First name can only contain letters and spaces'),

  body('last_name')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Last name must be between 1 and 100 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Last name can only contain letters and spaces'),

  body('email')
    .optional()
    .isEmail()
    .withMessage('Must be a valid email address')
    .normalizeEmail()
    .isLength({ max: 255 })
    .withMessage('Email must not exceed 255 characters'),

  body('phone')
    .optional()
    .matches(/^\+?[\d\s\-()]{10,20}$/)
    .withMessage('Phone number must be between 10-20 characters'),

  body('vehicle_id').isUUID(4).withMessage('Vehicle ID must be a valid UUID'),

  body('start_date')
    .isISO8601()
    .withMessage('Start date must be a valid ISO 8601 date')
    .custom((value) => {
      const startDate = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (startDate < today) {
        throw new Error('Start date cannot be in the past');
      }
      return true;
    }),

  body('end_date')
    .isISO8601()
    .withMessage('End date must be a valid ISO 8601 date')
    .custom((value, { req }) => {
      const startDate = new Date(req.body.start_date);
      const endDate = new Date(value);

      if (endDate <= startDate) {
        throw new Error('End date must be after start date');
      }

      return true;
    }),

  handleValidationErrors,
];

// Availability check validation
export const validateAvailabilityCheck = [
  body('vehicle_id').isUUID(4).withMessage('Vehicle ID must be a valid UUID'),

  body('start_date')
    .isISO8601()
    .withMessage('Start date must be a valid ISO 8601 date'),

  body('end_date')
    .isISO8601()
    .withMessage('End date must be a valid ISO 8601 date')
    .custom((value, { req }) => {
      const startDate = new Date(req.body.start_date);
      const endDate = new Date(value);

      if (endDate <= startDate) {
        throw new Error('End date must be after start date');
      }

      return true;
    }),

  handleValidationErrors,
];

// Wheels parameter validation
export const validateWheelsParam = (
  paramName: string = 'wheels'
): ValidationChain => {
  return param(paramName)
    .isInt({ min: 2, max: 4 })
    .withMessage('Wheels must be either 2 or 4')
    .custom((value) => {
      if (![2, 4].includes(parseInt(value))) {
        throw new Error('Wheels must be either 2 or 4');
      }
      return true;
    });
};

// Search query validation
export const validateSearchQuery = (
  paramName: string = 'query'
): ValidationChain => {
  return param(paramName)
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search query must be between 1 and 100 characters')
    .escape();
};

// Email parameter validation
export const validateEmailParam = (
  paramName: string = 'email'
): ValidationChain => {
  return param(paramName)
    .isEmail()
    .withMessage('Must be a valid email address')
    .normalizeEmail();
};

// Name parameter validation
export const validateNameParam = (
  paramName: string = 'name'
): ValidationChain => {
  return param(paramName)
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Name must be between 1 and 100 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Name can only contain letters and spaces');
};
