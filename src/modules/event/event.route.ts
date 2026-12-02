import { Router } from "express";
import { eventController } from "./event.controller";
import auth from "../../middleware/auth.middleware";
import { USER_ROLE } from "../../types";

const router: Router = Router();

// * /api/v1/events
router.post("/", auth(USER_ROLE.organizer), eventController.createEvent);

// * public
router.get("/", eventController.getAllEvent);
router.get("/:id", eventController.getEventByID);

// * only the organizer who created the event
router.patch("/:id", auth(USER_ROLE.organizer), eventController.updateEvent);
router.delete("/:id", auth(USER_ROLE.organizer), eventController.deleteEvent);

export const eventRoute = router;
