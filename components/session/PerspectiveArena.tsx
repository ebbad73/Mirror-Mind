"use client";

import { useState } from "react";
import {
  BookOpenCheck,
  HeartHandshake,
  Scale,
  Users,
  Vote
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AnalysisJson } from "@/lib/validation/schemas";

const lenses = [
  {
    id: "professor",
    label: "Professor",
    icon: BookOpenCheck,
    angle: "academic standards and learning outcomes",
    question: (analysis: AnalysisJson) =>
      `What evidence would convince a professor that "${analysis.mainClaim}" improves learning rather than only sounding fair?`,
    pressure: (analysis: AnalysisJson) =>
      analysis.evidenceNeeded[0] ??
      "The argument needs stronger academic evidence and measurable outcomes.",
    move: () =>
      "Define the learning objective, then add a measurable standard for judging whether the policy works."
  },
  {
    id: "debate_judge",
    label: "Debate judge",
    icon: Scale,
    angle: "logical burden of proof",
    question: (analysis: AnalysisJson) =>
      `Which premise carries the most burden of proof in "${analysis.mainClaim}"?`,
    pressure: (analysis: AnalysisJson) =>
      analysis.hiddenAssumptions[0] ??
      "The judge will press the weakest unstated assumption behind the claim.",
    move: (analysis: AnalysisJson) =>
      `Turn "${analysis.supportingReasons[0]?.text ?? "the main reason"}" into a testable premise before adding more claims.`
  },
  {
    id: "friend",
    label: "Friend",
    icon: HeartHandshake,
    angle: "human stakes and tone",
    question: () =>
      "How would this argument land emotionally on someone affected by the decision?",
    pressure: (analysis: AnalysisJson) =>
      `The tone is ${analysis.emotionalTone.primaryTone.toLowerCase()}, so the human cost and wording matter as much as the logic.`,
    move: () =>
      "Add one sentence that acknowledges the people who may lose something if your view wins."
  },
  {
    id: "neutral_mediator",
    label: "Mediator",
    icon: Users,
    angle: "shared interests and compromise",
    question: () =>
      "Where is the shared interest between the original claim and the strongest opposing view?",
    pressure: (analysis: AnalysisJson) =>
      `The mediator will compare your claim against this concern: ${analysis.strongestCounterargument.claim}`,
    move: () =>
      "Name the shared goal first, then propose a guardrail that both sides could accept."
  },
  {
    id: "political_opponent",
    label: "Opponent",
    icon: Vote,
    angle: "the strongest opposing values",
    question: () =>
      "Which value does the opposing side think your argument sacrifices?",
    pressure: (analysis: AnalysisJson) =>
      analysis.strongestCounterargument.whyItMatters,
    move: (analysis: AnalysisJson) =>
      `Steelman "${analysis.strongestCounterargument.claim}" before defending your preferred tradeoff.`
  }
];

function buildLensPrompt(analysis: AnalysisJson, lens: (typeof lenses)[number]) {
  return {
    pressureQuestion: lens.question(analysis),
    pressurePoint: lens.pressure(analysis),
    bestMove: lens.move(analysis)
  };
}

export function PerspectiveArena({ analysis }: { analysis: AnalysisJson }) {
  const [activeLens, setActiveLens] = useState(lenses[0]);
  const details = buildLensPrompt(analysis, activeLens);
  const Icon = activeLens.icon;

  return (
    <Card className="border-cyan-300/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="h-5 w-5 text-cyan-200" />
          Perspective Arena
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm leading-6 text-muted-foreground">
          Test the same argument through multiple opponent lenses before you
          revise it.
        </p>
        <div className="flex flex-wrap gap-2">
          {lenses.map((lens) => {
            const LensIcon = lens.icon;
            return (
              <Button
                key={lens.id}
                type="button"
                size="sm"
                variant={activeLens.id === lens.id ? "default" : "secondary"}
                onClick={() => setActiveLens(lens)}
              >
                <LensIcon className="h-4 w-4" />
                {lens.label}
              </Button>
            );
          })}
        </div>
        <div className="rounded-md border border-white/10 bg-white/[0.04] p-4">
          <Badge>{activeLens.angle}</Badge>
          <h3 className="mt-4 text-lg font-semibold">{details.pressureQuestion}</h3>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="rounded-md border border-amber-300/20 bg-amber-300/10 p-3">
              <p className="text-sm font-medium text-amber-50">Pressure point</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {details.pressurePoint}
              </p>
            </div>
            <div className="rounded-md border border-emerald-300/20 bg-emerald-300/10 p-3">
              <p className="text-sm font-medium text-emerald-50">Best next move</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {details.bestMove}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
