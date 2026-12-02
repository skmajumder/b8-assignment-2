import { Router } from "express";
import { bookingController } from "./booking.controller";
import auth from "../../middleware/auth.middleware";

const router: Router = Router();

// * /api/v1/bookings (any authenticated user)
router.post("/", auth(), bookingController.createBooking);

export const bookingRoute = router;
