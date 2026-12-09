import express from "express";
import QuizResult from "../models/QuizResult.js";

const router = express.Router();

/**
 * POST /quiz/result
 * Body: {
 *   userId,
 *   level,
 *   userAnswers: [number],       // indexes of chosen options
 *   timePerQuestion: [number],   // in seconds
 *   quizQuestions: [             // array of question objects for this level
 *     { question: "text", options: ["a","b","c"], correctIndex: 0 }
 *   ]
 * }
 */
router.post("/result", async (req, res) => {
  try {
    const { userId, level, userAnswers, timePerQuestion, quizQuestions } = req.body;

    if (!Number.isInteger(Number(level)) || Number(level) < 1 || Number(level) > 5 || !Array.isArray(quizQuestions) || !Array.isArray(userAnswers)) {
      return res.status(400).json({ msg: "Quiz questions and user answers are required" });
    }
    if (quizQuestions.length !== userAnswers.length || !userId) {
      return res.status(400).json({ msg: "A user and one answer per question are required" });
    }

    // Map user answers to full question objects
    const questionsData = quizQuestions.map((q, i) => ({
      questionText: q.question,
      chosenAnswer: q.options[userAnswers[i]],
      score: userAnswers[i] === q.correctIndex ? 1 : 0,
      timeSpent: timePerQuestion?.[i] || 0
    }));

    // Calculate total score
    const totalScore = questionsData.reduce((sum, q) => sum + q.score, 0);

    // Save to MongoDB
    const result = await QuizResult.findOneAndUpdate({ userId, level: Number(level) }, {
      userId,
      level: Number(level),
      score: totalScore,
      total: quizQuestions.length,
      questions: questionsData
    }, { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true });
    res.json({ msg: "Result saved successfully", result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

// Get all results for a user
router.get("/results/:userId", async (req, res) => {
  try {
    const results = await QuizResult.find({ userId: req.params.userId }).sort({ level: 1 });
    res.json(results);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

export default router;
