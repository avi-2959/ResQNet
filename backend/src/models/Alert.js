import mongoose from "mongoose";

const alertSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: true
    },
    affectedArea: {
      type: String,
      required: true
    },
    location: {
      lat: Number,
      lng: Number,
      address: String
    },
    radiusKm: {
      type: Number,
      default: 25
    },
    priority: {
      type: String,
      enum: ["info", "warning", "critical"],
      default: "warning"
    },
    channels: {
      type: [String],
      default: ["app"]
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    active: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

export const Alert = mongoose.model("Alert", alertSchema);
