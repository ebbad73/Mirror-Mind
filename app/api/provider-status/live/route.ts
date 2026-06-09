import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";

type HealthResult = {
  id: string;
  label: string;
  configured: boolean;
  ok: boolean;
  status: number | "missing" | "error";
  latencyMs: number;
  detail: string;
};

async function responseDetail(response: Response) {
  const text = await response.text();
  if (response.ok) return "Ready";

  try {
    const json = JSON.parse(text);
    return (
      json.error?.message ||
      json.message ||
      `HTTP ${response.status}`
    ).slice(0, 160);
  } catch {
    return (text || `HTTP ${response.status}`).slice(0, 160);
  }
}

async function testOpenAICompatible(args: {
  id: string;
  label: string;
  key?: string;
  model?: string;
  url: string;
  extraHeaders?: Record<string, string>;
}): Promise<HealthResult> {
  const started = Date.now();
  if (!args.key || !args.model) {
    return {
      id: args.id,
      label: args.label,
      configured: false,
      ok: false,
      status: "missing",
      latencyMs: 0,
      detail: "Not configured"
    };
  }

  try {
    const response = await fetch(args.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${args.key}`,
        ...args.extraHeaders
      },
      body: JSON.stringify({
        model: args.model,
        messages: [{ role: "user", content: "Reply with exactly: ok" }],
        max_tokens: 8,
        temperature: 0
      })
    });

    return {
      id: args.id,
      label: args.label,
      configured: true,
      ok: response.ok,
      status: response.status,
      latencyMs: Date.now() - started,
      detail: await responseDetail(response)
    };
  } catch (error) {
    return {
      id: args.id,
      label: args.label,
      configured: true,
      ok: false,
      status: "error",
      latencyMs: Date.now() - started,
      detail: error instanceof Error ? error.message.slice(0, 160) : "Request failed"
    };
  }
}

async function testGemini(): Promise<HealthResult> {
  const started = Date.now();
  const key = process.env.GEMINI_API_KEY;
  const models = [
    process.env.GEMINI_MODEL,
    ...(process.env.GEMINI_FALLBACK_MODELS ?? "")
      .split(",")
      .map((model) => model.trim())
      .filter(Boolean)
  ].filter(Boolean) as string[];

  if (!key || models.length === 0) {
    return {
      id: "gemini",
      label: "Gemini",
      configured: false,
      ok: false,
      status: "missing",
      latencyMs: 0,
      detail: "Not configured"
    };
  }

  const failures: string[] = [];
  for (const model of models) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: "Reply with exactly: ok" }] }],
            generationConfig: { maxOutputTokens: 8, temperature: 0 }
          })
        }
      );
      const detail = await responseDetail(response);
      if (response.ok) {
        return {
          id: "gemini",
          label: "Gemini",
          configured: true,
          ok: true,
          status: response.status,
          latencyMs: Date.now() - started,
          detail: `${model}: ${detail}`
        };
      }
      failures.push(`${model}: ${response.status}`);
    } catch (error) {
      failures.push(`${model}: ${error instanceof Error ? error.message : "failed"}`);
    }
  }

  return {
    id: "gemini",
    label: "Gemini",
    configured: true,
    ok: false,
    status: "error",
    latencyMs: Date.now() - started,
    detail: failures.join(", ").slice(0, 160)
  };
}

async function testOllama(): Promise<HealthResult> {
  const started = Date.now();
  const baseUrl = process.env.OLLAMA_BASE_URL?.replace(/\/$/, "");
  const model = process.env.OLLAMA_MODEL ?? "llama3.1";

  if (!baseUrl || !model) {
    return {
      id: "ollama",
      label: "Ollama",
      configured: false,
      ok: false,
      status: "missing",
      latencyMs: 0,
      detail: "Not configured"
    };
  }

  try {
    const response = await fetch(`${baseUrl}/api/tags`, {
      headers: { Accept: "application/json" }
    });
    const latencyMs = Date.now() - started;
    const text = await response.text();

    if (!response.ok) {
      return {
        id: "ollama",
        label: "Ollama",
        configured: true,
        ok: false,
        status: response.status,
        latencyMs,
        detail: (text || `HTTP ${response.status}`).slice(0, 160)
      };
    }

    const json = JSON.parse(text) as {
      models?: Array<{ name?: string; model?: string }>;
    };
    const models = json.models ?? [];
    const hasModel = models.some((item) => {
      const name = item.name ?? item.model ?? "";
      return name === model || name.startsWith(`${model}:`);
    });

    return {
      id: "ollama",
      label: "Ollama",
      configured: true,
      ok: hasModel,
      status: response.status,
      latencyMs,
      detail: hasModel
        ? `${model}: Ready`
        : `Ollama is running, but ${model} is not pulled`
    };
  } catch (error) {
    return {
      id: "ollama",
      label: "Ollama",
      configured: true,
      ok: false,
      status: "error",
      latencyMs: Date.now() - started,
      detail: error instanceof Error ? error.message.slice(0, 160) : "Request failed"
    };
  }
}

export async function GET(request: Request) {
  const limit = await rateLimit(request, "provider-health", {
    limit: Number(process.env.PROVIDER_HEALTH_RATE_LIMIT ?? 10),
    windowMs: 60 * 60 * 1000
  });
  if (limit.limited) {
    return NextResponse.json(
      { error: "Too many provider health checks. Please wait before trying again." },
      { status: 429 }
    );
  }

  const results = await Promise.all([
    testGemini(),
    testOpenAICompatible({
      id: "groq",
      label: "Groq",
      key: process.env.GROQ_API_KEY,
      model: process.env.GROQ_MODEL ?? "llama-3.1-8b-instant",
      url: "https://api.groq.com/openai/v1/chat/completions"
    }),
    testOpenAICompatible({
      id: "openrouter",
      label: "OpenRouter",
      key: process.env.OPENROUTER_API_KEY,
      model: process.env.OPENROUTER_MODEL ?? "openrouter/free",
      url: "https://openrouter.ai/api/v1/chat/completions",
      extraHeaders: {
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "MirrorMind"
      }
    }),
    testOpenAICompatible({
      id: "mistral",
      label: "Mistral",
      key: process.env.MISTRAL_API_KEY,
      model: process.env.MISTRAL_MODEL ?? "mistral-small-latest",
      url: "https://api.mistral.ai/v1/chat/completions"
    }),
    testOpenAICompatible({
      id: "openai",
      label: "OpenAI",
      key: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      url: "https://api.openai.com/v1/chat/completions"
    }),
    testOllama()
  ]);

  return NextResponse.json({
    checkedAt: new Date().toISOString(),
    results
  });
}
