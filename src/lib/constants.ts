import type { IssueStatus } from "@prisma/client";

// D-18: exactly 6 categories
export const CATEGORIES = [
  { name: "Pothole", slug: "pothole" },
  { name: "Streetlight", slug: "streetlight" },
  { name: "Garbage", slug: "garbage" },
  { name: "Water Leakage", slug: "water-leakage" },
  { name: "Illegal Dumping", slug: "illegal-dumping" },
  { name: "Damaged Signage", slug: "damaged-signage" },
] as const;

// Status pin colors per UI-SPEC MAP-03 + D-13
// OVERDUE is a computed label — rendered when status != RESOLVED && now > slaDeadline
export const STATUS_PIN_COLORS: Record<IssueStatus | "OVERDUE", string> = {
  REPORTED: "#F59E0B", // amber-500 — committed color
  VERIFIED: "#2563EB", // blue-600
  IN_PROGRESS: "#60A5FA", // blue-400 — active post-verification
  RESOLVED: "#16A34A", // green-600
  OVERDUE: "#DC2626", // red-600
};

// D-09: Mumbai city center
export const MUMBAI_CENTER = { lat: 19.076, lng: 72.877 };

// ─── Phase 4: SLA + Gamification ──────────────────────────────────────────────

/** D-01: SLA durations by severity. Low=96h (4d), Medium=72h (3d), High=48h (2d) */
export const SLA_CONFIG: Record<number, number> = {
  1: 96, // Low
  2: 72, // Medium
  3: 48, // High
} as const;

/** Compute slaDeadline from severity + creation time */
export function computeSlaDeadline(severity: number, createdAt?: Date): Date {
  const hours = SLA_CONFIG[severity] ?? 72;
  const base = createdAt ?? new Date();
  return new Date(base.getTime() + hours * 60 * 60 * 1000);
}

/** D-15: 4 badge definitions. Pool: CITIZEN or REPAIRER. */
export const BADGE_DEFINITIONS = [
  { name: "Road Watcher", description: "Report 5 issues", pool: "CITIZEN" as const, threshold: 5, icon: "eye" },
  { name: "Water Guardian", description: "Cast 10 upvotes", pool: "CITIZEN" as const, threshold: 10, icon: "droplets" },
  { name: "Community Hero", description: "Earn 50 total XP", pool: "CITIZEN" as const, threshold: 50, icon: "heart" },
  { name: "City Fixer", description: "Resolve 3 issues", pool: "REPAIRER" as const, threshold: 3, icon: "wrench" },
];

/** Mumbai neighborhoods for zone filter (GAME-05). Values match Issue.zone from seed data. */
export const MUMBAI_ZONES = [
  "Bandra",
  "Andheri",
  "Powai",
  "Colaba",
  "Dadar",
  "Juhu",
  "Worli",
  "Borivali",
] as const;

// ─── Phase 13: AQI Spike Detection ────────────────────────────

/** EPA AQI threshold: spike fires when AQI crosses this value from below */
export const AQI_SPIKE_THRESHOLD = 100;

/** AQI spike cooldown in hours — prevents oscillation spam per zone */
export const AQI_SPIKE_COOLDOWN_HOURS = 6;

/** EPA AQI category labels for notification body */
export function aqiCategory(aqi: number): string {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for Sensitive Groups";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very Unhealthy";
  return "Hazardous";
}
