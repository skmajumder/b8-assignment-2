import type { NextFunction, Request, Response } from "express";
import { authService } from "./auth.service";
import { signUpSchema } from "./auth.validation";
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

export const authController = {
  signUp,
};
