import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env";
import { pool } from "../config/db";
import type { Role } from "../types";
import AppError from "../utils/AppError";

const auth = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // * check authorization token is exist
      const header = req.headers.authorization;
      if (!header) {
        throw new AppError(401, "Unauthorized request");
      }

      // * accept both "Bearer <token>" and "<token>"
      const token = header.startsWith("Bearer ")
        ? header.slice(7).trim()
        : header.trim();

      // * verify token (throws if invalid or expired)
      let decoded: JwtPayload;
      try {
        decoded = jwt.verify(token, config.jwt_secret) as JwtPayload;
      } catch (error) {
        throw new AppError(401, "Unauthorized request");
      }

      // * check the user exist in DB
      const userQuery = `SELECT * FROM users WHERE id = $1`;
      const value = [decoded.id];

      const user = await pool.query(userQuery, value);

      // * throw error if user not found
      if (user.rowCount === 0) {
        throw new AppError(404, "User not found");
      }

      // * check role
      if (roles.length > 0 && !roles.includes(user.rows[0].role)) {
        throw new AppError(403, "Forbidden");
      }

      req.user = { id: decoded.id, role: decoded.role };

      next();
    } catch (error) {
      next(error);
    }
  };
};

export default auth;
