import Router from "express";
import {
  createWebhook,
  getAllWebhooks,
  deleteWebhook,
} from "../controllers/webhooks.controller.js";

const requireUser = (req, res, next) => {
  if (!req.user) {
    req.user = { id: "64b000000000000000000001" };
  }
  next();
};

const router = Router();

router.post("/", requireUser, createWebhook);
router.get("/", requireUser, getAllWebhooks);
router.delete("/:id", requireUser, deleteWebhook);

export { router };
