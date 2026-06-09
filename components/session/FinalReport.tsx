import type { AnalysisJson } from "@/lib/validation/schemas";
import { AnalysisPanel } from "./AnalysisPanel";
import { ReportExportActions } from "./ReportExportActions";
import { ScoreCard } from "./ScoreCard";

export function FinalReport({ analysis }: { analysis: AnalysisJson }) {
  return (
    <AnalysisPanel title="Final reasoning report">
      <div className="print-report">
        <div className="mb-5 flex flex-col gap-4 rounded-md border border-white/10 bg-white/[0.035] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-cyan-50">Export console</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Saved reflection summary for review, study, or debate prep.
            </p>
          </div>
          <ReportExportActions analysis={analysis} />
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <ScoreCard category="clarity" score={analysis.scores.clarity} />
          <ScoreCard category="evidence" score={analysis.scores.evidence} />
          <ScoreCard category="empathy" score={analysis.scores.empathy} />
          <ScoreCard category="biasAwareness" score={analysis.scores.biasAwareness} />
          <ScoreCard
            category="counterargumentHandling"
            score={analysis.scores.counterargumentHandling}
          />
        </div>
        <div className="mt-5 rounded-md border border-cyan-300/20 bg-cyan-300/10 p-4 text-sm leading-6 text-muted-foreground">
          The final report is unlocked because you represented the opposing side
          fairly enough to continue. Revisit the reflection questions before
          deciding how strongly to hold the claim.
        </div>
      </div>
    </AnalysisPanel>
  );
}
