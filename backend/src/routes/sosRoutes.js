import express from "express";
import multer from "multer";
import { authorize, protect } from "../middleware/auth.js";
import { SOSRequest } from "../models/SOSRequest.js";
import { User } from "../models/User.js";
import { calculatePriority } from "../utils/priority.js";
import { emitEvent, emitToUser } from "../utils/socket.js";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get("/", protect, async (req, res, next) => {
  try {
    let query = {};

    if (req.user.role === "citizen") {
      query = { citizen: req.user._id };
    }

    if (req.user.role === "volunteer") {
      query = {
        $or: [{ status: "pending" }, { assignedVolunteer: req.user._id }]
      };
    }

    const requests = await SOSRequest.find(query)
      .populate("citizen", "name phone location")
      .populate("assignedVolunteer", "name phone")
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (error) {
    next(error);
  }
});

router.post("/", protect, authorize("citizen"), upload.single("photo"), async (req, res, next) => {
  try {
    const { emergencyType, message, peopleStuck, injured, lat, lng, address } = req.body;
    const photoUrl = req.file ? `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}` : "";

    const request = await SOSRequest.create({
      citizen: req.user._id,
      emergencyType,
      message,
      peopleStuck: Number(peopleStuck || 1),
      injured: injured === "true" || injured === true,
      photoUrl,
      location: {
        lat: Number(lat),
        lng: Number(lng),
        address
      },
      priority: calculatePriority({
        emergencyType,
        injured: injured === "true" || injured === true,
        peopleStuck: Number(peopleStuck || 1)
      })
    });

    const populatedRequest = await SOSRequest.findById(request._id)
      .populate("citizen", "name phone location")
      .populate("assignedVolunteer", "name phone");

    emitEvent("sos:new", populatedRequest);
    res.status(201).json(populatedRequest);
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/assign", protect, authorize("admin", "volunteer"), async (req, res, next) => {
  try {
    const sos = await SOSRequest.findById(req.params.id);

    if (!sos) {
      res.status(404);
      throw new Error("SOS request not found.");
    }

    if (sos.status !== "pending" || sos.assignedVolunteer) {
      res.status(409);
      throw new Error("This SOS request has already been assigned.");
    }

    const volunteerId = req.user.role === "volunteer" ? req.user._id : req.body.volunteerId;
    sos.assignedVolunteer = volunteerId;
    sos.status = "accepted";
    sos.etaMinutes = Number(req.body.etaMinutes || 10);
    await sos.save();

    await User.findByIdAndUpdate(volunteerId, { currentTask: sos._id, availability: false });

    const updated = await SOSRequest.findById(sos._id)
      .populate("citizen", "name phone location")
      .populate("assignedVolunteer", "name phone");

    emitEvent("sos:updated", updated);
    emitToUser(updated.citizen._id.toString(), "sos:status", updated);
    res.json(updated);
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/status", protect, authorize("admin", "volunteer"), async (req, res, next) => {
  try {
    const sos = await SOSRequest.findById(req.params.id)
      .populate("citizen", "name phone")
      .populate("assignedVolunteer", "name phone");

    if (!sos) {
      res.status(404);
      throw new Error("SOS request not found.");
    }

    if (req.user.role === "volunteer" && sos.assignedVolunteer?._id.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error("You can only update your assigned task.");
    }

    sos.status = req.body.status;
    sos.etaMinutes = req.body.etaMinutes ?? sos.etaMinutes;
    await sos.save();

    if (req.body.status === "completed" && sos.assignedVolunteer?._id) {
      await User.findByIdAndUpdate(sos.assignedVolunteer._id, {
        currentTask: null,
        availability: true
      });
    }

    emitEvent("sos:updated", sos);
    emitToUser(sos.citizen._id.toString(), "sos:status", sos);
    res.json(sos);
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/admin", protect, authorize("admin"), async (req, res, next) => {
  try {
    const existingSOS = await SOSRequest.findById(req.params.id);

    if (!existingSOS) {
      res.status(404);
      throw new Error("SOS request not found.");
    }

    const updates = {};
    const allowedFields = ["priority", "status", "assignedVolunteer", "etaMinutes"];

    for (const [key, value] of Object.entries(req.body)) {
      if (allowedFields.includes(key)) {
        updates[key] = value;
      }
    }

    const previousVolunteerId = existingSOS.assignedVolunteer?.toString();
    const nextVolunteerId = updates.assignedVolunteer?.toString();

    if (nextVolunteerId && !updates.status) {
      updates.status = "accepted";
    }

    const sos = await SOSRequest.findByIdAndUpdate(req.params.id, updates, {
      new: true
    })
      .populate("citizen", "name phone location")
      .populate("assignedVolunteer", "name phone");

    if (previousVolunteerId && previousVolunteerId !== nextVolunteerId) {
      await User.findByIdAndUpdate(previousVolunteerId, {
        currentTask: null,
        availability: true
      });
    }

    if (nextVolunteerId) {
      await User.findByIdAndUpdate(nextVolunteerId, {
        currentTask: sos._id,
        availability: false
      });
    }

    if (["completed", "closed"].includes(sos.status) && sos.assignedVolunteer?._id) {
      await User.findByIdAndUpdate(sos.assignedVolunteer._id, {
        currentTask: null,
        availability: true
      });
    }

    emitEvent("sos:updated", sos);
    emitToUser(sos.citizen._id.toString(), "sos:status", sos);
    res.json(sos);
  } catch (error) {
    next(error);
  }
});

export default router;
