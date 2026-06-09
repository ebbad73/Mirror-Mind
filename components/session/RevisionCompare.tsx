"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils/cn";
import {
  modes,
  opponentTypes,
  type AnalysisJson,
} from "@/lib/validation/schemas";
import { OpponentSelector } from "./OpponentSelector";
import { VoiceInputButton } from "./VoiceInputButton";

type Opponent = (typeof opponentTypes)[number];

const scoreLabels: Array<[keyof AnalysisJson["scores"], string]> = [
  ["clarity", "Clarity"],
  ["evidence", "Evidence"],
  ["empathy", "Empathy"],
  ["biasAwareness", "Bias awareness"],
  ["counterargumentHandling", "Counterargument handling"]
];

function deltaLabel(delta: number) {
  if (delta > 0) return `+${delta}`;
  return String(delta);
}

export function RevisionCompare({
  sessionId,
  originalInput,
  analysis
}: {
  sessionId: string;
  originalInput: string;
  analysis: AnalysisJson;
}) {
  const [draft, setDraft] = useState(originalInput);
  const [opponentType, setOpponentType] = useState<Opponent>("logical_critic");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    sessionId: string;
    analysis: AnalysisJson;
  } | null>(null);

  const mode = useMemo(
    () =>
      modes.includes(analysis.mode as (typeof modes)[number])
        ? (analysis.mode as (typeof modes)[number])
        : "debate",
    [analysis.mode]
  );

  async function submitRevision() {
    setIsLoading(true);
    setError("");
    setResult(null);

    const response = await fetch(`/api/sessions/${sessionId}/revision`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: draft,
        mode,
        opponentType,
        inputLanguage: analysis.languageProfile?.selectedInputLanguage ?? "auto",
        outputLanguage: analysis.languageProfile?.outputLanguage ?? "english"
      })
    });
    const data = await response.json();
    setIsLoading(false);

    if (!response.ok) {
      setError(data.error ?? "Unable to analyze the revision.");
      return;
    }

    setResult({ sessionId: data.sessionId, analysis: data.analysis });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-cyan-200" />
          Revision Lab
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm leading-6 text-muted-foreground">
          Rewrite the argument after reviewing the critique, then compare the
          new reasoning scores against the original.
        </p>
        <Textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          className="min-h-[150px]"
        />
        <VoiceInputButton
          onTranscript={(transcript) =>
            setDraft((current) =>
              current ? `${current.trim()} ${transcript}` : transcript
            )
          }
        />
        <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <label className="mb-2 block text-sm font-medium">Opponent lens</label>
            <OpponentSelector value={opponentType} onChange={setOpponentType} />
          </div>
          <Button
            type="button"
            onClick={submitRevision}
            disabled={isLoading || draft.trim().length < 20}
          >
            {isLoading ? "Analyzing..." : "Compare revision"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
        {error && <p className="text-sm text-rose-200">{error}</p>}
        {result && (
          <div className="rounded-md border border-cyan-300/20 bg-cyan-300/10 p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <Badge className="border-cyan-300/25 bg-cyan-300/10 text-cyan-50">
                  New analysis ready
                </Badge>
                <h3 className="mt-2 font-semibold">{result.analysis.title}</h3>
              </div>
              <Link
                href={`/session/${result.sessionId}`}
                className={cn(buttonVariants({ size: "sm" }))}
              >
                Open revision
              </Link>
            </div>
            <div className="grid gap-2 md:grid-cols-5">
              {scoreLabels.map(([key, label]) => {
                const before = analysis.scores[key];
                const after = result.analysis.scores[key];
                const delta = after - before;

                return (
                  <div
                    key={key}
                    className="rounded-md border border-white/10 bg-black/20 p-3"
                  >
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="mt-2 text-xl font-semibold">
                      {before} <span className="text-muted-foreground">to</span> {after}
                    </p>
                    <p
                      className={`mt-1 text-sm ${
                        delta >= 0 ? "text-emerald-200" : "text-rose-200"
                      }`}
                    >
                      {deltaLabel(delta)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
