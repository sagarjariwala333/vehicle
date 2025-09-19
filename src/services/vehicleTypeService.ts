import { prisma } from '../lib/database';
import { NotFoundError, ConflictError, ValidationError } from '../lib/errors';

export interface CreateVehicleTypeData {
  name: string;
  wheels: number;
}

export interface UpdateVehicleTypeData {
  name?: string;
  wheels?: number;
}

export interface VehicleTypeFilters {
  wheels?: number;
  search?: string;
}

export interface PaginationOptions {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export class VehicleTypeService {
  // Create a new vehicle type
  static async create(data: CreateVehicleTypeData): Promise<any> {
    // Validate wheels constraint
    if (![2, 4].includes(data.wheels)) {
      throw new ValidationError('Wheels must be either 2 or 4');
    }

    // Check if vehicle type with same name already exists
    const existingVehicleType = await prisma.vehicleType.findFirst({
      where: {
        name: {
          equals: data.name,
          mode: 'insensitive', // Case-insensitive comparison
        },
      },
    });

    if (existingVehicleType) {
      throw new ConflictError(`Vehicle type '${data.name}' already exists`);
    }

    const vehicleType = await prisma.vehicleType.create({
      data: {
        name: data.name.trim(),
        wheels: data.wheels,
      },
    });

    return vehicleType;
  }

  // Get all vehicle types with pagination and filters
  static async getAll(
    filters: VehicleTypeFilters = {},
    pagination: PaginationOptions
  ): Promise<{
    data: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { wheels, search } = filters;
    const { page, limit, sortBy = 'name', sortOrder = 'asc' } = pagination;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};

    if (wheels) {
      where.wheels = wheels;
    }

    if (search) {
      where.name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    // Build orderBy clause
    const orderBy: any = {};
    if (sortBy === 'vehicleCount') {
      orderBy.vehicles = { _count: sortOrder };
    } else {
      orderBy[sortBy] = sortOrder;
    }

    const [vehicleTypes, total] = await Promise.all([
      prisma.vehicleType.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          _count: {
            select: { vehicles: true },
          },
        },
      }),
      prisma.vehicleType.count({ where }),
    ]);

    // Transform data to include vehicle count
    const data = vehicleTypes.map((vt) => ({
      ...vt,
      vehicleCount: vt._count.vehicles,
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

  // Get vehicle type by ID
  static async getById(id: string): Promise<any> {
    const vehicleType = await prisma.vehicleType.findUnique({
      where: { id },
      include: {
        vehicles: {
          where: { is_active: true },
          orderBy: { model_name: 'asc' },
          select: {
            id: true,
            model_name: true,
            registration_number: true,
            is_active: true,
            created_at: true,
          },
        },
      },
    });

    if (!vehicleType) {
      throw new NotFoundError('Vehicle type');
    }

    return vehicleType;
  }

  // Update vehicle type
  static async update(id: string, data: UpdateVehicleTypeData): Promise<any> {
    // Check if vehicle type exists
    const existingVehicleType = await prisma.vehicleType.findUnique({
      where: { id },
    });

    if (!existingVehicleType) {
      throw new NotFoundError('Vehicle type');
    }

    // Validate wheels constraint if provided
    if (data.wheels && ![2, 4].includes(data.wheels)) {
      throw new ValidationError('Wheels must be either 2 or 4');
    }

    // Check for name uniqueness if name is being updated
    if (data.name && data.name.trim() !== existingVehicleType.name) {
      const duplicateVehicleType = await prisma.vehicleType.findFirst({
        where: {
          id: { not: id },
          name: {
            equals: data.name.trim(),
            mode: 'insensitive',
          },
        },
      });

      if (duplicateVehicleType) {
        throw new ConflictError(`Vehicle type '${data.name}' already exists`);
      }
    }

    const updatedVehicleType = await prisma.vehicleType.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name.trim() }),
        ...(data.wheels && { wheels: data.wheels }),
      },
    });

    return updatedVehicleType;
  }

  // Delete vehicle type
  static async delete(id: string): Promise<void> {
    // Check if vehicle type exists
    const existingVehicleType = await prisma.vehicleType.findUnique({
      where: { id },
      include: {
        _count: {
          select: { vehicles: true },
        },
      },
    });

    if (!existingVehicleType) {
      throw new NotFoundError('Vehicle type');
    }

    // Check if there are vehicles associated with this type
    if (existingVehicleType._count.vehicles > 0) {
      throw new ConflictError(
        'Cannot delete vehicle type. There are vehicles associated with this type.'
      );
    }

    await prisma.vehicleType.delete({
      where: { id },
    });
  }

  // Get vehicle types by wheels (for frontend filtering)
  static async getByWheels(wheels: number): Promise<any[]> {
    if (![2, 4].includes(wheels)) {
      throw new ValidationError('Wheels must be either 2 or 4');
    }

    const vehicleTypes = await prisma.vehicleType.findMany({
      where: { wheels },
      orderBy: { name: 'asc' },
    });

    return vehicleTypes;
  }

  // Check if vehicle type name is available
  static async isNameAvailable(
    name: string,
    excludeId?: string
  ): Promise<boolean> {
    const where: any = {
      name: {
        equals: name.trim(),
        mode: 'insensitive',
      },
    };

    if (excludeId) {
      where.id = { not: excludeId };
    }

    const existingVehicleType = await prisma.vehicleType.findFirst({ where });
    return !existingVehicleType;
  }
}
