import type { NextFunction, Request, Response } from "express";
import { eventService } from "./event.service";
import {
  createEventSchema,
  eventIdParamsSchema,
  updateEventSchema,
} from "./event.validation";
import AppError from "../../utils/AppError";

const createEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // * validate request body
    const parsed = createEventSchema.safeParse(req.body);

    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new AppError(400, "Validation Error", errors);
    }

    // * organizer_id comes from the token, never from the request body
    const result = await eventService.createEventIntoDB(
      parsed.data,
      req.user!.id,
    );

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getEventByID = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // * validate route params
    const parsed = eventIdParamsSchema.safeParse(req.params);

    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new AppError(400, "Validation Error", errors);
    }

    const result = await eventService.getEventByIDFromDB(parsed.data.id);

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getAllEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search = req.query.search;

    const result = await eventService.getAllEventFromDB(
      typeof search === "string" ? search.trim() : undefined,
    );

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const updateEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // * validate route params
    const parsedParams = eventIdParamsSchema.safeParse(req.params);

    if (!parsedParams.success) {
      const errors = parsedParams.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new AppError(400, "Validation Error", errors);
    }

    // * validate request body
    const parsedBody = updateEventSchema.safeParse(req.body);

    if (!parsedBody.success) {
      const errors = parsedBody.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new AppError(400, "Validation Error", errors);
    }

    const result = await eventService.updateEventFromDB(
      parsedBody.data,
      parsedParams.data.id,
      req.user!.id,
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = eventIdParamsSchema.safeParse(req.params);
    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new AppError(400, "Validation Error", errors);
    }
    await eventService.deleteEventFromDB(parsed.data.id, req.user!.id);
    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

export const eventController = {
  createEvent,
  getEventByID,
  getAllEvent,
  updateEvent,
  deleteEvent,
};
