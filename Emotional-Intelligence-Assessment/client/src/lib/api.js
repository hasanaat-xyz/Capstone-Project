import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

export async function saveQuizResult(userId, level, answers, times, questions) {
  await api.post("/quiz/result", {
    userId,
    level,
    userAnswers: answers,
    timePerQuestion: times,
    quizQuestions: questions.map((question) => ({
      question: question.question,
      options: question.options,
      correctIndex: question.answer,
    })),
  });
}
