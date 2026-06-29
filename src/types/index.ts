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
