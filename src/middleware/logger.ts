import fs from "fs";
import type { NextFunction, Request, Response } from "express";

const logger = (req: Request, res: Response, next: NextFunction) => {
  const log = `\nMethod: ${req.method} | URL: ${req.url} | Time: ${Date.now()}\n`;

  fs.appendFile("src/log/log.txt", log, (err) => {
    if (err) console.error("Failed to write log:", err);
  });
  next();
};

export default logger;
