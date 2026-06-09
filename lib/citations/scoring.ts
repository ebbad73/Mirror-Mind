import type { CitationSourceJson } from "@/lib/validation/schemas";

const ACADEMIC_TYPES = new Set([
  "journal",
  "book",
  "conference",
  "government",
  "university"
]);

export function normalizeDoi(doi?: string | null) {
  if (!doi) return undefined;
  return doi
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")
    .replace(/^doi:/i, "")
    .trim()
    .toLowerCase();
}

export function normalizeTitle(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenSet(text: string) {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((token) => token.length > 3)
  );
}

export function countTokenOverlap(sourceText: string, targetText: string) {
  const targetTokens = tokenSet(targetText);
  const sourceTokens = tokenSet(sourceText);
  return [...targetTokens].filter((token) => sourceTokens.has(token)).length;
}

export function countAnchorMatches(sourceText: string, anchors: string[]) {
  const sourceTokens = tokenSet(sourceText);
  return anchors.filter((anchor) => {
    const normalized = anchor.toLowerCase();
    return [...sourceTokens].some(
      (token) => token.startsWith(normalized) || normalized.startsWith(token)
    );
  }).length;
}

export function scoreRelevance(args: {
  title: string;
  abstract?: string;
  matchedClaim: string;
  searchQuery?: string;
  providerScore?: number;
}) {
  const claimTokens = tokenSet(args.matchedClaim);
  const queryTokens = tokenSet(args.searchQuery ?? "");
  const sourceTokens = tokenSet(`${args.title} ${args.abstract ?? ""}`);
  const overlap = [...claimTokens].filter((token) => sourceTokens.has(token)).length;
  const queryOverlap = [...queryTokens].filter((token) => sourceTokens.has(token)).length;
  const claimScore =
    claimTokens.size > 0 ? Math.min(48, Math.round((overlap / claimTokens.size) * 62)) : 0;
  const queryScore =
    queryTokens.size > 0
      ? Math.min(28, Math.round((queryOverlap / queryTokens.size) * 42))
      : 0;
  const providerBoost = args.providerScore
    ? Math.max(0, Math.min(12, Math.round(args.providerScore / 12)))
    : 4;

  return Math.max(20, Math.min(100, 24 + claimScore + queryScore + providerBoost));
}

export function scoreCredibility(source: {
  sourceType: CitationSourceJson["sourceType"];
  doi?: string;
  publisher?: string;
  year: number | null;
}) {
  const publisher = source.publisher?.toLowerCase() ?? "";
  const currentYear = new Date().getFullYear();
  const recentEnough = source.year ? currentYear - source.year <= 25 : false;
  const institutional =
    publisher.includes("university") ||
    publisher.includes("government") ||
    publisher.includes("national") ||
    publisher.includes("journal") ||
    publisher.includes("science") ||
    publisher.includes("springer") ||
    publisher.includes("elsevier") ||
    publisher.includes("wiley") ||
    publisher.includes("nature") ||
    publisher.includes("sage") ||
    publisher.includes("pubmed");

  if ((source.doi || institutional) && ACADEMIC_TYPES.has(source.sourceType)) {
    return "high";
  }

  if (ACADEMIC_TYPES.has(source.sourceType) || recentEnough) {
    return "medium";
  }

  return "low";
}

export function credibilityRank(credibility: CitationSourceJson["credibility"]) {
  if (credibility === "high") return 3;
  if (credibility === "medium") return 2;
  return 1;
}
