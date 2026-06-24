import express from "express";
import { authorize, protect } from "../middleware/auth.js";
import { Resource } from "../models/Resource.js";
import { emitEvent } from "../utils/socket.js";

const router = express.Router();

router.get("/", protect, authorize("admin"), async (_req, res, next) => {
  try {
    const resources = await Resource.find().sort({ createdAt: -1 });
    res.json(resources);
  } catch (error) {
    next(error);
  }
});

router.get("/shortages", protect, authorize("admin"), async (_req, res, next) => {
  try {
    const resources = await Resource.find();
    const lowResources = resources.filter((resource) => resource.quantity <= resource.threshold);
    res.json(lowResources);
  } catch (error) {
    next(error);
  }
});

router.post("/", protect, authorize("admin"), async (req, res, next) => {
  try {
    const resource = await Resource.create(req.body);
    emitEvent("resource:updated", resource);
    res.status(201).json(resource);
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", protect, authorize("admin"), async (req, res, next) => {
  try {
    const resource = await Resource.findByIdAndUpdate(req.params.id, req.body, { new: true });
    emitEvent("resource:updated", resource);
    res.json(resource);
  } catch (error) {
    next(error);
  }
});

export default router;

