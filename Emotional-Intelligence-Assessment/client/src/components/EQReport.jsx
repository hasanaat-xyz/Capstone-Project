import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../lib/api";

const levelNames = {
  1: "Round 1 (Self-Regulation)",
  2: "Round 2 (Self-Awareness)",
  3: "Round 3 (Empathy & Relationships)",
  4: "Round 4 (Motivation)",
  5: "Round 5 (Social Skills)",
};

export default function EQReport() {
  const location = useLocation();
  const userId = location.state?.userId;
  const [results, setResults] = useState(location.state?.levels || []);
  const [aiReport, setAiReport] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function loadReport() {
      if (!userId) {
        setError("Complete all five levels to generate your report.");
        setLoading(false);
        return;
      }
      try {
        const response = await api.post("/ai/generateReport", { userId });
        if (!cancelled) {
          setAiReport(response.data.report);
          setResults(response.data.levelDetails);
        }
      } catch (requestError) {
        if (!cancelled) {
          const apiMessage = requestError.response?.data?.error || requestError.response?.data?.msg;
          setError(
            apiMessage ||
              (requestError.request
                ? "Could not reach the API. Check the Vercel API URL and try again."
                : "Unable to generate your report. Please try again.")
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadReport();
    return () => { cancelled = true; };
  }, [userId, retryCount]);

  const totalScore = results.reduce((sum, level) => sum + (level.score || 0), 0);
  const maxScore = results.reduce((sum, level) => sum + (level.total || 0), 0);
  const percentage = maxScore ? Math.round((totalScore / maxScore) * 100) : 0;
  const rating = percentage >= 80 ? "High EQ 🌟" : percentage >= 50 ? "Moderate EQ 🙂" : "Developing EQ 🌱";

  return (
    <div className="min-h-screen flex flex-col items-center bg-gradient-to-b from-gray-100 to-gray-200 p-6">
      <h1 className="text-4xl font-bold mb-6 text-gray-800">🎯 Your EQ Report</h1>
      {loading && <p className="text-lg text-gray-700">Saving your results and creating your AI report…</p>}
      {error && <div className="max-w-2xl w-full rounded-xl bg-red-100 p-5 text-red-800">
        <p>{error}</p>
        {userId && <button onClick={() => { setError(""); setLoading(true); setRetryCount((count) => count + 1); }} className="mt-4 rounded-lg bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800">Try again</button>}
      </div>}
      {!loading && !error && <>
        <section className="bg-white rounded-2xl shadow-lg p-6 w-full max-w-2xl mb-6">
          <p className="text-xl mb-2 text-gray-700">Total Score: <strong>{totalScore} / {maxScore}</strong></p>
          <p className="text-xl mb-2 text-gray-700">Percentage: {percentage}%</p>
          <p className="text-2xl font-semibold mb-4 inline-block px-3 py-1 rounded-full bg-purple-100 text-purple-800">{rating}</p>
          {results.map((level) => <div key={level.level} className="mb-4">
            <h2 className="font-bold text-lg text-gray-800">{levelNames[level.level] || `Round ${level.level}`}</h2>
            <p className="text-gray-700">Score: {level.score} / {level.total}</p>
            <div className="w-full bg-gray-300 rounded-full h-3 mt-2"><div className="h-3 rounded-full bg-purple-500" style={{ width: `${level.total ? Math.round((level.score / level.total) * 100) : 0}%` }} /></div>
          </div>)}
        </section>
        <section className="bg-white rounded-2xl shadow-lg p-6 w-full max-w-2xl">
          <h2 className="text-2xl font-bold mb-3 text-purple-700">Your AI Generated Insights</h2>
          <p className="whitespace-pre-wrap leading-relaxed text-gray-700">{aiReport}</p>
        </section>
      </>}
    </div>
  );
}
