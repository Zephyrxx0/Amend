"use client";

import { usePushSubscription } from "@/hooks/usePushSubscription";
import { Button } from "@/components/ui/button";
import { Bell, BellOff } from "lucide-react";

export function PushManager() {
  const { isSupported, isSubscribed, subscribe, unsubscribe } = usePushSubscription();

  if (!isSupported) {
    return <p className="text-xs text-stone-500">Push notifications not supported in this browser.</p>;
  }

  if (isSubscribed) {
    return (
      <Button onClick={unsubscribe} variant="outline" size="sm">
        <BellOff className="h-4 w-4 mr-1" />
        Push Enabled
      </Button>
    );
  }

  return (
    <Button onClick={subscribe} size="sm">
      <Bell className="h-4 w-4 mr-1" />
      Enable Push Notifications
    </Button>
  );
}
