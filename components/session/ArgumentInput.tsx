import { Textarea } from "@/components/ui/textarea";

export function ArgumentInput({
  value,
  onChange
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Textarea
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder="Enter a claim, argument, conflict, academic position, or political idea you want to examine..."
      className="min-h-[230px] resize-y text-base leading-7"
    />
  );
}
