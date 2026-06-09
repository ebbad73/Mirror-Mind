"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import type { AnalysisJson } from "@/lib/validation/schemas";
import { AnalysisPanel } from "./AnalysisPanel";
import { ArgumentMap } from "./ArgumentMap";
import { CitationPanel } from "./CitationPanel";
import { CollaborationPanel } from "./CollaborationPanel";
import { CounterArgumentCard } from "./CounterArgumentCard";
import { EmpathyLock } from "./EmpathyLock";
import { EvidenceGapList } from "./EvidenceGapList";
import { FallacyCard } from "./FallacyCard";
import {
  ClaimGenomePanel,
  EvidenceTriangulationPanel,
  LanguageProfilePanel,
  ReasoningImprovementTimeline,
  ReasoningReplayPanel,
  ReasoningRiskAuditPanel,
  RubricEvaluationPanel,
  type RevisionTimelineItem
} from "./FlagshipPanels";
import { FinalReport } from "./FinalReport";
import { PerspectiveArena } from "./PerspectiveArena";
import { ProviderStatus } from "./ProviderStatus";
import { RevisionCompare } from "./RevisionCompare";
import { SafetyNotice } from "./SafetyNotice";
import { ScoreCard } from "./ScoreCard";
import { VoiceAssistant } from "./VoiceAssistant";

export function SessionAnalysis({
  sessionId,
  originalInput,
  initialUnlocked,
  analysis,
  revisionTimeline = []
}: {
  sessionId: string;
  originalInput: string;
  initialUnlocked: boolean;
  analysis: AnalysisJson;
  revisionTimeline?: RevisionTimelineItem[];
}) {
  const [unlocked, setUnlocked] = useState(initialUnlocked);
  const counterargument = [
    analysis.strongestCounterargument.claim,
    ...analysis.strongestCounterargument.reasons
  ].join(" ");

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="premium-surface rounded-md border border-white/10 bg-white/[0.035] p-5 sm:p-6">
          <Badge>{analysis.mode.replaceAll("_", " ")}</Badge>
          {analysis.analysisMode && (
            <Badge className="ml-2 border-cyan-300/25 bg-cyan-300/10 text-cyan-50">
              Analysis mode: {analysis.analysisMode}
            </Badge>
          )}
          <h1 className="mt-4 text-3xl font-semibold sm:text-4xl">{analysis.title}</h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground">
            {analysis.summary}
          </p>
        </div>
        <SafetyNotice />
      </div>

      <div className="grid gap-6">
        <AnalysisPanel title="Original argument">
          <p className="text-sm leading-7 text-muted-foreground">{originalInput}</p>
        </AnalysisPanel>

        <LanguageProfilePanel analysis={analysis} />
        <ClaimGenomePanel analysis={analysis} />

        <AnalysisPanel title="Visual argument map">
          <ArgumentMap map={analysis.argumentMap} />
        </AnalysisPanel>

        <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
          <AnalysisPanel title="Main claim and support">
            <h3 className="text-lg font-semibold">{analysis.mainClaim}</h3>
            <div className="mt-5 space-y-3">
              {analysis.supportingReasons.map((reason) => (
                <div
                  key={reason.id}
                  className="rounded-md border border-violet-300/20 bg-violet-300/10 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium text-violet-50">{reason.text}</p>
                    <Badge>{reason.strength}/100</Badge>
                  </div>
                  <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                    {reason.assumptions.map((assumption) => (
                      <li key={assumption} className="border-l border-violet-200/30 pl-3">
                        {assumption}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </AnalysisPanel>

          <AnalysisPanel title="Reasoning scores">
            <div className="grid gap-3">
              <ScoreCard category="clarity" score={analysis.scores.clarity} />
              <ScoreCard category="evidence" score={analysis.scores.evidence} />
              <ScoreCard category="empathy" score={analysis.scores.empathy} />
            </div>
          </AnalysisPanel>
        </div>

        <ProviderStatus activeMode={analysis.analysisMode} />

        <EvidenceTriangulationPanel analysis={analysis} />

        <CitationPanel citations={analysis.citations} />

        <PerspectiveArena analysis={analysis} />

        <VoiceAssistant analysis={analysis} />

        <div className="grid gap-6 lg:grid-cols-2">
          <AnalysisPanel title="Possible hidden assumptions">
            <ul className="space-y-3 text-sm leading-6 text-muted-foreground">
              {analysis.hiddenAssumptions.length > 0 ? (
                analysis.hiddenAssumptions.map((item) => (
                  <li
                    key={item}
                    className="rounded-md border border-amber-300/20 bg-amber-300/10 p-3"
                  >
                    {item}
                  </li>
                ))
              ) : (
                <li className="rounded-md border border-white/10 bg-white/[0.03] p-3">
                  No major hidden assumption was detected.
                </li>
              )}
            </ul>
          </AnalysisPanel>
          <AnalysisPanel title="Evidence needed">
            <EvidenceGapList items={analysis.evidenceNeeded} />
          </AnalysisPanel>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <AnalysisPanel title="Strongest counterargument">
            <CounterArgumentCard counterargument={analysis.strongestCounterargument} />
          </AnalysisPanel>
          <AnalysisPanel title="Possible fallacies">
            <div className="space-y-3">
              {analysis.possibleFallacies.length > 0 ? (
                analysis.possibleFallacies.map((fallacy) => (
                  <FallacyCard key={fallacy.name} {...fallacy} />
                ))
              ) : (
                <div className="rounded-md border border-white/10 bg-white/[0.03] p-4 text-sm leading-6 text-muted-foreground">
                  No obvious fallacy detected. This does not prove the argument is
                  correct; it means the current analysis did not find a clear
                  fallacy pattern.
                </div>
              )}
            </div>
          </AnalysisPanel>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <AnalysisPanel title="Tone and bias indicators">
            <div className="rounded-md border border-white/10 bg-white/[0.04] p-4">
              <p className="font-medium">{analysis.emotionalTone.primaryTone}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Intensity: {analysis.emotionalTone.intensity}/100
              </p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                {analysis.emotionalTone.notes}
              </p>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              {analysis.biasIndicators.map((item) => (
                <li key={item} className="border-l border-cyan-200/30 pl-3">
                  {item}
                </li>
              ))}
            </ul>
          </AnalysisPanel>
          <AnalysisPanel title="Reflection questions">
            <ul className="space-y-3 text-sm leading-6 text-muted-foreground">
              {analysis.reflectionQuestions.map((item) => (
                <li key={item} className="rounded-md border border-white/10 bg-white/[0.04] p-3">
                  {item}
                </li>
              ))}
            </ul>
          </AnalysisPanel>
        </div>

        <ReasoningRiskAuditPanel analysis={analysis} />

        <ReasoningReplayPanel analysis={analysis} />

        <RubricEvaluationPanel analysis={analysis} />

        <ReasoningImprovementTimeline
          current={analysis}
          revisions={revisionTimeline}
        />

        <RevisionCompare
          sessionId={sessionId}
          originalInput={originalInput}
          analysis={analysis}
        />

        <CollaborationPanel sessionId={sessionId} />

        <EmpathyLock
          sessionId={sessionId}
          initialUnlocked={unlocked}
          counterargument={counterargument}
          initialInputLanguage={analysis.languageProfile?.selectedInputLanguage}
          initialOutputLanguage={analysis.languageProfile?.outputLanguage}
          onUnlocked={() => setUnlocked(true)}
        />

        {unlocked ? (
          <FinalReport analysis={analysis} />
        ) : (
          <div className="rounded-md border border-dashed border-white/15 bg-white/[0.03] p-6 text-sm text-muted-foreground">
            The final report remains locked until a fair steelman attempt passes.
          </div>
        )}
      </div>
    </div>
  );
}
