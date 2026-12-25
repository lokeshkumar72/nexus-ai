import { Router } from "express";
import {
  sendMessage,
  streamMessage,
} from "../controllers/chat.controller";
import { protect } from "../middleware/auth.middleware";

const router = Router();

router.use(protect);

router.post("/", sendMessage);
router.post("/stream", streamMessage);

export default router;
