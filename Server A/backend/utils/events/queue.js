import { Queue } from "bullmq";
import { v4 as uuid } from "uuid";
import { Webhook } from "../../apis/webhooks/models/Webhook.model.js";
import { Delivery } from "../../apis/webhooks/models/Delivery.model.js";
import IORedis from "ioredis";
import dotenv from "dotenv";
dotenv.config();

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

const connection = new IORedis(REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

const webhookQueue = new Queue("webhook-deliveries", { connection });

export const enqueueDelivery = async ({ userId, eventType, payload }) => {
  const targets = await Webhook.find({ userId, events: eventType }).lean();
  const jobs = [];
  for (const hook of targets) {
    const deliveryId = uuid();
    const delivery = await Delivery.create({
      webhookId: hook._id,
      eventType,
      payload,
      deliveryId,
      status: "pending",
    });
    jobs.push(
      webhookQueue.add(
        "deliver",
        { deliveryId: delivery.deliveryId },
        { attempts: 5, backoff: { type: "exponential", delay: 2000 } },
        { removeOnComplete: true, removeOnFail: false }
      )
    );
  }
  return Promise.all(jobs);
};
