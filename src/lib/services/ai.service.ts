"use server";
import { logError } from "@/lib/logger";
import { z } from "zod";
import { GoogleGenAI, Type } from "@google/genai";

import {
  PhotoComparisonSchema,
  COMPARISON_FALLBACK,
  AIResultSchema,
  FALLBACK_RESULT,
  LetterSchema,
  FALLBACK_LETTER,
  InsightSchema,
  FALLBACK_INSIGHTS,
  ZoneRiskSummarySchema,
  FALLBACK_RISK_SUMMARY,
  ForecastNarrativeSchema,
  FALLBACK_NARRATIVE,
  DeploymentRecommendationSchema,
  FALLBACK_RECOMMENDATION,
} from "./ai.types";

import type {
  PhotoComparisonResult,
  AIResult,
  ComplaintLetter,
  CivicInsights,
  ZoneRiskSummary,
  ForecastNarrative,
  DeploymentRecommendation,
} from "./ai.types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

function stripCodeFences(text: string): string {
  return text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();
}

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

async function callGemini<T>(
  model: string,
  systemInstruction: string,
  geminiSchema: Record<string, unknown>,
  zodSchema: z.ZodType<T>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  contents: any[],
  fallback: T,
  temperature?: number,
  maxOutputTokens?: number
): Promise<T> {
  try {
    const result = await withRetry(() =>
      ai.models.generateContent({
        model,
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: geminiSchema,
          systemInstruction,
          temperature,
          maxOutputTokens,
        },
        contents,
      })
    );
    const text = result.text ?? "";
    const parsed = JSON.parse(stripCodeFences(text));
    const validated = zodSchema.safeParse(parsed);
    if (validated.success) return validated.data;
    logError("[ai.service] callGemini Zod validation failed:", validated.error);
    return fallback;
  } catch (err) {
    logError("[ai.service] callGemini failed:", err);
    return fallback;
  }
}

export async function comparePhotos(
  beforeBase64: string,
  afterBase64: string,
  beforeMime = "image/jpeg",
  afterMime = "image/jpeg"
): Promise<PhotoComparisonResult> {
  return callGemini(
    "gemini-2.5-flash",
    "You are a civic issue verification system. Compare these two photos of the same location. " +
    "The first photo shows a reported civic issue. The second photo was taken after a repair was attempted. " +
    "Determine if the second photo shows the issue has been fixed. " +
    "Respond with JSON only: match (boolean), confidence (high/medium/low), explanation (max 300 chars).",
    {
      type: Type.OBJECT,
      properties: {
        match: { type: Type.BOOLEAN },
        confidence: { type: Type.STRING },
        explanation: { type: Type.STRING },
      },
      propertyOrdering: ["match", "confidence", "explanation"],
      required: ["match", "confidence", "explanation"],
    },
    PhotoComparisonSchema,
    [
      {
        parts: [
          { text: "Has the civic issue in the BEFORE photo been fixed in the AFTER photo?" },
          { inlineData: { mimeType: beforeMime, data: beforeBase64 } },
          { inlineData: { mimeType: afterMime, data: afterBase64 } },
        ],
      },
    ],
    COMPARISON_FALLBACK
  );
}

export async function categorizePhoto(
  imageBase64: string,
  mimeType: string
): Promise<AIResult> {
  return callGemini(
    "gemini-2.5-flash",
    "Analyze this photo of a civic issue in Mumbai. Identify: " +
    "1. The category (one of: Pothole, Streetlight, Garbage, Water Leakage, Illegal Dumping, Damaged Signage) " +
    "2. The severity (Low, Medium, or High) " +
    "3. A one-line description (max 200 characters). " +
    "Respond with valid JSON only.",
    {
      type: Type.OBJECT,
      properties: {
        category: { type: Type.STRING },
        severity: { type: Type.STRING },
        description: { type: Type.STRING },
      },
      propertyOrdering: ["category", "severity", "description"],
      required: ["category", "severity", "description"],
    },
    AIResultSchema,
    [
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
    FALLBACK_RESULT
  );
}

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
  return callGemini(
    "gemini-2.5-pro",
    COMPLAINT_LETTER_SYSTEM_PROMPT,
    {
      type: Type.OBJECT,
      properties: {
        subject: { type: Type.STRING },
        body: { type: Type.STRING },
        formattedDate: { type: Type.STRING },
      },
      propertyOrdering: ["subject", "body", "formattedDate"],
      required: ["subject", "body", "formattedDate"],
    },
    LetterSchema,
    [{ parts: [{ text: JSON.stringify(issueData) }] }],
    FALLBACK_LETTER,
    0.7,
    2048
  );
}

const INSIGHTS_SYSTEM_PROMPT =
  "You are a civic analytics AI for Mumbai. Analyze the provided snapshot of unresolved civic issues. " +
  "Return structured JSON identifying top risk zones, recurring issue patterns, and response time trends. " +
  "Base all insights strictly on the provided data. Be concise and actionable.";

export async function generateInsights(snapshot: import("@/types").InsightSnapshot): Promise<CivicInsights> {
  return callGemini(
    "gemini-2.5-pro",
    INSIGHTS_SYSTEM_PROMPT,
    {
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
    InsightSchema,
    [{ parts: [{ text: JSON.stringify(snapshot) }] }],
    FALLBACK_INSIGHTS,
    0.2,
    1500
  );
}

export async function generateZoneRiskSummary(
  pssBreakdown: import("@/types").PssBreakdown,
  pssScore: number,
  zoneName: string
): Promise<ZoneRiskSummary> {
  return callGemini(
    "gemini-2.5-flash",
    "You are a civic risk analyst for Mumbai, analyze PSS breakdown for zone, identify dominant risk driver, provide 1-2 sentence brief advisory with operational note. Emphasize diagnostic style per D-02: identify WHICH signal drives the risk.",
    {
      type: Type.OBJECT,
      properties: {
        summary: { type: Type.STRING },
        dominantSignal: { type: Type.STRING },
        operationalNote: { type: Type.STRING },
      },
      propertyOrdering: ["summary", "dominantSignal", "operationalNote"],
      required: ["summary", "dominantSignal", "operationalNote"],
    },
    ZoneRiskSummarySchema,
    [
      {
        parts: [
          {
            text: JSON.stringify({
              zoneName,
              pssScore,
              citizen: pssBreakdown.citizen,
              aqi: pssBreakdown.aqi,
              firms: pssBreakdown.firms,
            }),
          },
        ],
      },
    ],
    FALLBACK_RISK_SUMMARY,
    0.2,
    300
  );
}

export async function generateForecastNarrative(
  zoneName: string,
  aqiReadings: Array<{ date: Date | string; value: number }>
): Promise<ForecastNarrative> {
  return callGemini(
    "gemini-2.5-flash",
    "Describe the trend in the past 24 hours of AQI data. Do NOT predict future values. Only describe what already happened. Note significant shifts, peak hours, rapid changes only.",
    {
      type: Type.OBJECT,
      properties: {
        summary: { type: Type.STRING },
        peakHour: { type: Type.STRING },
        peakAQI: { type: Type.NUMBER },
        trend: { type: Type.STRING },
        notablePeriods: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              period: { type: Type.STRING },
              aqi: { type: Type.NUMBER },
              description: { type: Type.STRING },
            },
            required: ["period", "aqi", "description"],
          },
        },
      },
      propertyOrdering: ["summary", "peakHour", "peakAQI", "trend", "notablePeriods"],
      required: ["summary", "peakHour", "peakAQI", "trend", "notablePeriods"],
    },
    ForecastNarrativeSchema,
    [
      {
        parts: [
          {
            text: JSON.stringify({ zoneName, aqiReadings }),
          },
        ],
      },
    ],
    FALLBACK_NARRATIVE,
    0.2,
    500
  );
}

export async function generateDeploymentRecommendation(context: {
  zoneName: string;
  pssAtTrigger: number;
  signals: { aqi: number; hotspotCount: number; openIssues: number };
  currentAQI: number;
  hotspotCount: number;
  openIssueCount: number;
}): Promise<DeploymentRecommendation> {
  return callGemini(
    "gemini-2.5-flash",
    "Analyze alert context for a Mumbai zone and recommend ONE resource type. Output must be suggestion only. Include alert details, elevated signals, zone snapshot context.",
    {
      type: Type.OBJECT,
      properties: {
        resourceType: { type: Type.STRING },
        rationale: { type: Type.STRING },
        estimatedPriority: { type: Type.STRING },
      },
      propertyOrdering: ["resourceType", "rationale", "estimatedPriority"],
      required: ["resourceType", "rationale", "estimatedPriority"],
    },
    DeploymentRecommendationSchema,
    [{ parts: [{ text: JSON.stringify(context) }] }],
    FALLBACK_RECOMMENDATION,
    0.2,
    500
  );
}
