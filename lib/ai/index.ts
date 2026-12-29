import { generateWithClaude } from "./claude";
import { generateMock } from "./mock";
import type { PageInput, Suggestion } from "./types";

export async function generateSuggestions(p: PageInput): Promise<Suggestion> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { ...generateMock(p), provider: "mock" };

  const model = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";
  return { ...(await generateWithClaude(p, key, model)), provider: "claude", model };
}