import type { NextFunction, Request, Response } from "express";
import AppError from "../utils/AppError";

const notFound = (_req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(404, "Route not found"));
};

export default notFound;
