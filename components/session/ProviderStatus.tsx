"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, CheckCircle2, CircleDashed, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Provider = {
  id: string;
  label: string;
  configured: boolean;
  model: string;
};

type ProviderStatusResponse = {
  mode: string;
  providers: Provider[];
  offlineFallback: boolean;
};

type HealthResult = {
  id: string;
  label: string;
  configured: boolean;
  ok: boolean;
  status: number | "missing" | "error";
  latencyMs: number;
  detail: string;
};

export function ProviderStatus({ activeMode }: { activeMode?: string }) {
  const [status, setStatus] = useState<ProviderStatusResponse | null>(null);
  const [health, setHealth] = useState<HealthResult[] | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [healthError, setHealthError] = useState("");

  useEffect(() => {
    let ignore = false;

    fetch("/api/provider-status")
      .then((response) => (response.ok ? response.json() : null))
      .then((data: ProviderStatusResponse | null) => {
        if (!ignore) setStatus(data);
      })
      .catch(() => {
        if (!ignore) setStatus(null);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const activeProvider = useMemo(() => {
    if (!activeMode || !status) return null;
    return status.providers.find((provider) =>
      activeMode.toLowerCase().includes(provider.label.toLowerCase())
    );
  }, [activeMode, status]);

  async function checkHealth() {
    setIsChecking(true);
    setHealthError("");

    const response = await fetch("/api/provider-status/live");
    const data = await response.json();
    setIsChecking(false);

    if (!response.ok) {
      setHealthError(data.error ?? "Unable to check provider health.");
      return;
    }

    setHealth(data.results);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-cyan-200" />
          Provider status
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border-cyan-300/25 bg-cyan-300/10 text-cyan-50">
              Active: {activeMode ?? "Offline Reasoning Engine"}
            </Badge>
            {status && <Badge>Mode: {status.mode}</Badge>}
            {health && (
              <Badge className="border-emerald-300/25 bg-emerald-300/10 text-emerald-50">
                {health.filter((item) => item.ok).length}/{health.length} live
              </Badge>
            )}
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={checkHealth}
            disabled={isChecking}
          >
            <RefreshCw className={`h-4 w-4 ${isChecking ? "animate-spin" : ""}`} />
            {isChecking ? "Checking" : "Test providers"}
          </Button>
        </div>
        {healthError && <p className="text-sm text-rose-200">{healthError}</p>}
        {status ? (
          <div className="grid gap-2">
            {status.providers.map((provider) => {
              const active = activeProvider?.id === provider.id;
              const healthResult = health?.find((item) => item.id === provider.id);
              const Icon = provider.configured ? CheckCircle2 : CircleDashed;

              return (
                <div
                  key={provider.id}
                  className={`grid gap-2 rounded-md border p-3 text-sm transition sm:grid-cols-[1fr_auto_auto] sm:items-center ${
                    active
                      ? "border-cyan-300/35 bg-cyan-300/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                      : "border-white/10 bg-white/[0.035]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        provider.configured ? "text-emerald-200" : "text-muted-foreground"
                      }`}
                    />
                    <span className="font-medium">{provider.label}</span>
                  </div>
                  <span className="truncate text-xs text-muted-foreground sm:text-right">
                    {healthResult
                      ? `${healthResult.ok ? "live" : "issue"} ${
                          healthResult.latencyMs ? `${healthResult.latencyMs}ms` : ""
                        }`
                      : provider.configured
                        ? provider.model || "configured"
                        : "not configured"}
                  </span>
                  {healthResult && (
                    <span
                      className={`max-w-full truncate text-xs sm:max-w-[300px] ${
                        healthResult.ok ? "text-emerald-200" : "text-amber-200"
                      }`}
                    >
                      {healthResult.detail}
                    </span>
                  )}
                </div>
              );
            })}
            <div className="rounded-md border border-white/10 bg-white/[0.035] p-3 text-sm text-muted-foreground">
              Offline Reasoning Engine is always available as the no-key fallback.
            </div>
          </div>
        ) : (
          <p className="text-sm leading-6 text-muted-foreground">
            Provider details are loading. Keys are never shown in this panel.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
