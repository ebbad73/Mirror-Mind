import {
  analysisSchema,
  type AnalysisJson,
  type AnalyzeRequest,
  steelmanEvaluationSchema,
  type SteelmanEvaluationJson
} from "@/lib/validation/schemas";
import { buildAnalysisPrompt, buildSteelmanPrompt, analysisSystemPrompt } from "./prompts";
import { analyzeOffline } from "@/lib/reasoning-engine/analyzer";
import { evaluateSteelmanOffline } from "@/lib/reasoning-engine/steelman-evaluator";
import { calibrateAnalysisScores } from "./score-calibration";
import { detectLanguageProfile, enrichAnalysis } from "@/lib/analysis/analysis-enricher";

function parseStrictJson<T>(content: string, schema: { parse: (value: unknown) => T }) {
  const cleaned = content
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
  const parsed = JSON.parse(cleaned);
  return schema.parse(parsed);
}

type Provider =
  | "gemini"
  | "groq"
  | "openrouter"
  | "mistral"
  | "openai"
  | "ollama"
  | "offline";

const providerLabels: Record<Provider, string> = {
  gemini: "Gemini API",
  groq: "Groq API",
  openrouter: "OpenRouter",
  mistral: "Mistral API",
  openai: "OpenAI",
  ollama: "Ollama Local LLM",
  offline: "Offline Reasoning Engine"
};

function requestedProviders(): Provider[] {
  const requested = (process.env.AI_PROVIDER ?? "auto").toLowerCase();
  if (requested === "offline") return ["offline"];
  if (
    ["gemini", "groq", "openrouter", "mistral", "openai", "ollama"].includes(
      requested
    )
  ) {
    return [requested as Provider, "offline"];
  }

  return [
    "gemini",
    "groq",
    "openrouter",
    "mistral",
    "openai",
    "ollama",
    "offline"
  ];
}

function providerAvailable(provider: Provider) {
  if (provider === "gemini") return Boolean(process.env.GEMINI_API_KEY);
  if (provider === "groq") return Boolean(process.env.GROQ_API_KEY);
  if (provider === "openrouter") return Boolean(process.env.OPENROUTER_API_KEY);
  if (provider === "mistral") return Boolean(process.env.MISTRAL_API_KEY);
  if (provider === "openai") return Boolean(process.env.OPENAI_API_KEY);
  if (provider === "ollama") return Boolean(process.env.OLLAMA_BASE_URL);
  return true;
}

async function postJson(url: string, init: RequestInit) {
  const response = await fetch(url, init);
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}: ${body.slice(0, 240)}`);
  }
  return JSON.parse(body);
}

async function callOpenAICompatible(args: {
  provider: Extract<Provider, "groq" | "openrouter" | "mistral" | "openai">;
  apiKey: string;
  url: string;
  model: string;
  system: string;
  prompt: string;
}) {
  const json = await postJson(args.url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${args.apiKey}`,
      ...(args.provider === "openrouter"
        ? {
            "HTTP-Referer": "http://localhost:3000",
            "X-Title": "MirrorMind"
          }
        : {})
    },
    body: JSON.stringify({
      model: args.model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: args.system },
        { role: "user", content: args.prompt }
      ]
    })
  });

  return json.choices?.[0]?.message?.content as string | undefined;
}

function geminiModels() {
  const primary = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";
  const fallbacks =
    process.env.GEMINI_FALLBACK_MODELS?.split(",")
      .map((model) => model.trim())
      .filter(Boolean) ?? [];
  return Array.from(
    new Set([
      primary,
      ...fallbacks,
      "gemini-2.0-flash-lite",
      "gemini-2.0-flash-lite-001",
      "gemini-flash-lite-latest"
    ])
  );
}

async function callGeminiModel(model: string, prompt: string, system: string) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const json = await postJson(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": process.env.GEMINI_API_KEY ?? ""
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: system }]
      },
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json"
      }
    })
  });

  return json.candidates?.[0]?.content?.parts
    ?.map((part: { text?: string }) => part.text ?? "")
    .join("") as string | undefined;
}

async function callGemini(prompt: string, system = analysisSystemPrompt) {
  const errors: string[] = [];

  for (const model of geminiModels()) {
    try {
      return await callGeminiModel(model, prompt, system);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(`${model}: ${message}`);
      if (!message.includes("429") && !message.includes("RESOURCE_EXHAUSTED")) {
        throw error;
      }
    }
  }

  throw new Error(`All Gemini models exhausted or unavailable. ${errors.join(" | ")}`);
}

async function callOllama(system: string, prompt: string) {
  const baseUrl = (process.env.OLLAMA_BASE_URL ?? "http://localhost:11434").replace(
    /\/$/,
    ""
  );
  const model = process.env.OLLAMA_MODEL ?? "llama3.1";
  const json = await postJson(`${baseUrl}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      system,
      prompt,
      stream: false,
      format: "json",
      options: { temperature: 0.2 }
    })
  });

  return json.response as string | undefined;
}

async function callProviderForAnalysis(provider: Provider, input: AnalyzeRequest) {
  const prompt = buildAnalysisPrompt(input);
  if (provider === "gemini") return callGemini(prompt);
  if (provider === "groq") {
    return callOpenAICompatible({
      provider,
      apiKey: process.env.GROQ_API_KEY ?? "",
      url: "https://api.groq.com/openai/v1/chat/completions",
      model: process.env.GROQ_MODEL ?? "llama-3.1-8b-instant",
      system: analysisSystemPrompt,
      prompt
    });
  }
  if (provider === "openrouter") {
    return callOpenAICompatible({
      provider,
      apiKey: process.env.OPENROUTER_API_KEY ?? "",
      url: "https://openrouter.ai/api/v1/chat/completions",
      model: process.env.OPENROUTER_MODEL ?? "openrouter/auto",
      system: analysisSystemPrompt,
      prompt
    });
  }
  if (provider === "mistral") {
    return callOpenAICompatible({
      provider,
      apiKey: process.env.MISTRAL_API_KEY ?? "",
      url: "https://api.mistral.ai/v1/chat/completions",
      model: process.env.MISTRAL_MODEL ?? "mistral-small-latest",
      system: analysisSystemPrompt,
      prompt
    });
  }
  if (provider === "openai") {
    return callOpenAICompatible({
      provider,
      apiKey: process.env.OPENAI_API_KEY ?? "",
      url: "https://api.openai.com/v1/chat/completions",
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      system: analysisSystemPrompt,
      prompt
    });
  }
  if (provider === "ollama") return callOllama(analysisSystemPrompt, prompt);
  return undefined;
}

async function callProviderForSteelman(
  provider: Provider,
  input: {
    originalArgument: string;
    counterargument: string;
    userSteelman: string;
  }
) {
  const prompt = buildSteelmanPrompt(input);
  const system =
    "You are MirrorMind. Evaluate steelman fairness only. Return strict JSON and avoid judging whether the user agrees.";
  if (provider === "gemini") return callGemini(prompt, system);
  if (provider === "groq") {
    return callOpenAICompatible({
      provider,
      apiKey: process.env.GROQ_API_KEY ?? "",
      url: "https://api.groq.com/openai/v1/chat/completions",
      model: process.env.GROQ_MODEL ?? "llama-3.1-8b-instant",
      system,
      prompt
    });
  }
  if (provider === "openrouter") {
    return callOpenAICompatible({
      provider,
      apiKey: process.env.OPENROUTER_API_KEY ?? "",
      url: "https://openrouter.ai/api/v1/chat/completions",
      model: process.env.OPENROUTER_MODEL ?? "openrouter/auto",
      system,
      prompt
    });
  }
  if (provider === "mistral") {
    return callOpenAICompatible({
      provider,
      apiKey: process.env.MISTRAL_API_KEY ?? "",
      url: "https://api.mistral.ai/v1/chat/completions",
      model: process.env.MISTRAL_MODEL ?? "mistral-small-latest",
      system,
      prompt
    });
  }
  if (provider === "openai") {
    return callOpenAICompatible({
      provider,
      apiKey: process.env.OPENAI_API_KEY ?? "",
      url: "https://api.openai.com/v1/chat/completions",
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      system,
      prompt
    });
  }
  if (provider === "ollama") return callOllama(system, prompt);
  return undefined;
}

export async function analyzeArgument(input: AnalyzeRequest): Promise<AnalysisJson> {
  for (const provider of requestedProviders()) {
    if (!providerAvailable(provider)) continue;
    if (provider === "offline") {
      return enrichAnalysis(calibrateAnalysisScores(analyzeOffline(input), input), { input });
    }

    try {
      const content = await callProviderForAnalysis(provider, input);
      if (!content) throw new Error(`Empty ${providerLabels[provider]} response`);
      return enrichAnalysis(calibrateAnalysisScores({
        ...parseStrictJson(content, analysisSchema),
        analysisMode: providerLabels[provider]
      }, input), { input });
    } catch (error) {
      console.error(`Falling back from ${providerLabels[provider]} analysis:`, error);
    }
  }

  return enrichAnalysis(calibrateAnalysisScores(analyzeOffline(input), input), { input });
}

export async function evaluateSteelman(input: {
  originalArgument: string;
  counterargument: string;
  userSteelman: string;
}): Promise<SteelmanEvaluationJson> {
  for (const provider of requestedProviders()) {
    if (!providerAvailable(provider)) continue;
    if (provider === "offline") {
      return {
        ...evaluateSteelmanOffline({
          userText: input.userSteelman,
          counterargument: input.counterargument
        }),
        languageProfile: detectLanguageProfile({
          text: input.userSteelman,
          selectedInputLanguage: "auto",
          outputLanguage: "english"
        })
      };
    }

    try {
      const content = await callProviderForSteelman(provider, input);
      if (!content) throw new Error(`Empty ${providerLabels[provider]} response`);
      const parsed = parseStrictJson(content, steelmanEvaluationSchema);
      return {
        ...parsed,
        languageProfile:
          parsed.languageProfile ??
          detectLanguageProfile({
            text: input.userSteelman,
            selectedInputLanguage: "auto",
            outputLanguage: "english"
          })
      };
    } catch (error) {
      console.error(
        `Falling back from ${providerLabels[provider]} steelman evaluation:`,
        error
      );
    }
  }

  return {
    ...evaluateSteelmanOffline({
      userText: input.userSteelman,
      counterargument: input.counterargument
    }),
    languageProfile: detectLanguageProfile({
      text: input.userSteelman,
      selectedInputLanguage: "auto",
      outputLanguage: "english"
    })
  };
}
