import { Progress } from "@/components/ui/progress";
import {
  getScoreDescription,
  getScoreLabel,
  type ScoreCategory
} from "@/lib/utils/scores";

const names: Record<ScoreCategory, string> = {
  clarity: "Clarity",
  evidence: "Evidence",
  empathy: "Empathy",
  biasAwareness: "Bias awareness",
  counterargumentHandling: "Counterargument handling"
};

export function ScoreCard({
  category,
  score
}: {
  category: ScoreCategory;
  score: number;
}) {
  return (
    <div className="metric-tile rounded-md p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium">{names[category]}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {getScoreDescription(score, category)}
          </p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-semibold">{score}</div>
          <div className="text-xs text-cyan-100">{getScoreLabel(score)}</div>
        </div>
      </div>
      <Progress value={score} className="mt-4" />
    </div>
  );
}
