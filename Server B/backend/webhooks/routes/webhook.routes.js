import express from "express";
import { userCreated } from "../controllers/webhook.controllers.js";
const router = express.Router();

router.post("/webhook", userCreated);

export { router };
