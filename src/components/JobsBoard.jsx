import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import {
  SECTION_ORDER, STATUS, DECIDED, scoreTone, jobDateKey, todayKey, localDateKey,
  postingAge, byPostedDesc,
} from "../lib.js";

// Which transition buttons each status offers.
const ACTIONS = {
  scored:   [["approve", "Approve", "emerald"], ["applied", "Applied", "amber"], ["reject", "Reject", "rose"]],
  approved: [["applied", "Applied", "amber"], ["reject", "Reject", "rose"]],
  applied:  [["reject", "Reject", "rose"]],
  rejected: [["approve", "Approve", "emerald"]],
  new:      [],
  skipped:  [],
};

const TONES = {
  emerald: "border-emerald-200 text-emerald-700 hover:bg-emerald-50",
  amber:   "border-amber-200 text-amber-700 hover:bg-amber-50",
  rose:    "border-rose-200 text-rose-700 hover:bg-rose-50",
};

export default function JobsBoard() {
  const [byStatus, setByStatus] = useState({}); // { status: Job[] }
  const [date, setDate] = useState(todayKey()); // "YYYY-MM-DD", or "" for all dates
  const [maxAge, setMaxAge] = useState(45);     // staleness cutoff in days (bug 2)
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // pass the staleness cutoff so the server drops year-old postings
      const results = await Promise.all(
        SECTION_ORDER.map((s) => api.jobs(s, undefined, maxAge)),
      );
      const next = {};
      SECTION_ORDER.forEach((s, i) => { next[s] = results[i] || []; });
      setByStatus(next);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [maxAge]);

  useEffect(() => { load(); }, [load]);

  async function onAction(id, action) {
    setBusyId(id);
    try {
      await api[action](id);
      await load(); // re-fetch so the row lands in its new section (and dates update)
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  // Date filter (by each status's own timestamp), then recency sort. Empty date = all dates.
  const filtered = useMemo(() => {
    const out = {};
    for (const s of SECTION_ORDER) {
      const list = byStatus[s] || [];
      const dated = date ? list.filter((j) => jobDateKey(j) === date) : list;
      out[s] = [...dated].sort(byPostedDesc);   // recently posted first (bug 2)
    }
    return out;
  }, [byStatus, date]);

  const total = SECTION_ORDER.reduce((n, s) => n + (filtered[s]?.length || 0), 0);

  return (
    <section className="space-y-4">
      <DateFilter
        date={date} setDate={setDate}
        maxAge={maxAge} setMaxAge={setMaxAge}
        loading={loading} onRefresh={load}
      />

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Couldn’t reach the backend ({error}).
        </div>
      )}

      {!loading && total === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-400">
          No jobs for {date ? "this date" : "any date"}.{date ? " Try “All dates”." : ""}
        </div>
      )}

      {SECTION_ORDER.map((s) => (
        <Section key={s} status={s} jobs={filtered[s] || []} busyId={busyId} onAction={onAction} />
      ))}
    </section>
  );
}

function DateFilter({ date, setDate, maxAge, setMaxAge, loading, onRefresh }) {
  function shift(days) {
    const base = date ? new Date(date + "T00:00:00") : new Date();
    base.setDate(base.getDate() + days);
    setDate(localDateKey(base));
  }
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
      <button onClick={() => shift(-1)} disabled={!date}
        className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 disabled:opacity-40">←</button>
      <input
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
        className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-700"
      />
      <button onClick={() => shift(1)} disabled={!date}
        className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 disabled:opacity-40">→</button>
      <button onClick={() => setDate(todayKey())}
        className="rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100">Today</button>
      <button onClick={() => setDate("")}
        className={`rounded-md border px-2 py-1 text-xs font-medium ${
          date ? "border-slate-200 text-slate-500 hover:bg-slate-100" : "border-indigo-200 bg-indigo-50 text-indigo-700"
        }`}>
        All dates
      </button>

      {/* staleness cutoff: drops postings older than N days (by posted_at) */}
      <label className="ml-2 flex items-center gap-1.5 text-[11px] text-slate-500">
        max age
        <input
          type="range" min="7" max="120" step="1" value={maxAge}
          onChange={(e) => setMaxAge(Number(e.target.value))}
          className="accent-indigo-600"
        />
        <span className="w-8 font-mono tabular-nums text-slate-700">{maxAge}d</span>
      </label>

      <button onClick={onRefresh}
        className="ml-auto rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100">
        {loading ? "…" : "Refresh"}
      </button>
    </div>
  );
}

function Section({ status, jobs, busyId, onAction }) {
  const meta = STATUS[status];
  const dateBasis = DECIDED.has(status) ? "decided" : status === "scored" ? "scored" : "added";

  const [open, setOpen] = useState(false);   // collapsed by default
  const [minScore, setMinScore] = useState(0);

  // Only sections whose jobs carry a score get a score filter (new/skipped don't).
  const hasScores = jobs.some((j) => j.verdict?.score != null);
  const visible = useMemo(
    () => (minScore > 0 ? jobs.filter((j) => (j.verdict?.score ?? -1) >= minScore) : jobs),
    [jobs, minScore],
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 px-4 py-2.5 text-left"
      >
        <span className={`text-slate-400 transition-transform ${open ? "rotate-90" : ""}`}>▸</span>
        <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
        <h2 className="text-sm font-semibold text-slate-800">{meta.label}</h2>
        <span className="font-mono text-xs text-slate-400">{visible.length}</span>
        {minScore > 0 && (
          <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-600">≥{minScore}</span>
        )}
        <span className="ml-auto text-[10px] uppercase tracking-wide text-slate-300">by {dateBasis}</span>
      </button>

      {open && (
        <>
          {hasScores && (
            <label className="flex items-center gap-2 border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
              min score
              <input
                type="range" min="0" max="100" step="5" value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
                className="accent-indigo-600"
              />
              <span className="w-6 font-mono tabular-nums text-slate-700">{minScore}</span>
            </label>
          )}
          {visible.length === 0 ? (
            <div className="border-t border-slate-100 px-4 py-6 text-center text-xs text-slate-300">
              {jobs.length === 0 ? "—" : "Nothing at this score."}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 border-t border-slate-100">
              {visible.map((job) => (
                <JobRow key={job.id} job={job} busy={busyId === job.id} onAction={onAction} />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function JobRow({ job, busy, onAction }) {
  const actions = ACTIONS[job.status] || [];
  const score = job.verdict?.score;
  const hasChips = (job.verdict?.matched?.length || job.verdict?.missing?.length) > 0;
  const age = postingAge(job.posted_at);
  return (
    <li className="px-4 py-3">
      <div className="flex items-start gap-3">
        <div className={`mt-0.5 w-9 shrink-0 text-right font-mono text-base tabular-nums ${
          score != null ? scoreTone(score) : "text-slate-300"
        }`}>
          {score != null ? Math.round(score) : "—"}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <a href={job.url} target="_blank" rel="noreferrer"
               className="truncate text-sm font-medium text-slate-900 hover:text-indigo-600">
              {job.title}
            </a>
            {job.source && (
              <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                {job.source}
              </span>
            )}
            {/* posting age — amber once stale, muted when unknown */}
            <span
              title={job.posted_at || "no posted_at"}
              className={`shrink-0 text-[10px] font-medium ${
                age.unknown ? "text-slate-300" : age.stale ? "text-amber-600" : "text-slate-400"
              }`}
            >
              {age.text}
            </span>
          </div>
          <div className="mt-0.5 text-xs text-slate-500">{job.company} · {job.location || "—"}</div>
          {job.verdict?.recommendation && (
            <p className="mt-1 text-xs italic text-slate-500">{job.verdict.recommendation}</p>
          )}
          {hasChips && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {(job.verdict?.matched ?? []).slice(0, 4).map((m, i) => (
                <span key={"m" + i} className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] text-emerald-700">✓ {m}</span>
              ))}
              {(job.verdict?.missing ?? []).slice(0, 3).map((m, i) => (
                <span key={"x" + i} className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] text-rose-600">✗ {m}</span>
              ))}
            </div>
          )}
        </div>
        {actions.length > 0 && (
          <div className="flex shrink-0 flex-col gap-1">
            {actions.map(([action, label, tone]) => (
              <button
                key={action}
                onClick={() => onAction(job.id, action)}
                disabled={busy}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition disabled:opacity-40 ${TONES[tone]}`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </li>
  );
}