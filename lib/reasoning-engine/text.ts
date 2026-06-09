export function normalizeText(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

export function splitSentences(text: string) {
  const normalized = normalizeText(text);
  return (
    normalized
      .split(/(?<=[.!?])\s+|;\s+/)
      .map((sentence) => sentence.trim())
      .filter(Boolean) || [normalized]
  );
}

export function tokenize(text: string) {
  return normalizeText(text.toLowerCase())
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export function countMatches(text: string, patterns: RegExp[]) {
  return patterns.reduce((count, pattern) => count + (pattern.test(text) ? 1 : 0), 0);
}

export function uniqueItems(items: string[]) {
  return Array.from(new Set(items.filter(Boolean)));
}

export function toTitle(text: string) {
  const words = normalizeText(text).split(" ").slice(0, 7).join(" ");
  return words || "Untitled reflection";
}

export function clamp(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}
