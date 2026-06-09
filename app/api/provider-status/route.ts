import { NextResponse } from "next/server";

const providers = [
  {
    id: "gemini",
    label: "Gemini",
    key: "GEMINI_API_KEY",
    modelKey: "GEMINI_MODEL"
  },
  {
    id: "groq",
    label: "Groq",
    key: "GROQ_API_KEY",
    modelKey: "GROQ_MODEL"
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    key: "OPENROUTER_API_KEY",
    modelKey: "OPENROUTER_MODEL"
  },
  {
    id: "mistral",
    label: "Mistral",
    key: "MISTRAL_API_KEY",
    modelKey: "MISTRAL_MODEL"
  },
  {
    id: "openai",
    label: "OpenAI",
    key: "OPENAI_API_KEY",
    modelKey: "OPENAI_MODEL"
  },
  {
    id: "ollama",
    label: "Ollama",
    key: "OLLAMA_BASE_URL",
    modelKey: "OLLAMA_MODEL"
  }
];

export async function GET() {
  return NextResponse.json({
    mode: process.env.AI_PROVIDER ?? "auto",
    providers: providers.map((provider) => ({
      id: provider.id,
      label: provider.label,
      configured: Boolean(process.env[provider.key]),
      model: process.env[provider.modelKey] ?? ""
    })),
    offlineFallback: true
  });
}
