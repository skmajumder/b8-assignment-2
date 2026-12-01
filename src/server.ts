import app from "./app";
import config from "./config/env";
import { connectDB } from "./config/db";

const main = async () => {
  await connectDB();
  console.log("Database connected successfully.");

  app.listen(config.port, () => {
    console.log(`App listening on port ${config.port}`);
  });
};

main().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
