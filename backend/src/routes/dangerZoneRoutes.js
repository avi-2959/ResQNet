import express from "express";
import { authorize, protect } from "../middleware/auth.js";
import { DangerZone } from "../models/DangerZone.js";
import { emitEvent } from "../utils/socket.js";

const router = express.Router();

router.get("/", async (_req, res, next) => {
  try {
    const zones = await DangerZone.find().sort({ createdAt: -1 });
    res.json(zones);
  } catch (error) {
    next(error);
  }
});

router.post("/", protect, authorize("admin"), async (req, res, next) => {
  try {
    const zone = await DangerZone.create(req.body);
    emitEvent("zone:updated", zone);
    res.status(201).json(zone);
  } catch (error) {
    next(error);
  }
});

router.put("/:id", protect, authorize("admin"), async (req, res, next) => {
  try {
    const zone = await DangerZone.findByIdAndUpdate(req.params.id, req.body, { new: true });
    emitEvent("zone:updated", zone);
    res.json(zone);
  } catch (error) {
    next(error);
  }
});

export default router;

