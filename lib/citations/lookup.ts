import type {
  AnalysisJson,
  CitationReportJson,
  CitationSourceJson
} from "@/lib/validation/schemas";
import { generateCitationQueries, isHealthOrScienceQuery } from "./query";
import {
  searchCrossref,
  searchOpenAlex,
  searchPubMed,
  searchSemanticScholar,
  type ProviderResult
} from "./providers";
import { credibilityRank, normalizeDoi, normalizeTitle } from "./scoring";

const DEFAULT_TIMEOUT_MS = 4500;
const DEFAULT_MAX_SOURCES = 9;

async function fetchJson<T>(url: string, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timeout = windowlessSetTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "MirrorMind/0.1 citation lookup (local app)"
      }
    });
    const text = await response.text();
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}: ${text.slice(0, 160)}`);
    }
    return JSON.parse(text) as T;
  } finally {
    clearTimeout(timeout);
  }
}

function windowlessSetTimeout(callback: () => void, ms: number) {
  return setTimeout(callback, ms);
}

function buildSourceId(source: ProviderResult, index: number) {
  const key = normalizeDoi(source.doi) ?? normalizeTitle(source.title).slice(0, 48);
  return `src-${key.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || index}`;
}

function userFacingProviderIssue(issue: unknown) {
  const message = issue instanceof Error ? issue.message : String(issue);
  if (message.includes("429") || /too many requests/i.test(message)) {
    return "A scholarly source provider rate limited part of the lookup; MirrorMind is showing the sources that did respond.";
  }
  if (/abort|timeout/i.test(message)) {
    return "A scholarly source provider timed out during lookup.";
  }
  return "A scholarly source provider could not complete part of the lookup.";
}

function dedupeAndRank(results: ProviderResult[], maxSources: number): CitationSourceJson[] {
  const byKey = new Map<string, ProviderResult>();

  for (const result of results) {
    const key = normalizeDoi(result.doi) ?? normalizeTitle(result.title);
    const current = byKey.get(key);
    if (
      !current ||
      result.relevance + credibilityRank(result.credibility) * 8 >
        current.relevance + credibilityRank(current.credibility) * 8
    ) {
      byKey.set(key, result);
    }
  }

  return [...byKey.values()]
    .sort((a, b) => {
      const credibilityDelta = credibilityRank(b.credibility) - credibilityRank(a.credibility);
      if (credibilityDelta !== 0) return credibilityDelta;
      return b.relevance - a.relevance;
    })
    .slice(0, maxSources)
    .map((source, index) => ({
      id: buildSourceId(source, index),
      title: source.title,
      authors: source.authors,
      publisher: source.publisher,
      year: source.year,
      url: source.url,
      doi: normalizeDoi(source.doi),
      sourceType: source.sourceType,
      credibility: source.credibility,
      relevance: source.relevance,
      stance: source.stance,
      matchedClaim: source.matchedClaim,
      summary: source.summary,
      retrievedAt: new Date().toISOString()
    }));
}

export function unavailableCitationReport(
  reason: string,
  queries: string[] = []
): CitationReportJson {
  return {
    status: "unavailable",
    generatedAt: new Date().toISOString(),
    queries,
    sources: [],
    providerIssues: [reason]
  };
}

export async function lookupCitations(
  analysis: AnalysisJson
): Promise<CitationReportJson> {
  const citationQueries = generateCitationQueries(analysis);
  const timeoutMs = Number(process.env.SOURCE_LOOKUP_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS);
  const maxSources = Number(process.env.SOURCE_LOOKUP_MAX_SOURCES ?? DEFAULT_MAX_SOURCES);
  const providerIssues: string[] = [];
  const fetchWithTimeout = <T>(url: string) => fetchJson<T>(url, timeoutMs);

  if (citationQueries.length === 0) {
    return {
      status: "empty",
      generatedAt: new Date().toISOString(),
      queries: [],
      sources: [],
      providerIssues: ["No searchable claims were detected."]
    };
  }

  const tasks = citationQueries.flatMap((query, index) => {
    const base = [
      searchOpenAlex(query, fetchWithTimeout),
      searchCrossref(query, fetchWithTimeout)
    ];
    if (index === 0) base.push(searchSemanticScholar(query, fetchWithTimeout));
    if (isHealthOrScienceQuery(query.query)) base.push(searchPubMed(query, fetchWithTimeout));
    return base;
  });

  const settled = await Promise.allSettled(tasks);
  const results: ProviderResult[] = [];

  for (const item of settled) {
    if (item.status === "fulfilled") {
      results.push(...item.value);
    } else {
      providerIssues.push(userFacingProviderIssue(item.reason));
    }
  }

  const sources = dedupeAndRank(results, maxSources);

  return {
    status:
      sources.length === 0
        ? "empty"
        : providerIssues.length > 0
          ? "partial"
          : "ready",
    generatedAt: new Date().toISOString(),
    queries: citationQueries.map((item) => item.query),
    sources,
    providerIssues: Array.from(new Set(providerIssues)).slice(0, 5)
  };
}
