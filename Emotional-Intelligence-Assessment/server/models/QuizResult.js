import mongoose from "mongoose";

const QuizResultSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  level: { type: Number, required: true, min: 1, max: 5 },
  score: Number,
  total: Number,
  questions: [
    {
      questionText: String,     // the actual question
      chosenAnswer: String,     // answer text chosen by user
      score: Number,            // 1 if correct, 0 if wrong
      timeSpent: Number         // time spent in secondsa
    }
  ],
  createdAt: { type: Date, default: Date.now },
});

QuizResultSchema.index({ userId: 1, level: 1 }, { unique: true });

export default mongoose.model("QuizResult", QuizResultSchema);
