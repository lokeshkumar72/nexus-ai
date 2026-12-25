import { Router } from "express";
import { register, login, refresh, logout } from "../controllers/auth.controller";

const router = Router();

router.post("/register", register);
router.post("/login", login);

export default router;

router.post("/refresh", refresh);
router.post("/logout", logout);

