import { z } from "zod";

// ─── Phase 3: Photo Comparison ──────────────────────────────────────────────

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

// ─── Phase 2: Photo Categorization ──────────────────────────────────────────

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

export const FALLBACK_RESULT: AIResult = {
  category: "" as AIResult["category"],
  severity: "Medium",
  description: "",
};

// ─── Phase 5: Complaint Letter ──────────────────────────────────────────────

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

// ─── Phase 5: AI Insights ──────────────────────────────────────────────────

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

export const FALLBACK_INSIGHTS: CivicInsights = {
  topRiskZones: [{ zone: "Unknown", openCount: 0, overdueCount: 0, avgSeverity: 1, insight: "Data unavailable." }],
  recurringIssues: [{ category: "Unknown", count: 0, trend: "stable", insight: "Data unavailable." }],
  responseTime: { avgDaysToResolve: 0, trend: "stable", insight: "Data unavailable." },
};

// ─── Phase 12: AI Forecasts ────────────────────────────────────────────────

export const ZoneRiskSummarySchema = z.object({
  summary: z.string().max(300),
  dominantSignal: z.enum(["aqi", "firms", "citizen"]),
  operationalNote: z.string().max(200),
});

export type ZoneRiskSummary = z.infer<typeof ZoneRiskSummarySchema>;

export const FALLBACK_RISK_SUMMARY: ZoneRiskSummary = {
  summary: "Risk summary unavailable.",
  dominantSignal: "citizen",
  operationalNote: "",
};

export const ForecastNarrativeSchema = z.object({
  summary: z.string(),
  peakHour: z.string(),
  peakAQI: z.number(),
  trend: z.enum(["improving", "stable", "worsening"]),
  notablePeriods: z.array(
    z.object({
      period: z.string(),
      aqi: z.number(),
      description: z.string(),
    })
  ),
});

export type ForecastNarrative = z.infer<typeof ForecastNarrativeSchema>;

export const FALLBACK_NARRATIVE: ForecastNarrative = {
  summary: "Forecast narrative unavailable.",
  peakHour: "",
  peakAQI: 0,
  trend: "stable",
  notablePeriods: [],
};

export const DeploymentRecommendationSchema = z.object({
  resourceType: z.string(),
  rationale: z.string().max(500),
  estimatedPriority: z.enum(["high", "medium"]),
});

export type DeploymentRecommendation = z.infer<typeof DeploymentRecommendationSchema>;

export const FALLBACK_RECOMMENDATION: DeploymentRecommendation = {
  resourceType: "",
  rationale: "Recommendation unavailable.",
  estimatedPriority: "medium",
};
