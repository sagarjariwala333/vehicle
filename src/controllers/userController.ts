import { Request, Response } from 'express';
import { UserService } from '../services/userService';
import { ApiResponse } from '../lib/response';
import { ValidationError } from '../lib/errors';

export class UserController {
  // POST /api/users
  static async create(req: Request, res: Response): Promise<Response> {
    const { first_name, last_name, email, phone } = req.body;

    const user = await UserService.create({
      first_name,
      last_name,
      email,
      phone,
    });

    return ApiResponse.created(res, user, 'User created successfully');
  }

  // GET /api/users
  static async getAll(req: Request, res: Response): Promise<Response> {
    const page = Number(req.query.page) || 1;
    const limit = Math.min(Number(req.query.limit) || 10, 100); // Max 100 items per page
    const search = req.query.search as string;
    const sortBy = (req.query.sortBy as string) || 'created_at';
    const sortOrder = (req.query.sortOrder as 'asc' | 'desc') || 'desc';

    // Validate sortBy field
    const allowedSortFields = [
      'first_name',
      'last_name',
      'email',
      'created_at',
      'updated_at',
      'bookingCount',
      'fullName',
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

    const result = await UserService.getAll(
      { search },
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
      'Users retrieved successfully'
    );
  }

  // GET /api/users/:id
  static async getById(req: Request, res: Response): Promise<Response> {
    const { id } = req.params;

    const user = await UserService.getById(id);

    return ApiResponse.success(res, user, 'User retrieved successfully');
  }

  // PUT /api/users/:id
  static async update(req: Request, res: Response): Promise<Response> {
    const { id } = req.params;
    const updateData = req.body;

    const user = await UserService.update(id, updateData);

    return ApiResponse.success(res, user, 'User updated successfully');
  }

  // DELETE /api/users/:id
  static async delete(req: Request, res: Response): Promise<Response> {
    const { id } = req.params;

    await UserService.delete(id);

    return ApiResponse.success(res, { id }, 'User deleted successfully');
  }

  // GET /api/users/search/:query
  static async search(req: Request, res: Response): Promise<Response> {
    const { query } = req.params;
    const limit = Math.min(Number(req.query.limit) || 10, 50); // Max 50 results

    if (!query || query.trim().length === 0) {
      throw new ValidationError('Search query is required');
    }

    const users = await UserService.search(query, limit);

    return ApiResponse.success(
      res,
      users,
      `Found ${users.length} users matching "${query}"`
    );
  }

  // GET /api/users/check-email/:email
  static async checkEmailAvailability(
    req: Request,
    res: Response
  ): Promise<Response> {
    const { email } = req.params;
    const excludeId = req.query.excludeId as string;

    if (!email || email.trim().length === 0) {
      throw new ValidationError('Email is required');
    }

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new ValidationError('Invalid email format');
    }

    const isAvailable = await UserService.isEmailAvailable(email, excludeId);

    return ApiResponse.success(
      res,
      {
        email: email.trim(),
        available: isAvailable,
        message: isAvailable ? 'Email is available' : 'Email is already taken',
      },
      'Email availability checked successfully'
    );
  }

  // GET /api/users/stats
  static async getStats(req: Request, res: Response): Promise<Response> {
    const stats = await UserService.getStats();

    return ApiResponse.success(
      res,
      stats,
      'User statistics retrieved successfully'
    );
  }
}
