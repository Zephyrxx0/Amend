"use server";
import { logError } from "@/lib/logger";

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
    logError("[ai.service] comparePhotos Zod failed:", validated.error.issues);
    return COMPARISON_FALLBACK;
  } catch (err) {
    logError("[ai.service] comparePhotos failed:", err);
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

    logError("[ai.service] Zod validation failed:", validated.error.issues);
    return FALLBACK_RESULT;
  } catch (err) {
    logError("[ai.service] categorizePhoto failed:", err);
    return FALLBACK_RESULT;
  }
}

// ─── Phase 5: Complaint Letter (AI-04) ───────────────────────────────────────

export const LetterSchema = z.object({
  subject: z.string().min(5).max(120),
  body: z.string().min(50).max(3000),
  formattedDate: z.string(),
});

export type ComplaintLetter = z.infer<typeof LetterSchema>;

export const FALLBACK_LETTER: ComplaintLetter = {
  subject: "Complaint Letter Unavailable",
  body: "We could not generate your complaint letter at this time. Please try again.",
  formattedDate: new Date().toLocaleDateString("en-IN"),
};

const COMPLAINT_LETTER_SYSTEM_PROMPT =
  "You are a civic complaint letter writer for citizens in Mumbai, India. " +
  "Write formal, respectful letters addressed to the appropriate municipal authority. " +
  "Use Indian English conventions (e.g., 'Honourable Sir/Madam', Indian date format). " +
  "Structure: Subject line → formal salutation → 2-3 paragraph body describing the issue, its impact, and the requested action → closing with 'Sincerely'. " +
  "CRITICAL: Use ONLY the provided issue data. Never invent details, locations, names, or dates. " +
  "Output valid JSON with keys: subject, body, formattedDate.";

export async function generateComplaintLetter(issueData: {
  category: string;
  severity: string;
  description: string;
  location: string;
  dateReported: string;
}): Promise<ComplaintLetter> {
  try {
    const result = await withRetry(() =>
      ai.models.generateContent({
        model: "gemini-2.5-pro",
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: {
            type: Type.OBJECT,
            properties: {
              subject: { type: Type.STRING },
              body: { type: Type.STRING },
              formattedDate: { type: Type.STRING },
            },
            propertyOrdering: ["subject", "body", "formattedDate"],
            required: ["subject", "body", "formattedDate"],
          },
          systemInstruction: COMPLAINT_LETTER_SYSTEM_PROMPT,
          temperature: 0.7,
          maxOutputTokens: 2048,
        },
        contents: [{ parts: [{ text: JSON.stringify(issueData) }] }],
      })
    );
    const text = result.text ?? "";
    const parsed = JSON.parse(stripCodeFences(text));
    const validated = LetterSchema.safeParse(parsed);
    if (validated.success) return validated.data;
    logError("[ai.service] generateComplaintLetter Zod failed:", validated.error.issues);
    return FALLBACK_LETTER;
  } catch (err) {
    logError("[ai.service] generateComplaintLetter failed:", err);
    return FALLBACK_LETTER;
  }
}

// ─── Phase 5: AI Insights (AI-05) ─────────────────────────────────────────────

export const InsightSchema = z.object({
  topRiskZones: z.array(z.object({
    zone: z.string(),
    openCount: z.number().int().min(0),
    overdueCount: z.number().int().min(0),
    avgSeverity: z.number().min(1).max(3),
    insight: z.string().max(300),
  })).min(1).max(5),
  recurringIssues: z.array(z.object({
    category: z.string(),
    count: z.number().int().min(0),
    trend: z.enum(["rising", "stable", "declining"]),
    insight: z.string().max(300),
  })).min(1).max(6),
  responseTime: z.object({
    avgDaysToResolve: z.number().min(0),
    trend: z.enum(["improving", "stable", "worsening"]),
    insight: z.string().max(300),
  }),
});

export type CivicInsights = z.infer<typeof InsightSchema>;

const INSIGHTS_SYSTEM_PROMPT =
  "You are a civic analytics AI for Mumbai. Analyze the provided snapshot of unresolved civic issues. " +
  "Return structured JSON identifying top risk zones, recurring issue patterns, and response time trends. " +
  "Base all insights strictly on the provided data. Be concise and actionable.";

export async function generateInsights(snapshot: import("@/types").InsightSnapshot): Promise<CivicInsights> {
  const result = await withRetry(() =>
    ai.models.generateContent({
      model: "gemini-2.5-pro",
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: Type.OBJECT,
          properties: {
            topRiskZones: { type: Type.ARRAY, items: { type: Type.OBJECT,
              properties: { zone: { type: Type.STRING }, openCount: { type: Type.NUMBER }, overdueCount: { type: Type.NUMBER }, avgSeverity: { type: Type.NUMBER }, insight: { type: Type.STRING } },
              required: ["zone", "openCount", "overdueCount", "avgSeverity", "insight"],
            }},
            recurringIssues: { type: Type.ARRAY, items: { type: Type.OBJECT,
              properties: { category: { type: Type.STRING }, count: { type: Type.NUMBER }, trend: { type: Type.STRING }, insight: { type: Type.STRING } },
              required: ["category", "count", "trend", "insight"],
            }},
            responseTime: { type: Type.OBJECT,
              properties: { avgDaysToResolve: { type: Type.NUMBER }, trend: { type: Type.STRING }, insight: { type: Type.STRING } },
              required: ["avgDaysToResolve", "trend", "insight"],
            },
          },
          propertyOrdering: ["topRiskZones", "recurringIssues", "responseTime"],
          required: ["topRiskZones", "recurringIssues", "responseTime"],
        },
        systemInstruction: INSIGHTS_SYSTEM_PROMPT,
        temperature: 0.2,
        maxOutputTokens: 1500,
      },
      contents: [{ parts: [{ text: JSON.stringify(snapshot) }] }],
    })
  );
  const text = result.text ?? "";
  const parsed = JSON.parse(stripCodeFences(text));
  const validated = InsightSchema.safeParse(parsed);
  if (validated.success) return validated.data;
  throw new Error("AI insights generation produced invalid output");
}
