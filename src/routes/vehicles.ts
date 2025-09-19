import express from 'express';
import {
  asyncHandler,
  validateCreateVehicle,
  validateUpdateVehicle,
  validateUUIDParam,
  validatePagination,
} from '../middleware';
import { VehicleController } from '../controllers/vehicleController';

const router = express.Router();

// POST /api/vehicles - Create a new vehicle
router.post('/', validateCreateVehicle, asyncHandler(VehicleController.create));

// GET /api/vehicles - Get all vehicles with pagination and filters
router.get('/', validatePagination, asyncHandler(VehicleController.getAll));

// GET /api/vehicles/stats - Get vehicle statistics
router.get('/stats', asyncHandler(VehicleController.getStats));

// GET /api/vehicles/type/:typeId - Get vehicles by type
router.get(
  '/type/:typeId',
  validateUUIDParam('typeId'),
  asyncHandler(VehicleController.getByType)
);

// GET /api/vehicles/:id/availability - Check vehicle availability
router.get(
  '/:id/availability',
  validateUUIDParam('id'),
  asyncHandler(VehicleController.checkAvailability)
);

// GET /api/vehicles/:id - Get vehicle by ID
router.get(
  '/:id',
  validateUUIDParam('id'),
  asyncHandler(VehicleController.getById)
);

// PUT /api/vehicles/:id - Update vehicle
router.put(
  '/:id',
  validateUUIDParam('id'),
  validateUpdateVehicle,
  asyncHandler(VehicleController.update)
);

// DELETE /api/vehicles/:id - Delete vehicle
router.delete(
  '/:id',
  validateUUIDParam('id'),
  asyncHandler(VehicleController.delete)
);

export default router;
