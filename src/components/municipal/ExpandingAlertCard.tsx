"use client";

import { useState, useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertActionButtons } from "./AlertActionButtons";
import { formatDistanceToNow } from "date-fns";
import type { ActiveAlert } from "@/types";
import { Sparkles, Truck } from "lucide-react";
import { generateDeploymentRecommendationAction } from "@/app/actions/forecasts";
import { Button } from "@/components/ui/button";
import { DeploymentForm } from "./DeploymentForm";

interface ExpandingAlertCardProps {
  alert: ActiveAlert;
  onStatusChange: () => void;
}

const statusStyles: Record<string, string> = {
  TRIGGERED: "border-amber-500 text-amber-700 bg-amber-50",
  ACKNOWLEDGED: "border-amber-400 text-amber-600 bg-amber-50",
  DEPLOYING: "border-blue-300 text-blue-700 bg-blue-50",
  RESOLVED: "border-green-300 text-green-700 bg-green-50",
};

export function ExpandingAlertCard({ alert, onStatusChange }: ExpandingAlertCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [showDeployForm, setShowDeployForm] = useState(false);

  useEffect(() => {
    if (alert.status === "TRIGGERED" && !alert.recommendation && !generating) {
      setGenerating(true);
      generateDeploymentRecommendationAction(alert.id).catch(console.error);
    }
  }, [alert.id, alert.status, alert.recommendation, generating]);

  return (
    <div className="border border-stone-200 rounded-lg bg-white shadow-sm overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full text-left p-4 flex items-center justify-between hover:bg-stone-50 transition-colors"
        aria-expanded={expanded}
      >
        <div className="space-y-1 min-w-0 flex-1">
          <p className="text-sm font-semibold text-stone-900 truncate">{alert.zone.name}</p>
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-500">PSS: {alert.pssAtTrigger.toFixed(1)}</span>
            <span className="text-xs text-stone-400">·</span>
            <span className="text-xs text-stone-500">
              {formatDistanceToNow(new Date(alert.createdAt), { addSuffix: true })}
            </span>
          </div>
        </div>
        <span
          className={`ml-2 inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium flex-shrink-0 ${statusStyles[alert.status] ?? "border-stone-200 text-stone-600 bg-stone-50"}`}
        >
          {alert.status}
        </span>
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-stone-100 pt-3">
          {/* Signal breakdown */}
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <span className="text-stone-500">AQI</span>
              <p className="font-semibold text-stone-800">{alert.pssAtTrigger.toFixed(0)}</p>
            </div>
            <div>
              <span className="text-stone-500">FIRMS</span>
              <p className="font-semibold text-stone-800">—</p>
            </div>
            <div>
              <span className="text-stone-500">Citizen</span>
              <p className="font-semibold text-stone-800">—</p>
            </div>
          </div>

          {/* Recommendation section — only for TRIGGERED alerts */}
          {alert.status === "TRIGGERED" && (
            <div className="pt-2">
              {generating && !alert.recommendation ? (
                <div className="bg-stone-50 border border-stone-200 rounded-lg p-3 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-stone-400 animate-pulse" />
                  <span className="text-xs text-stone-500">Generating recommendation...</span>
                </div>
              ) : alert.recommendation ? (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      <span className="text-xs font-semibold text-amber-800">AI Recommendation</span>
                    </div>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border uppercase ${
                      alert.recommendation.estimatedPriority === "high" ? "bg-red-100 text-red-800 border-red-200" : "bg-amber-100 text-amber-800 border-amber-200"
                    }`}>
                      {alert.recommendation.estimatedPriority} Priority
                    </span>
                  </div>
                  <p className="text-sm font-bold text-stone-800 mt-2">{alert.recommendation.resourceType}</p>
                  <p className="text-xs text-amber-700 mt-1">{alert.recommendation.rationale}</p>
                  
                  {!showDeployForm ? (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mt-3 bg-white border-amber-300 text-amber-700 hover:bg-amber-100 w-full"
                      onClick={() => setShowDeployForm(true)}
                    >
                      <Truck className="w-3 h-3 mr-2" />
                      Deploy Resource
                    </Button>
                  ) : (
                    <div className="mt-3">
                      <DeploymentForm 
                        alertId={alert.id} 
                        onCreated={() => { setShowDeployForm(false); onStatusChange(); }} 
                        initialResourceType={alert.recommendation.resourceType}
                        initialNotes={alert.recommendation.rationale}
                      />
                      <Button variant="ghost" size="sm" className="w-full mt-1 text-stone-500" onClick={() => setShowDeployForm(false)}>Cancel</Button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-xs text-stone-400 subtle-text">Awaiting recommendation...</div>
              )}
            </div>
          )}

          {/* Action buttons */}
          <AlertActionButtons
            alertId={alert.id}
            status={alert.status}
            onAction={onStatusChange}
          />
        </div>
      )}
    </div>
  );
}
