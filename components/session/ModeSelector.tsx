import { modes } from "@/lib/validation/schemas";

const labels: Record<(typeof modes)[number], string> = {
  debate: "Debate Mode",
  self_reflection: "Self-Reflection Mode",
  relationship: "Relationship Conflict Mode",
  academic: "Academic Argument Mode",
  political: "Political Neutrality Mode",
  rubric: "Teacher / Rubric Mode"
};

export function ModeSelector({
  value,
  onChange
}: {
  value: (typeof modes)[number];
  onChange: (value: (typeof modes)[number]) => void;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {modes.map((mode) => (
        <button
          type="button"
          key={mode}
          onClick={() => onChange(mode)}
          className={`min-w-0 rounded-md border p-3 text-left text-sm leading-5 transition ${
            value === mode
              ? "border-cyan-300/70 bg-cyan-300/10 text-cyan-50"
              : "border-white/10 bg-white/[0.03] text-muted-foreground hover:bg-white/[0.06]"
          }`}
        >
          {labels[mode]}
        </button>
      ))}
    </div>
  );
}
