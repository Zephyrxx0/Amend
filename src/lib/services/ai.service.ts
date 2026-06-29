"use server";

import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";

// T-02-04: GEMINI_API_KEY server-only — "use server" prevents client bundling
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

// D-18: exactly 6 categories matching constants.ts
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
