import express from "express";
import cors from "cors";
import healthRoutes from "./routes/health.routes";
import chatRoutes from "./routes/chat.routes";
import conversationRoutes from "./routes/conversation.routes";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to Nexus AI API",
    version: "1.0.0",
  });
});

app.use("/api/health", healthRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/conversations", conversationRoutes);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

export default app;

