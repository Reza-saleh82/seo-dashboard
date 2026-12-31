import { generateWithClaude } from "./claude";
import { generateWithOllama } from "./ollama";
import { generateMock } from "./mock";
import type { PageInput, Suggestion } from "./types";

export async function generateSuggestions(p: PageInput): Promise<Suggestion> {
  const claudeKey = process.env.ANTHROPIC_API_KEY;
  const choice = process.env.AI_PROVIDER ?? (claudeKey ? "claude" : "mock");

  if (choice === "ollama") {
    const model = process.env.OLLAMA_MODEL || "gemma3:4b";
    return { ...(await generateWithOllama(p, model)), provider: "ollama", model };
  }
  if (choice === "claude" && claudeKey) {
    const model = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";
    return { ...(await generateWithClaude(p, claudeKey, model)), provider: "claude", model };
  }
  return { ...generateMock(p), provider: "mock" };
}