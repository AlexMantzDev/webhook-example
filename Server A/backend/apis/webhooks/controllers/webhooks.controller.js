import { Webhook } from "../models/Webhook.model.js";
import crypto from "crypto";

const randomSecret = () => crypto.randomBytes(32).toString("base64");

export const createWebhook = async (req, res) => {
  const { url, event } = req.body;
  console.log(req.body);
  console.log(req.user);
  try {
    if (!url || !Array.isArray(event) || event.length === 0) {
      return res.status(400).json({ error: "Invalid request body" });
    }
    console.log("registering webhook...");
    const hook = await Webhook.create({
      userId: req.user.id, // Assuming req.user is set after authentication
      url,
      events: [...new Set(event)],
      secret: randomSecret(),
    });
    res.status(201).json({
      id: hook._id,
      url: hook.url,
      events: hook.events,
      secretPreview: "stored",
      createdAt: hook.createdAt,
      updatedAt: hook.updatedAt,
    });
  } catch (error) {
    console.error("Error creating webhook:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
export const getAllWebhooks = async (req, res) => {
  const hooks = await Webhook.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .lean();
  res.json(
    hooks.map((h) => ({
      id: h._id,
      url: h.url,
      events: h.events,
      createdAt: h.createdAt,
    }))
  );
};
export const deleteWebhook = async (req, res) => {
  const result = await Webhook.deleteOne({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (result.deletedCount === 0)
    return res.status(404).json({ error: "not found" });
  res.status(204).send();
};

export const rotateSecret = async (req, res) => {
  const hook = await Webhook.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!hook) return res.status(404).json({ error: "not found" });
  hook.secret = randomSecret();
  await hook.save();
  res.json({ id: hook._id, secretPreview: "rotated" });
};

export const sendTestEvent = async (req, res) => {
  const payload = { hello: "world", ts: Date.now() };
  await enqueueEvent({
    userId: req.user._id,
    eventType: "webhook.test",
    payload,
  });
  res.status(202).json({ status: "enqueued" });
};
