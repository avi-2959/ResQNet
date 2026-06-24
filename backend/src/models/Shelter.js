import mongoose from "mongoose";

const shelterSchema = new mongoose.Schema(
  {
    name: {
      type: String,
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
      address: String
    },
    bedsTotal: {
      type: Number,
      default: 0
    },
    bedsAvailable: {
      type: Number,
      default: 0
    },
    foodAvailable: {
      type: Boolean,
      default: true
    },
    medicalSupport: {
      type: Boolean,
      default: false
    },
    phone: {
      type: String,
      default: ""
    },
    status: {
      type: String,
      enum: ["open", "full", "closed"],
      default: "open"
    }
  },
  {
    timestamps: true
  }
);

export const Shelter = mongoose.model("Shelter", shelterSchema);

