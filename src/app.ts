import express, { type Express } from "express";
import errorMiddleware from "./middleware/error.middleware";
import notFound from "./middleware/notFound.middleware";
import { authRoute } from "./modules/auth/auth.route";
import cors from "cors";
import { eventRoute } from "./modules/event/event.route";
import { bookingRoute } from "./modules/booking/booking.route";

const app: Express = express();

const corsOptions = {
  origin: ["http://localhost:3000"],
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));
app.use(express.json());

app.get("/", (_req, res) => {
  res.status(200).json({ success: true, message: "EventHive API is running" });
});

// TODO: mount routes
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);

app.use(notFound);
app.use(errorMiddleware);

export default app;
