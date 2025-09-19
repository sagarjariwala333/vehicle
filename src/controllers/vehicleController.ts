import { Request, Response } from 'express';
import { VehicleService } from '../services/vehicleService';
import { ApiResponse } from '../lib/response';
import { ValidationError } from '../lib/errors';

export class VehicleController {
  // POST /api/vehicles
  static async create(req: Request, res: Response): Promise<Response> {
    const { type_id, model_name, registration_number, is_active } = req.body;

    const vehicle = await VehicleService.create({
      type_id,
      model_name,
      registration_number,
      is_active,
    });

    return ApiResponse.created(res, vehicle, 'Vehicle created successfully');
  }

  // GET /api/vehicles
  static async getAll(req: Request, res: Response): Promise<Response> {
    const page = Number(req.query.page) || 1;
    const limit = Math.min(Number(req.query.limit) || 10, 100); // Max 100 items per page
    const type_id = req.query.type_id as string;
    const is_active =
      req.query.is_active !== undefined
        ? req.query.is_active === 'true'
        : undefined;
    const search = req.query.search as string;
    const sortBy = (req.query.sortBy as string) || 'created_at';
    const sortOrder = (req.query.sortOrder as 'asc' | 'desc') || 'desc';

    // Validate sortBy field
    const allowedSortFields = [
      'model_name',
      'registration_number',
      'is_active',
      'created_at',
      'updated_at',
      'vehicle_type',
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

    const result = await VehicleService.getAll(
      { type_id, is_active, search },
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
      'Vehicles retrieved successfully'
    );
  }

  // GET /api/vehicles/:id
  static async getById(req: Request, res: Response): Promise<Response> {
    const { id } = req.params;

    const vehicle = await VehicleService.getById(id);

    return ApiResponse.success(res, vehicle, 'Vehicle retrieved successfully');
  }

  // PUT /api/vehicles/:id
  static async update(req: Request, res: Response): Promise<Response> {
    const { id } = req.params;
    const updateData = req.body;

    const vehicle = await VehicleService.update(id, updateData);

    return ApiResponse.success(res, vehicle, 'Vehicle updated successfully');
  }

  // DELETE /api/vehicles/:id
  static async delete(req: Request, res: Response): Promise<Response> {
    const { id } = req.params;

    await VehicleService.delete(id);

    return ApiResponse.success(res, { id }, 'Vehicle deleted successfully');
  }

  // GET /api/vehicles/type/:typeId
  static async getByType(req: Request, res: Response): Promise<Response> {
    const { typeId } = req.params;

    const vehicles = await VehicleService.getByType(typeId);

    return ApiResponse.success(
      res,
      vehicles,
      `Found ${vehicles.length} vehicles for the specified type`
    );
  }

  // GET /api/vehicles/:id/availability
  static async checkAvailability(
    req: Request,
    res: Response
  ): Promise<Response> {
    const { id } = req.params;
    const { start_date, end_date } = req.query;

    if (!start_date || !end_date) {
      throw new ValidationError('Both start_date and end_date are required');
    }

    const startDate = new Date(start_date as string);
    const endDate = new Date(end_date as string);

    // Validate dates
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw new ValidationError('Invalid date format');
    }

    if (startDate >= endDate) {
      throw new ValidationError('Start date must be before end date');
    }

    if (startDate < new Date()) {
      throw new ValidationError('Start date cannot be in the past');
    }

    const availability = await VehicleService.checkAvailability(
      id,
      startDate,
      endDate
    );

    return ApiResponse.success(
      res,
      availability,
      'Vehicle availability checked successfully'
    );
  }

  // GET /api/vehicles/stats
  static async getStats(req: Request, res: Response): Promise<Response> {
    const stats = await VehicleService.getStats();

    return ApiResponse.success(
      res,
      stats,
      'Vehicle statistics retrieved successfully'
    );
  }
}
