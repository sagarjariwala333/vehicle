import express from 'express';
import {
  asyncHandler,
  validateCreateUser,
  validateUpdateUser,
  validateCreateVehicle,
  validateCreateBooking,
  validateUUIDParam,
  validatePagination,
  sanitizeInput,
  validateRateLimit,
  ApiResponse,
  NotFoundError,
} from '../middleware';
import { prisma } from '../lib/database';

const app = express();

// Global middleware
app.use(express.json());
app.use(sanitizeInput); // Sanitize all inputs

// Rate limiting example (100 requests per 15 minutes)
const rateLimiter = validateRateLimit(100, 15 * 60 * 1000);

// User routes with express-validator
app.post(
  '/api/users',
  rateLimiter,
  validateCreateUser, // Uses express-validator
  asyncHandler(async (req, res) => {
    const { first_name, last_name, email, phone } = req.body;

    const user = await prisma.user.create({
      data: {
        first_name,
        last_name,
        email,
        phone,
      },
    });

    return ApiResponse.created(res, user, 'User created successfully');
  })
);

app.put(
  '/api/users/:id',
  validateUUIDParam('id'), // Validate UUID parameter
  validateUpdateUser, // Uses express-validator
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundError('User');
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
    });

    return ApiResponse.success(res, user, 'User updated successfully');
  })
);

app.get(
  '/api/users/:id',
  validateUUIDParam('id'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        bookings: {
          include: {
            vehicle: {
              include: {
                vehicle_type: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundError('User');
    }

    return ApiResponse.success(res, user);
  })
);

app.get(
  '/api/users',
  validatePagination, // Validate query parameters
  asyncHandler(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
      }),
      prisma.user.count(),
    ]);

    return ApiResponse.paginated(res, users, { page, limit, total });
  })
);

// Vehicle routes
app.post(
  '/api/vehicles',
  rateLimiter,
  validateCreateVehicle, // Uses express-validator with complex validation
  asyncHandler(async (req, res) => {
    const { type_id, model_name, registration_number, is_active } = req.body;

    // Check if vehicle type exists
    const vehicleType = await prisma.vehicleType.findUnique({
      where: { id: type_id },
    });

    if (!vehicleType) {
      throw new NotFoundError('Vehicle type');
    }

    const vehicle = await prisma.vehicle.create({
      data: {
        type_id,
        model_name,
        registration_number,
        is_active: is_active ?? true,
      },
      include: {
        vehicle_type: true,
      },
    });

    return ApiResponse.created(res, vehicle, 'Vehicle created successfully');
  })
);

// Booking routes with complex validation
app.post(
  '/api/bookings',
  rateLimiter,
  validateCreateBooking, // Complex date validation and business rules
  asyncHandler(async (req, res) => {
    const { user_id, vehicle_id, start_date, end_date, status } = req.body;

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: user_id },
    });

    if (!user) {
      throw new NotFoundError('User');
    }

    // Check if vehicle exists and is active
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: vehicle_id },
    });

    if (!vehicle) {
      throw new NotFoundError('Vehicle');
    }

    if (!vehicle.is_active) {
      throw new Error('Vehicle is not available for booking');
    }

    // Check for overlapping bookings (handled by database constraint)
    const booking = await prisma.booking.create({
      data: {
        user_id,
        vehicle_id,
        start_date: new Date(start_date),
        end_date: new Date(end_date),
        status: status || 'CONFIRMED',
      },
      include: {
        user: true,
        vehicle: {
          include: {
            vehicle_type: true,
          },
        },
      },
    });

    return ApiResponse.created(res, booking, 'Booking created successfully');
  })
);

export default app;

// Example of validation error response:
/*
{
  "success": false,
  "error": {
    "message": "Validation failed: first_name: First name must be between 1 and 100 characters, email: Must be a valid email address",
    "details": "Additional validation details"
  },
  "timestamp": "2025-09-18T18:45:00.000Z",
  "path": "/api/users"
}
*/
