import type { AnalysisJson } from "@/lib/validation/schemas";

export function CounterArgumentCard({
  counterargument
}: {
  counterargument: AnalysisJson["strongestCounterargument"];
}) {
  return (
    <div className="rounded-md border border-rose-300/25 bg-rose-300/10 p-5">
      <h3 className="font-semibold text-rose-50">{counterargument.claim}</h3>
      <ul className="mt-4 space-y-3 text-sm leading-6 text-muted-foreground">
        {counterargument.reasons.map((reason) => (
          <li key={reason} className="border-l border-rose-200/25 pl-3">
            {reason}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-rose-100/80">{counterargument.whyItMatters}</p>
    </div>
  );
}
