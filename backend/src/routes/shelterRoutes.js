import express from "express";
import { authorize, protect } from "../middleware/auth.js";
import { Shelter } from "../models/Shelter.js";
import { emitEvent } from "../utils/socket.js";

const router = express.Router();

router.get("/", async (_req, res, next) => {
  try {
    const shelters = await Shelter.find().sort({ createdAt: -1 });
    res.json(shelters);
  } catch (error) {
    next(error);
  }
});

router.post("/", protect, authorize("admin"), async (req, res, next) => {
  try {
    const shelter = await Shelter.create(req.body);
    emitEvent("shelter:updated", shelter);
    res.status(201).json(shelter);
  } catch (error) {
    next(error);
  }
});

router.put("/:id", protect, authorize("admin"), async (req, res, next) => {
  try {
    const shelter = await Shelter.findByIdAndUpdate(req.params.id, req.body, { new: true });
    emitEvent("shelter:updated", shelter);
    res.json(shelter);
  } catch (error) {
    next(error);
  }
});

export default router;

