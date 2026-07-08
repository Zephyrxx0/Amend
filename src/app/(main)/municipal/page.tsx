"use client";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Bell, BarChart, Truck, ShieldAlert, Loader2 } from "lucide-react";
import { MapContainer } from "@/components/map/MapContainer";
import { ExpandingAlertCard } from "@/components/municipal/ExpandingAlertCard";
import { DeploymentForm } from "@/components/municipal/DeploymentForm";
import { DeploymentList } from "@/components/municipal/DeploymentList";
import { AQITrendChart } from "@/components/municipal/AQITrendChart";
import { CitizenReportChart } from "@/components/municipal/CitizenReportChart";
import { ZoneRiskSummary } from "@/components/municipal/ZoneRiskSummary";
import { ForecastNarrative } from "@/components/municipal/ForecastNarrative";
import { useActiveAlerts } from "@/hooks/useActiveAlerts";
import { useDeployments } from "@/hooks/useDeployments";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useZoneData } from "@/hooks/useZoneData";

// ─── Alerts tab ────────────────────────────────────────────────────────────────

function AlertsTab({ selectedZoneId }: { selectedZoneId: string | null }) {
  const { data: alerts, isLoading, error, mutate } = useActiveAlerts(selectedZoneId);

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
        <ExpandingAlertCard
          key={alert.id}
          alert={alert}
          onStatusChange={() => mutate()}
        />
      ))}
    </div>
  );
}

// ─── Analytics tab ─────────────────────────────────────────────────────────────

function AnalyticsTab({
  selectedZoneId,
  onZoneChange,
}: {
  selectedZoneId: string | null;
  onZoneChange: (zoneId: string | null) => void;
}) {
  const { data, isLoading } = useAnalytics(selectedZoneId);
  const { data: zoneData } = useZoneData();

  return (
    <div className="p-4 space-y-4">
      <Select
        value={selectedZoneId ?? "all"}
        onValueChange={(v) => onZoneChange(v === "all" ? null : v)}
      >
        <SelectTrigger className="w-full" id="zone-select">
          <SelectValue placeholder="Select zone…" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All zones</SelectItem>
          {zoneData.map((zone) => (
            <SelectItem key={zone.zoneId} value={zone.zoneId}>
              {zone.zoneName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {!selectedZoneId ? (
        <div className="flex items-center justify-center h-32 text-sm text-stone-500">
          Select a zone on the map or above to view analytics
        </div>
      ) : (
        <div className="space-y-4">
          <AQITrendChart data={data?.aqiReadings ?? []} isLoading={isLoading} />
          <CitizenReportChart data={data?.reportTimeline ?? []} isLoading={isLoading} />
          <ForecastNarrative selectedZoneId={selectedZoneId} />
          <ZoneRiskSummary selectedZoneId={selectedZoneId} />
        </div>
      )}
    </div>
  );
}

// ─── Deployments tab ───────────────────────────────────────────────────────────

function DeploymentsTab({ selectedZoneId }: { selectedZoneId: string | null }) {
  const { data: deployments, isLoading, mutate } = useDeployments(selectedZoneId);
  const [showForm, setShowForm] = useState(false);

  return (
    <div className="space-y-4 p-4">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-semibold text-stone-700">Active Deployments</h3>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Truck className="size-3.5 mr-1.5" />
          {showForm ? "Cancel" : "Deploy Resource"}
        </Button>
      </div>
      {showForm && (
        <DeploymentForm
          onCreated={() => {
            mutate();
            setShowForm(false);
          }}
        />
      )}
      <DeploymentList deployments={deployments} isLoading={isLoading} />
    </div>
  );
}

// ─── Main dashboard ────────────────────────────────────────────────────────────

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
        <div className="sticky top-0 z-10 bg-stone-50 border-b border-stone-200 px-4 pt-4 pb-0">
          <h1 className="text-base font-semibold text-stone-900 mb-3">Municipal Operations</h1>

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

            <TabsContent value="alerts">
              <AlertsTab selectedZoneId={selectedZoneId} />
            </TabsContent>
            <TabsContent value="analytics">
              <AnalyticsTab
                selectedZoneId={selectedZoneId}
                onZoneChange={setSelectedZoneId}
              />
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

// ─── Page export ──────────────────────────────────────────────────────────────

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
