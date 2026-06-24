import express from "express";
import { User } from "../models/User.js";
import { protect } from "../middleware/auth.js";
import { generateToken } from "../utils/jwt.js";

const router = express.Router();

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, phone, password, role, address, location } = req.body;
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      res.status(400);
      throw new Error("Email is already registered.");
    }

    const strongPassword = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!strongPassword.test(password || "")) {
      res.status(400);
      throw new Error("Password must be at least 8 characters and include upper, lower, and a number.");
    }

    const safeRole = ["citizen", "volunteer"].includes(role) ? role : "citizen";

    const user = await User.create({
      name,
      email,
      phone,
      password,
      role: safeRole,
      address,
      location
    });

    res.status(201).json({
      token: generateToken(user),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        address: user.address,
        location: user.location
      }
    });
  } catch (error) {
    next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user || !(await user.comparePassword(password))) {
      res.status(401);
      throw new Error("Invalid email or password.");
    }

    res.json({
      token: generateToken(user),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        address: user.address,
        location: user.location,
        availability: user.availability
      }
    });
  } catch (error) {
    next(error);
  }
});

router.get("/me", protect, async (req, res) => {
  res.json(req.user);
});

export default router;
