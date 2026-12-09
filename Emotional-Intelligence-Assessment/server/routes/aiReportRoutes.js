import express from "express";
import axios from "axios";
import dotenv from "dotenv";
import { createHash } from "node:crypto";
import verifyToken from "../middleware/authMiddleware.js";
import User from "../models/User.js";
import QuizResult from "../models/QuizResult.js";

dotenv.config();
const router = express.Router();

router.post("/generateReport", verifyToken, async (req, res) => {
  const userId = String(req.user?.id || req.user?.user_id || "");
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: "Add GEMINI_API_KEY to server/.env to enable AI reports." });
    }
    if (!userId) return res.status(401).json({ error: "Your login session is invalid. Please sign in again." });
    if (req.body.userId && String(req.body.userId) !== userId) {
      return res.status(403).json({ error: "You can only view your own report." });
    }
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    const levelDetails = await QuizResult.find({ userId }).sort({ level: 1 });
    if (levelDetails.length !== 5 || levelDetails.some((result, index) => result.level !== index + 1)) {
      return res.status(409).json({ error: "Complete all five levels before generating your report." });
    }
    const totalScore = levelDetails.reduce((sum, result) => sum + result.score, 0);
    const reportHash = createHash("sha256").update("eq-report-v3:").update(JSON.stringify(levelDetails.map(({ level, score, total, questions }) => ({ level, score, total, questions })))).digest("hex");
    if (user.lastReport && user.lastReportHash === reportHash) {
      return res.json({ report: user.lastReport, levelDetails });
    }

    const prompt = `
You are a fun and friendly Emotional Intelligence (EI) coach.
Write a useful, personalized report for the participant. Do not greet the reader.
They scored ${totalScore} points overall.

Here are their level details:
${JSON.stringify(levelDetails, null, 2)}

Please:
- Highlight strong areas.
- Point out areas to improve.
- Suggest fun, practical activities (games, journaling, roleplay, challenges).
- Write 100 to 180 words in complete sentences, with a short summary, strengths, growth areas, and three practical tips.
- Keep it encouraging and engaging. Do not diagnose or make medical claims.
- End with a motivational quote about emotional growth.
`;

    let response;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        response = await axios.post(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`,
          { contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 512, temperature: 0.4 } },
          { headers: { "Content-Type": "application/json" }, timeout: 30000 }
        );
        break;
      } catch (error) {
        const transient = [429, 500, 502, 503, 504].includes(error.response?.status) || error.code === "ECONNABORTED";
        if (!transient || attempt === 2) throw error;
        await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
      }
    }

    const report = response.data?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("\n").trim();
    const wordCount = report?.split(/\s+/).filter(Boolean).length || 0;
    if (wordCount < 80) throw new Error("Gemini returned an incomplete report");

    // Save to DB
    user.lastReport = report;
    user.lastScore = totalScore;
    user.levelDetails = levelDetails;
    user.lastReportHash = reportHash;
    await user.save();

    res.json({ report, levelDetails });
  } catch (error) {
    console.error("AI Report Error:", error.response?.data || error.message);
    const status = error.response?.status;
    if ([429, 500, 502, 503, 504].includes(status) || error.code === "ECONNABORTED") {
      return res.status(503).json({ error: "Gemini is temporarily busy. Your quiz results are saved; please try again shortly." });
    }
    res.status(502).json({ error: "Gemini could not generate the report. Check the server API key and try again." });
  }
});

export default router;
