"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createDeploymentAction } from "@/app/actions/deployments";

interface DeploymentFormProps {
  alertId?: string;
  onCreated: () => void;
  initialResourceType?: string;
  initialNotes?: string;
}

export function DeploymentForm({ alertId, onCreated, initialResourceType = "", initialNotes = "" }: DeploymentFormProps) {
  const [resourceType, setResourceType] = useState(initialResourceType);
  const [notes, setNotes] = useState(initialNotes);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);

    const result = await createDeploymentAction({
      alertId: alertId ?? "",
      resourceType,
      notes: notes || null,
    });

    setPending(false);
    if (result.success) {
      setResourceType("");
      setNotes("");
      onCreated();
    } else {
      setError(result.error ?? "Failed to create deployment");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 border border-stone-200 rounded-lg p-4 bg-stone-50">
      <h3 className="text-sm font-semibold text-stone-700">Deploy Resource</h3>
      <div>
        <label htmlFor="resourceType" className="block text-xs font-medium text-stone-600 mb-1">
          Resource Type
        </label>
        <Input
          id="resourceType"
          value={resourceType}
          onChange={(e) => setResourceType(e.target.value)}
          placeholder="e.g., Fire truck, Ambulance"
          required
        />
      </div>
      <div>
        <label htmlFor="notes" className="block text-xs font-medium text-stone-600 mb-1">
          Notes
        </label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional notes…"
          rows={2}
        />
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <Button type="submit" disabled={pending} size="sm">
        {pending ? "Deploying…" : "Deploy Resource"}
      </Button>
    </form>
  );
}
