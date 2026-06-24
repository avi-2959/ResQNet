import mongoose from "mongoose";

const sosRequestSchema = new mongoose.Schema(
  {
    citizen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    assignedVolunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    emergencyType: {
      type: String,
      enum: ["flood", "earthquake", "fire", "cyclone", "medical", "other"],
      required: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    peopleStuck: {
      type: Number,
      default: 1
    },
    injured: {
      type: Boolean,
      default: false
    },
    photoUrl: {
      type: String,
      default: ""
    },
    location: {
      lat: {
        type: Number,
        required: true
      },
      lng: {
        type: Number,
        required: true
      },
      address: String
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium"
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "on_the_way", "reached", "completed", "closed"],
      default: "pending"
    },
    etaMinutes: {
      type: Number,
      default: null
    }
  },
  {
    timestamps: true
  }
);

export const SOSRequest = mongoose.model("SOSRequest", sosRequestSchema);

