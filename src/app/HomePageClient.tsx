"use client";

import { useState } from "react";
import NextDynamic from "next/dynamic";
import { HomeSidebar } from "@/components/home/HomeSidebar";
import { ReportFlow } from "@/components/report/ReportFlow";
import { MUMBAI_CENTER } from "@/lib/constants";
import type { IssueWithCategory } from "@/types";

const MapContainer = NextDynamic(
  () => import("@/components/map/MapContainer").then((m) => m.MapContainer),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-full w-full place-items-center bg-background">
        <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
          Loading map...
        </p>
      </div>
    ),
  }
);

export function HomePageClient() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [mapCenter, setMapCenter] = useState(MUMBAI_CENTER);

  return (
    <>
      <div className="hidden h-screen overflow-hidden lg:flex lg:flex-row">
        <div className="w-[420px] shrink-0">
          <HomeSidebar onReportClick={() => setSheetOpen(true)} />
        </div>
        <div className="relative flex-1 min-h-0">
          <MapContainer className="h-full w-full" hideFab />
        </div>
      </div>

      <div className="flex h-screen flex-col overflow-y-auto lg:hidden">
        <div className="h-[45vh] min-h-[300px] shrink-0">
          <MapContainer className="h-full w-full" />
        </div>
        <div className="shrink-0">
          <HomeSidebar onReportClick={() => setSheetOpen(true)} />
        </div>
      </div>

      <ReportFlow
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        mapCenter={mapCenter}
        onSubmitted={(issue: IssueWithCategory) => {
          setMapCenter({ lat: issue.lat, lng: issue.lng });
        }}
        onNearbyIssues={function () {}}
      />
    </>
  );
}
