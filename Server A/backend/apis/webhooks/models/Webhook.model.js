import mongoose from "mongoose";

const WebhookSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    index: true,
    required: true,
  },
  url: {
    type: String,
    required: true,
  },
  events: {
    type: [String],
    default: [],
    index: true,
  },
  secret: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

export const Webhook = mongoose.model("Webhook", WebhookSchema);
