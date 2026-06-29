"use client";

import { useEffect, useState } from "react";
import { AdvancedMarker, InfoWindow, useMap } from "@vis.gl/react-google-maps";
import { useAuth } from "@/lib/auth-context";
import { useIssues } from "@/hooks/useIssues";
import { useGeolocation } from "@/hooks/useGeolocation";
import { haversineDistance } from "@/lib/geo";
import { STATUS_PIN_COLORS, MUMBAI_CENTER } from "@/lib/constants";
import { PulseRing } from "@/components/report/PulseRing";
import { InfoWindowActions } from "./InfoWindowActions";
import { AccuracyMiniMap } from "./AccuracyMiniMap";
import { OverdueBadge } from "./OverdueBadge";
import type { IssueWithUpvotes } from "@/types";
import type { IssueStatus } from "@prisma/client";
import { formatDistanceToNow } from "date-fns";
import NextImage from "next/image";

const ACCURACY_THRESHOLD = 500;

function isOverdue(issue: IssueWithUpvotes): boolean {
  return (
    issue.status !== "RESOLVED" &&
    issue.slaDeadline != null &&
    new Date() > new Date(issue.slaDeadline)
  );
}

function getPinColor(issue: IssueWithUpvotes): string {
  if (isOverdue(issue)) return STATUS_PIN_COLORS.OVERDUE;
  return STATUS_PIN_COLORS[issue.status as IssueStatus];
}

export function IssuePins({
  pulsingPinIds = [],
  onResolveOpen,
}: {
  pulsingPinIds?: string[];
  onResolveOpen?: (issueId: string, originalPhotoUrl: string | null) => void;
}) {
  const { data } = useIssues();
  const map = useMap();
  const { user } = useAuth();
  const geo = useGeolocation();
  const [showPins, setShowPins] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<IssueWithUpvotes | null>(null);
  const [userProximity, setUserProximity] = useState<number | null>(null);
  const [accuracyGood, setAccuracyGood] = useState<boolean | null>(null);
  const [correctedLat, setCorrectedLat] = useState<number | null>(null);
  const [correctedLng, setCorrectedLng] = useState<number | null>(null);

  useEffect(() => {
    if (!map) return;
    const listener = map.addListener("zoom_changed", () => {
      const zoom = map.getZoom();
      setShowPins(zoom != null && zoom >= 13);
    });
    const z = map.getZoom();
    setShowPins(z != null && z >= 13);
    return () => google.maps.event.removeListener(listener);
  }, [map]);

  useEffect(() => {
    if (!selectedIssue) return;

    const lat = correctedLat ?? geo.lat;
    const lng = correctedLng ?? geo.lng;

    if (lat !== null && lng !== null) {
      const distance = haversineDistance(lat, lng, selectedIssue.lat, selectedIssue.lng);
      setUserProximity(distance);
    }

    if (geo.accuracy !== null) {
      setAccuracyGood(geo.accuracy <= ACCURACY_THRESHOLD);
    }
  }, [selectedIssue, geo.lat, geo.lng, geo.accuracy, correctedLat, correctedLng]);

  function handleCloseInfoWindow() {
    setSelectedIssue(null);
    setUserProximity(null);
    setAccuracyGood(null);
    setCorrectedLat(null);
    setCorrectedLng(null);
  }

  if (!showPins) return null;

  const userLat = correctedLat ?? geo.lat;
  const userLng = correctedLng ?? geo.lng;

  return (
    <>
      {data.map((issue) => (
        <AdvancedMarker
          key={issue.id}
          position={{ lat: issue.lat, lng: issue.lng }}
          onClick={() => setSelectedIssue(issue)}
        >
          <div className="relative">
            <div
              className="h-2.5 w-2.5 rounded-full border border-white shadow-md cursor-pointer"
              style={{ backgroundColor: getPinColor(issue) }}
            />
            <PulseRing active={pulsingPinIds.includes(issue.id)} />
          </div>
        </AdvancedMarker>
      ))}

      {selectedIssue && (
        <InfoWindow
          position={{ lat: selectedIssue.lat, lng: selectedIssue.lng }}
          onCloseClick={handleCloseInfoWindow}
        >
          <div className={`w-52 text-stone-900 ${isOverdue(selectedIssue) ? "border-l-2 border-red-500 pl-2" : ""}`}>
            <div className="flex items-center gap-1.5 mb-1">
              <div
                className="h-2 w-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: getPinColor(selectedIssue) }}
              />
              <span className="text-xs text-stone-500">{selectedIssue.category.name}</span>
            </div>

            {selectedIssue.slaDeadline && selectedIssue.status !== "RESOLVED" && (
              <div className="mb-1">
                <OverdueBadge slaDeadline={selectedIssue.slaDeadline} status={selectedIssue.status} />
              </div>
            )}

            <p className="text-sm font-semibold leading-snug mb-1">{selectedIssue.title}</p>

            {selectedIssue.photoUrl && (
              <div className="relative w-full aspect-video rounded-md overflow-hidden mb-2">
                <NextImage
                  src={selectedIssue.photoUrl}
                  alt={selectedIssue.title}
                  fill
                  className="object-cover"
                  sizes="360px"
                />
              </div>
            )}

            <p className="text-xs text-stone-500 mb-2">
              Reported{" "}
              {formatDistanceToNow(new Date(selectedIssue.createdAt), { addSuffix: true })}
              {selectedIssue.status === "VERIFIED" ? (
                <> · 3/3 ✓ · <span className="text-amber-600 font-semibold">Verified!</span></>
              ) : (
                <> · {selectedIssue._count?.upvotes ?? 0} upvotes</>
              )}
            </p>

            {accuracyGood === false ? (
              <AccuracyMiniMap
                userLat={geo.lat ?? MUMBAI_CENTER.lat}
                userLng={geo.lng ?? MUMBAI_CENTER.lng}
                onConfirm={(lat, lng) => {
                  setCorrectedLat(lat);
                  setCorrectedLng(lng);
                  setAccuracyGood(true);
                }}
              />
            ) : (
              <InfoWindowActions
                issue={{
                  ...selectedIssue,
                  _userProximity: userProximity,
                }}
                user={user}
                userLat={userLat}
                userLng={userLng}
                onResolveOpen={() =>
                  onResolveOpen?.(selectedIssue.id, selectedIssue.photoUrl ?? null)
                }
                onActionComplete={handleCloseInfoWindow}
              />
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}
