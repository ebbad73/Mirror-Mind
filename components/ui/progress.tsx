import { cn } from "@/lib/utils/cn";

export function Progress({
  value,
  className
}: {
  value: number;
  className?: string;
}) {
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-sm bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]", className)}>
      <div
        className="h-full rounded-sm bg-gradient-to-r from-cyan-300 via-violet-300 to-emerald-300 transition-all"
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}
