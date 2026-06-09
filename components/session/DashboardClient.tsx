"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "./EmptyState";
import { SessionCard, type SessionListItem } from "./SessionCard";

function uniqueTags(tags: Array<string | undefined | null>) {
  return Array.from(
    new Set(
      tags
        .map((tag) => tag?.trim())
        .filter((tag): tag is string => Boolean(tag))
    )
  );
}

function tagsForSession(session: SessionListItem) {
  return uniqueTags([
    ...(session.tags ?? []),
    session.mode.replaceAll("_", " "),
    session.empathyUnlocked ? "unlocked" : "locked",
    session.clarityScore >= 75 ? "clear" : "needs clarity",
    session.evidenceScore >= 75 ? "evidence strong" : "needs evidence",
    session.empathyScore >= 75 ? "empathetic" : "needs empathy"
  ]);
}

export function DashboardClient({
  initialSessions
}: {
  initialSessions: SessionListItem[];
}) {
  const [sessions, setSessions] = useState(initialSessions);
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState("all");

  async function deleteSession(id: string) {
    const previous = sessions;
    setSessions((current) => current.filter((session) => session.id !== id));
    const response = await fetch(`/api/sessions/${id}`, { method: "DELETE" });
    if (!response.ok) setSessions(previous);
  }

  const sessionsWithTags = useMemo(
    () =>
      sessions.map((session) => ({
        ...session,
        tags: tagsForSession(session)
      })),
    [sessions]
  );

  const tags = useMemo(
    () => ["all", ...Array.from(new Set(sessionsWithTags.flatMap((session) => session.tags ?? [])))],
    [sessionsWithTags]
  );

  const filteredSessions = sessionsWithTags.filter((session) => {
    const haystack = [
      session.title,
      session.mode,
      ...(session.tags ?? [])
    ]
      .join(" ")
      .toLowerCase();
    const matchesQuery = haystack.includes(query.trim().toLowerCase());
    const matchesTag = activeTag === "all" || session.tags?.includes(activeTag);
    return matchesQuery && matchesTag;
  });

  if (sessions.length === 0) return <EmptyState />;

  return (
    <div className="space-y-5">
      <div className="premium-surface rounded-md border border-white/10 bg-card/78 p-4 shadow-[0_18px_70px_rgba(0,0,0,0.2)]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search sessions, modes, or tags..."
            className="pl-9"
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {tags.map((tag) => (
            <Button
              key={tag}
              type="button"
              size="sm"
              variant={activeTag === tag ? "default" : "secondary"}
              onClick={() => setActiveTag(tag)}
            >
              {tag}
            </Button>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Badge>{filteredSessions.length} shown</Badge>
          <span>{sessions.length} total sessions</span>
        </div>
      </div>

      {filteredSessions.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredSessions.map((session) => (
            <SessionCard key={session.id} session={session} onDelete={deleteSession} />
          ))}
        </div>
      ) : (
        <div className="rounded-md border border-dashed border-white/15 bg-white/[0.04] p-8 text-sm text-muted-foreground">
          No sessions match the current search and tag filters.
        </div>
      )}
    </div>
  );
}
