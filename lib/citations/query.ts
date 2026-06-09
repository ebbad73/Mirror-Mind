import type { AnalysisJson, CitationSourceJson } from "@/lib/validation/schemas";

export type CitationQuery = {
  query: string;
  matchedClaim: string;
  stance: CitationSourceJson["stance"];
  domainTerms: string[];
};

const STOP_WORDS = new Set([
  "about",
  "after",
  "against",
  "because",
  "between",
  "could",
  "every",
  "from",
  "have",
  "into",
  "more",
  "should",
  "than",
  "that",
  "their",
  "there",
  "these",
  "this",
  "through",
  "under",
  "what",
  "when",
  "where",
  "which",
  "while",
  "will",
  "with",
  "would"
]);

function compactQuery(text: string) {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));

  return Array.from(new Set(words)).slice(0, 12).join(" ");
}

function pushUnique(
  queries: CitationQuery[],
  item: CitationQuery,
  seen: Set<string>
) {
  const query = compactQuery(item.query);
  if (!query || seen.has(query)) return;
  seen.add(query);
  queries.push({ ...item, query });
}

function domainTerms(analysis: AnalysisJson) {
  const text = [
    analysis.languageProfile?.normalizedEnglishText,
    analysis.mainClaim,
    ...analysis.supportingReasons.map((reason) => reason.text),
    ...analysis.evidenceNeeded
  ].join(" ");

  return Array.from(
    new Set(
      text
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/\s+/)
        .filter((word) => word.length > 4 && !STOP_WORDS.has(word))
    )
  ).slice(0, 14);
}

export function generateCitationQueries(analysis: AnalysisJson): CitationQuery[] {
  const queries: CitationQuery[] = [];
  const seen = new Set<string>();
  const anchors = domainTerms(analysis);
  const normalizedClaim =
    analysis.languageProfile?.normalizedEnglishText?.trim() || analysis.mainClaim;
  const sourceSeekingClaims =
    analysis.claimGenome?.claims
      .filter((claim) => claim.citationEligible)
      .slice(0, 5) ?? [];

  if (sourceSeekingClaims.length > 0) {
    for (const claim of sourceSeekingClaims) {
      const stance: CitationSourceJson["stance"] =
        claim.type === "causal" || claim.type === "prediction" ? "context" : "supports";
      pushUnique(
        queries,
        {
          query: `${claim.text} ${normalizedClaim} research study evidence`,
          matchedClaim: claim.text,
          stance,
          domainTerms: anchors
        },
        seen
      );
    }

    pushUnique(
      queries,
      {
        query: `${analysis.strongestCounterargument.claim} ${normalizedClaim} evidence`,
        matchedClaim: analysis.strongestCounterargument.claim,
        stance: "challenges",
        domainTerms: anchors
      },
      seen
    );

    return queries.slice(0, 5);
  }

  pushUnique(
    queries,
    {
      query: `${normalizedClaim} evidence research study`,
      matchedClaim: normalizedClaim,
      stance: "supports",
      domainTerms: anchors
    },
    seen
  );

  for (const reason of analysis.supportingReasons.slice(0, 2)) {
    pushUnique(
      queries,
      {
        query: `${reason.text} ${analysis.mainClaim} empirical evidence`,
        matchedClaim: reason.text,
        stance: "supports",
        domainTerms: anchors
      },
      seen
    );
  }

  pushUnique(
    queries,
    {
      query: `${analysis.strongestCounterargument.claim} ${analysis.mainClaim} evidence`,
      matchedClaim: analysis.strongestCounterargument.claim,
      stance: "challenges",
      domainTerms: anchors
    },
    seen
  );

  const evidenceGap = analysis.evidenceNeeded[0];
  if (evidenceGap) {
    pushUnique(
      queries,
      {
        query: `${evidenceGap} ${analysis.mainClaim} background research`,
        matchedClaim: evidenceGap,
        stance: "context",
        domainTerms: anchors
      },
      seen
    );
  }

  return queries.slice(0, 5);
}

export function isHealthOrScienceQuery(query: string) {
  return /\b(health|medical|medicine|clinical|patient|therapy|disease|doctor|hospital|drug|vaccine|psychology|mental|biology|neuroscience)\b/i.test(
    query
  );
}
