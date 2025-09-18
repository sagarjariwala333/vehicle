import express, { Request, Response } from 'express';
import {
  errorHandler,
  asyncHandler,
  notFoundHandler,
  validateUUID,
  validateDateRange,
  NotFoundError,
  ValidationError,
  ApiResponse,
} from '../middleware';
import { prisma } from '../lib/database';

const app = express();

// Middleware setup
app.use(express.json());

// Example route with error handling
app.get(
  '/users/:id',
  validateUUID('id'),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundError('User');
    }

    return ApiResponse.success(res, user, 'User retrieved successfully');
  })
);

// Example route with validation
app.post(
  '/bookings',
  validateDateRange,
  asyncHandler(async (req: Request, res: Response) => {
    const { user_id, vehicle_id, start_date, end_date } = req.body;

    // Check if vehicle exists and is active
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: vehicle_id },
    });

    if (!vehicle) {
      throw new NotFoundError('Vehicle');
    }

    if (!vehicle.is_active) {
      throw new ValidationError('Vehicle is not available for booking');
    }

    // Create booking
    const booking = await prisma.booking.create({
      data: {
        user_id,
        vehicle_id,
        start_date: new Date(start_date),
        end_date: new Date(end_date),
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

// Error handling middleware (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
