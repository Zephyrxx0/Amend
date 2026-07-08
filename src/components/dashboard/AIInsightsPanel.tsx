"use client";

import { useState } from "react";
import { Loader2, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { generateInsightsAction } from "@/app/actions/insights";
import type { CivicInsights } from "@/lib/services/ai.types";

interface AIInsightsPanelProps {
  issueCount?: number;
}

export function AIInsightsPanel({ issueCount }: AIInsightsPanelProps) {
  const [insights, setInsights] = useState<CivicInsights | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    try {
      const result = await generateInsightsAction();
      if (result.success) {
        setInsights(result.data);
      } else {
        console.error("[AIInsightsPanel] error:", result.error);
        setError("Couldn't generate insights. The AI service may be temporarily unavailable.");
      }
    } catch (err) {
      console.error("[AIInsightsPanel]", err);
      setError("Couldn't generate insights. The AI service may be temporarily unavailable.");
    } finally {
      setLoading(false);
    }
  }

  // Empty state: no issues to analyze (D-09)
  if (issueCount !== undefined && issueCount === 0 && !insights) {
    return (
      <div className="text-center py-8">
        <Lightbulb className="h-8 w-8 text-zinc-700 mx-auto mb-2" />
        <p className="text-sm text-zinc-500">No issues to analyze</p>
        <p className="text-xs text-zinc-600 mt-1">Issues will appear here as citizens report them.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Button disabled className="bg-amber-500 text-white opacity-70">
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          Analyzing city data...
        </Button>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-lg bg-amber-100" />)}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-zinc-500">{error}</p>
        <Button variant="outline" size="sm" onClick={handleGenerate} className="border-amber-500 text-amber-600">
          Try again
        </Button>
      </div>
    );
  }

  if (!insights) {
    return (
      <div className="space-y-4">
        <Button onClick={handleGenerate} className="bg-amber-500 hover:bg-amber-600 text-white">
          Generate Insights
        </Button>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-black border-2 border-white/20 rounded-none p-4 h-32">
              <Skeleton className="h-4 w-1/2 mb-2" />
              <Skeleton className="h-3 w-full mb-1" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Top Risk Zones */}
      <div className="bg-black border-2 border-white/20 rounded-none p-4">
        <p className="text-sm font-semibold text-white mb-2">Top Risk Zones</p>
        <div className="space-y-2">
          {insights.topRiskZones.slice(0, 3).map((z) => (
            <div key={z.zone}>
              <p className="text-xs font-medium text-zinc-200">{z.zone}</p>
              <p className="text-xs text-zinc-500">{z.openCount} open · {z.overdueCount} overdue</p>
              <p className="text-xs text-zinc-400 mt-0.5">{z.insight}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recurring Issues */}
      <div className="bg-black border-2 border-white/20 rounded-none p-4">
        <p className="text-sm font-semibold text-white mb-2">Recurring Issues</p>
        <div className="space-y-2">
          {insights.recurringIssues.slice(0, 3).map((r) => (
            <div key={r.category}>
              <div className="flex items-center gap-2">
                <p className="text-xs font-medium text-zinc-200">{r.category}</p>
                <span className={`text-[10px] px-1 rounded-none ${r.trend === "rising" ? "bg-red-100 text-red-600" : r.trend === "declining" ? "bg-green-100 text-green-600" : "bg-zinc-800 text-zinc-400"}`}>
                  {r.trend}
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">{r.insight}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Response Time */}
      <div className="bg-black border-2 border-white/20 rounded-none p-4">
        <p className="text-sm font-semibold text-white mb-2">Response Time</p>
        <p className="text-2xl font-semibold text-white">{insights.responseTime.avgDaysToResolve.toFixed(1)}d</p>
        <span className={`text-xs px-1 rounded-none ${insights.responseTime.trend === "improving" ? "bg-green-100 text-green-600" : insights.responseTime.trend === "worsening" ? "bg-red-100 text-red-600" : "bg-zinc-800 text-zinc-400"}`}>
          {insights.responseTime.trend}
        </span>
        <p className="text-xs text-zinc-400 mt-2">{insights.responseTime.insight}</p>
      </div>
    </div>
  );
}
