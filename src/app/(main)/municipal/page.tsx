"use client";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Bell, BarChart, Truck, ShieldAlert, Loader2 } from "lucide-react";
import { MapContainer } from "@/components/map/MapContainer";
import { useActiveAlerts } from "@/hooks/useActiveAlerts";
import { useDeployments } from "@/hooks/useDeployments";
import { useAnalytics } from "@/hooks/useAnalytics";
import { formatDistanceToNow } from "date-fns";

// ─── Status badge color maps ──────────────────────────────────────────────────

function AlertStatusBadge({ status }: { status: string }) {
  const variants: Record<string, string> = {
    TRIGGERED: "border-amber-500 text-amber-700 bg-amber-50",
    ACKNOWLEDGED: "border-amber-400 text-amber-600 bg-amber-50",
    DEPLOYING: "border-blue-300 text-blue-700 bg-blue-50",
    RESOLVED: "border-green-300 text-green-700 bg-green-50",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${variants[status] ?? "border-stone-200 text-stone-600 bg-stone-50"}`}>
      {status}
    </span>
  );
}

function DeploymentStatusBadge({ status }: { status: string }) {
  const variants: Record<string, string> = {
    DISPATCHED: "border-blue-300 text-blue-700 bg-blue-50",
    ON_SITE: "border-amber-300 text-amber-700 bg-amber-50",
    COMPLETED: "border-green-300 text-green-700 bg-green-50",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${variants[status] ?? "border-stone-200 text-stone-600 bg-stone-50"}`}>
      {status}
    </span>
  );
}

// ─── Tab content components ───────────────────────────────────────────────────

function AlertsTab({ selectedZoneId }: { selectedZoneId: string | null }) {
  const { data: alerts, isLoading, error } = useActiveAlerts(selectedZoneId);

  if (isLoading) {
    return (
      <div className="space-y-3 p-4">
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-40 text-sm text-stone-500">
        Failed to load alerts
      </div>
    );
  }

  if (alerts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-40 gap-2 text-stone-400">
        <ShieldAlert className="size-8" />
        <p className="text-sm">All clear — no active alerts in any zone</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 p-4">
      {alerts.map((alert) => (
        <div key={alert.id} className="rounded-lg border border-stone-200 bg-white p-3 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-stone-800">{alert.zone.name}</span>
            <AlertStatusBadge status={alert.status} />
          </div>
          <div className="flex items-center gap-2 text-xs text-stone-500">
            <span>PSS: {alert.pssAtTrigger.toFixed(1)}</span>
            <span>·</span>
            <span>{formatDistanceToNow(new Date(alert.createdAt), { addSuffix: true })}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function AnalyticsTab({ selectedZoneId }: { selectedZoneId: string | null }) {
  const { data, isLoading } = useAnalytics(selectedZoneId);

  if (!selectedZoneId) {
    return (
      <div className="flex items-center justify-center h-40 text-sm text-stone-500">
        Select a zone on the map to view analytics
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-3 p-4">
        <Skeleton className="h-32 w-full rounded-lg" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3">
      <h3 className="text-sm font-semibold text-stone-700">Zone Analytics</h3>
      <p className="text-xs text-stone-500">
        {data?.aqiReadings.length ?? 0} AQI readings · {data?.reportTimeline.length ?? 0} report hours (24h)
      </p>
      <p className="text-xs text-stone-400">Charts will be added in the next plan.</p>
    </div>
  );
}

function DeploymentsTab({ selectedZoneId }: { selectedZoneId: string | null }) {
  const { data: deployments, isLoading } = useDeployments(selectedZoneId);

  if (isLoading) {
    return (
      <div className="space-y-3 p-4">
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}
      </div>
    );
  }

  if (deployments.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-sm text-stone-500">
        No deployments recorded
      </div>
    );
  }

  return (
    <div className="space-y-2 p-4">
      {deployments.map((deployment) => (
        <div key={deployment.id} className="rounded-lg border border-stone-200 bg-white p-3 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-stone-800">{deployment.resourceType}</span>
            <DeploymentStatusBadge status={deployment.status} />
          </div>
          <div className="text-xs text-stone-500">
            {deployment.alert.zone.name} · {formatDistanceToNow(new Date(deployment.dispatchedAt), { addSuffix: true })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Main dashboard component ─────────────────────────────────────────────────

function MunicipalDashboard() {
  const { user, loading } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);

  const activeTab = searchParams.get("tab") ?? "alerts";

  function handleTabChange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", value);
    router.replace(`/municipal?${params.toString()}`);
  }

  // Auth guard — unauthenticated
  if (!loading && !user) {
    return (
      <div className="min-h-screen bg-stone-50 grid place-items-center">
        <div className="text-center max-w-md px-6">
          <p className="text-sm text-stone-700 mb-2">
            Sign in as an operator to access this page.
          </p>
          <a href="/" className="text-sm text-amber-600 underline underline-offset-2 hover:text-amber-700">
            Go to sign in
          </a>
        </div>
      </div>
    );
  }

  // Role guard — ADMIN or REPAIRER only
  if (!loading && user && user.role !== "ADMIN" && user.role !== "REPAIRER") {
    return (
      <div className="min-h-screen bg-stone-50 grid place-items-center">
        <div className="text-center max-w-md px-6">
          <p className="text-sm text-stone-700 mb-2">
            Operator access required — your role: {user.role}
          </p>
          <a href="/" className="text-sm text-amber-600 underline underline-offset-2 hover:text-amber-700">
            Back to map
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] h-screen bg-stone-50">
      {/* Left: Map pane (60%) */}
      <div className="sticky top-0 h-screen min-h-0">
        <MapContainer onZoneClick={setSelectedZoneId} />
      </div>

      {/* Right: Data panel (40%) */}
      <div className="overflow-y-auto h-screen border-l border-stone-200">
        {/* Panel header */}
        <div className="sticky top-0 z-10 bg-stone-50 border-b border-stone-200 px-4 pt-4 pb-0">
          <h1 className="text-base font-semibold text-stone-900 mb-3">Municipal Operations</h1>
          {selectedZoneId && (
            <p className="text-xs text-amber-600 font-medium mb-2">
              Zone: {selectedZoneId}
            </p>
          )}

          <Tabs value={activeTab} onValueChange={handleTabChange}>
            <TabsList variant="line" className="w-full justify-start">
              <TabsTrigger value="alerts">
                <Bell className="size-4" /> Live Alerts
              </TabsTrigger>
              <TabsTrigger value="analytics">
                <BarChart className="size-4" /> Analytics
              </TabsTrigger>
              <TabsTrigger value="deployments">
                <Truck className="size-4" /> Deployments
              </TabsTrigger>
            </TabsList>

            <div className="pb-1" />

            <TabsContent value="alerts">
              <AlertsTab selectedZoneId={selectedZoneId} />
            </TabsContent>
            <TabsContent value="analytics">
              <AnalyticsTab selectedZoneId={selectedZoneId} />
            </TabsContent>
            <TabsContent value="deployments">
              <DeploymentsTab selectedZoneId={selectedZoneId} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

// ─── Page export (Suspense wrapper for useSearchParams) ───────────────────────

export default function MunicipalPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen grid place-items-center bg-stone-50">
          <Loader2 className="size-6 animate-spin text-stone-400" />
        </div>
      }
    >
      <MunicipalDashboard />
    </Suspense>
  );
}
