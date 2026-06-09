"use client";

import { useState } from "react";
import { PlusCircle, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Workspace = {
  id: string;
  name: string;
  description?: string | null;
  type: string;
  role: string;
  sessions: number;
  members: number;
};

export function WorkspaceManager({ initialWorkspaces }: { initialWorkspaces: Workspace[] }) {
  const [workspaces, setWorkspaces] = useState(initialWorkspaces);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("debate_club");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteWorkspaceId, setInviteWorkspaceId] = useState(initialWorkspaces[0]?.id ?? "");
  const [message, setMessage] = useState("");

  async function refresh() {
    const response = await fetch("/api/workspaces");
    const data = await response.json();
    setWorkspaces(data.workspaces ?? []);
    if (!inviteWorkspaceId && data.workspaces?.[0]?.id) {
      setInviteWorkspaceId(data.workspaces[0].id);
    }
  }

  async function createWorkspace() {
    setMessage("");
    const response = await fetch("/api/workspaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description, type })
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error ?? "Unable to create workspace.");
      return;
    }
    setName("");
    setDescription("");
    setMessage("Workspace created.");
    await refresh();
  }

  async function inviteMember() {
    setMessage("");
    const response = await fetch(`/api/workspaces/${inviteWorkspaceId}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: inviteEmail, role: type === "classroom" ? "teacher" : "member" })
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error ?? "Unable to add member.");
      return;
    }
    setInviteEmail("");
    setMessage("Member added to workspace.");
    await refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
      <div className="space-y-4">
        {workspaces.map((workspace) => (
          <Card key={workspace.id}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2">
                {workspace.name}
                <Badge>{workspace.type.replaceAll("_", " ")}</Badge>
                <Badge className="bg-white/[0.04]">{workspace.role}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-6 text-muted-foreground">
                {workspace.description || "No description yet."}
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="metric-tile rounded-md p-3">
                  <p className="text-xl font-semibold text-white">{workspace.sessions}</p>
                  <p className="text-xs text-muted-foreground">Saved sessions</p>
                </div>
                <div className="metric-tile rounded-md p-3">
                  <p className="text-xl font-semibold text-white">{workspace.members}</p>
                  <p className="text-xs text-muted-foreground">Members</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-cyan-200" />
              Create workspace
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Workspace name" />
            <Input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Description"
            />
            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
              className="h-10 w-full rounded-md border border-white/10 bg-white/[0.04] px-3 text-sm text-white"
            >
              <option value="debate_club">Debate club</option>
              <option value="classroom">Classroom</option>
              <option value="personal">Personal</option>
            </select>
            <Button onClick={createWorkspace} disabled={name.trim().length < 2}>
              Create
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-cyan-200" />
              Add member
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <select
              value={inviteWorkspaceId}
              onChange={(event) => setInviteWorkspaceId(event.target.value)}
              className="h-10 w-full rounded-md border border-white/10 bg-white/[0.04] px-3 text-sm text-white"
            >
              {workspaces.map((workspace) => (
                <option key={workspace.id} value={workspace.id}>
                  {workspace.name}
                </option>
              ))}
            </select>
            <Input
              type="email"
              value={inviteEmail}
              onChange={(event) => setInviteEmail(event.target.value)}
              placeholder="member@example.com"
            />
            <Button onClick={inviteMember} disabled={!inviteWorkspaceId || !inviteEmail.trim()}>
              Add member
            </Button>
          </CardContent>
        </Card>
        {message && (
          <div className="rounded-md border border-cyan-300/20 bg-cyan-300/10 p-3 text-sm text-cyan-50">
            {message}
          </div>
        )}
      </div>
    </div>
  );
}
