import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import authRoutes from "./routes/authRoutes.js";
import alertRoutes from "./routes/alertRoutes.js";
import dangerZoneRoutes from "./routes/dangerZoneRoutes.js";
import resourceRoutes from "./routes/resourceRoutes.js";
import shelterRoutes from "./routes/shelterRoutes.js";
import sosRoutes from "./routes/sosRoutes.js";
import statsRoutes from "./routes/statsRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

dotenv.config();

export const createApp = () => {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_URL?.split(",") ?? "*"
    })
  );
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true }));

  app.get("/api/health", (_req, res) => {
    res.json({ message: "Disaster Response API is running." });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/sos", sosRoutes);
  app.use("/api/shelters", shelterRoutes);
  app.use("/api/danger-zones", dangerZoneRoutes);
  app.use("/api/resources", resourceRoutes);
  app.use("/api/alerts", alertRoutes);
  app.use("/api/stats", statsRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};

