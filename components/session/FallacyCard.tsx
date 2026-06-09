import { Badge } from "@/components/ui/badge";

export function FallacyCard({
  name,
  explanation,
  confidence
}: {
  name: string;
  explanation: string;
  confidence: number;
}) {
  return (
    <div className="rounded-md border border-orange-300/20 bg-orange-300/10 p-4">
      <div className="flex items-center justify-between gap-3">
        <h4 className="font-medium text-orange-50">{name}</h4>
        <Badge>{confidence}% confidence</Badge>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{explanation}</p>
    </div>
  );
}
