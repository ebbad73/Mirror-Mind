"use client";

import { useMemo, useState } from "react";
import { Clipboard, ExternalLink, Library, SearchX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CitationReportJson, CitationSourceJson } from "@/lib/validation/schemas";
import { AnalysisPanel } from "./AnalysisPanel";

const filters = ["all", "supports", "challenges", "context"] as const;
type Filter = (typeof filters)[number];

const filterLabels: Record<Filter, string> = {
  all: "All",
  supports: "Supports",
  challenges: "Challenges",
  context: "Context"
};

const stanceStyles: Record<CitationSourceJson["stance"], string> = {
  supports: "border-emerald-300/25 bg-emerald-300/10 text-emerald-50",
  challenges: "border-rose-300/25 bg-rose-300/10 text-rose-50",
  context: "border-cyan-300/25 bg-cyan-300/10 text-cyan-50"
};

const credibilityStyles: Record<CitationSourceJson["credibility"], string> = {
  high: "border-emerald-300/25 bg-emerald-300/10 text-emerald-50",
  medium: "border-amber-300/25 bg-amber-300/10 text-amber-50",
  low: "border-white/15 bg-white/[0.05] text-muted-foreground"
};

function formatAuthors(source: CitationSourceJson) {
  if (source.authors.length === 0) return source.publisher;
  if (source.authors.length === 1) return source.authors[0];
  if (source.authors.length === 2) return source.authors.join(" and ");
  return `${source.authors[0]} et al.`;
}

function citationText(source: CitationSourceJson) {
  const year = source.year ? ` (${source.year}).` : ".";
  const doi = source.doi ? ` DOI: ${source.doi}.` : "";
  return `${formatAuthors(source)}${year} ${source.title}. ${source.publisher}.${doi} ${source.url}`;
}

export function CitationPanel({ citations }: { citations?: CitationReportJson }) {
  const [activeFilter, setActiveFilter] = useState<Filter>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredSources = useMemo(() => {
    if (!citations) return [];
    if (activeFilter === "all") return citations.sources;
    return citations.sources.filter((source) => source.stance === activeFilter);
  }, [activeFilter, citations]);

  async function copyCitation(source: CitationSourceJson) {
    await navigator.clipboard.writeText(citationText(source));
    setCopiedId(source.id);
    window.setTimeout(() => setCopiedId(null), 1600);
  }

  return (
    <AnalysisPanel title="Evidence & citations">
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-sm font-medium text-cyan-50">
            <Library className="h-4 w-4" />
            Real source lookup
          </div>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Sources are retrieved from scholarly metadata APIs and may not cover every
            claim. MirrorMind only shows citations returned by source providers.
          </p>
        </div>
        {citations && (
          <Badge>
            {citations.status} - {citations.sources.length} source
            {citations.sources.length === 1 ? "" : "s"}
          </Badge>
        )}
      </div>

      {!citations || citations.status === "unavailable" ? (
        <div className="rounded-md border border-dashed border-white/15 bg-white/[0.03] p-5 text-sm leading-6 text-muted-foreground">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <SearchX className="h-4 w-4" />
            Sources unavailable right now
          </div>
          <p className="mt-2">
            The reasoning analysis completed, but source lookup could not return
            citations for this session.
          </p>
          {citations?.providerIssues[0] && (
            <p className="mt-2 text-xs text-muted-foreground">
              {citations.providerIssues[0]}
            </p>
          )}
        </div>
      ) : citations.sources.length === 0 ? (
        <div className="rounded-md border border-dashed border-white/15 bg-white/[0.03] p-5 text-sm leading-6 text-muted-foreground">
          No reliable scholarly sources were found for the extracted claims.
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            {filters.map((filter) => (
              <Button
                key={filter}
                type="button"
                size="sm"
                variant={activeFilter === filter ? "default" : "secondary"}
                onClick={() => setActiveFilter(filter)}
              >
                {filterLabels[filter]}
              </Button>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {filteredSources.map((source) => (
              <article
                key={source.id}
                className="premium-surface rounded-md border border-white/10 bg-white/[0.045] p-4 shadow-[0_14px_60px_rgba(0,0,0,0.18)] transition hover:border-cyan-200/20 hover:bg-white/[0.06]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={stanceStyles[source.stance]}>
                    {source.stance}
                  </Badge>
                  <Badge className={credibilityStyles[source.credibility]}>
                    {source.credibility} credibility
                  </Badge>
                  <Badge>{source.relevance}/100 relevance</Badge>
                </div>
                <h3 className="mt-3 text-base font-semibold leading-6 text-foreground">
                  {source.title}
                </h3>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">
                  {formatAuthors(source)}
                  {source.year ? ` - ${source.year}` : ""} - {source.publisher}
                </p>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  {source.summary}
                </p>
                <div className="mt-3 rounded-md border border-white/10 bg-black/24 p-3 text-xs leading-5 text-muted-foreground">
                  Matched claim: {source.matchedClaim}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => window.open(source.url, "_blank", "noopener,noreferrer")}
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open source
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => copyCitation(source)}
                  >
                    <Clipboard className="h-4 w-4" />
                    {copiedId === source.id ? "Copied" : "Copy citation"}
                  </Button>
                </div>
              </article>
            ))}
          </div>

          {citations.providerIssues.length > 0 && (
            <p className="mt-4 text-xs leading-5 text-muted-foreground">
              Partial lookup note: {citations.providerIssues[0]}
            </p>
          )}
        </>
      )}
    </AnalysisPanel>
  );
}
