"use client";

import { useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AnalysisJson } from "@/lib/validation/schemas";

function speak(text: string) {
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.95;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
}

export function VoiceAssistant({ analysis }: { analysis: AnalysisJson }) {
  const [speakingLabel, setSpeakingLabel] = useState("");
  const available =
    typeof window !== "undefined" && "speechSynthesis" in window;

  function read(label: string, text: string) {
    if (!available) return;
    setSpeakingLabel(label);
    speak(text);
  }

  function stop() {
    window.speechSynthesis.cancel();
    setSpeakingLabel("");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Volume2 className="h-5 w-5 text-cyan-200" />
          Voice assistant
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm leading-6 text-muted-foreground">
          Listen to the analysis while revising or preparing your steelman.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={!available}
            onClick={() => read("summary", analysis.summary)}
          >
            Read summary
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={!available}
            onClick={() =>
              read(
                "counterargument",
                [
                  analysis.strongestCounterargument.claim,
                  ...analysis.strongestCounterargument.reasons,
                  analysis.strongestCounterargument.whyItMatters
                ].join(" ")
              )
            }
          >
            Read counterargument
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={!available}
            onClick={() =>
              read("questions", analysis.reflectionQuestions.join(" "))
            }
          >
            Read questions
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={stop}>
            <VolumeX className="h-4 w-4" />
            Stop
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          {available
            ? speakingLabel
              ? `Reading ${speakingLabel}.`
              : "Ready to read aloud."
            : "Speech output is not available in this browser."}
        </p>
      </CardContent>
    </Card>
  );
}
