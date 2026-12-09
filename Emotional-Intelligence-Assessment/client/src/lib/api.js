import axios from "axios";

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const apiBaseUrl = configuredApiUrl || (import.meta.env.DEV ? "http://localhost:5000/api" : "");

export const api = axios.create({
  baseURL: apiBaseUrl,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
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
