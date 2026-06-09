"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { featureFlags } from "@/lib/analysis/feature-flags";
import type {
  AnalysisJson,
  RevisionSummaryJson
} from "@/lib/validation/schemas";
import { AnalysisPanel } from "./AnalysisPanel";

export type RevisionTimelineItem = {
  id: string;
  title: string;
  revisionNumber: number;
  createdAt: string;
  revisionSummary: RevisionSummaryJson | null;
};

function humanize(value: string | undefined | null) {
  return (value ?? "unknown").replaceAll("_", " ");
}

function compactDelta(value: number) {
  if (value > 0) return `+${value}`;
  return String(value);
}

export function LanguageProfilePanel({ analysis }: { analysis: AnalysisJson }) {
  if (!featureFlags.bilingualMode || !analysis.languageProfile) return null;
  const profile = analysis.languageProfile;

  return (
    <AnalysisPanel title="Language Profile">
      <div className="grid gap-3 md:grid-cols-4">
        <div className="rounded-md border border-white/10 bg-white/[0.035] p-3">
          <p className="text-xs text-muted-foreground">Detected</p>
          <p className="mt-1 font-semibold">{humanize(profile.detectedInputLanguage)}</p>
        </div>
        <div className="rounded-md border border-white/10 bg-white/[0.035] p-3">
          <p className="text-xs text-muted-foreground">Selected</p>
          <p className="mt-1 font-semibold">{humanize(profile.selectedInputLanguage)}</p>
        </div>
        <div className="rounded-md border border-white/10 bg-white/[0.035] p-3">
          <p className="text-xs text-muted-foreground">Output</p>
          <p className="mt-1 font-semibold">{humanize(profile.outputLanguage)}</p>
        </div>
        <div className="rounded-md border border-white/10 bg-white/[0.035] p-3">
          <p className="text-xs text-muted-foreground">Confidence</p>
          <p className="mt-1 font-semibold">{profile.confidence}/100</p>
        </div>
      </div>
      {profile.detectedInputLanguage !== "english" && (
        <div className="mt-4 rounded-md border border-amber-300/20 bg-amber-300/10 p-4">
          <p className="text-sm font-medium text-amber-50">Normalized English</p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {profile.normalizedEnglishText}
          </p>
          {profile.translationWarnings.map((warning) => (
            <p key={warning} className="mt-2 text-xs text-amber-100/80">
              {warning}
            </p>
          ))}
        </div>
      )}
    </AnalysisPanel>
  );
}

export function ClaimGenomePanel({ analysis }: { analysis: AnalysisJson }) {
  if (!featureFlags.claimGenome || !analysis.claimGenome) return null;

  return (
    <AnalysisPanel title="Claim Genome">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge>dominant: {humanize(analysis.claimGenome.dominantClaimType)}</Badge>
        <span className="text-sm text-muted-foreground">{analysis.claimGenome.notes}</span>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {analysis.claimGenome.claims.map((claim) => (
          <div
            key={claim.id}
            className="rounded-md border border-white/10 bg-white/[0.035] p-4"
          >
            <div className="flex flex-wrap gap-2">
              <Badge>{humanize(claim.type)}</Badge>
              <Badge className="bg-white/[0.04]">{humanize(claim.evidenceNeed)}</Badge>
              {claim.citationEligible && (
                <Badge className="border-emerald-300/25 bg-emerald-300/10 text-emerald-50">
                  citation eligible
                </Badge>
              )}
            </div>
            <p className="mt-3 text-sm font-medium leading-6">{claim.text}</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {claim.explanation}
            </p>
          </div>
        ))}
      </div>
    </AnalysisPanel>
  );
}

export function EvidenceTriangulationPanel({ analysis }: { analysis: AnalysisJson }) {
  if (!featureFlags.evidenceTriangulation || !analysis.evidenceTriangulation) {
    return null;
  }
  const evidence = analysis.evidenceTriangulation;

  return (
    <AnalysisPanel title="Evidence Triangulation">
      <div className="grid gap-3 md:grid-cols-4">
        {[
          ["Supports", evidence.supportCount],
          ["Challenges", evidence.challengeCount],
          ["Context", evidence.contextCount],
          ["Unmatched", evidence.emptyCount]
        ].map(([label, value]) => (
          <div key={label} className="metric-tile rounded-md p-3">
            <p className="text-2xl font-semibold text-white">{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Badge>{humanize(evidence.overallSupportLabel)}</Badge>
        <Badge>confidence: {evidence.evidenceConfidence}</Badge>
        <Badge>disagreement: {evidence.disagreementLevel}</Badge>
        <Badge>depth: {evidence.researchDepth}</Badge>
      </div>
      <p className="mt-4 text-sm leading-6 text-muted-foreground">{evidence.summary}</p>
      {evidence.claimBreakdown.length > 0 && (
        <div className="mt-4 space-y-2">
          {evidence.claimBreakdown.map((claim) => (
            <div
              key={claim.claimId}
              className="rounded-md border border-white/10 bg-white/[0.03] p-3 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{claim.label}</p>
                <p className="text-muted-foreground">
                  {claim.supportCount} support / {claim.challengeCount} challenge /{" "}
                  {claim.contextCount} context
                </p>
              </div>
              <p className="mt-2 leading-6 text-muted-foreground">{claim.claimText}</p>
            </div>
          ))}
        </div>
      )}
    </AnalysisPanel>
  );
}

export function ReasoningRiskAuditPanel({ analysis }: { analysis: AnalysisJson }) {
  if (!featureFlags.reasoningRiskAudit || !analysis.reasoningRiskAudit) return null;

  return (
    <AnalysisPanel title="Reasoning Risk Audit">
      <div className="mb-4 flex flex-wrap gap-2">
        <Badge>reliability: {analysis.reasoningRiskAudit.reliabilityLevel}</Badge>
        <span className="text-sm text-muted-foreground">
          {analysis.reasoningRiskAudit.recommendedNextStep}
        </span>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {analysis.reasoningRiskAudit.risks.map((risk) => (
          <div
            key={`${risk.type}-${risk.explanation}`}
            className="rounded-md border border-rose-300/20 bg-rose-300/10 p-4"
          >
            <div className="flex flex-wrap gap-2">
              <Badge>{humanize(risk.type)}</Badge>
              <Badge className="bg-white/[0.04]">{risk.severity}</Badge>
            </div>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {risk.explanation}
            </p>
          </div>
        ))}
      </div>
    </AnalysisPanel>
  );
}

export function ReasoningReplayPanel({ analysis }: { analysis: AnalysisJson }) {
  if (!featureFlags.reasoningReplay || !analysis.reasoningReplay) return null;

  return (
    <AnalysisPanel title="Reasoning Replay">
      <p className="mb-5 text-sm leading-6 text-muted-foreground">
        {analysis.reasoningReplay.summary}
      </p>
      <div className="space-y-3">
        {analysis.reasoningReplay.rounds.map((round, index) => (
          <div key={round.id} className="flex gap-3">
            <div className="flex w-8 shrink-0 justify-center">
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-cyan-300/30 bg-cyan-300/10 text-xs font-semibold text-cyan-50">
                {index + 1}
              </span>
            </div>
            <div className="flex-1 rounded-md border border-white/10 bg-white/[0.035] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">{round.title}</p>
                <Badge>{humanize(round.type)}</Badge>
                <Badge className="bg-white/[0.04]">{humanize(round.status)}</Badge>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {round.content}
              </p>
            </div>
          </div>
        ))}
      </div>
    </AnalysisPanel>
  );
}

export function RubricEvaluationPanel({ analysis }: { analysis: AnalysisJson }) {
  if (!featureFlags.rubricMode || !analysis.rubricEvaluation) return null;
  const rubric = analysis.rubricEvaluation;

  return (
    <AnalysisPanel title="Rubric Evaluation">
      <div className="mb-4 rounded-md border border-cyan-300/20 bg-cyan-300/10 p-4">
        <p className="text-2xl font-semibold text-white">
          {rubric.awardedMarks}/{rubric.totalMarks}
        </p>
        <p className="text-sm text-muted-foreground">{rubric.percentage}% awarded</p>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {rubric.teacherStyleFeedback}
        </p>
      </div>
      <div className="space-y-3">
        {rubric.criteria.map((criterion) => (
          <div
            key={criterion.name}
            className="rounded-md border border-white/10 bg-white/[0.035] p-4"
          >
            <div className="flex flex-wrap justify-between gap-2">
              <p className="font-medium">{criterion.name}</p>
              <Badge>
                {criterion.awardedMarks}/{criterion.maxMarks}
              </Badge>
            </div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {criterion.feedback}
            </p>
          </div>
        ))}
      </div>
    </AnalysisPanel>
  );
}

export function ReasoningImprovementTimeline({
  current,
  revisions
}: {
  current: AnalysisJson;
  revisions: RevisionTimelineItem[];
}) {
  if (!featureFlags.revisionTimeline) return null;
  const visibleRevisions = revisions.filter((revision) => revision.revisionNumber > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reasoning Improvement Timeline</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {current.revisionSummary && (
          <div className="rounded-md border border-cyan-300/20 bg-cyan-300/10 p-4">
            <p className="font-semibold">Current revision summary</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {current.revisionSummary.summary}
            </p>
          </div>
        )}
        {visibleRevisions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No linked revisions yet. Use Revision Lab to create a child session.
          </p>
        ) : (
          visibleRevisions.map((revision) => (
            <div
              key={revision.id}
              className="rounded-md border border-white/10 bg-white/[0.035] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <Badge>revision {revision.revisionNumber}</Badge>
                  <p className="mt-2 font-semibold">{revision.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(revision.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Link className="text-sm font-medium text-cyan-100" href={`/session/${revision.id}`}>
                  Open
                </Link>
              </div>
              {revision.revisionSummary && (
                <div className="mt-3 grid gap-2 sm:grid-cols-5">
                  {Object.entries(revision.revisionSummary.scoreDelta).map(([key, value]) => (
                    <div key={key} className="rounded-md bg-black/20 p-2 text-xs">
                      <p className="text-muted-foreground">{humanize(key)}</p>
                      <p className={value >= 0 ? "text-emerald-200" : "text-rose-200"}>
                        {compactDelta(value)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
