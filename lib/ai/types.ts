export interface PageInput {
  url: string;
  lang: string;
  keyword?: string;
  title: string | null;
  description: string | null;
  h1: string[];
  headings: string[];
  firstParagraph: string | null;
  wordCount: number;
}

export interface SuggestionBody {
  titles: string[];
  descriptions: string[];
  jsonLd: string; // JSON قالب‌بندی‌شده
  outline: string[];
}

export interface Suggestion extends SuggestionBody {
  provider: "claude" | "ollama" | "mock";
  model?: string;
}

export class AiError extends Error {}