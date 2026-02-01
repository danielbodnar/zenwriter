/**
 * Tauri Command Wrappers
 *
 * Provides typed wrappers for Tauri IPC commands with graceful
 * fallback to localStorage for web preview mode.
 */

import type { Document } from "$lib/stores/document.svelte.js";

/** Storage key prefix for localStorage fallback */
const STORAGE_PREFIX = "zen-writer:";
const DOCUMENTS_KEY = `${STORAGE_PREFIX}documents`;

/** Result type for explicit error handling */
export type Result<T, E = Error> = { ok: true; value: T } | { ok: false; error: E };

// ============================================================================
// AI Response Types
// ============================================================================

/**
 * Response from text completion (ghost text) command
 */
export interface CompletionResponse {
  suggestion: string;
  confidence: number;
}

/**
 * Response from text transformation command
 */
export interface TransformResponse {
  transformed_text: string;
  explanation: string | null;
}

/**
 * Response from document analysis command
 */
export interface AnalysisResponse {
  analysis: string;
  suggestions: string[];
}

// ============================================================================
// Utility Functions
// ============================================================================

/** Check if running in Tauri context */
export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI__" in window;
}

/**
 * Generate a unique document ID
 */
export function generateDocumentId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `doc-${timestamp}-${random}`;
}

/**
 * Format document date for display
 */
export function formatDocumentDate(date: Date): string {
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Safely invoke a Tauri command with error handling
 */
async function invokeTauri<T>(
  command: string,
  args?: Record<string, unknown>
): Promise<Result<T>> {
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    const result = await invoke<T>(command, args);
    return { ok: true, value: result };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
}

/**
 * Get all documents from storage
 */
function getStoredDocuments(): Document[] {
  if (typeof window === "undefined") return [];

  const stored = localStorage.getItem(DOCUMENTS_KEY);
  if (!stored) return [];

  try {
    const parsed = JSON.parse(stored) as Array<{
      id: string;
      title: string;
      content: string;
      createdAt: string;
      updatedAt: string;
    }>;
    return parsed.map((doc) => ({
      ...doc,
      createdAt: new Date(doc.createdAt),
      updatedAt: new Date(doc.updatedAt),
    }));
  } catch {
    return [];
  }
}

/**
 * Save documents to localStorage
 */
function setStoredDocuments(documents: Document[]): void {
  if (typeof window === "undefined") return;

  const serialized = documents.map((doc) => ({
    ...doc,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  }));

  localStorage.setItem(DOCUMENTS_KEY, JSON.stringify(serialized));
}

// ============================================================================
// Public API
// ============================================================================

/**
 * Save a document to persistent storage
 */
export async function saveDocument(document: Document): Promise<Result<void>> {
  if (isTauri()) {
    return invokeTauri<void>("save_document", {
      id: document.id,
      title: document.title,
      content: document.content,
      createdAt: document.createdAt.toISOString(),
      updatedAt: document.updatedAt.toISOString(),
    });
  }

  // localStorage fallback
  try {
    const documents = getStoredDocuments();
    const existingIndex = documents.findIndex((d) => d.id === document.id);

    if (existingIndex >= 0) {
      documents[existingIndex] = document;
    } else {
      documents.push(document);
    }

    setStoredDocuments(documents);
    return { ok: true, value: undefined };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
}

/**
 * Load a document by ID from persistent storage
 */
export async function loadDocument(
  id: string
): Promise<Result<Document | null>> {
  if (isTauri()) {
    const result = await invokeTauri<{
      id: string;
      title: string;
      content: string;
      created_at: string;
      updated_at: string;
    } | null>("load_document", { id });

    if (!result.ok) return result;
    if (!result.value) return { ok: true, value: null };

    return {
      ok: true,
      value: {
        id: result.value.id,
        title: result.value.title,
        content: result.value.content,
        createdAt: new Date(result.value.created_at),
        updatedAt: new Date(result.value.updated_at),
      },
    };
  }

  // localStorage fallback
  try {
    const documents = getStoredDocuments();
    const document = documents.find((d) => d.id === id) ?? null;
    return { ok: true, value: document };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
}

/**
 * List all documents from persistent storage
 */
export async function listDocuments(): Promise<Result<Document[]>> {
  if (isTauri()) {
    const result = await invokeTauri<
      Array<{
        id: string;
        title: string;
        content: string;
        created_at: string;
        updated_at: string;
      }>
    >("list_documents");

    if (!result.ok) return result;

    return {
      ok: true,
      value: result.value.map((doc) => ({
        id: doc.id,
        title: doc.title,
        content: doc.content,
        createdAt: new Date(doc.created_at),
        updatedAt: new Date(doc.updated_at),
      })),
    };
  }

  // localStorage fallback
  try {
    const documents = getStoredDocuments();
    return { ok: true, value: documents };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
}

/**
 * Delete a document by ID from persistent storage
 */
export async function deleteDocument(id: string): Promise<Result<void>> {
  if (isTauri()) {
    return invokeTauri<void>("delete_document", { id });
  }

  // localStorage fallback
  try {
    const documents = getStoredDocuments();
    const filtered = documents.filter((d) => d.id !== id);
    setStoredDocuments(filtered);
    return { ok: true, value: undefined };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
}

/**
 * Get the most recently updated document
 */
export async function getLastDocument(): Promise<Result<Document | null>> {
  const result = await listDocuments();
  if (!result.ok) return result;

  if (result.value.length === 0) {
    return { ok: true, value: null };
  }

  // Sort by updatedAt descending and return the first
  const sorted = [...result.value].sort(
    (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
  );

  return { ok: true, value: sorted[0] };
}

// ============================================================================
// AI Commands
// ============================================================================

/**
 * Get ghost text suggestions based on context and cursor position.
 *
 * @param context - The full text content of the editor
 * @param cursorPosition - The current cursor position (character index)
 * @returns Promise with suggested completion text and confidence score
 *
 * @example
 * ```ts
 * const result = await completeText("The quick brown", 15);
 * if (result.ok) console.log(result.value.suggestion);
 * ```
 */
export async function completeText(
  context: string,
  cursorPosition: number
): Promise<Result<CompletionResponse>> {
  if (isTauri()) {
    return invokeTauri<CompletionResponse>("complete_text", {
      context,
      cursorPosition,
    });
  }

  // Mock fallback for web preview
  const textBeforeCursor = context.slice(0, cursorPosition);
  const suggestion = generateMockCompletion(textBeforeCursor);

  return {
    ok: true,
    value: {
      suggestion,
      confidence: 0.75,
    },
  };
}

/**
 * Generate mock completion for web preview mode
 */
function generateMockCompletion(context: string): string {
  const trimmed = context.trim();

  if (trimmed.endsWith("The") || trimmed.endsWith("the")) {
    return " quick brown fox jumps over the lazy dog.";
  }
  if (trimmed.endsWith("Once upon")) {
    return " a time, in a land far away,";
  }
  if (trimmed.endsWith("In conclusion") || trimmed.endsWith("In conclusion,")) {
    return " the evidence strongly supports the main argument.";
  }
  if (trimmed.endsWith(".") || trimmed.endsWith("!") || trimmed.endsWith("?")) {
    return " Furthermore, this leads us to consider";
  }
  if (trimmed.endsWith(",")) {
    return " and this creates an opportunity for";
  }

  return " continues with thoughtful consideration.";
}

/**
 * Transform selected text based on a natural language instruction.
 *
 * @param selectedText - The text to transform
 * @param instruction - Natural language instruction (e.g., "make it formal", "shorter")
 * @returns Promise with transformed text and optional explanation
 *
 * @example
 * ```ts
 * const result = await transformText("Hello there!", "make it formal");
 * if (result.ok) console.log(result.value.transformed_text);
 * ```
 */
export async function transformText(
  selectedText: string,
  instruction: string
): Promise<Result<TransformResponse>> {
  if (isTauri()) {
    return invokeTauri<TransformResponse>("transform_text", {
      selectedText,
      instruction,
    });
  }

  // Mock fallback for web preview
  const { transformedText, explanation } = applyMockTransformation(
    selectedText,
    instruction
  );

  return {
    ok: true,
    value: {
      transformed_text: transformedText,
      explanation,
    },
  };
}

/**
 * Apply mock transformation for web preview mode
 */
function applyMockTransformation(
  text: string,
  instruction: string
): { transformedText: string; explanation: string } {
  const instructionLower = instruction.toLowerCase();

  if (
    instructionLower.includes("formal") ||
    instructionLower.includes("professional")
  ) {
    return {
      transformedText: `It is with great consideration that we present: ${text}`,
      explanation: "Made the text more formal and professional.",
    };
  }

  if (
    instructionLower.includes("casual") ||
    instructionLower.includes("friendly")
  ) {
    return {
      transformedText: `Hey, so here's the thing - ${text.toLowerCase()}`,
      explanation: "Made the text more casual and conversational.",
    };
  }

  if (
    instructionLower.includes("shorter") ||
    instructionLower.includes("concise")
  ) {
    const shortened = text.split(".")[0]?.trim() + ".";
    return {
      transformedText: shortened,
      explanation: "Shortened the text to be more concise.",
    };
  }

  if (
    instructionLower.includes("longer") ||
    instructionLower.includes("expand")
  ) {
    return {
      transformedText: `${text} Additionally, this point has significant implications for the broader context.`,
      explanation: "Expanded the text with additional context.",
    };
  }

  if (
    instructionLower.includes("bullet") ||
    instructionLower.includes("list")
  ) {
    const bullets = text
      .split(".")
      .filter((s) => s.trim())
      .map((s) => `• ${s.trim()}`)
      .join("\n");
    return {
      transformedText: bullets,
      explanation: "Converted the text into bullet points.",
    };
  }

  return {
    transformedText: `[Transformed: ${instruction}]\n${text}`,
    explanation: `Applied transformation based on: ${instruction}`,
  };
}

/**
 * Analyze document content based on a query.
 *
 * @param documentContent - The full document text to analyze
 * @param query - Analysis query (e.g., "summarize", "suggest improvements")
 * @returns Promise with analysis text and actionable suggestions
 *
 * @example
 * ```ts
 * const result = await analyzeDocument(myDocument, "how can I improve this?");
 * if (result.ok) {
 *   console.log(result.value.analysis);
 *   console.log(result.value.suggestions);
 * }
 * ```
 */
export async function analyzeDocument(
  documentContent: string,
  query: string
): Promise<Result<AnalysisResponse>> {
  if (isTauri()) {
    return invokeTauri<AnalysisResponse>("analyze_document", {
      documentContent,
      query,
    });
  }

  // Mock fallback for web preview
  const { analysis, suggestions } = generateMockAnalysis(
    documentContent,
    query
  );

  return {
    ok: true,
    value: {
      analysis,
      suggestions,
    },
  };
}

/**
 * Generate mock analysis for web preview mode
 */
function generateMockAnalysis(
  content: string,
  query: string
): { analysis: string; suggestions: string[] } {
  const wordCount = content.split(/\s+/).filter(Boolean).length;
  const sentenceCount = Math.max(
    1,
    (content.match(/[.!?]/g) || []).length
  );
  const paragraphCount = content.split(/\n\n+/).length;
  const avgSentenceLength = Math.round(wordCount / sentenceCount);

  const queryLower = query.toLowerCase();

  let analysis: string;

  if (queryLower.includes("summary") || queryLower.includes("summarize")) {
    analysis = `This document contains ${wordCount} words across ${sentenceCount} sentences and ${paragraphCount} paragraph(s). The average sentence length is ${avgSentenceLength} words. The content appears well-structured.`;
  } else if (
    queryLower.includes("improve") ||
    queryLower.includes("suggestion")
  ) {
    analysis = `Analysis of your ${wordCount}-word document:\n\n• Sentence variety: Average ${avgSentenceLength} words per sentence. Consider varying length.\n• Structure: ${paragraphCount} paragraph(s) detected.\n• Readability: Accessible to general audience.`;
  } else if (queryLower.includes("tone") || queryLower.includes("style")) {
    analysis =
      "The document maintains a consistent tone. The writing style appears informative and balanced.";
  } else {
    analysis = `Document Stats:\n• Words: ${wordCount}\n• Sentences: ${sentenceCount}\n• Paragraphs: ${paragraphCount}\n• Avg. words/sentence: ${avgSentenceLength}\n\nBased on your query "${query}": The document provides relevant content.`;
  }

  const suggestions = [
    "Consider adding a stronger opening hook.",
    "Break up longer paragraphs for readability.",
    "Add transitional phrases between sections.",
    "Include specific examples to support key points.",
  ];

  return { analysis, suggestions };
}
