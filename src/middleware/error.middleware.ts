import type { NextFunction, Request, Response } from "express";
import AppError from "../utils/AppError";

const errorMiddleware = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const statusCode = err.statusCode ?? 500;

  // * log only unexpected errors
  if (statusCode === 500) {
    console.error(err.stack);
  }

  res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? "Internal Server Error" : err.message,
    ...(err.errors && { errors: err.errors }),
  });
};

export default errorMiddleware;
