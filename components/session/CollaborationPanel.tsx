"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

type Comment = {
  id: string;
  body: string;
  createdAt: string;
  user?: { name?: string | null; email?: string | null } | null;
};

export function CollaborationPanel({ sessionId }: { sessionId: string }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");

  const loadComments = useCallback(async () => {
    const response = await fetch(`/api/sessions/${sessionId}/comments`);
    const data = await response.json();
    if (response.ok) setComments(data.comments ?? []);
  }, [sessionId]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  async function submit() {
    setMessage("");
    const response = await fetch(`/api/sessions/${sessionId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body })
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error ?? "Unable to save comment.");
      return;
    }
    setComments((current) => [...current, data.comment]);
    setBody("");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-cyan-200" />
          Collaboration Notes
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {comments.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No discussion yet. Workspace members can leave notes for classroom
            or debate-club review.
          </p>
        ) : (
          <div className="space-y-3">
            {comments.map((comment) => (
              <div key={comment.id} className="rounded-md border border-white/10 bg-white/[0.035] p-3">
                <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                  <span>{comment.user?.name || comment.user?.email || "MirrorMind user"}</span>
                  <span>{new Date(comment.createdAt).toLocaleString()}</span>
                </div>
                <p className="mt-2 text-sm leading-6">{comment.body}</p>
              </div>
            ))}
          </div>
        )}
        <div className="space-y-3">
          <Textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Add a classroom note, debate prep observation, or coaching comment..."
            className="min-h-[110px]"
          />
          {message && <p className="text-sm text-rose-200">{message}</p>}
          <Button type="button" onClick={submit} disabled={body.trim().length < 2}>
            Add note
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
