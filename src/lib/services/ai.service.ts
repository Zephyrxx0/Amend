"use server";

import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";

// T-02-04: GEMINI_API_KEY server-only — "use server" prevents client bundling
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

// ─── Phase 3: Photo Comparison (AI-06) ─────────────────────────────────────────

export const PhotoComparisonSchema = z.object({
  match: z.boolean(),
  confidence: z.enum(["high", "medium", "low"]),
  explanation: z.string().max(300),
});

export type PhotoComparisonResult = z.infer<typeof PhotoComparisonSchema>;

export const COMPARISON_FALLBACK: PhotoComparisonResult = {
  match: false,
  confidence: "low",
  explanation: "AI comparison unavailable.",
};

/**
 * Compare original and resolution photos to verify the civic issue was fixed.
 * AI is advisory per D-09 — the repairer always has final say.
 * Never throws — returns COMPARISON_FALLBACK on any failure (AI-06).
 */
export async function comparePhotos(
  beforeBase64: string,
  afterBase64: string,
  beforeMime = "image/jpeg",
  afterMime = "image/jpeg"
): Promise<PhotoComparisonResult> {
  try {
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash", // fallback to "gemini-1.5-flash" if unavailable
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: Type.OBJECT,
          properties: {
            match: { type: Type.BOOLEAN },
            confidence: { type: Type.STRING },
            explanation: { type: Type.STRING },
          },
          propertyOrdering: ["match", "confidence", "explanation"],
          required: ["match", "confidence", "explanation"],
        },
        systemInstruction:
          "You are a civic issue verification system. Compare these two photos of the same location. " +
          "The first photo shows a reported civic issue. The second photo was taken after a repair was attempted. " +
          "Determine if the second photo shows the issue has been fixed. " +
          "Respond with JSON only: match (boolean), confidence (high/medium/low), explanation (max 300 chars).",
      },
      contents: [
        {
          parts: [
            { text: "Has the civic issue in the BEFORE photo been fixed in the AFTER photo?" },
            { inlineData: { mimeType: beforeMime, data: beforeBase64 } },
            { inlineData: { mimeType: afterMime, data: afterBase64 } },
          ],
        },
      ],
    });

    const text = result.text ?? "";
    const parsed = JSON.parse(stripCodeFences(text));
    const validated = PhotoComparisonSchema.safeParse(parsed);
    if (validated.success) return validated.data;
    console.error("[ai.service] comparePhotos Zod failed:", validated.error.issues);
    return COMPARISON_FALLBACK;
  } catch (err) {
    console.error("[ai.service] comparePhotos failed:", err);
    return COMPARISON_FALLBACK;
  }
}

// ─── Phase 2: Photo Categorization (AI-01/02/03) ──────────────────────────────
export const AIResultSchema = z.object({
  category: z.enum([
    "Pothole",
    "Streetlight",
    "Garbage",
    "Water Leakage",
    "Illegal Dumping",
    "Damaged Signage",
  ]),
  severity: z.enum(["Low", "Medium", "High"]),
  description: z.string().max(200),
});

export type AIResult = z.infer<typeof AIResultSchema>;
export type SeverityLevel = "Low" | "Medium" | "High";

// D-08: silent fallback — empty category triggers "Select a category" placeholder in ReviewStep
export const FALLBACK_RESULT: AIResult = {
  category: "" as AIResult["category"], // intentionally empty string for silent degradation
  severity: "Medium",
  description: "",
};

/** Strip markdown code fences Gemini sometimes wraps JSON in (Pitfall #1) */
function stripCodeFences(text: string): string {
  return text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();
}

/** Exponential backoff retry (AI-03 rate limit handling) */
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 1000 + Math.random() * 1000;
        await new Promise((r) => setTimeout(r, delay));
      }
    }
  }
  throw lastError;
}

/**
 * Categorize a civic issue photo using Gemini Flash.
 * Always returns AIResult — never throws (D-08: silent degradation).
 * AI-01/AI-02/AI-03: structured JSON output, Zod validation, retry on rate limit.
 */
export async function categorizePhoto(
  imageBase64: string,
  mimeType: string
): Promise<AIResult> {
  try {
    const result = await withRetry(async () =>
      ai.models.generateContent({
        model: "gemini-2.5-flash", // try newer model; comment: fallback to "gemini-1.5-flash" if unavailable
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING },
              severity: { type: Type.STRING },
              description: { type: Type.STRING },
            },
            propertyOrdering: ["category", "severity", "description"],
            required: ["category", "severity", "description"],
          },
          systemInstruction:
            "Analyze this photo of a civic issue in Mumbai. Identify: " +
            "1. The category (one of: Pothole, Streetlight, Garbage, Water Leakage, Illegal Dumping, Damaged Signage) " +
            "2. The severity (Low, Medium, or High) " +
            "3. A one-line description (max 200 characters). " +
            "Respond with valid JSON only.",
        },
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType: mimeType || "image/jpeg",
                  data: imageBase64,
                },
              },
            ],
          },
        ],
      })
    );

    const text = result.text ?? "";
    const parsed = JSON.parse(stripCodeFences(text));
    const validated = AIResultSchema.safeParse(parsed);

    if (validated.success) {
      return validated.data;
    }

    console.error("[ai.service] Zod validation failed:", validated.error.issues);
    return FALLBACK_RESULT;
  } catch (err) {
    console.error("[ai.service] categorizePhoto failed:", err);
    return FALLBACK_RESULT;
  }
}
