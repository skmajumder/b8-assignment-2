import { Router } from "express";
import { authController } from "./auth.controller";

const router: Router = Router();

// * /api/v1/auth
router.post("/signup", authController.signUp);

export const authRoute = router;
