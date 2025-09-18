import { Request, Response, NextFunction } from 'express';
import { ValidationError } from '../lib/errors';

// UUID validation
export const validateUUID = (paramName: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const uuid = req.params[paramName];
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!uuid || !uuidRegex.test(uuid)) {
      throw new ValidationError(`Invalid ${paramName} format`);
    }

    next();
  };
};

// Date validation
export const validateDateRange = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const { start_date, end_date } = req.body;

  if (start_date && end_date) {
    const startDate = new Date(start_date);
    const endDate = new Date(end_date);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw new ValidationError('Invalid date format');
    }

    if (startDate >= endDate) {
      throw new ValidationError('Start date must be before end date');
    }

    if (startDate < new Date()) {
      throw new ValidationError('Start date cannot be in the past');
    }
  }

  next();
};

// Email validation
export const validateEmail = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const { email } = req.body;

  if (email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new ValidationError('Invalid email format');
    }
  }

  next();
};

// Phone validation
export const validatePhone = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const { phone } = req.body;

  if (phone) {
    const phoneRegex = /^\+?[\d\s\-()]{10,}$/;
    if (!phoneRegex.test(phone)) {
      throw new ValidationError('Invalid phone number format');
    }
  }

  next();
};

// Registration number validation
export const validateRegistrationNumber = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const { registration_number } = req.body;

  if (registration_number) {
    const regNumberRegex = /^[A-Z]{2}[0-9]{2}[A-Z]{1,2}[0-9]{4}$/;
    if (!regNumberRegex.test(registration_number)) {
      throw new ValidationError(
        'Invalid registration number format (e.g., GJ01HX1234)'
      );
    }
  }

  next();
};
