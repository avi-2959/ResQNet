import express from "express";
import { authorize, protect } from "../middleware/auth.js";
import { User } from "../models/User.js";
import { emitEvent } from "../utils/socket.js";

const router = express.Router();

router.get("/", protect, async (req, res, next) => {
  try {
    const query = User.find().select("-password").populate("currentTask");
    const users = await query;

    if (req.user.role === "admin") {
      return res.json(users);
    }

    const publicUsers = users.map((user) => ({
      _id: user._id,
      name: user.name,
      role: user.role,
      availability: user.availability,
      location: user.location,
      currentTask: user.currentTask
    }));

    res.json(publicUsers);
  } catch (error) {
    next(error);
  }
});

router.patch("/me", protect, async (req, res, next) => {
  try {
    const allowedFields = ["name", "phone", "address", "location", "availability"];
    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([key]) => allowedFields.includes(key))
    );

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true
    }).select("-password");

    if (updates.location) {
      emitEvent("user:location", {
        userId: user._id,
        role: user.role,
        name: user.name,
        availability: user.availability,
        location: user.location
      });
    }

    if (req.user.role === "volunteer" && typeof updates.availability === "boolean") {
      emitEvent("volunteer:availability", {
        userId: user._id,
        availability: user.availability
      });
    }

    res.json(user);
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/role", protect, authorize("admin"), async (req, res, next) => {
  try {
    const { role } = req.body;

    if (!["citizen", "volunteer", "admin"].includes(role)) {
      res.status(400);
      throw new Error("Invalid role.");
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select("-password");

    if (!updatedUser) {
      res.status(404);
      throw new Error("User not found.");
    }

    emitEvent("user:role-updated", {
      userId: updatedUser._id,
      role: updatedUser.role
    });

    res.json(updatedUser);
  } catch (error) {
    next(error);
  }
});

export default router;
