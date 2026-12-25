import { Router } from "express";
import {
  getConversationData,
  syncConversationData,
} from "../controllers/conversation.controller";

const router = Router();

router.get("/", getConversationData);
router.put("/", syncConversationData);

export default router;
