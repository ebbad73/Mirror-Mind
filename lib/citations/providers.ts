import type { CitationSourceJson } from "@/lib/validation/schemas";
import type { CitationQuery } from "./query";
import {
  countAnchorMatches,
  countTokenOverlap,
  normalizeDoi,
  scoreCredibility,
  scoreRelevance
} from "./scoring";

export type ProviderResult = Omit<CitationSourceJson, "id" | "retrievedAt"> & {
  provider: "OpenAlex" | "Crossref" | "Semantic Scholar" | "PubMed";
  abstract?: string;
  providerScore?: number;
};

type FetchJson = <T>(url: string) => Promise<T>;

function cleanText(value: unknown) {
  return String(value ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#x2010;|&#8208;/g, "-")
    .replace(/&#x2011;|&#8209;/g, "-")
    .replace(/&#x2012;|&#8210;/g, "-")
    .replace(/&#x2013;|&#8211;/g, "-")
    .replace(/&#x2014;|&#8212;/g, "-")
    .replace(/&#x2018;|&#8216;/g, "'")
    .replace(/&#x2019;|&#8217;/g, "'")
    .replace(/&#x201c;|&#8220;/g, "\"")
    .replace(/&#x201d;|&#8221;/g, "\"")
    .replace(/\s+/g, " ")
    .trim();
}

function authorsFromOpenAlex(authorships: Array<{ author?: { display_name?: string } }> = []) {
  return authorships
    .map((item) => cleanText(item.author?.display_name))
    .filter(Boolean)
    .slice(0, 5);
}

function abstractFromInvertedIndex(index?: Record<string, number[]>) {
  if (!index) return "";
  const words: Array<[number, string]> = [];
  for (const [word, positions] of Object.entries(index)) {
    for (const position of positions) words.push([position, word]);
  }
  return words
    .sort((a, b) => a[0] - b[0])
    .map(([, word]) => word)
    .join(" ");
}

function makeSummary(result: {
  title: string;
  publisher: string;
  year: number | null;
  abstract?: string;
  stance: CitationSourceJson["stance"];
}) {
  const yearText = result.year ? ` (${result.year})` : "";
  const stanceText =
    result.stance === "supports"
      ? "supporting evidence"
      : result.stance === "challenges"
        ? "counterevidence"
        : "background context";
  const abstract = cleanText(result.abstract).slice(0, 220);

  if (abstract) {
    return `${result.publisher}${yearText} returned this as ${stanceText}: ${abstract}`;
  }

  return `${result.publisher}${yearText} returned this source as ${stanceText} for the matched claim.`;
}

function finalizeResult(
  result: Omit<ProviderResult, "credibility" | "relevance" | "summary"> & {
    abstract?: string;
    providerScore?: number;
    searchQuery: CitationQuery;
  }
): ProviderResult | null {
  if (!result.title || !result.url || !result.publisher) return null;
  const searchableText = `${result.title} ${result.abstract ?? ""}`;
  const anchorMatches = countAnchorMatches(searchableText, result.searchQuery.domainTerms);
  const meaningfulOverlap = Math.max(
    countTokenOverlap(searchableText, result.matchedClaim),
    countTokenOverlap(searchableText, result.searchQuery.query)
  );
  if (result.searchQuery.domainTerms.length > 0 && anchorMatches === 0) return null;
  const relevance = scoreRelevance({
    title: result.title,
    abstract: result.abstract,
    matchedClaim: result.matchedClaim,
    searchQuery: result.searchQuery.query,
    providerScore: result.providerScore
  });
  if (meaningfulOverlap < 2 || relevance < 55) return null;

  const credibility = scoreCredibility(result);

  return {
    ...result,
    doi: normalizeDoi(result.doi),
    credibility,
    relevance,
    summary: makeSummary({ ...result, stance: result.stance })
  };
}

export async function searchOpenAlex(
  citationQuery: CitationQuery,
  fetchJson: FetchJson
) {
  type OpenAlexResponse = {
    results?: Array<{
      display_name?: string;
      doi?: string;
      id?: string;
      publication_year?: number;
      type?: string;
      relevance_score?: number;
      abstract_inverted_index?: Record<string, number[]>;
      cited_by_count?: number;
      primary_location?: {
        landing_page_url?: string;
        source?: { display_name?: string; type?: string };
      };
      authorships?: Array<{ author?: { display_name?: string } }>;
    }>;
  };

  const url = new URL("https://api.openalex.org/works");
  url.searchParams.set("search", citationQuery.query);
  url.searchParams.set("per-page", "4");
  url.searchParams.set("sort", "relevance_score:desc");

  const json = await fetchJson<OpenAlexResponse>(url.toString());
  return (json.results ?? [])
    .map((item) => {
      const abstract = abstractFromInvertedIndex(item.abstract_inverted_index);
      const sourceType =
        item.type === "preprint"
          ? "preprint"
          : item.type === "book"
            ? "book"
            : item.type === "proceedings-article"
              ? "conference"
              : "journal";

      return finalizeResult({
        provider: "OpenAlex",
        title: cleanText(item.display_name),
        authors: authorsFromOpenAlex(item.authorships),
        publisher: cleanText(item.primary_location?.source?.display_name) || "OpenAlex indexed source",
        year: item.publication_year ?? null,
        url: item.doi ?? item.primary_location?.landing_page_url ?? item.id ?? "",
        doi: item.doi,
        sourceType,
        stance: citationQuery.stance,
        matchedClaim: citationQuery.matchedClaim,
        abstract,
        providerScore: item.relevance_score ?? item.cited_by_count,
        searchQuery: citationQuery
      });
    })
    .filter((item): item is ProviderResult => Boolean(item));
}

export async function searchCrossref(
  citationQuery: CitationQuery,
  fetchJson: FetchJson
) {
  type CrossrefResponse = {
    message?: {
      items?: Array<{
        title?: string[];
        author?: Array<{ given?: string; family?: string; name?: string }>;
        DOI?: string;
        URL?: string;
        type?: string;
        score?: number;
        publisher?: string;
        "container-title"?: string[];
        issued?: { "date-parts"?: number[][] };
        abstract?: string;
      }>;
    };
  };

  const url = new URL("https://api.crossref.org/works");
  url.searchParams.set("query", citationQuery.query);
  url.searchParams.set("rows", "4");
  url.searchParams.set("select", "title,author,DOI,URL,type,score,publisher,container-title,issued,abstract");

  const json = await fetchJson<CrossrefResponse>(url.toString());
  return (json.message?.items ?? [])
    .map((item) => {
      const year = item.issued?.["date-parts"]?.[0]?.[0] ?? null;
      const authors =
        item.author
          ?.map((author) =>
            cleanText(author.name ?? `${author.given ?? ""} ${author.family ?? ""}`)
          )
          .filter(Boolean)
          .slice(0, 5) ?? [];
      const sourceType =
        item.type === "book-chapter" || item.type === "book" ? "book" : "journal";

      return finalizeResult({
        provider: "Crossref",
        title: cleanText(item.title?.[0]),
        authors,
        publisher:
          cleanText(item["container-title"]?.[0]) ||
          cleanText(item.publisher) ||
          "Crossref indexed source",
        year,
        url: item.DOI ? `https://doi.org/${item.DOI}` : item.URL ?? "",
        doi: item.DOI,
        sourceType,
        stance: citationQuery.stance,
        matchedClaim: citationQuery.matchedClaim,
        abstract: cleanText(item.abstract),
        providerScore: item.score,
        searchQuery: citationQuery
      });
    })
    .filter((item): item is ProviderResult => Boolean(item));
}

export async function searchSemanticScholar(
  citationQuery: CitationQuery,
  fetchJson: FetchJson
) {
  type SemanticResponse = {
    data?: Array<{
      title?: string;
      authors?: Array<{ name?: string }>;
      year?: number;
      venue?: string;
      url?: string;
      abstract?: string;
      citationCount?: number;
      publicationTypes?: string[];
      externalIds?: { DOI?: string };
    }>;
  };

  const url = new URL("https://api.semanticscholar.org/graph/v1/paper/search");
  url.searchParams.set("query", citationQuery.query);
  url.searchParams.set("limit", "3");
  url.searchParams.set(
    "fields",
    "title,authors,year,venue,url,abstract,citationCount,publicationTypes,externalIds"
  );

  const json = await fetchJson<SemanticResponse>(url.toString());
  return (json.data ?? [])
    .map((item) => {
      const typeText = item.publicationTypes?.join(" ").toLowerCase() ?? "";
      const sourceType = typeText.includes("preprint")
        ? "preprint"
        : typeText.includes("conference")
          ? "conference"
          : "journal";

      return finalizeResult({
        provider: "Semantic Scholar",
        title: cleanText(item.title),
        authors:
          item.authors
            ?.map((author) => cleanText(author.name))
            .filter(Boolean)
            .slice(0, 5) ?? [],
        publisher: cleanText(item.venue) || "Semantic Scholar indexed source",
        year: item.year ?? null,
        url: item.externalIds?.DOI ? `https://doi.org/${item.externalIds.DOI}` : item.url ?? "",
        doi: item.externalIds?.DOI,
        sourceType,
        stance: citationQuery.stance,
        matchedClaim: citationQuery.matchedClaim,
        abstract: item.abstract,
        providerScore: item.citationCount,
        searchQuery: citationQuery
      });
    })
    .filter((item): item is ProviderResult => Boolean(item));
}

export async function searchPubMed(citationQuery: CitationQuery, fetchJson: FetchJson) {
  type SearchResponse = { esearchresult?: { idlist?: string[] } };
  type SummaryResponse = {
    result?: Record<
      string,
      | {
          title?: string;
          fulljournalname?: string;
          source?: string;
          pubdate?: string;
          authors?: Array<{ name?: string }>;
          articleids?: Array<{ idtype?: string; value?: string }>;
        }
      | string[]
    >;
  };

  const searchUrl = new URL("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi");
  searchUrl.searchParams.set("db", "pubmed");
  searchUrl.searchParams.set("retmode", "json");
  searchUrl.searchParams.set("retmax", "3");
  searchUrl.searchParams.set("term", citationQuery.query);

  const search = await fetchJson<SearchResponse>(searchUrl.toString());
  const ids = search.esearchresult?.idlist ?? [];
  if (ids.length === 0) return [];

  const summaryUrl = new URL("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi");
  summaryUrl.searchParams.set("db", "pubmed");
  summaryUrl.searchParams.set("retmode", "json");
  summaryUrl.searchParams.set("id", ids.join(","));

  const summary = await fetchJson<SummaryResponse>(summaryUrl.toString());

  return ids
    .map((id) => {
      const item = summary.result?.[id];
      if (!item || Array.isArray(item)) return null;
      const doi = item.articleids?.find((articleId) => articleId.idtype === "doi")?.value;
      const year = Number(item.pubdate?.match(/\d{4}/)?.[0]) || null;

      return finalizeResult({
        provider: "PubMed",
        title: cleanText(item.title),
        authors:
          item.authors
            ?.map((author) => cleanText(author.name))
            .filter(Boolean)
            .slice(0, 5) ?? [],
        publisher: cleanText(item.fulljournalname) || cleanText(item.source) || "PubMed",
        year,
        url: doi ? `https://doi.org/${doi}` : `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
        doi,
        sourceType: "journal",
        stance: citationQuery.stance,
        matchedClaim: citationQuery.matchedClaim,
        providerScore: 40,
        searchQuery: citationQuery
      });
    })
    .filter((item): item is ProviderResult => Boolean(item));
}
