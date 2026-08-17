import { scoreTone, STATUS } from "../lib.js";

export default function ReviewQueue({ jobs, busyId, onAction, minScore, setMinScore }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-800">
          Review queue <span className="ml-1 font-mono text-slate-400">{jobs.length}</span>
        </h2>
        <label className="flex items-center gap-2 text-xs text-slate-500">
          min score
          <input
            type="range" min="0" max="100" step="5" value={minScore}
            onChange={(e) => setMinScore(Number(e.target.value))}
            className="accent-indigo-600"
          />
          <span className="w-6 font-mono tabular-nums text-slate-700">{minScore}</span>
        </label>
      </div>

      {jobs.length === 0 ? (
        <div className="px-4 py-10 text-center text-sm text-slate-400">
          Nothing to review. Run the pipeline, or lower the minimum score.
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {jobs.map((job) => (
            <li key={job.id} className="px-4 py-3">
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 w-10 shrink-0 text-right font-mono text-lg tabular-nums ${scoreTone(job.verdict?.score ?? 0)}`}>
                  {Math.round(job.verdict?.score ?? 0)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <a href={job.url} target="_blank" rel="noreferrer"
                       className="truncate text-sm font-medium text-slate-900 hover:text-indigo-600">
                      {job.title}
                    </a>
                    <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${STATUS[job.status]?.chip ?? ""}`}>
                      {job.source}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {job.company} · {job.location || "—"}
                  </div>
                  {job.verdict?.recommendation && (
                    <p className="mt-1 text-xs italic text-slate-500">{job.verdict.recommendation}</p>
                  )}
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {(job.verdict?.matched ?? []).slice(0, 4).map((m, i) => (
                      <span key={"m" + i} className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] text-emerald-700">✓ {m}</span>
                    ))}
                    {(job.verdict?.missing ?? []).slice(0, 3).map((m, i) => (
                      <span key={"x" + i} className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] text-rose-600">✗ {m}</span>
                    ))}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <Action label="Approve" tone="emerald" disabled={busyId === job.id} onClick={() => onAction(job.id, "approve")} />
                  <Action label="Applied" tone="amber" disabled={busyId === job.id} onClick={() => onAction(job.id, "applied")} />
                  <Action label="Reject" tone="rose" disabled={busyId === job.id} onClick={() => onAction(job.id, "reject")} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const TONES = {
  emerald: "border-emerald-200 text-emerald-700 hover:bg-emerald-50",
  amber: "border-amber-200 text-amber-700 hover:bg-amber-50",
  rose: "border-rose-200 text-rose-700 hover:bg-rose-50",
};

function Action({ label, tone, onClick, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition disabled:opacity-40 ${TONES[tone]}`}
    >
      {label}
    </button>
  );
}
