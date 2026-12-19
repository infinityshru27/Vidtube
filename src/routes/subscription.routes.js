import { Router } from "express";
import {
  getSubscriptionFeed,
  getSubscriptionStatus,
  getSubscriptions,
  subscribeToChannel,
  unsubscribeFromChannel,
} from "../controllers/subscription.controllers.js";
import { verifyJWT } from "../middlewares/auth.middlewares.js";

const router = Router();

router.use(verifyJWT);
router.get("/", getSubscriptions);
router.get("/feed", getSubscriptionFeed);
router.get("/:channelId/status", getSubscriptionStatus);
router.post("/:channelId", subscribeToChannel);
router.delete("/:channelId", unsubscribeFromChannel);

export default router;
