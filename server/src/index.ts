import dotenv from "dotenv";
import path from "path";
import app from "./app.js";
import connectDB from "./config/db.js";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const PORT = Number(process.env.PORT) || 5000;

const startServer = async (): Promise<void> => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log("-----------------------------------");
      console.log("          NEXUS AI SERVER");
      console.log("-----------------------------------");
      console.log(`Server: http://localhost:${PORT}`);
      console.log(`Health: http://localhost:${PORT}/api/health`);
      console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
      console.log("-----------------------------------");
    });
  } catch (error) {
    console.error("Failed to start Nexus AI server:", error);
    process.exit(1);
  }
};

void startServer();
