import { opponentTypes } from "@/lib/validation/schemas";

const labels: Record<(typeof opponentTypes)[number], string> = {
  logical_critic: "Logical Critic",
  professor: "Professor",
  friend: "Friend",
  debate_judge: "Debate Judge",
  neutral_mediator: "Neutral Mediator",
  political_opponent: "Political Opponent"
};

export function OpponentSelector({
  value,
  onChange
}: {
  value: (typeof opponentTypes)[number];
  onChange: (value: (typeof opponentTypes)[number]) => void;
}) {
  return (
    <select
      value={value}
      onChange={(event) =>
        onChange(event.target.value as (typeof opponentTypes)[number])
      }
      className="h-10 w-full rounded-md border border-input bg-black/25 px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {opponentTypes.map((type) => (
        <option key={type} value={type}>
          {labels[type]}
        </option>
      ))}
    </select>
  );
}
