// Browser side of /api/ai (server/aiApi.mjs). Every helper throws when the AI
// is unavailable, so callers keep their rule-based version as the fallback.
import { localModeration } from "./moderation.js";

async function callAi(task, input, { timeoutMs = 90000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task, ...input }),
      signal: ctrl.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `AI request failed (${res.status})`);
    return { ...data, generator: res.headers.get("X-Flow-Generator") || "" };
  } finally {
    clearTimeout(timer);
  }
}

// Questionnaire answers -> { [key]: { ok, reason, category } }. Falls back to
// the local checks when the server can't be reached.
export async function validateAnswers(questions, answers) {
  const items = questions
    .filter((q) => q.type !== "choice" && q.type !== "url" && String(answers[q.key] || "").trim())
    .map((q) => ({ key: q.key, label: q.label, example: q.example, required: Boolean(q.required), value: answers[q.key] }));
  const local = Object.fromEntries(
    items.map((i) => [i.key, localModeration(i.value, { required: i.required, listsBannedWords: i.key === "q15_neverSay" })])
  );
  if (!items.length) return local;
  try {
    const data = await callAi("validate", { items }, { timeoutMs: 25000 });
    return { ...local, ...(data.results || {}) };
  } catch {
    return local;
  }
}

export const interpretProfile = (answers, base, questions) =>
  callAi("profile", { answers, base, questions: questions.map((q) => ({ key: q.key, label: q.label })) }, { timeoutMs: 130000 }).then((d) => d.profile);

export const fetchPoolTopics = (profile, exclude = []) =>
  callAi("pool", { profile, exclude }, { timeoutMs: 130000 });

export const fetchPillarTopic = (profile, text) => callAi("pillar", { profile, text }, { timeoutMs: 45000 });

export const reviseScript = (input) => callAi("revise", input, { timeoutMs: 65000 });

export const simplifyWithAi = (script, tone) => callAi("simplify", { script, tone }, { timeoutMs: 50000 }).then((d) => d.script);

export const regenerateWithAi = (input) => callAi("regenerate", input, { timeoutMs: 65000 });
