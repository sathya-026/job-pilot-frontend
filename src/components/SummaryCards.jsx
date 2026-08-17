import { STATUS } from "../lib.js";

function Stat({ label, value, tone = "text-slate-900", sub }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">{label}</div>
      <div className={`mt-1 font-mono text-2xl tabular-nums ${tone}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-400">{sub}</div>}
    </div>
  );
}

export default function SummaryCards({ summary }) {
  if (!summary) return null;
  const t = summary.totals;
  const today = summary.today;
  return (
    <section className="space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Added today" value={today.added} tone="text-indigo-600" sub="new postings" />
        <Stat label="Scored today" value={today.scored} sub="ran through the model" />
        <Stat label="Decided today" value={today.decided} tone="text-emerald-600" sub="approved / applied / rejected" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
        {["new", "scored", "approved", "applied", "rejected", "skipped"].map((k) => (
          <div key={k} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <div className="flex items-center gap-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${STATUS[k].dot}`} />
              <span className="text-[11px] font-medium text-slate-500">{STATUS[k].label}</span>
            </div>
            <div className={`mt-0.5 font-mono text-lg tabular-nums ${STATUS[k].text}`}>{t[k] ?? 0}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
