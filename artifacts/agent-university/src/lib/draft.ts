const KEY = "agent-university:agent-draft:v1";
const TTL = 1000 * 60 * 60 * 24;
type Draft = { description: string; savedAt: number };

export function readDraft(): string {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return "";
    const d = JSON.parse(raw) as Draft;
    if (!d.description || Date.now() - d.savedAt > TTL) return "";
    return d.description;
  } catch { return ""; }
}
export function saveDraft(description: string) {
  try {
    if (!description.trim()) sessionStorage.removeItem(KEY);
    else sessionStorage.setItem(KEY, JSON.stringify({ description, savedAt: Date.now() } satisfies Draft));
  } catch { /* storage unavailable */ }
}
export function clearDraft() {
  try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
}
export function hasDraft(): boolean { return readDraft().trim().length > 0; }
