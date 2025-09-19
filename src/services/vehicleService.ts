import { prisma } from '../lib/database';
import { NotFoundError, ConflictError } from '../lib/errors';

export interface CreateVehicleData {
  type_id: string;
  model_name: string;
  registration_number: string;
  is_active?: boolean;
}

export interface UpdateVehicleData {
  type_id?: string;
  model_name?: string;
  registration_number?: string;
  is_active?: boolean;
}

export interface VehicleFilters {
  type_id?: string;
  is_active?: boolean;
  search?: string;
}

export interface PaginationOptions {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export class VehicleService {
  // Create a new vehicle
  static async create(data: CreateVehicleData): Promise<any> {
    // Check if vehicle type exists
    const vehicleType = await prisma.vehicleType.findUnique({
      where: { id: data.type_id },
    });

    if (!vehicleType) {
      throw new NotFoundError('Vehicle type');
    }

    // Check if registration number already exists
    const existingVehicle = await prisma.vehicle.findUnique({
      where: { registration_number: data.registration_number },
    });

    if (existingVehicle) {
      throw new ConflictError(
        `Vehicle with registration number '${data.registration_number}' already exists`
      );
    }

    const vehicle = await prisma.vehicle.create({
      data: {
        type_id: data.type_id,
        model_name: data.model_name.trim(),
        registration_number: data.registration_number.trim().toUpperCase(),
        is_active: data.is_active ?? true,
      },
      include: {
        vehicle_type: true,
      },
    });

    return vehicle;
  }

  // Get all vehicles with pagination and filters
  static async getAll(
    filters: VehicleFilters = {},
    pagination: PaginationOptions
  ): Promise<{
    data: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { type_id, is_active, search } = filters;
    const {
      page,
      limit,
      sortBy = 'created_at',
      sortOrder = 'desc',
    } = pagination;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};

    if (type_id) {
      where.type_id = type_id;
    }

    if (is_active !== undefined) {
      where.is_active = is_active;
    }

    if (search) {
      where.OR = [
        { model_name: { contains: search, mode: 'insensitive' } },
        { registration_number: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Build orderBy clause
    const orderBy: any = {};
    if (sortBy === 'vehicle_type') {
      orderBy.vehicle_type = { name: sortOrder };
    } else {
      orderBy[sortBy] = sortOrder;
    }

    const [vehicles, total] = await Promise.all([
      prisma.vehicle.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          vehicle_type: true,
          _count: {
            select: { bookings: true },
          },
        },
      }),
      prisma.vehicle.count({ where }),
    ]);

    // Transform data to include booking count
    const data = vehicles.map((vehicle: { _count: { bookings: any } }) => ({
      ...vehicle,
      bookingCount: vehicle._count.bookings,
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

  // Get vehicle by ID
  static async getById(id: string): Promise<any> {
    const vehicle = await prisma.vehicle.findUnique({
      where: { id },
      include: {
        vehicle_type: true,
        bookings: {
          orderBy: { created_at: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                first_name: true,
                last_name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!vehicle) {
      throw new NotFoundError('Vehicle');
    }

    return vehicle;
  }

  // Update vehicle
  static async update(id: string, data: UpdateVehicleData): Promise<any> {
    // Check if vehicle exists
    const existingVehicle = await prisma.vehicle.findUnique({
      where: { id },
    });

    if (!existingVehicle) {
      throw new NotFoundError('Vehicle');
    }

    // Check if vehicle type exists (if being updated)
    if (data.type_id && data.type_id !== existingVehicle.type_id) {
      const vehicleType = await prisma.vehicleType.findUnique({
        where: { id: data.type_id },
      });

      if (!vehicleType) {
        throw new NotFoundError('Vehicle type');
      }
    }

    // Check for registration number uniqueness (if being updated)
    if (
      data.registration_number &&
      data.registration_number.trim().toUpperCase() !==
        existingVehicle.registration_number
    ) {
      const duplicateVehicle = await prisma.vehicle.findUnique({
        where: {
          registration_number: data.registration_number.trim().toUpperCase(),
        },
      });

      if (duplicateVehicle) {
        throw new ConflictError(
          `Vehicle with registration number '${data.registration_number}' already exists`
        );
      }
    }

    const updatedVehicle = await prisma.vehicle.update({
      where: { id },
      data: {
        ...(data.type_id && { type_id: data.type_id }),
        ...(data.model_name && { model_name: data.model_name.trim() }),
        ...(data.registration_number && {
          registration_number: data.registration_number.trim().toUpperCase(),
        }),
        ...(data.is_active !== undefined && { is_active: data.is_active }),
      },
      include: {
        vehicle_type: true,
      },
    });

    return updatedVehicle;
  }

  // Delete vehicle
  static async delete(id: string): Promise<void> {
    // Check if vehicle exists
    const existingVehicle = await prisma.vehicle.findUnique({
      where: { id },
      include: {
        _count: {
          select: { bookings: true },
        },
      },
    });

    if (!existingVehicle) {
      throw new NotFoundError('Vehicle');
    }

    // Check if there are active bookings
    const activeBookings = await prisma.booking.count({
      where: {
        vehicle_id: id,
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
    });

    if (activeBookings > 0) {
      throw new ConflictError(
        'Cannot delete vehicle. There are active bookings associated with this vehicle.'
      );
    }

    await prisma.vehicle.delete({
      where: { id },
    });
  }

  // Get vehicles by type
  static async getByType(typeId: string): Promise<any[]> {
    // Check if vehicle type exists
    const vehicleType = await prisma.vehicleType.findUnique({
      where: { id: typeId },
    });

    if (!vehicleType) {
      throw new NotFoundError('Vehicle type');
    }

    const vehicles = await prisma.vehicle.findMany({
      where: {
        type_id: typeId,
        is_active: true,
      },
      orderBy: { model_name: 'asc' },
      include: {
        vehicle_type: true,
      },
    });

    return vehicles;
  }

  // Check vehicle availability for date range
  static async checkAvailability(
    vehicleId: string,
    startDate: Date,
    endDate: Date
  ): Promise<{
    available: boolean;
    message: string;
    conflictingBookings?: any[];
  }> {
    // Check if vehicle exists and is active
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: vehicleId },
    });

    if (!vehicle) {
      throw new NotFoundError('Vehicle');
    }

    if (!vehicle.is_active) {
      return {
        available: false,
        message: 'Vehicle is not active',
      };
    }

    // Check for overlapping bookings
    const conflictingBookings = await prisma.booking.findMany({
      where: {
        vehicle_id: vehicleId,
        status: { in: ['PENDING', 'CONFIRMED'] },
        OR: [
          {
            start_date: { lte: endDate },
            end_date: { gte: startDate },
          },
        ],
      },
      include: {
        user: {
          select: {
            first_name: true,
            last_name: true,
            email: true,
          },
        },
      },
    });

    const available = conflictingBookings.length === 0;

    return {
      available,
      message: available
        ? 'Vehicle is available for the selected dates'
        : 'Vehicle is not available for the selected dates',
      ...(conflictingBookings.length > 0 && { conflictingBookings }),
    };
  }

  // Get vehicle statistics
  static async getStats(): Promise<{
    totalVehicles: number;
    activeVehicles: number;
    inactiveVehicles: number;
    vehiclesByType: any[];
  }> {
    const [totalVehicles, activeVehicles, vehiclesByType] = await Promise.all([
      prisma.vehicle.count(),
      prisma.vehicle.count({ where: { is_active: true } }),
      prisma.vehicleType.findMany({
        include: {
          _count: {
            select: { vehicles: true },
          },
        },
        orderBy: { name: 'asc' },
      }),
    ]);

    return {
      totalVehicles,
      activeVehicles,
      inactiveVehicles: totalVehicles - activeVehicles,
      vehiclesByType: vehiclesByType.map(
        (type: {
          id: any;
          name: any;
          wheels: any;
          _count: { vehicles: any };
        }) => ({
          id: type.id,
          name: type.name,
          wheels: type.wheels,
          vehicleCount: type._count.vehicles,
        })
      ),
    };
  }
}
