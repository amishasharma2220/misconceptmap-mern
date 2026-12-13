import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import learningRoutes from "./routes/learningRoutes.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

// The app is built here without connecting to the database or listening,
// so tests can import it and use their own in-memory database.
const app = express();

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim());

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRoutes);
app.use("/api", learningRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
