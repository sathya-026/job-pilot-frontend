import { dayLabel } from "../lib.js";

// Signature element: one row per day. Left bar = jobs coming IN (added);
// right pips = jobs going OUT (approved / applied / rejected). Reads as a funnel.
export default function DailyFlow({ daily }) {
  if (!daily?.length) return null;
  const maxAdded = Math.max(1, ...daily.map((d) => d.added));

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-sm font-semibold text-slate-800">Daily flow</h2>
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-indigo-500" />added</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" />approved</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" />applied</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-500" />rejected</span>
        </div>
      </div>
      <div className="space-y-1">
        {daily.map((d) => (
          <div key={d.date} className="flex items-center gap-3 text-xs">
            <div className="w-12 shrink-0 text-right font-mono tabular-nums text-slate-400">{dayLabel(d.date)}</div>
            <div className="flex h-5 flex-1 items-center gap-2">
              <div className="relative h-2 flex-1 rounded-full bg-slate-100">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-indigo-500/80"
                  style={{ width: `${(d.added / maxAdded) * 100}%` }}
                />
              </div>
              <div className="w-8 text-right font-mono tabular-nums text-slate-500">{d.added}</div>
              <div className="flex w-24 items-center justify-end gap-1.5">
                <Pip n={d.approved} className="bg-emerald-500" />
                <Pip n={d.applied} className="bg-amber-500" />
                <Pip n={d.rejected} className="bg-rose-500" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Pip({ n, className }) {
  if (!n) return <span className="w-6" />;
  return (
    <span className="flex w-6 items-center justify-center gap-0.5">
      <span className={`h-2 w-2 rounded-full ${className}`} />
      <span className="font-mono text-[11px] tabular-nums text-slate-500">{n}</span>
    </span>
  );
}
