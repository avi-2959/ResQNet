import express from "express";
import { authorize, protect } from "../middleware/auth.js";
import { Alert } from "../models/Alert.js";
import { emitEvent } from "../utils/socket.js";

const router = express.Router();

router.get("/", async (_req, res, next) => {
  try {
    const alerts = await Alert.find({ active: true }).populate("createdBy", "name role").sort({ createdAt: -1 });
    res.json(alerts);
  } catch (error) {
    next(error);
  }
});

router.get("/admin/all", protect, authorize("admin"), async (_req, res, next) => {
  try {
    const alerts = await Alert.find().populate("createdBy", "name role").sort({ createdAt: -1 });
    res.json(alerts);
  } catch (error) {
    next(error);
  }
});

router.post("/", protect, authorize("admin"), async (req, res, next) => {
  try {
    const alert = await Alert.create({
      ...req.body,
      createdBy: req.user._id
    });

    const populatedAlert = await Alert.findById(alert._id).populate("createdBy", "name role");
    emitEvent("alert:new", populatedAlert);
    res.status(201).json(populatedAlert);
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/close", protect, authorize("admin"), async (req, res, next) => {
  try {
    const alert = await Alert.findByIdAndUpdate(req.params.id, { active: false }, { new: true })
      .populate("createdBy", "name role");

    emitEvent("alert:updated", alert);
    res.json(alert);
  } catch (error) {
    next(error);
  }
});

export default router;
