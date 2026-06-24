import mongoose from "mongoose";

const dangerZoneSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["flood", "earthquake", "fire", "cyclone", "landslide", "other"],
      required: true
    },
    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      required: true
    },
    radiusKm: {
      type: Number,
      required: true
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
      label: String
    },
    description: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

export const DangerZone = mongoose.model("DangerZone", dangerZoneSchema);

