import { Router } from "express";
import {
  sendMessage,
  streamMessage,
} from "../controllers/chat.controller";

const router = Router();

router.post("/", sendMessage);
router.post("/stream", streamMessage);

export default router;
