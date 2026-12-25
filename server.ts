import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  mapGeminiError,
  runHomeworkCheck,
  runHomeworkTranscribe,
} from "./server/homeworkApi.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  app.post("/api/check", async (req, res) => {
    try {
      const result = await runHomeworkCheck((req.body ?? {}) as Record<string, unknown>);
      res.status(result.status).json(result.body);
    } catch (err) {
      console.error("[POST /api/check]", err);
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/transcribe", async (req, res) => {
    try {
      const result = await runHomeworkTranscribe(
        (req.body ?? {}) as Record<string, unknown>
      );
      res.status(result.status).json(result.body);
    } catch (err) {
      console.error("[POST /api/transcribe]", err);
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Enlight Homework Checker server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
