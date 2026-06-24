import mongoose from "mongoose";

const resourceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },
    category: {
      type: String,
      default: "general"
    },
    quantity: {
      type: Number,
      default: 0
    },
    threshold: {
      type: Number,
      default: 10
    },
    zone: {
      type: String,
      default: "Central"
    },
    location: {
      type: String,
      default: ""
    },
    unit: {
      type: String,
      default: "units"
    }
  },
  {
    timestamps: true
  }
);

export const Resource = mongoose.model("Resource", resourceSchema);
