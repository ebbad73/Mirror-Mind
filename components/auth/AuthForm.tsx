"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const isRegister = mode === "register";

  async function submit() {
    setIsLoading(true);
    setError("");
    const response = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: isRegister ? name : undefined,
        email,
        password
      })
    });
    const data = await response.json();
    setIsLoading(false);

    if (!response.ok) {
      setError(data.error ?? "Authentication failed.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {isRegister ? (
            <UserPlus className="h-5 w-5 text-cyan-200" />
          ) : (
            <LogIn className="h-5 w-5 text-cyan-200" />
          )}
          {isRegister ? "Create your workspace" : "Sign in"}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isRegister && (
          <div className="space-y-2">
            <label className="text-sm font-medium">Name</label>
            <Input value={name} onChange={(event) => setName(event.target.value)} />
          </div>
        )}
        <div className="space-y-2">
          <label className="text-sm font-medium">Email</label>
          <Input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Password</label>
          <Input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {error && <p className="text-sm text-rose-200">{error}</p>}
        <Button
          type="button"
          onClick={submit}
          disabled={
            isLoading ||
            !email.trim() ||
            password.length < (isRegister ? 8 : 1) ||
            (isRegister && !name.trim())
          }
        >
          {isLoading ? "Working..." : isRegister ? "Create account" : "Sign in"}
        </Button>
      </CardContent>
    </Card>
  );
}
