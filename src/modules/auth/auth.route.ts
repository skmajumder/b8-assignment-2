import { Router } from "express";
import { authController } from "./auth.controller";

const router: Router = Router();

// * /api/v1/auth
router.post("/signup", authController.signUp);
router.post("/login", authController.login);

export const authRoute = router;
