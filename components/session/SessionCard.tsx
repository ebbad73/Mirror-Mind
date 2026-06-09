"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";

export type SessionListItem = {
  id: string;
  title: string;
  mode: string;
  clarityScore: number;
  evidenceScore: number;
  empathyScore: number;
  biasAwarenessScore?: number;
  counterargumentHandlingScore?: number;
  empathyUnlocked: boolean;
  createdAt: string | Date;
  tags?: string[];
};

export function SessionCard({
  session,
  onDelete
}: {
  session: SessionListItem;
  onDelete: (id: string) => void;
}) {
  const visibleTags = Array.from(new Set(session.tags ?? [])).slice(0, 4);

  return (
    <div className="premium-surface animate-[panelReveal_520ms_ease-out_both] rounded-md border border-white/10 bg-card/78 p-5 shadow-[0_18px_80px_rgba(0,0,0,0.24)] backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-cyan-200/24 hover:bg-card/92">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Badge>{session.mode.replaceAll("_", " ")}</Badge>
          {session.empathyUnlocked && (
            <Badge className="ml-2 border-emerald-300/25 bg-emerald-300/10 text-emerald-50">
              unlocked
            </Badge>
          )}
          <h2 className="mt-3 line-clamp-2 text-lg font-semibold">{session.title}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {new Date(session.createdAt).toLocaleDateString()}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Delete session"
          onClick={() => onDelete(session.id)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      {visibleTags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {visibleTags.map((tag) => (
            <Badge key={tag} className="bg-white/[0.03]">
              {tag}
            </Badge>
          ))}
        </div>
      )}
      <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs text-muted-foreground">
        <div className="metric-tile rounded-md p-2">
          <p className="text-base font-semibold text-white">{session.clarityScore}</p>
          Clarity
        </div>
        <div className="metric-tile rounded-md p-2">
          <p className="text-base font-semibold text-white">{session.evidenceScore}</p>
          Evidence
        </div>
        <div className="metric-tile rounded-md p-2">
          <p className="text-base font-semibold text-white">{session.empathyScore}</p>
          Empathy
        </div>
      </div>
      <Link href={`/session/${session.id}`} className={cn(buttonVariants(), "mt-5 w-full")}>
        Open session
      </Link>
    </div>
  );
}
