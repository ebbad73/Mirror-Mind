import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export function EmptyState() {
  return (
    <div className="rounded-md border border-dashed border-white/15 bg-white/[0.03] p-10 text-center">
      <h2 className="text-xl font-semibold">No sessions yet</h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
        Start with a claim, conflict, or debate topic. MirrorMind will turn it
        into a structured reasoning report.
      </p>
      <Link href="/new" className={cn(buttonVariants(), "mt-6")}>
        <PlusCircle className="h-4 w-4" />
        Create session
      </Link>
    </div>
  );
}
