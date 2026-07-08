"use client";

import { useState } from "react";
import { Loader2, Lightbulb, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { generateZoneRiskSummaryAction } from "@/app/actions/forecasts";
import type { ZoneRiskSummaryResult } from "@/types";

interface ZoneRiskSummaryProps {
  selectedZoneId: string | null;
}

export function ZoneRiskSummary({ selectedZoneId }: ZoneRiskSummaryProps) {
  const [result, setResult] = useState<ZoneRiskSummaryResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    if (!selectedZoneId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await generateZoneRiskSummaryAction(selectedZoneId);
      if (res.success && res.data) {
        setResult(res.data);
      } else {
        setError("Couldn't generate risk summary. The AI service may be temporarily unavailable.");
      }
    } catch (err) {
      console.error("[ZoneRiskSummary]", err);
      setError("Couldn't generate risk summary. The AI service may be temporarily unavailable.");
    } finally {
      setLoading(false);
    }
  }

  // 1. No zone selected
  if (!selectedZoneId) {
    return (
      <div className="text-center py-8 bg-stone-50 border rounded-lg">
        <Lightbulb className="h-8 w-8 text-stone-300 mx-auto mb-2" />
        <p className="text-sm text-stone-500">Select a zone to generate a risk summary.</p>
      </div>
    );
  }

  // 2. Loading
  if (loading) {
    return (
      <div className="space-y-4">
        <Button disabled className="bg-amber-500 text-white opacity-70">
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          Analyzing risk...
        </Button>
        <Skeleton className="h-24 w-full rounded-lg bg-amber-100" />
      </div>
    );
  }

  // 3. Error
  if (error) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-stone-500">{error}</p>
        <Button variant="outline" size="sm" onClick={handleGenerate} className="border-amber-500 text-amber-600">
          Try again
        </Button>
      </div>
    );
  }

  // 4. Idle (no result)
  if (!result) {
    return (
      <div className="space-y-4">
        <Button onClick={handleGenerate} className="bg-amber-500 hover:bg-amber-600 text-white">
          <AlertTriangle className="h-4 w-4 mr-2" />
          Generate Risk Summary
        </Button>
      </div>
    );
  }

  // 5. Result
  const signalColors = {
    aqi: "bg-blue-100 text-blue-800 border-blue-200",
    firms: "bg-red-100 text-red-800 border-red-200",
    citizen: "bg-amber-100 text-amber-800 border-amber-200",
  };
  const signalColor = signalColors[result.dominantSignal] || "bg-stone-100 text-stone-800";

  return (
    <div className="space-y-4">
      <Button variant="outline" onClick={handleGenerate} className="border-amber-500 text-amber-600">
        Generate Again
      </Button>
      
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
        <div className="flex items-start justify-between gap-4 mb-2">
          <p className="text-sm font-medium text-stone-800">{result.summary}</p>
          <span className={`text-[10px] font-semibold px-2 py-1 rounded border uppercase ${signalColor}`}>
            {result.dominantSignal} Driver
          </span>
        </div>
        
        {result.operationalNote && (
          <p className="text-xs text-amber-700 mt-3 pt-3 border-t border-amber-200/50">
            <strong>Operational Note:</strong> {result.operationalNote}
          </p>
        )}
      </div>
    </div>
  );
}
