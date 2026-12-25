import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const unwrapDefault = (module: any): any => {
  let value = module;

  while (
    value &&
    typeof value === "object" &&
    "default" in value
  ) {
    value = value.default;
  }

  return value;
};

const startServer = async (): Promise<void> => {
  try {
    const [appModule, dbModule] = await Promise.all([
      import("./app.js"),
      import("./config/db.js"),
    ]);

    const app = unwrapDefault(appModule);
    const connectDB = unwrapDefault(dbModule);

    const PORT = Number(process.env.PORT) || 5000;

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
