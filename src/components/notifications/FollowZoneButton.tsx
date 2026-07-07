"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Bell, BellOff } from "lucide-react";
import { followZone, unfollowZone } from "@/app/actions/notifications";
import { toast } from "sonner";

interface FollowZoneButtonProps {
  zoneId: string;
  zoneName: string;
  initiallyFollowing?: boolean;
}

export function FollowZoneButton({ zoneId, zoneName, initiallyFollowing = false }: FollowZoneButtonProps) {
  const [following, setFollowing] = useState(initiallyFollowing);
  const [pending, setPending] = useState(false);

  async function handleToggle() {
    setPending(true);
    const wasFollowing = following;
    
    // Optimistic update
    setFollowing(!wasFollowing);

    try {
      const result = wasFollowing
        ? await unfollowZone(zoneId)
        : await followZone(zoneId);

      if (!result.success) {
        setFollowing(wasFollowing);
        toast.error(result.error?.message ?? "Failed to update");
      } else {
        toast.success(wasFollowing ? `Unfollowed ${zoneName}` : `Following ${zoneName}`);
      }
    } catch (err: any) {
      setFollowing(wasFollowing);
      toast.error("An unexpected error occurred.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Button
      variant={following ? "default" : "outline"}
      size="sm"
      onClick={handleToggle}
      disabled={pending}
    >
      {following ? (
        <>
          <BellOff className="h-4 w-4 mr-2" />
          Following
        </>
      ) : (
        <>
          <Bell className="h-4 w-4 mr-2" />
          Follow
        </>
      )}
    </Button>
  );
}
