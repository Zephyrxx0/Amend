"use client";

import useSWR from "swr";
import { useAuth } from "@/lib/auth-context";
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
  const { user, loading } = useAuth();
  const { data, isLoading } = useSWR<AdminData>("/api/dashboard/admin", fetcher);

  // Auth guard: unauthenticated (D-10)
  if (!loading && !user) {
    return (
      <div className="min-h-screen bg-black text-white grid place-items-center font-mono">
        <div className="text-center max-w-md px-6 p-8 border-4 border-white">
          <p className="text-lg font-bold uppercase tracking-widest text-zinc-300 mb-4">
            Sign in as an admin to access this page.
          </p>
          <a href="/" className="text-sm text-white bg-white/10 hover:bg-white hover:text-black px-4 py-2 uppercase tracking-wider font-bold transition-colors">
            Go to sign in
          </a>
        </div>
      </div>
    );
  }

  // Role guard: wrong role (D-10)
  if (!loading && user && user.role !== "ADMIN") {
    return (
      <div className="min-h-screen bg-black text-white grid place-items-center font-mono">
        <div className="text-center max-w-md px-6 p-8 border-4 border-white">
          <p className="text-lg font-bold uppercase tracking-widest text-zinc-300 mb-4">
            Admin access required<br/><span className="text-sm text-zinc-500">your role: {user.role === "CITIZEN" ? "Citizen" : user.role === "REPAIRER" ? "Repairer" : user.role}</span>
          </p>
          <a href="/" className="text-sm text-white bg-white/10 hover:bg-white hover:text-black px-4 py-2 uppercase tracking-wider font-bold transition-colors">
            Back to map
          </a>
        </div>
      </div>
    );
  }

  const stats = data?.stats;

  return (
    <div className="min-h-screen bg-black text-white font-mono">
      <div className="max-w-7xl mx-auto px-6 pt-16 pb-4">
        <h1 className="text-2xl font-bold uppercase tracking-widest text-white border-b-2 border-white pb-2">Admin Dashboard</h1>
        <p className="text-sm text-zinc-400 mt-2 uppercase tracking-wide">Civic health overview and platform management</p>
      </div>

      {/* Stats Grid */}
      <div className="max-w-7xl mx-auto px-6 pb-8">
        <AdminStatsGrid stats={stats} isLoading={isLoading} />
      </div>

      {/* Civic Health Score */}
      <div className="max-w-7xl mx-auto px-6 pb-8">
        <h2 className="text-lg font-bold uppercase tracking-widest text-white mb-4 border-l-4 border-white pl-3">Civic Health Score</h2>
        <CivicHealthScore scores={data?.healthScores} isLoading={isLoading} />
      </div>

      {/* AI Insights */}
      <div className="max-w-7xl mx-auto px-6 pb-8">
        <h2 className="text-lg font-bold uppercase tracking-widest text-white mb-4 border-l-4 border-white pl-3">AI Insights</h2>
        <AIInsightsPanel issueCount={stats?.totalOpen} />
      </div>

      {/* User Management */}
      <div className="max-w-7xl mx-auto px-6 pb-8">
        <h2 className="text-lg font-bold uppercase tracking-widest text-white mb-4 border-l-4 border-white pl-3">User Management</h2>
        <div className="bg-black border-2 border-white/20 rounded-none shadow-none">
          <UserManagement />
        </div>
      </div>
    </div>
  );
}
