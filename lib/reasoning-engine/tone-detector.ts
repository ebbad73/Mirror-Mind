import { countMatches } from "./text";

const tonePatterns = {
  angry: [/\bangry\b/i, /\bunfair\b/i, /\boutrage\b/i, /\bhate\b/i, /\bfurious\b/i],
  fearful: [/\bafraid\b/i, /\bfear\b/i, /\brisk\b/i, /\bdanger\b/i, /\bthreat\b/i],
  confident: [/\bclearly\b/i, /\bobviously\b/i, /\bdefinitely\b/i, /\bcertainly\b/i],
  uncertain: [/\bmaybe\b/i, /\bpossibly\b/i, /\bmight\b/i, /\bnot sure\b/i],
  respectful: [/\bfair\b/i, /\bvalid\b/i, /\bunderstand\b/i, /\bconcern\b/i],
  dismissive: [/\bjust\b/i, /\bonly\b/i, /\blazy\b/i, /\bstupid\b/i, /\bridiculous\b/i]
};

export function detectTone(text: string) {
  const scores = Object.entries(tonePatterns).map(([tone, patterns]) => ({
    tone,
    score: countMatches(text, patterns)
  }));
  const best = scores.sort((a, b) => b.score - a.score)[0];
  const primaryTone = best && best.score > 0 ? best.tone : "Analytical";
  const intensity = Math.min(90, 35 + (best?.score ?? 0) * 14);

  return {
    primaryTone: primaryTone[0].toUpperCase() + primaryTone.slice(1),
    intensity,
    notes:
      primaryTone === "Analytical"
        ? "The wording does not strongly signal one emotional tone."
        : `The wording includes markers associated with a ${primaryTone} tone.`
  };
}
