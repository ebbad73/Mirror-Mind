"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Gauge, SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ArgumentInput } from "./ArgumentInput";
import { LoadingAnalysis } from "./LoadingAnalysis";
import { ModeSelector } from "./ModeSelector";
import { OpponentSelector } from "./OpponentSelector";
import { VoiceInputButton } from "./VoiceInputButton";
import type {
  AnalyzeRequest,
  modes,
  opponentTypes,
  RubricCriterionJson
} from "@/lib/validation/schemas";

type Mode = (typeof modes)[number];
type Opponent = (typeof opponentTypes)[number];
type InputLanguage = NonNullable<AnalyzeRequest["inputLanguage"]>;
type OutputLanguage = NonNullable<AnalyzeRequest["outputLanguage"]>;
type WorkspaceOption = {
  id: string;
  name: string;
  type: string;
};

const inputLanguages: Array<{ value: InputLanguage; label: string }> = [
  { value: "auto", label: "Auto detect" },
  { value: "english", label: "English" },
  { value: "urdu", label: "Urdu" },
  { value: "roman_urdu", label: "Roman Urdu" },
  { value: "mixed", label: "Mixed" }
];

const outputLanguages: Array<{ value: OutputLanguage; label: string }> = [
  { value: "english", label: "English" },
  { value: "urdu", label: "Urdu" },
  { value: "bilingual", label: "Bilingual" }
];

export function NewSessionForm({ workspaces = [] }: { workspaces?: WorkspaceOption[] }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [mode, setMode] = useState<Mode>("debate");
  const [opponentType, setOpponentType] = useState<Opponent>("logical_critic");
  const [inputLanguage, setInputLanguage] = useState<InputLanguage>("auto");
  const [outputLanguage, setOutputLanguage] = useState<OutputLanguage>("english");
  const [workspaceId, setWorkspaceId] = useState(workspaces[0]?.id ?? "");
  const [rubricCriteria, setRubricCriteria] = useState<RubricCriterionJson[]>([
    { name: "Claim clarity", maxMarks: 10, description: "Clear and focused claim." },
    { name: "Evidence use", maxMarks: 10, description: "Relevant evidence and support." }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setIsLoading(true);
    setError("");
    const payload = {
      text,
      mode,
      opponentType,
      inputLanguage,
      outputLanguage,
      workspaceId: workspaceId || undefined,
      rubricCriteria: mode === "rubric" ? rubricCriteria : undefined
    };

    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    setIsLoading(false);

    if (!response.ok) {
      setError(data.error ?? "Unable to create the session.");
      return;
    }

    router.push(`/session/${data.sessionId}`);
  }

  return (
    <Card className="animate-[panelReveal_560ms_ease-out_both]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gauge className="h-5 w-5 text-cyan-200" />
          New reflection session
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <label className="text-sm font-medium">Argument or claim</label>
          <ArgumentInput value={text} onChange={setText} />
          <VoiceInputButton
            onTranscript={(transcript) =>
              setText((current) =>
                current ? `${current.trim()} ${transcript}` : transcript
              )
            }
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Mode</label>
          <ModeSelector value={mode} onChange={setMode} />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Input language</label>
            <select
              value={inputLanguage}
              onChange={(event) => setInputLanguage(event.target.value as InputLanguage)}
              className="h-10 w-full rounded-md border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition focus:border-cyan-300/60"
            >
              {inputLanguages.map((language) => (
                <option key={language.value} value={language.value}>
                  {language.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Output language</label>
            <select
              value={outputLanguage}
              onChange={(event) => setOutputLanguage(event.target.value as OutputLanguage)}
              className="h-10 w-full rounded-md border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition focus:border-cyan-300/60"
            >
              {outputLanguages.map((language) => (
                <option key={language.value} value={language.value}>
                  {language.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Opponent lens</label>
          <OpponentSelector value={opponentType} onChange={setOpponentType} />
        </div>
        {workspaces.length > 0 && (
          <div className="space-y-2">
            <label className="text-sm font-medium">Workspace</label>
            <select
              value={workspaceId}
              onChange={(event) => setWorkspaceId(event.target.value)}
              className="h-10 w-full rounded-md border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition focus:border-cyan-300/60"
            >
              {workspaces.map((workspace) => (
                <option key={workspace.id} value={workspace.id}>
                  {workspace.name} ({workspace.type.replaceAll("_", " ")})
                </option>
              ))}
            </select>
          </div>
        )}
        {mode === "rubric" && (
          <div className="space-y-3 rounded-md border border-cyan-300/20 bg-cyan-300/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-cyan-50">Rubric criteria</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Add 1-8 teacher-style criteria. Awarded marks stay within max marks.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setRubricCriteria((current) =>
                    current.length >= 8
                      ? current
                      : [
                          ...current,
                          { name: "New criterion", maxMarks: 10, description: "" }
                        ]
                  )
                }
                disabled={rubricCriteria.length >= 8}
              >
                Add criterion
              </Button>
            </div>
            {rubricCriteria.map((criterion, index) => (
              <div key={index} className="grid gap-2 md:grid-cols-[1fr_110px_1.2fr_auto]">
                <Input
                  value={criterion.name}
                  onChange={(event) =>
                    setRubricCriteria((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, name: event.target.value } : item
                      )
                    )
                  }
                  placeholder="Criterion"
                />
                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={criterion.maxMarks}
                  onChange={(event) =>
                    setRubricCriteria((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, maxMarks: Number(event.target.value) || 1 }
                          : item
                      )
                    )
                  }
                />
                <Input
                  value={criterion.description}
                  onChange={(event) =>
                    setRubricCriteria((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, description: event.target.value }
                          : item
                      )
                    )
                  }
                  placeholder="Description"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setRubricCriteria((current) =>
                      current.length <= 1
                        ? current
                        : current.filter((_, itemIndex) => itemIndex !== index)
                    )
                  }
                  disabled={rubricCriteria.length <= 1}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
        )}
        {error && <p className="text-sm text-rose-200">{error}</p>}
        {isLoading ? (
          <LoadingAnalysis />
        ) : (
          <Button className="w-full sm:w-auto" onClick={submit} disabled={text.trim().length < 20}>
            Analyze argument
            <SendHorizontal className="h-4 w-4" />
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
