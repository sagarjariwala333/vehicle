import express from 'express';
import {
  asyncHandler,
  validateCreateUser,
  validateUpdateUser,
  validateUUIDParam,
  validatePagination,
  validateSearchQuery,
  validateEmailParam,
} from '../middleware';
import { UserController } from '../controllers/userController';

const router = express.Router();

// POST /api/users - Create a new user
router.post('/', validateCreateUser, asyncHandler(UserController.create));

// GET /api/users - Get all users with pagination and filters
router.get('/', validatePagination, asyncHandler(UserController.getAll));

// GET /api/users/stats - Get user statistics
router.get('/stats', asyncHandler(UserController.getStats));

// GET /api/users/search/:query - Search users by name or email
router.get(
  '/search/:query',
  validateSearchQuery('query'),
  asyncHandler(UserController.search)
);

// GET /api/users/check-email/:email - Check if email is available
router.get(
  '/check-email/:email',
  validateEmailParam('email'),
  asyncHandler(UserController.checkEmailAvailability)
);

// GET /api/users/:id - Get user by ID
router.get(
  '/:id',
  validateUUIDParam('id'),
  asyncHandler(UserController.getById)
);

// PUT /api/users/:id - Update user
router.put(
  '/:id',
  validateUUIDParam('id'),
  validateUpdateUser,
  asyncHandler(UserController.update)
);

// DELETE /api/users/:id - Delete user
router.delete(
  '/:id',
  validateUUIDParam('id'),
  asyncHandler(UserController.delete)
);

export default router;
