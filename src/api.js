const BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

async function req(path, opts) {
  const res = await fetch(BASE + path, opts);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.status === 204 ? null : res.json();
}

export const api = {
  summary: () => req("/stats/summary"),
  daily: (days = 14) => req(`/stats/daily?days=${days}`),
  // min_score is only appended when provided — new/skipped jobs have no verdict.
  // max_age_days (optional) drops postings older than N days by posted_at.
  jobs: (status = "scored", minScore, maxAgeDays) => {
    const q = new URLSearchParams({ status });
    if (minScore != null) q.set("min_score", String(minScore));
    if (maxAgeDays != null) q.set("max_age_days", String(maxAgeDays));
    return req(`/jobs?${q.toString()}`);
  },
  approve: (id) => req(`/jobs/${id}/approve`, { method: "POST" }),
  reject: (id) => req(`/jobs/${id}/reject`, { method: "POST" }),
  applied: (id) => req(`/jobs/${id}/applied`, { method: "POST" }),
};