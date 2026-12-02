import app from "./app";
import { initDB } from "./config/db";
import config from "./config/env";

const port = config.port;

const main = async () => {
  await initDB();

  app.listen(port, () => {
    console.log(`App listening on port ${port}`);
  });
};

main().catch((error) => {
  console.error("Error connecting to the database:", error);
  process.exit(1);
});
