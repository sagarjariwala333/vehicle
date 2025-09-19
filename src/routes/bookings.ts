import express from 'express';
import {
  asyncHandler,
  validateCreateBooking,
  validateUpdateBooking,
  validateUUIDParam,
  validatePagination,
} from '../middleware';
import { BookingController } from '../controllers/bookingController';

const router = express.Router();

// POST /api/bookings - Create a new booking
router.post('/', validateCreateBooking, asyncHandler(BookingController.create));

// GET /api/bookings - Get all bookings with pagination and filters
router.get('/', validatePagination, asyncHandler(BookingController.getAll));

// GET /api/bookings/stats - Get booking statistics
router.get('/stats', asyncHandler(BookingController.getStats));

// GET /api/bookings/upcoming - Get upcoming bookings
router.get('/upcoming', asyncHandler(BookingController.getUpcoming));

// GET /api/bookings/:id - Get booking by ID
router.get(
  '/:id',
  validateUUIDParam('id'),
  asyncHandler(BookingController.getById)
);

// PUT /api/bookings/:id - Update booking
router.put(
  '/:id',
  validateUUIDParam('id'),
  validateUpdateBooking,
  asyncHandler(BookingController.update)
);

// PATCH /api/bookings/:id/cancel - Cancel booking
router.patch(
  '/:id/cancel',
  validateUUIDParam('id'),
  asyncHandler(BookingController.cancel)
);

// DELETE /api/bookings/:id - Delete booking
router.delete(
  '/:id',
  validateUUIDParam('id'),
  asyncHandler(BookingController.delete)
);

export default router;
