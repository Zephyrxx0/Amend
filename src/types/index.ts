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
  reporterId: string;
  severity: SeverityLevel; // D-10: "Low" | "Medium" | "High"
}

/** Extends IssueWithCategory with Haversine distance from a query point */
export interface NearbyIssue extends IssueWithCategory {
  distance: number; // meters from query point
}
