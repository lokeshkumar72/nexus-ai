import { Router } from "express";
import {
  getConversationData,
  syncConversationData,
} from "../controllers/conversation.controller";
import { protect } from "../middleware/auth.middleware";

const router = Router();

router.use(protect);

router.get("/", getConversationData);
router.put("/", syncConversationData);

export default router;
