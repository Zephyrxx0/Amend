"use client";

import { useState, useEffect, useRef } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { generateForecastNarrativeAction } from "@/app/actions/forecasts";
import type { ForecastNarrative as ForecastNarrativeResult } from "@/lib/services/ai.service";

interface ForecastNarrativeProps {
  selectedZoneId: string | null;
}

export function ForecastNarrative({ selectedZoneId }: ForecastNarrativeProps) {
  const [narrative, setNarrative] = useState<ForecastNarrativeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!selectedZoneId) {
      setNarrative(null);
      return;
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await generateForecastNarrativeAction(selectedZoneId);
        if (result.success) {
          setNarrative(result.data);
        } else {
          setError("Failed to generate narrative");
        }
      } catch (err) {
        console.error("[ForecastNarrative]", err);
        setError("Failed to generate narrative");
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [selectedZoneId]);

  if (!selectedZoneId || error) {
    return null;
  }

  if (loading) {
    return (
      <div className="w-full bg-white rounded-lg border p-4 mb-4">
        <Skeleton className="h-4 w-1/3 mb-2" />
        <Skeleton className="h-3 w-full mb-1" />
        <Skeleton className="h-3 w-3/4" />
        <p className="text-xs text-stone-400 mt-2">Analyzing AQI trends...</p>
      </div>
    );
  }

  if (!narrative) {
    return null;
  }

  const trendColors = {
    improving: "bg-green-100 text-green-700",
    stable: "bg-amber-100 text-amber-700",
    worsening: "bg-red-100 text-red-700",
  };
  
  const TrendIcon = 
    narrative.trend === "improving" ? TrendingDown : // AQI goes down to improve
    narrative.trend === "worsening" ? TrendingUp :
    Minus;

  return (
    <div className="w-full bg-white rounded-lg border p-4 mb-4">
      <div className="flex items-center gap-3 mb-2">
        <span className={`flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded uppercase ${trendColors[narrative.trend]}`}>
          <TrendIcon className="w-3 h-3" />
          {narrative.trend}
        </span>
        <span className="text-xs text-stone-500">
          Peak: {narrative.peakAQI} at {narrative.peakHour}
        </span>
      </div>
      
      <p className="text-sm text-stone-700 mb-3">{narrative.summary}</p>
      
      {narrative.notablePeriods && narrative.notablePeriods.length > 0 && (
        <div className="space-y-2 mt-3 border-t pt-3">
          <p className="text-xs font-semibold text-stone-600">Notable Shifts</p>
          <ul className="space-y-1">
            {narrative.notablePeriods.map((period, idx) => (
              <li key={idx} className="text-xs text-stone-600 flex items-start gap-2">
                <span className="font-medium min-w-16">{period.period}:</span>
                <span>{period.description} (AQI {period.aqi})</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
