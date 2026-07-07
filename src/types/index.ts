import type { IssueStatus } from "@prisma/client";

export type { Role, IssueStatus } from "@prisma/client";

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface Issue {
  id: string;
  title: string;
  description?: string | null;
  photoUrl?: string | null;
  severity: number; // D-10: 1=Low, 2=Medium, 3=High
  status: IssueStatus;
  lat: number;
  lng: number;
  categoryId: string;
  reporterId: string;
  createdAt: Date;
  resolvedAt?: Date | null;
  slaDeadline?: Date | null;
  slaNotifiedAt?: Date | null;
  // Phase 3
  claimedById?: string | null;
  claimedAt?: Date | null;
  resolutionPhotoUrl?: string | null;
  // Phase 4
  zone?: string | null;
}

export interface IssueWithCategory extends Issue {
  category: Category;
}

/** Shape returned by /api/heatmap — consumed by deck.gl HeatmapLayer */
export interface WeightedPoint {
  lng: number;
  lat: number;
  weight: number;
}

// ─── Phase 2 types ────────────────────────────────────────────────────────────

/** D-10: severity string labels used in UI and AI output */
export type SeverityLevel = "Low" | "Medium" | "High";

/** Form data shape for issue creation */
export interface CreateIssueInput {
  title: string;
  description: string | null;
  categoryId: string; // category name string (e.g., "Pothole") — resolved to ID by service layer
  photoUrl: string | null;
  lat: number;
  lng: number;
  severity: SeverityLevel; // D-10: "Low" | "Medium" | "High"
}

/** Internal: includes reporterId derived from session (NOT exposed to client) */
export interface CreateIssueServiceInput extends CreateIssueInput {
  reporterId: string;
}

/** Extends IssueWithCategory with Haversine distance from a query point */
export interface NearbyIssue extends IssueWithCategory {
  distance: number; // meters from query point
}

// ─── Phase 3 types ────────────────────────────────────────────────────────────

/** Issue with upvote count — returned by listIssues() */
export interface IssueWithUpvotes extends IssueWithCategory {
  _count: { upvotes: number };
  claimedBy?: { name: string | null } | null;
  hasUpvoted?: boolean; // client-computed based on session userId
}

/** Upvote record with user name (for display in info window) */
export interface UpvoteWithUser {
  id: string;
  userId: string;
  issueId: string;
  user: { name: string | null };
  createdAt: Date;
}

/** Status history entry with changer info */
export interface StatusHistoryEntry {
  id: string;
  issueId: string;
  fromStatus: IssueStatus;
  toStatus: IssueStatus;
  changedById: string;
  changedAt: Date;
  metadata: Record<string, unknown> | null;
  changer?: { name: string | null };
}

/** Guard error shape returned by all Phase 3 Server Actions */
export interface GuardError {
  code: string;
  message: string;
}

// ─── Phase 4 types ────────────────────────────────────────────────────────────

/** XP history entry for audit trail */
export interface XPHistoryEntry {
  id: string;
  userId: string;
  amount: number;
  source: "REPORT" | "UPVOTE" | "VERIFIED_BONUS" | "RESOLVE";
  issueId: string | null;
  createdAt: Date;
}

/** Badge definition (seeded from constants, stored in DB) */
export interface BadgeDef {
  id?: string;
  name: string;
  description: string;
  pool: "CITIZEN" | "REPAIRER";
  threshold: number;
  icon: string;
}

/** User badge junction */
export interface UserBadgeEntry {
  userId: string;
  badgeId: string;
  earnedAt: Date;
  badge?: BadgeDef;
}

/** Leaderboard entry returned by /api/leaderboard */
export interface LeaderboardEntry {
  userId: string;
  name: string | null;
  image: string | null;
  role: string;
  xp: number;
  badges: { name: string; icon: string }[];
  rank?: number;
}

// ─── Phase 5 types ────────────────────────────────────────────────────────────

/** Repairer queue item — VERIFIED or IN_PROGRESS issue with SLA info */
export interface RepairerQueueItem extends IssueWithCategory {
  claimedBy?: { name: string | null } | null;
  slaStatus: "ok" | "approaching" | "overdue";
  slaHoursRemaining: number | null;
}

/** Admin dashboard stats */
export interface DashboardStats {
  totalOpen: number;
  resolvedThisWeek: number;
  avgResolutionDays: number | null;
  overdueCount: number;
}

/** Civic health score per zone */
export interface ZoneHealth {
  zone: string;
  openCount: number;
  overdueCount: number;
  resolvedCount: number;
  score: number;
  label: "Good" | "Adequate" | "Fair" | "Poor";
}

/** Aggregated snapshot for Gemini insights prompt */
export interface InsightSnapshot {
  totalOpen: number;
  totalOverdue: number;
  byZone: { zone: string; open: number; overdue: number; avgSeverity: number }[];
  byCategory: { category: string; count: number; avgResolutionDays: number | null }[];
  avgResolutionDaysAll: number | null;
  avgResolutionDaysPreviousWeek: number | null;
}

/** Structured AI insights output */
export interface InsightResult {
  topRiskZones: { zone: string; openCount: number; overdueCount: number; avgSeverity: number; insight: string }[];
  recurringIssues: { category: string; count: number; trend: "rising" | "stable" | "declining"; insight: string }[];
  responseTime: { avgDaysToResolve: number; trend: "improving" | "stable" | "worsening"; insight: string };
}

/** Complaint letter generated by AI */
export interface ComplaintLetterResult {
  subject: string;
  body: string;
  formattedDate: string;
}

// ─── Phase 9: Fused Map & Visualization types ─────────────────────────────────

/** AQI reading per zone for deck.gl ScatterplotLayer rendering */
export interface ZoneAqiReading {
  zoneId: string;
  zoneName: string;
  lat: number;
  lng: number;
  radius: number; // meters — for getRadius
  aqi: number;
  updatedAt: string;
}

/** FIRMS satellite hotspot for deck.gl ScatterplotLayer */
export interface FirmsHotspot {
  id: string;
  lat: number;
  lng: number;
  intensity: number | null;
  zoneId: string;
  timestamp: string;
}

/** AQI category + value pair */
export interface ZoneAqiInfo {
  value: number;
  category: string;
  updatedAt: string;
}

/** Full fused zone summary returned by /api/zones/[zoneId]/summary */
export interface ZoneSummary {
  id: string;
  name: string;
  lat: number;
  lng: number;
  radius: number;
  aqi: ZoneAqiInfo | null;
  hotspotCount: number;
  hottestIntensity: number | null;
  openIssueCount: number;
  civicHealthScore: number | null;
  civicHealthLabel: string | null;
  lastUpdated: string | null;
}

// ─── Phase 10: PSS & Municipal Alert types ────────────────────

export interface PssBreakdown {
  citizen: number;
  aqi: number;
  firms: number;
}

export interface PssSignals {
  aqi: number;
  hotspotCount: number;
  openIssues: number;
}

export interface PssResult {
  pss: number;
  breakdown: PssBreakdown;
  signals: PssSignals;
  triggered: boolean;
}

export type { AlertStatus } from '@prisma/client';

// ─── Phase 11: Municipal Dashboard types ────────────────────

export type { DeploymentStatus } from '@prisma/client';

export interface ActiveAlert {
  id: string;
  zoneId: string;
  pssAtTrigger: number;
  status: import('@prisma/client').AlertStatus;
  createdAt: Date;
  resolvedAt: Date | null;
  zone: { name: string };
  recommendation?: DeploymentRecommendationResult | null;
  recommendationGeneratedAt?: string | null;
}

export interface DeploymentWithAlert {
  id: string;
  alertId: string;
  resourceType: string;
  status: import('@prisma/client').DeploymentStatus;
  notes: string | null;
  dispatchedAt: Date;
  completedAt: Date | null;
  alert: {
    zone: { name: string };
    status: import('@prisma/client').AlertStatus;
  };
}

export interface AqiDataPoint {
  date: Date;
  value: number;
}

export interface ReportTimelinePoint {
  hour: string;
  count: number;
}

export interface ZoneAnalyticsResponse {
  aqiReadings: AqiDataPoint[];
  reportTimeline: ReportTimelinePoint[];
}

// ─── Phase 12: AI Forecasts types ──────────────────────────────

export interface ZoneRiskSummaryResult {
  summary: string;
  dominantSignal: "aqi" | "firms" | "citizen";
  operationalNote: string;
}

export interface ForecastNarrativeResult {
  summary: string;
  peakHour: string;
  peakAQI: number;
  trend: "improving" | "stable" | "worsening";
  notablePeriods: Array<{ period: string; aqi: number; description: string }>;
}

export interface DeploymentRecommendationResult {
  resourceType: string;
  rationale: string;
  estimatedPriority: "high" | "medium";
}

// ─── Phase 13: Notifications types ────────────────────────────

export interface PushSubscriptionData {
  id: string;
  userId: string;
  endpoint: string;
  userAgent: string | null;
  createdAt: Date;
}

export interface FollowedZoneData {
  userId: string;
  zoneId: string;
  createdAt: Date;
  zone?: { id: string; name: string; lat: number; lng: number };
}
