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
