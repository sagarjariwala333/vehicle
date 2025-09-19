import express from 'express';
import {
  asyncHandler,
  validateCreateVehicleType,
  validateUpdateVehicleType,
  validateUUIDParam,
  validatePagination,
  validateWheelsParam,
  validateNameParam,
} from '../middleware';
import { VehicleTypeController } from '../controllers/vehicleTypeController';

const router = express.Router();

// POST /api/vehicle-types - Create a new vehicle type
router.post(
  '/',
  validateCreateVehicleType,
  asyncHandler(VehicleTypeController.create)
);

// GET /api/vehicle-types - Get all vehicle types with pagination and filters
router.get('/', validatePagination, asyncHandler(VehicleTypeController.getAll));

// GET /api/vehicle-types/wheels/:wheels - Get vehicle types by number of wheels
router.get(
  '/wheels/:wheels',
  validateWheelsParam('wheels'),
  asyncHandler(VehicleTypeController.getByWheels)
);

// GET /api/vehicle-types/check-name/:name - Check if vehicle type name is available
router.get(
  '/check-name/:name',
  validateNameParam('name'),
  asyncHandler(VehicleTypeController.checkNameAvailability)
);

// GET /api/vehicle-types/:id - Get vehicle type by ID
router.get(
  '/:id',
  validateUUIDParam('id'),
  asyncHandler(VehicleTypeController.getById)
);

// PUT /api/vehicle-types/:id - Update vehicle type
router.put(
  '/:id',
  validateUUIDParam('id'),
  validateUpdateVehicleType,
  asyncHandler(VehicleTypeController.update)
);

// DELETE /api/vehicle-types/:id - Delete vehicle type
router.delete(
  '/:id',
  validateUUIDParam('id'),
  asyncHandler(VehicleTypeController.delete)
);

export default router;
