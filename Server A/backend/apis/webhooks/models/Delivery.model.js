import mongoose from "mongoose";

const AttemptSchema = new mongoose.Schema(
  {
    timestamp: Date,
    status: {
      type: String,
      enum: ["success", "failed"],
    },
    code: Number,
    duration: Number,
    error: String,
  },
  { _id: false }
);

const DeliverySchema = new mongoose.Schema(
  {
    webhookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Webhook",
      index: true,
    },
    eventType: {
      type: String,
      index: true,
    },
    payload: mongoose.Schema.Types.Mixed,
    status: {
      type: String,
      enum: ["pending", "success", "failed"],
      default: "pending",
      index: true,
    },
    attempts: {
      type: [AttemptSchema],
      default: [],
    },
    deliveryId: {
      type: String,
      index: true,
    },
    lastAttemptAt: Date,
    nextAttemptAt: Date,
  },
  { timestamps: true }
);

export const Delivery = mongoose.model("Delivery", DeliverySchema);
