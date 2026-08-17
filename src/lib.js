export const STATUS = {
  new:      { label: "New",      dot: "bg-slate-400",   text: "text-slate-600",   chip: "bg-slate-100 text-slate-700" },
  scored:   { label: "Scored",   dot: "bg-indigo-500",  text: "text-indigo-600",  chip: "bg-indigo-50 text-indigo-700" },
  approved: { label: "Approved", dot: "bg-emerald-500", text: "text-emerald-600", chip: "bg-emerald-50 text-emerald-700" },
  applied:  { label: "Applied",  dot: "bg-amber-500",   text: "text-amber-600",   chip: "bg-amber-50 text-amber-700" },
  rejected: { label: "Rejected", dot: "bg-rose-500",    text: "text-rose-600",    chip: "bg-rose-50 text-rose-700" },
  skipped:  { label: "Skipped",  dot: "bg-zinc-300",    text: "text-zinc-500",    chip: "bg-zinc-100 text-zinc-500" },
};

// Order the sections appear in the Jobs board (matches what you asked for).
export const SECTION_ORDER = ["approved", "applied", "rejected", "scored", "skipped", "new"];

// Statuses whose "relevant date" is when the decision was made (decided_at).
export const DECIDED = new Set(["approved", "applied", "rejected"]);

export function dayLabel(iso) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric" });
}

export function scoreTone(score) {
  if (score >= 85) return "text-emerald-600";
  if (score >= 70) return "text-indigo-600";
  return "text-slate-500";
}

// Local YYYY-MM-DD for a Date or ISO string, so "today" tracks your clock, not UTC.
// Returns null for empty/invalid input.
export function localDateKey(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayKey() {
  return localDateKey(new Date());
}

// Which timestamp on a job decides the date bucket it lands in.
//   decided (approved/applied/rejected) -> decided_at
//   scored                              -> verdict.created_at  (when it was scored)
//   new / skipped                       -> first_seen          (when it was collected)
// FIX: scored used to fall through to first_seen, so jobs scored days after they
// were collected all bucketed onto their collection day. verdict.created_at is the
// real scored-at time (a verdict row is written the moment a job is scored).
export function jobDateKey(job) {
  if (DECIDED.has(job.status)) return localDateKey(job.decided_at);
  if (job.status === "scored") return localDateKey(job.verdict?.created_at);
  return localDateKey(job.first_seen);
}

// Relative posting age from posted_at, for recency display.
// stale=true once it crosses ~30 days so the row can be de-emphasized.
export function postingAge(postedAt) {
  if (!postedAt) return { text: "no date", stale: false, unknown: true };
  const days = Math.floor((Date.now() - new Date(postedAt).getTime()) / 86_400_000);
  if (days < 0) return { text: "new", stale: false };
  if (days === 0) return { text: "today", stale: false };
  if (days === 1) return { text: "1d", stale: false };
  if (days < 30) return { text: `${days}d`, stale: false };
  if (days < 365) return { text: `${Math.floor(days / 30)}mo`, stale: true };
  return { text: `${Math.floor(days / 365)}y`, stale: true };
}

// Sort helper: most recently posted first; unknown posted_at sinks to the bottom.
export function byPostedDesc(a, b) {
  const ta = a.posted_at ? new Date(a.posted_at).getTime() : -Infinity;
  const tb = b.posted_at ? new Date(b.posted_at).getTime() : -Infinity;
  return tb - ta;
}