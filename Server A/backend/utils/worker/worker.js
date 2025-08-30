import { Worker } from "bullmq";
import { Delivery } from "../../apis/webhooks/models/Delivery.model.js";
import { Webhook } from "../../apis/webhooks/models/Webhook.model.js";
import axios from "axios";
import crypto from "crypto";
import IORedis from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

const connectToRedis = () => {
  try {
    console.log("Connecting to Redis...");
    const connection = new IORedis(REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });
    return connection;
  } catch (error) {
    console.error("Error connecting to Redis:", error);
  }
};

const connection = connectToRedis();

const sign = ({ secret, timestamp, deliveryId, body }) => {
  const data = `${timestamp}.${deliveryId}.${body}`;
  const hex = crypto
    .createHmac("sha256", Buffer.from(secret, "base64"))
    .update(data)
    .digest("hex");
  return `sha256=${hex}`;
};

export const worker = new Worker(
  "webhook-deliveries",
  async (job) => {
    const { deliveryId } = job.data;
    const delivery = await Delivery.findOne({ deliveryId }).lean();
    if (!delivery) return;

    const hook = await Webhook.findById(delivery.webhookId).lean();
    if (!hook) return;

    const timestamp = Date.now().toString();
    const body = JSON.stringify({
      event: delivery.eventType,
      data: delivery.payload,
      createdAt: new Date().toISOString(),
    });
    const headers = {
      "Content-Type": "application/json",
      "User-Agent": "Webhook-Server-A/1.0",
      "X-Webhook-Id": String(hook._id),
      "X-Webhook-Event": delivery.eventType,
      "X-Webhook-Timestamp": timestamp,
      "X-Webhook-Delivery": delivery.deliveryId,
      "X-Webhook-Signature": sign({
        secret: hook.secret,
        timestamp,
        deliveryId: delivery.deliveryId,
        body,
      }),
    };
    const started = Date.now();

    try {
      const resp = await axios.post(hook.url, body, {
        headers,
        timeout: 8000,
        maxRedirects: 0,
        validateStatus: () => true,
      });

      const ms = Date.now() - started;
      const success = resp.status >= 200 && resp.status < 300;

      await Delivery.updateOne(
        { _id: delivery._id },
        {
          $set: {
            status: success ? "success" : "pending",
            lastAttemptAt: new Date(),
            nextAttemptAt: success
              ? null
              : new Date(Date.now() + 2 ** job.attemptsMade * 2000),
          },
          $push: {
            attempts: {
              timestamp: new Date(),
              status: success ? "success" : "failed",
              code: resp.status,
              duration: ms,
              error: success ? null : `HTTP ${resp.status}`,
            },
          },
        }
      );

      if (!success) throw new Error(`HTTP ${resp.status}`);
    } catch (error) {
      const ms = Date.now() - started;
      await Delivery.updateOne(
        { _id: delivery._id },
        {
          $set: {
            status: "pending",
            lastAttemptAt: new Date(),
            nextAttemptAt: new Date(Date.now() + 2 ** job.attemptsMade * 2000),
          },
          $push: {
            attempts: {
              timestamp: new Date(),
              status: "failed",
              code: 0,
              duration: ms,
              error: error.message,
            },
          },
        }
      );
      throw error;
    }
  },
  { connection }
);
