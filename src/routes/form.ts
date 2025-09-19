import express from 'express';
import {
  asyncHandler,
  validateUUIDParam,
  validateFormSubmission,
  validateAvailabilityCheck,
  validateWheelsParam,
} from '../middleware';
import { FormController } from '../controllers/formController';

const router = express.Router();

// GET /api/form/wheels - Get available wheel options
router.get('/wheels', asyncHandler(FormController.getWheelOptions));

// GET /api/form/vehicle-types/:wheels - Get vehicle types by wheels
router.get(
  '/vehicle-types/:wheels',
  validateWheelsParam('wheels'),
  asyncHandler(FormController.getVehicleTypesByWheels)
);

// GET /api/form/vehicles/:typeId - Get available vehicles by type
router.get(
  '/vehicles/:typeId',
  validateUUIDParam('typeId'),
  asyncHandler(FormController.getVehiclesByType)
);

// POST /api/form/check-availability - Check vehicle availability for dates
router.post(
  '/check-availability',
  validateAvailabilityCheck,
  asyncHandler(FormController.checkAvailability)
);

// POST /api/form/submit - Complete form submission
router.post(
  '/submit',
  validateFormSubmission,
  asyncHandler(FormController.submitForm)
);

// GET /api/form/summary/:bookingId - Get booking summary
router.get(
  '/summary/:bookingId',
  validateUUIDParam('bookingId'),
  asyncHandler(FormController.getBookingSummary)
);

export default router;
