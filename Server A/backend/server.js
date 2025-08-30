import express from "express";
import dotenv from "dotenv";
import { connectDB } from "./database/connect.js";
import { router as webhookRoutes } from "./apis/webhooks/routes/webhooks.routes.js";
import { enqueueDelivery } from "./utils/events/queue.js";
import "./utils/worker/worker.js";
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

connectDB();

app.use(express.json());

app.use("/api/v1/webhooks", webhookRoutes);

// Example endpoint to create a user and trigger a webhook event
app.post("/api/v1/users", async (req, res) => {
  const user = { id: "user_123", name: "Test User", email: "req.body.email" };
  await enqueueDelivery({
    userId: "64b000000000000000000001",
    eventType: "user.created",
    payload: user,
  });
  res.status(201).json(user);
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
