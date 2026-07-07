"use client";

import { Button } from "@/components/ui/button";
import { acknowledgeAlert, markDeploying, resolveAlert } from "@/app/actions/alerts";

interface AlertActionButtonsProps {
  alertId: string;
  status: string;
  onAction: () => void;
}

export function AlertActionButtons({ alertId, status, onAction }: AlertActionButtonsProps) {
  async function handleAcknowledge() {
    const result = await acknowledgeAlert(alertId);
    if (result.success) onAction();
  }

  if (status === "TRIGGERED") {
    return (
      <div className="flex gap-2">
        <Button size="sm" onClick={handleAcknowledge}>
          Acknowledge
        </Button>
      </div>
    );
  }

  if (status === "ACKNOWLEDGED") {
    return (
      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={async () => {
            const result = await markDeploying(alertId);
            if (result.success) onAction();
          }}
        >
          Mark Deploying
        </Button>
      </div>
    );
  }

  if (status === "DEPLOYING") {
    return (
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            const result = await resolveAlert(alertId);
            if (result.success) onAction();
          }}
        >
          Resolve
        </Button>
      </div>
    );
  }

  return null;
}
