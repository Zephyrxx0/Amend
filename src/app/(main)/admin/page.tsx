"use client";

import useSWR from "swr";
import { AdminStatsGrid } from "@/components/dashboard/AdminStatsGrid";
import { CivicHealthScore } from "@/components/dashboard/CivicHealthScore";
import { AIInsightsPanel } from "@/components/dashboard/AIInsightsPanel";
import { UserManagement } from "@/components/dashboard/UserManagement";
import type { DashboardStats, ZoneHealth } from "@/types";

interface AdminData {
  stats: DashboardStats;
  healthScores: ZoneHealth[];
}

const fetcher = (url: string): Promise<AdminData> =>
  fetch(url).then((r) => { if (!r.ok) throw new Error(r.statusText); return r.json(); });

export default function AdminPage() {
  const { data, isLoading } = useSWR<AdminData>("/api/dashboard/admin", fetcher);

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="max-w-2xl mx-auto px-6 pt-16 pb-4">
        <h1 className="text-xl font-semibold text-stone-900">Admin Dashboard</h1>
        <p className="text-sm text-stone-500 mt-1">Civic health overview and platform management</p>
      </div>

      {/* Stats Grid */}
      <div className="max-w-2xl mx-auto px-6 pb-8">
        <AdminStatsGrid stats={data?.stats} isLoading={isLoading} />
      </div>

      {/* Civic Health Score */}
      <div className="max-w-2xl mx-auto px-6 pb-8">
        <h2 className="text-base font-semibold text-stone-900 mb-4">Civic Health Score</h2>
        <CivicHealthScore scores={data?.healthScores} isLoading={isLoading} />
      </div>

      {/* AI Insights */}
      <div className="max-w-2xl mx-auto px-6 pb-8">
        <h2 className="text-base font-semibold text-stone-900 mb-4">AI Insights</h2>
        <AIInsightsPanel />
      </div>

      {/* User Management */}
      <div className="max-w-2xl mx-auto px-6 pb-8">
        <h2 className="text-base font-semibold text-stone-900 mb-4">User Management</h2>
        <div className="bg-white rounded-lg border shadow-sm">
          <UserManagement />
        </div>
      </div>
    </div>
  );
}
