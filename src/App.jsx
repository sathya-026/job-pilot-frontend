import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import SummaryCards from "./components/SummaryCards.jsx";
import DailyFlow from "./components/DailyFlow.jsx";
import JobsBoard from "./components/JobsBoard.jsx";

const TABS = [
  ["dashboard", "Dashboard"],
  ["jobs", "Jobs"],
];

export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [summary, setSummary] = useState(null);
  const [daily, setDaily] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, d] = await Promise.all([api.summary(), api.daily(14)]);
      setSummary(s);
      setDaily(d);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-4xl px-5 py-8">
        <header className="mb-5 flex items-end justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              Job<span className="text-indigo-600">Pilot</span>
            </h1>
            <p className="text-sm text-slate-500">What came in, what you did with it.</p>
          </div>
          {tab === "dashboard" && (
            <button
              onClick={loadDashboard}
              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              {loading ? "Refreshing…" : "Refresh"}
            </button>
          )}
        </header>

        <nav className="mb-5 flex gap-1 border-b border-slate-200">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition ${
                tab === id
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {tab === "dashboard" ? (
          <div className="space-y-5">
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                Couldn’t reach the backend ({error}). Is the API running at{" "}
                <code className="font-mono">{import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"}</code>?
              </div>
            )}
            <SummaryCards summary={summary} />
            <DailyFlow daily={daily} />
          </div>
        ) : (
          <JobsBoard />
        )}
      </div>
    </div>
  );
}