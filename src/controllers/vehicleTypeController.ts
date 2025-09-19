import { Request, Response } from 'express';
import { VehicleTypeService } from '../services/vehicleTypeService';
import { ApiResponse } from '../lib/response';
import { ValidationError } from '../lib/errors';

export class VehicleTypeController {
  // POST /api/vehicle-types
  static async create(req: Request, res: Response): Promise<Response> {
    const { name, wheels } = req.body;

    const vehicleType = await VehicleTypeService.create({
      name,
      wheels,
    });

    return ApiResponse.created(
      res,
      vehicleType,
      'Vehicle type created successfully'
    );
  }

  // GET /api/vehicle-types
  static async getAll(req: Request, res: Response): Promise<Response> {
    const page = Number(req.query.page) || 1;
    const limit = Math.min(Number(req.query.limit) || 10, 100); // Max 100 items per page
    const wheels = req.query.wheels ? Number(req.query.wheels) : undefined;
    const search = req.query.search as string;
    const sortBy = (req.query.sortBy as string) || 'name';
    const sortOrder = (req.query.sortOrder as 'asc' | 'desc') || 'asc';

    // Validate sortBy field
    const allowedSortFields = [
      'name',
      'wheels',
      'created_at',
      'updated_at',
      'vehicleCount',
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

    const result = await VehicleTypeService.getAll(
      { wheels, search },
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
      'Vehicle types retrieved successfully'
    );
  }

  // GET /api/vehicle-types/:id
  static async getById(req: Request, res: Response): Promise<Response> {
    const { id } = req.params;

    const vehicleType = await VehicleTypeService.getById(id);

    return ApiResponse.success(
      res,
      vehicleType,
      'Vehicle type retrieved successfully'
    );
  }

  // PUT /api/vehicle-types/:id
  static async update(req: Request, res: Response): Promise<Response> {
    const { id } = req.params;
    const updateData = req.body;

    const vehicleType = await VehicleTypeService.update(id, updateData);

    return ApiResponse.success(
      res,
      vehicleType,
      'Vehicle type updated successfully'
    );
  }

  // DELETE /api/vehicle-types/:id
  static async delete(req: Request, res: Response): Promise<Response> {
    const { id } = req.params;

    await VehicleTypeService.delete(id);

    return ApiResponse.success(
      res,
      { id },
      'Vehicle type deleted successfully'
    );
  }

  // GET /api/vehicle-types/wheels/:wheels
  static async getByWheels(req: Request, res: Response): Promise<Response> {
    const wheels = Number(req.params.wheels);

    if (![2, 4].includes(wheels)) {
      throw new ValidationError('Wheels must be either 2 or 4');
    }

    const vehicleTypes = await VehicleTypeService.getByWheels(wheels);

    return ApiResponse.success(
      res,
      vehicleTypes,
      `Vehicle types with ${wheels} wheels retrieved successfully`
    );
  }

  // GET /api/vehicle-types/check-name/:name
  static async checkNameAvailability(
    req: Request,
    res: Response
  ): Promise<Response> {
    const { name } = req.params;
    const excludeId = req.query.excludeId as string;

    if (!name || name.trim().length === 0) {
      throw new ValidationError('Name is required');
    }

    const isAvailable = await VehicleTypeService.isNameAvailable(
      name,
      excludeId
    );

    return ApiResponse.success(
      res,
      {
        name: name.trim(),
        available: isAvailable,
        message: isAvailable
          ? 'Vehicle type name is available'
          : 'Vehicle type name is already taken',
      },
      'Name availability checked successfully'
    );
  }
}
