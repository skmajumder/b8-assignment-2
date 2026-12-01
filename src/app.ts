import express, { type Express } from "express";
import errorMiddleware from "./middleware/error.middleware";
import notFound from "./middleware/notFound.middleware";

const app: Express = express();

app.use(express.json());

app.get("/", (_req, res) => {
  res.status(200).json({ success: true, message: "EventHive API is running" });
});

// TODO: mount routes
// app.use("/api/v1/auth", authRoute);
// app.use("/api/v1/events", eventRoute);
// app.use("/api/v1/bookings", bookingRoute);

app.use(notFound);
app.use(errorMiddleware);

export default app;
