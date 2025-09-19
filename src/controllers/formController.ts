import { Request, Response } from 'express';
import { VehicleTypeService } from '../services/vehicleTypeService';
import { VehicleService } from '../services/vehicleService';
import { BookingService } from '../services/bookingService';
import { UserService } from '../services/userService';
import { ApiResponse } from '../lib/response';
import { ValidationError } from '../lib/errors';

export class FormController {
  // GET /api/form/wheels - Get available wheel options
  static async getWheelOptions(req: Request, res: Response): Promise<Response> {
    // Return the available wheel options (2 and 4)
    const wheelOptions = [
      { value: 2, label: '2 Wheeler', description: 'Motorcycles, Scooters' },
      { value: 4, label: '4 Wheeler', description: 'Cars, SUVs, Sedans' },
    ];

    return ApiResponse.success(
      res,
      wheelOptions,
      'Wheel options retrieved successfully'
    );
  }

  // GET /api/form/vehicle-types/:wheels - Get vehicle types by wheels
  static async getVehicleTypesByWheels(
    req: Request,
    res: Response
  ): Promise<Response> {
    const wheels = Number(req.params.wheels);

    if (![2, 4].includes(wheels)) {
      throw new ValidationError('Wheels must be either 2 or 4');
    }

    const vehicleTypes = await VehicleTypeService.getByWheels(wheels);

    return ApiResponse.success(
      res,
      vehicleTypes,
      `Vehicle types for ${wheels} wheels retrieved successfully`
    );
  }

  // GET /api/form/vehicles/:typeId - Get available vehicles by type
  static async getVehiclesByType(
    req: Request,
    res: Response
  ): Promise<Response> {
    const { typeId } = req.params;

    const vehicles = await VehicleService.getByType(typeId);

    return ApiResponse.success(
      res,
      vehicles,
      `Available vehicles for the selected type retrieved successfully`
    );
  }

  // POST /api/form/check-availability - Check vehicle availability for dates
  static async checkAvailability(
    req: Request,
    res: Response
  ): Promise<Response> {
    const { vehicle_id, start_date, end_date } = req.body;

    if (!vehicle_id || !start_date || !end_date) {
      throw new ValidationError(
        'Vehicle ID, start date, and end date are required'
      );
    }

    const startDate = new Date(start_date);
    const endDate = new Date(end_date);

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
      vehicle_id,
      startDate,
      endDate
    );

    return ApiResponse.success(
      res,
      availability,
      'Vehicle availability checked successfully'
    );
  }

  // POST /api/form/submit - Complete form submission (create user + booking)
  static async submitForm(req: Request, res: Response): Promise<Response> {
    const {
      first_name,
      last_name,
      email,
      phone,
      vehicle_id,
      start_date,
      end_date,
    } = req.body;

    // Validate required fields
    if (!first_name || !last_name || !vehicle_id || !start_date || !end_date) {
      throw new ValidationError('All required fields must be provided');
    }

    try {
      // Step 1: Create or find user
      let user;
      if (email) {
        // Check if user with email already exists
        const existingUsers = await UserService.search(email, 1);
        if (existingUsers.length > 0) {
          user = existingUsers[0];
        }
      }

      if (!user) {
        // Create new user
        user = await UserService.create({
          first_name,
          last_name,
          email,
          phone,
        });
      }

      // Step 2: Create booking
      const booking = await BookingService.create({
        user_id: user.id,
        vehicle_id,
        start_date: new Date(start_date),
        end_date: new Date(end_date),
        status: 'CONFIRMED',
      });

      return ApiResponse.created(
        res,
        {
          user,
          booking,
          message:
            'Booking created successfully! You will receive a confirmation shortly.',
        },
        'Form submitted successfully'
      );
    } catch (error) {
      // If it's a conflict error (overlapping booking), provide helpful message
      if (error instanceof Error && error.message.includes('already booked')) {
        throw new ValidationError(
          'Sorry, this vehicle is not available for the selected dates. Please choose different dates or another vehicle.'
        );
      }
      throw error;
    }
  }

  // GET /api/form/summary/:bookingId - Get booking summary
  static async getBookingSummary(
    req: Request,
    res: Response
  ): Promise<Response> {
    const { bookingId } = req.params;

    const booking = await BookingService.getById(bookingId);

    // Calculate booking duration and total (if you have pricing)
    const startDate = new Date(booking.start_date);
    const endDate = new Date(booking.end_date);
    const durationDays = Math.ceil(
      (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    const summary = {
      booking,
      duration: {
        days: durationDays,
        startDate: startDate.toDateString(),
        endDate: endDate.toDateString(),
      },
      vehicle: {
        model: booking.vehicle.model_name,
        type: booking.vehicle.vehicle_type.name,
        registration: booking.vehicle.registration_number,
      },
      user: {
        name: `${booking.user.first_name} ${booking.user.last_name}`,
        email: booking.user.email,
        phone: booking.user.phone,
      },
    };

    return ApiResponse.success(
      res,
      summary,
      'Booking summary retrieved successfully'
    );
  }
}
