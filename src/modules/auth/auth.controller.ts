import type { NextFunction, Request, Response } from "express";
import { authService } from "./auth.service";
import { loginSchema, signUpSchema } from "./auth.validation";
import AppError from "../../utils/AppError";

const signUp = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // * validate request body
    const parsed = signUpSchema.safeParse(req.body);

    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new AppError(400, "Validation Error", errors);
    }

    const result = await authService.createUserIntoDB(parsed.data);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // * validate request body
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new AppError(400, "Validation Error", errors);
    }

    const result = await authService.loginUserIntoDB(parsed.data);

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const authController = {
  signUp,
  login,
};
