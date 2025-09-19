import { Request, Response } from 'express';
import { BookingService } from '../services/bookingService';
import { ApiResponse } from '../lib/response';
import { ValidationError } from '../lib/errors';

export class BookingController {
  // POST /api/bookings
  static async create(req: Request, res: Response): Promise<Response> {
    const { user_id, vehicle_id, start_date, end_date, status } = req.body;

    const booking = await BookingService.create({
      user_id,
      vehicle_id,
      start_date: new Date(start_date),
      end_date: new Date(end_date),
      status,
    });

    return ApiResponse.created(res, booking, 'Booking created successfully');
  }

  // GET /api/bookings
  static async getAll(req: Request, res: Response): Promise<Response> {
    const page = Number(req.query.page) || 1;
    const limit = Math.min(Number(req.query.limit) || 10, 100); // Max 100 items per page
    const user_id = req.query.user_id as string;
    const vehicle_id = req.query.vehicle_id as string;
    const status = req.query.status as string;
    const start_date = req.query.start_date
      ? new Date(req.query.start_date as string)
      : undefined;
    const end_date = req.query.end_date
      ? new Date(req.query.end_date as string)
      : undefined;
    const sortBy = (req.query.sortBy as string) || 'created_at';
    const sortOrder = (req.query.sortOrder as 'asc' | 'desc') || 'desc';

    // Validate sortBy field
    const allowedSortFields = [
      'start_date',
      'end_date',
      'status',
      'created_at',
      'updated_at',
      'user_name',
      'vehicle_model',
    ];
    if (!allowedSortFields.includes(sortBy)) {
      throw new ValidationError(
        `Invalid sort field. Allowed fields: ${allowedSortFields.join(', ')}`
      );
    }

    // Validate sortOrder
    if (!['asc', 'desc'].includes(sortOrder)) {
      throw new ValidationError('Sort order must be either "asc" or "desc"');
    }

    // Validate status if provided
    if (
      status &&
      !['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'].includes(status)
    ) {
      throw new ValidationError(
        'Invalid status. Allowed values: PENDING, CONFIRMED, CANCELLED, COMPLETED'
      );
    }

    const result = await BookingService.getAll(
      { user_id, vehicle_id, status, start_date, end_date },
      { page, limit, sortBy, sortOrder }
    );

    return ApiResponse.paginated(
      res,
      result.data,
      {
        page: result.page,
        limit: result.limit,
        total: result.total,
      },
      'Bookings retrieved successfully'
    );
  }

  // GET /api/bookings/:id
  static async getById(req: Request, res: Response): Promise<Response> {
    const { id } = req.params;

    const booking = await BookingService.getById(id);

    return ApiResponse.success(res, booking, 'Booking retrieved successfully');
  }

  // PUT /api/bookings/:id
  static async update(req: Request, res: Response): Promise<Response> {
    const { id } = req.params;
    const { start_date, end_date, status } = req.body;

    const updateData: any = {};
    if (start_date) updateData.start_date = new Date(start_date);
    if (end_date) updateData.end_date = new Date(end_date);
    if (status) updateData.status = status;

    const booking = await BookingService.update(id, updateData);

    return ApiResponse.success(res, booking, 'Booking updated successfully');
  }

  // PATCH /api/bookings/:id/cancel
  static async cancel(req: Request, res: Response): Promise<Response> {
    const { id } = req.params;

    const booking = await BookingService.cancel(id);

    return ApiResponse.success(res, booking, 'Booking cancelled successfully');
  }

  // DELETE /api/bookings/:id
  static async delete(req: Request, res: Response): Promise<Response> {
    const { id } = req.params;

    await BookingService.delete(id);

    return ApiResponse.success(res, { id }, 'Booking deleted successfully');
  }

  // GET /api/bookings/stats
  static async getStats(req: Request, res: Response): Promise<Response> {
    const stats = await BookingService.getStats();

    return ApiResponse.success(
      res,
      stats,
      'Booking statistics retrieved successfully'
    );
  }

  // GET /api/bookings/upcoming
  static async getUpcoming(req: Request, res: Response): Promise<Response> {
    const limit = Math.min(Number(req.query.limit) || 10, 50); // Max 50 items

    const upcomingBookings = await BookingService.getUpcoming(limit);

    return ApiResponse.success(
      res,
      upcomingBookings,
      `Found ${upcomingBookings.length} upcoming bookings`
    );
  }
}
