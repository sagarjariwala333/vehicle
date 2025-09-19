// Export all middleware
export { errorHandler, asyncHandler, notFoundHandler } from './errorHandler';
export {
  validateUUID,
  validateDateRange,
  validateEmail,
  validatePhone,
  validateRegistrationNumber,
  sanitizeInput,
  validateRateLimit,
} from './validation';

// Export express-validator middleware
export {
  handleValidationErrors,
  validateUUIDParam,
  validateCreateUser,
  validateUpdateUser,
  validateCreateVehicleType,
  validateUpdateVehicleType,
  validateCreateVehicle,
  validateUpdateVehicle,
  validateCreateBooking,
  validateUpdateBooking,
  validatePagination,
  validateSearch,
  validateFormSubmission,
  validateAvailabilityCheck,
  validateWheelsParam,
  validateSearchQuery,
  validateEmailParam,
  validateNameParam,
} from './expressValidation';

// Export error classes
export {
  AppError,
  ValidationError,
  NotFoundError,
  ConflictError,
  UnauthorizedError,
  ForbiddenError,
  DatabaseError,
} from '../lib/errors';

// Export response utility
export { ApiResponse } from '../lib/response';
