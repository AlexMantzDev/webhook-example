import express from "express";
import dotenv from "dotenv";
import { router as webhookRoutes } from "./webhooks/routes/webhook.routes.js";
dotenv.config();

const PORT = process.env.PORT || 3000;
const app = express();
app.use(express.json());

app.post("/webhook", webhookRoutes);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
