import { prisma } from '../lib/database';
import { NotFoundError, ConflictError, ValidationError } from '../lib/errors';

export interface CreateBookingData {
  user_id: string;
  vehicle_id: string;
  start_date: Date;
  end_date: Date;
  status?: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
}

export interface UpdateBookingData {
  start_date?: Date;
  end_date?: Date;
  status?: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
}

export interface BookingFilters {
  user_id?: string;
  vehicle_id?: string;
  status?: string;
  start_date?: Date;
  end_date?: Date;
}

export interface PaginationOptions {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export class BookingService {
  // Create a new booking
  static async create(data: CreateBookingData): Promise<any> {
    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: data.user_id },
    });

    if (!user) {
      throw new NotFoundError('User');
    }

    // Check if vehicle exists and is active
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: data.vehicle_id },
      include: { vehicle_type: true },
    });

    if (!vehicle) {
      throw new NotFoundError('Vehicle');
    }

    if (!vehicle.is_active) {
      throw new ValidationError('Vehicle is not available for booking');
    }

    // Validate date range
    if (data.start_date >= data.end_date) {
      throw new ValidationError('Start date must be before end date');
    }

    if (data.start_date < new Date()) {
      throw new ValidationError('Start date cannot be in the past');
    }

    // Check for overlapping bookings
    const overlappingBookings = await prisma.booking.findMany({
      where: {
        vehicle_id: data.vehicle_id,
        status: { in: ['PENDING', 'CONFIRMED'] },
        OR: [
          {
            start_date: { lte: data.end_date },
            end_date: { gte: data.start_date },
          },
        ],
      },
    });

    if (overlappingBookings.length > 0) {
      throw new ConflictError(
        `Vehicle is already booked for the selected dates. Conflicting booking from ${overlappingBookings[0].start_date.toDateString()} to ${overlappingBookings[0].end_date.toDateString()}`
      );
    }

    const booking = await prisma.booking.create({
      data: {
        user_id: data.user_id,
        vehicle_id: data.vehicle_id,
        start_date: data.start_date,
        end_date: data.end_date,
        status: data.status || 'CONFIRMED',
      },
      include: {
        user: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true,
            phone: true,
          },
        },
        vehicle: {
          include: {
            vehicle_type: true,
          },
        },
      },
    });

    return booking;
  }

  // Get all bookings with pagination and filters
  static async getAll(
    filters: BookingFilters = {},
    pagination: PaginationOptions
  ): Promise<{
    data: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { user_id, vehicle_id, status, start_date, end_date } = filters;
    const {
      page,
      limit,
      sortBy = 'created_at',
      sortOrder = 'desc',
    } = pagination;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};

    if (user_id) where.user_id = user_id;
    if (vehicle_id) where.vehicle_id = vehicle_id;
    if (status) where.status = status;

    if (start_date && end_date) {
      where.OR = [
        {
          start_date: { gte: start_date, lte: end_date },
        },
        {
          end_date: { gte: start_date, lte: end_date },
        },
        {
          start_date: { lte: start_date },
          end_date: { gte: end_date },
        },
      ];
    }

    // Build orderBy clause
    const orderBy: any = {};
    if (sortBy === 'user_name') {
      orderBy.user = { first_name: sortOrder };
    } else if (sortBy === 'vehicle_model') {
      orderBy.vehicle = { model_name: sortOrder };
    } else {
      orderBy[sortBy] = sortOrder;
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          user: {
            select: {
              id: true,
              first_name: true,
              last_name: true,
              email: true,
              phone: true,
            },
          },
          vehicle: {
            include: {
              vehicle_type: true,
            },
          },
        },
      }),
      prisma.booking.count({ where }),
    ]);

    return {
      data: bookings,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // Get booking by ID
  static async getById(id: string): Promise<any> {
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true,
            phone: true,
          },
        },
        vehicle: {
          include: {
            vehicle_type: true,
          },
        },
      },
    });

    if (!booking) {
      throw new NotFoundError('Booking');
    }

    return booking;
  }

  // Update booking
  static async update(id: string, data: UpdateBookingData): Promise<any> {
    // Check if booking exists
    const existingBooking = await prisma.booking.findUnique({
      where: { id },
    });

    if (!existingBooking) {
      throw new NotFoundError('Booking');
    }

    // Validate date range if dates are being updated
    if (data.start_date || data.end_date) {
      const startDate = data.start_date || existingBooking.start_date;
      const endDate = data.end_date || existingBooking.end_date;

      if (startDate >= endDate) {
        throw new ValidationError('Start date must be before end date');
      }

      // Check for overlapping bookings (excluding current booking)
      const overlappingBookings = await prisma.booking.findMany({
        where: {
          id: { not: id },
          vehicle_id: existingBooking.vehicle_id,
          status: { in: ['PENDING', 'CONFIRMED'] },
          OR: [
            {
              start_date: { lte: endDate },
              end_date: { gte: startDate },
            },
          ],
        },
      });

      if (overlappingBookings.length > 0) {
        throw new ConflictError(
          'Updated dates conflict with existing bookings'
        );
      }
    }

    const updatedBooking = await prisma.booking.update({
      where: { id },
      data: {
        ...(data.start_date && { start_date: data.start_date }),
        ...(data.end_date && { end_date: data.end_date }),
        ...(data.status && { status: data.status }),
      },
      include: {
        user: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true,
            phone: true,
          },
        },
        vehicle: {
          include: {
            vehicle_type: true,
          },
        },
      },
    });

    return updatedBooking;
  }

  // Cancel booking (soft delete)
  static async cancel(id: string): Promise<any> {
    const booking = await prisma.booking.findUnique({
      where: { id },
    });

    if (!booking) {
      throw new NotFoundError('Booking');
    }

    if (booking.status === 'CANCELLED') {
      throw new ValidationError('Booking is already cancelled');
    }

    if (booking.status === 'COMPLETED') {
      throw new ValidationError('Cannot cancel a completed booking');
    }

    const cancelledBooking = await prisma.booking.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include: {
        user: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true,
            phone: true,
          },
        },
        vehicle: {
          include: {
            vehicle_type: true,
          },
        },
      },
    });

    return cancelledBooking;
  }

  // Delete booking (hard delete)
  static async delete(id: string): Promise<void> {
    const booking = await prisma.booking.findUnique({
      where: { id },
    });

    if (!booking) {
      throw new NotFoundError('Booking');
    }

    await prisma.booking.delete({
      where: { id },
    });
  }

  // Get booking statistics
  static async getStats(): Promise<{
    totalBookings: number;
    pendingBookings: number;
    confirmedBookings: number;
    cancelledBookings: number;
    completedBookings: number;
    recentBookings: number;
    bookingsByStatus: any[];
  }> {
    const [
      totalBookings,
      pendingBookings,
      confirmedBookings,
      cancelledBookings,
      completedBookings,
      recentBookings,
      bookingsByStatus,
    ] = await Promise.all([
      prisma.booking.count(),
      prisma.booking.count({ where: { status: 'PENDING' } }),
      prisma.booking.count({ where: { status: 'CONFIRMED' } }),
      prisma.booking.count({ where: { status: 'CANCELLED' } }),
      prisma.booking.count({ where: { status: 'COMPLETED' } }),
      prisma.booking.count({
        where: {
          created_at: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
          },
        },
      }),
      prisma.booking.groupBy({
        by: ['status'],
        _count: {
          status: true,
        },
      }),
    ]);

    return {
      totalBookings,
      pendingBookings,
      confirmedBookings,
      cancelledBookings,
      completedBookings,
      recentBookings,
      bookingsByStatus: bookingsByStatus.map(
        (item: { status: any; _count: { status: any } }) => ({
          status: item.status,
          count: item._count.status,
        })
      ),
    };
  }

  // Get upcoming bookings
  static async getUpcoming(limit: number = 10): Promise<any[]> {
    const upcomingBookings = await prisma.booking.findMany({
      where: {
        start_date: { gte: new Date() },
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
      take: limit,
      orderBy: { start_date: 'asc' },
      include: {
        user: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true,
          },
        },
        vehicle: {
          include: {
            vehicle_type: true,
          },
        },
      },
    });

    return upcomingBookings;
  }
}
