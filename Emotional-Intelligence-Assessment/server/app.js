import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// 1. Load Environment Variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();

// 2. CRITICAL: Global Middlewares (MUST come before routes)
app.use(cors());
app.use(express.json()); // This fixes the 'undefined' req.body
app.use(express.urlencoded({ extended: true }));

// 3. Import Routes
import authRoutes from "./routes/auth.js";
import quizRoutes from "./routes/quiz.js";
import aiReportRoutes from "./routes/aiReportRoutes.js";

// 4. Use Routes
app.use("/api/auth", authRoutes);
app.use("/api/quiz", quizRoutes);
app.use("/api/ai", aiReportRoutes);

// 6. Default Route (Health Check)
app.get("/", (req, res) => res.send("Server is running!"));

// Start only after MongoDB is ready so API requests never silently run without persistence.
const PORT = process.env.PORT || 5000;
const start = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/nuvio", {
      serverSelectionTimeoutMS: 5000,
    });
    console.log("✅ MongoDB Connected");
    app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
  } catch (error) {
    console.error("❌ MongoDB connection failed. Check that MongoDB is running and MONGO_URI is correct.");
    console.error(error.message);
    process.exit(1);
  }
};

start();
