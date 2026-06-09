export function EvidenceGapList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3 text-sm leading-6 text-muted-foreground">
      {items.map((item) => (
        <li key={item} className="rounded-md border border-emerald-300/20 bg-emerald-300/10 p-3">
          {item}
        </li>
      ))}
    </ul>
  );
}
