"use client";

import { useState } from "react";
import { CheckCircle2, Circle, Lock, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import type { AnalyzeRequest, SteelmanEvaluationJson } from "@/lib/validation/schemas";

type InputLanguage = NonNullable<AnalyzeRequest["inputLanguage"]>;
type OutputLanguage = NonNullable<AnalyzeRequest["outputLanguage"]>;

const rebuttalPhrases = [
  "but i still",
  "however i",
  "my view is",
  "i disagree",
  "they are wrong",
  "this is false"
];

function keywords(text: string) {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 5)
  );
}

function SteelmanChecklist({
  userText,
  counterargument
}: {
  userText: string;
  counterargument: string;
}) {
  const counterKeywords = keywords(counterargument);
  const userKeywords = keywords(userText);
  const overlap = [...counterKeywords].filter((word) => userKeywords.has(word)).length;
  const lowerText = userText.toLowerCase();

  const items = [
    {
      label: "Uses enough detail",
      done: userText.trim().length >= 90
    },
    {
      label: "Includes the opposing side's key ideas",
      done: overlap >= 3
    },
    {
      label: "Avoids immediate rebuttal language",
      done: !rebuttalPhrases.some((phrase) => lowerText.includes(phrase))
    },
    {
      label: "Keeps a respectful, neutral frame",
      done: !/(stupid|ridiculous|idiot|nonsense)/i.test(userText)
    }
  ];

  return (
    <div className="grid gap-2 rounded-md border border-white/10 bg-white/[0.03] p-3 sm:grid-cols-2">
      {items.map((item) => {
        const Icon = item.done ? CheckCircle2 : Circle;
        return (
          <div key={item.label} className="flex items-center gap-2 text-sm">
            <Icon
              className={`h-4 w-4 shrink-0 ${
                item.done ? "text-emerald-200" : "text-muted-foreground"
              }`}
            />
            <span className={item.done ? "text-foreground" : "text-muted-foreground"}>
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function EmpathyLock({
  sessionId,
  initialUnlocked,
  counterargument,
  initialInputLanguage = "auto",
  initialOutputLanguage = "english",
  onUnlocked
}: {
  sessionId: string;
  initialUnlocked: boolean;
  counterargument: string;
  initialInputLanguage?: InputLanguage;
  initialOutputLanguage?: OutputLanguage;
  onUnlocked: () => void;
}) {
  const [userText, setUserText] = useState("");
  const [inputLanguage, setInputLanguage] = useState<InputLanguage>(initialInputLanguage);
  const [outputLanguage, setOutputLanguage] = useState<OutputLanguage>(initialOutputLanguage);
  const [evaluation, setEvaluation] = useState<SteelmanEvaluationJson | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [unlocked, setUnlocked] = useState(initialUnlocked);

  async function submit() {
    setIsSubmitting(true);
    setError("");

    const response = await fetch(`/api/sessions/${sessionId}/steelman`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userText, inputLanguage, outputLanguage })
    });

    const data = await response.json();
    setIsSubmitting(false);

    if (!response.ok) {
      setError(data.error ?? "Unable to evaluate your steelman.");
      return;
    }

    setEvaluation(data.evaluation);
    if (data.unlocked) {
      setUnlocked(true);
      onUnlocked();
    }
  }

  return (
    <Card className={unlocked ? "border-emerald-300/25" : "border-cyan-300/25"}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {unlocked ? (
            <Unlock className="h-5 w-5 text-emerald-200" />
          ) : (
            <Lock className="h-5 w-5 text-cyan-200" />
          )}
          Empathy Lock
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-6 text-muted-foreground">
          Before you continue, represent the opposing side fairly. You do not
          have to agree with it. You only have to show that you understand it.
        </p>
        <div className="mt-4 rounded-md border border-rose-300/20 bg-rose-300/10 p-4 text-sm leading-6 text-rose-50">
          {counterargument}
        </div>
        {!unlocked && (
          <div className="mt-4 space-y-3">
            <SteelmanChecklist userText={userText} counterargument={counterargument} />
            <Textarea
              value={userText}
              onChange={(event) => setUserText(event.target.value)}
              placeholder="Write the strongest fair version of the opposing argument..."
              className="min-h-[160px]"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={inputLanguage}
                onChange={(event) => setInputLanguage(event.target.value as InputLanguage)}
                className="h-10 rounded-md border border-white/10 bg-white/[0.04] px-3 text-sm text-white"
              >
                <option value="auto">Auto detect</option>
                <option value="english">English</option>
                <option value="urdu">Urdu</option>
                <option value="roman_urdu">Roman Urdu</option>
                <option value="mixed">Mixed</option>
              </select>
              <select
                value={outputLanguage}
                onChange={(event) => setOutputLanguage(event.target.value as OutputLanguage)}
                className="h-10 rounded-md border border-white/10 bg-white/[0.04] px-3 text-sm text-white"
              >
                <option value="english">English feedback</option>
                <option value="urdu">Urdu feedback</option>
                <option value="bilingual">Bilingual feedback</option>
              </select>
            </div>
            {error && <p className="text-sm text-rose-200">{error}</p>}
            <Button
              onClick={submit}
              disabled={isSubmitting || userText.trim().length < 30}
            >
              {isSubmitting ? "Evaluating..." : "Evaluate steelman"}
            </Button>
          </div>
        )}
        {evaluation && (
          <div className="mt-5 rounded-md border border-white/10 bg-white/[0.04] p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-medium">
                {evaluation.passed ? "Passed" : "Needs revision"}
              </p>
              <p className="text-sm text-cyan-100">{evaluation.empathyScore}/100</p>
            </div>
            <Progress value={evaluation.empathyScore} className="mt-3" />
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {evaluation.feedback}
            </p>
            {evaluation.missingElements.length > 0 && (
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {evaluation.missingElements.map((item) => (
                  <li key={item} className="border-l border-cyan-200/30 pl-3">
                    {item}
                  </li>
                ))}
              </ul>
            )}
            {!evaluation.passed && (
              <p className="mt-3 rounded-md border border-cyan-300/20 bg-cyan-300/10 p-3 text-sm leading-6 text-cyan-50">
                {evaluation.improvedExample}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
