import type { NextFunction, Request, Response } from "express";
import { bookingService } from "./booking.service";
import {
  bookingIdParamsSchema,
  createBookingSchema,
} from "./booking.validation";
import AppError from "../../utils/AppError";

const createBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // * validate request body
    const parsed = createBookingSchema.safeParse(req.body);

    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new AppError(400, "Validation Error", errors);
    }

    // * attendee_id comes from the token, never from the request body
    const result = await bookingService.createBookingIntoDB(
      parsed.data,
      req.user!.id,
    );

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getUserBookings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // * only the bookings of the logged in user
    const result = await bookingService.getUserBookingsFromDB(req.user!.id);

    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const cancelBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // * validate route params
    const parsed = bookingIdParamsSchema.safeParse(req.params);

    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new AppError(400, "Validation Error", errors);
    }

    const result = await bookingService.cancelBookingFromDB(
      parsed.data.id,
      req.user!.id,
    );

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
