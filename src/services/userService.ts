import { prisma } from '../lib/database';
import { NotFoundError, ConflictError, ValidationError } from '../lib/errors';

export interface CreateUserData {
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
}

export interface UpdateUserData {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
}

export interface UserFilters {
  search?: string;
}

export interface PaginationOptions {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export class UserService {
  // Create a new user
  static async create(data: CreateUserData): Promise<any> {
    // Check if email already exists (if provided)
    if (data.email) {
      const existingUser = await prisma.user.findUnique({
        where: { email: data.email },
      });

      if (existingUser) {
        throw new ConflictError(
          `User with email '${data.email}' already exists`
        );
      }
    }

    const user = await prisma.user.create({
      data: {
        first_name: data.first_name.trim(),
        last_name: data.last_name.trim(),
        email: data.email?.trim() || null,
        phone: data.phone?.trim() || null,
      },
    });

    return user;
  }

  // Get all users with pagination and filters
  static async getAll(
    filters: UserFilters = {},
    pagination: PaginationOptions
  ): Promise<{
    data: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { search } = filters;
    const {
      page,
      limit,
      sortBy = 'created_at',
      sortOrder = 'desc',
    } = pagination;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};

    if (search) {
      where.OR = [
        { first_name: { contains: search, mode: 'insensitive' } },
        { last_name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Build orderBy clause
    const orderBy: any = {};
    if (sortBy === 'bookingCount') {
      orderBy.bookings = { _count: sortOrder };
    } else if (sortBy === 'fullName') {
      orderBy.first_name = sortOrder;
    } else {
      orderBy[sortBy] = sortOrder;
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          _count: {
            select: { bookings: true },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    // Transform data to include booking count
    const data = users.map((user: { _count: { bookings: any } }) => ({
      ...user,
      bookingCount: user._count.bookings,
      _count: undefined, // Remove _count from response
    }));

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // Get user by ID
  static async getById(id: string): Promise<any> {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        bookings: {
          orderBy: { created_at: 'desc' },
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

    return user;
  }

  // Update user
  static async update(id: string, data: UpdateUserData): Promise<any> {
    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundError('User');
    }

    // Check for email uniqueness if email is being updated
    if (data.email && data.email.trim() !== existingUser.email) {
      const duplicateUser = await prisma.user.findUnique({
        where: { email: data.email.trim() },
      });

      if (duplicateUser) {
        throw new ConflictError(
          `User with email '${data.email}' already exists`
        );
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        ...(data.first_name && { first_name: data.first_name.trim() }),
        ...(data.last_name && { last_name: data.last_name.trim() }),
        ...(data.email !== undefined && { email: data.email?.trim() || null }),
        ...(data.phone !== undefined && { phone: data.phone?.trim() || null }),
      },
    });

    return updatedUser;
  }

  // Delete user
  static async delete(id: string): Promise<void> {
    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id },
      include: {
        _count: {
          select: { bookings: true },
        },
      },
    });

    if (!existingUser) {
      throw new NotFoundError('User');
    }

    // Check if there are active bookings
    const activeBookings = await prisma.booking.count({
      where: {
        user_id: id,
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
    });

    if (activeBookings > 0) {
      throw new ConflictError(
        'Cannot delete user. There are active bookings associated with this user.'
      );
    }

    await prisma.user.delete({
      where: { id },
    });
  }

  // Search users by name or email
  static async search(query: string, limit: number = 10): Promise<any[]> {
    if (!query || query.trim().length === 0) {
      throw new ValidationError('Search query is required');
    }

    const users = await prisma.user.findMany({
      where: {
        OR: [
          { first_name: { contains: query.trim(), mode: 'insensitive' } },
          { last_name: { contains: query.trim(), mode: 'insensitive' } },
          { email: { contains: query.trim(), mode: 'insensitive' } },
        ],
      },
      take: limit,
      orderBy: { first_name: 'asc' },
    });

    return users;
  }

  // Check if email is available
  static async isEmailAvailable(
    email: string,
    excludeId?: string
  ): Promise<boolean> {
    const where: any = {
      email: email.trim(),
    };

    if (excludeId) {
      where.id = { not: excludeId };
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: email.trim() },
    });
    return !existingUser;
  }

  // Get user statistics
  static async getStats(): Promise<{
    totalUsers: number;
    usersWithBookings: number;
    usersWithoutBookings: number;
    recentUsers: number;
  }> {
    const [totalUsers, usersWithBookings, recentUsers] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({
        where: {
          bookings: {
            some: {},
          },
        },
      }),
      prisma.user.count({
        where: {
          created_at: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
          },
        },
      }),
    ]);

    return {
      totalUsers,
      usersWithBookings,
      usersWithoutBookings: totalUsers - usersWithBookings,
      recentUsers,
    };
  }
}
