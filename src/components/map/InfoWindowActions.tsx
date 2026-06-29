"use client";

import { useState } from "react";
import {
  ThumbsUp,
  Briefcase,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  FileText,
} from "lucide-react";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { upvoteAction } from "@/app/actions/verify";
import {
  claimAction,
  unclaimAction,
  reopenAction,
  adminVerifyAction,
} from "@/app/actions/status";
import { ComplaintLetterSheet } from "@/components/dashboard/ComplaintLetterSheet";
import type { IssueWithUpvotes, GuardError } from "@/types";
import type { Session } from "next-auth";

interface InfoWindowActionsProps {
  issue: IssueWithUpvotes & {
    _hasUpvoted?: boolean;
    _userProximity?: number | null;
  };
  session: Session | null;
  userLat?: number | null;
  userLng?: number | null;
  onResolveOpen: () => void;
  onActionComplete?: () => void;
}

const PROXIMITY_LIMIT = 500; // meters

export function InfoWindowActions({
  issue,
  session,
  userLat,
  userLng,
  onResolveOpen,
  onActionComplete,
}: InfoWindowActionsProps) {
  const [pending, setPending] = useState<string | null>(null);
  const [hasUpvoted, setHasUpvoted] = useState(issue._hasUpvoted ?? false);
  const [localCount, setLocalCount] = useState(issue._count?.upvotes ?? 0);
  const [showClaimConfirm, setShowClaimConfirm] = useState(false);
  const [showUnclaimConfirm, setShowUnclaimConfirm] = useState(false);
  const [showReopenConfirm, setShowReopenConfirm] = useState(false);
  const [letterSheetOpen, setLetterSheetOpen] = useState(false);

  const role = session?.user?.role;
  const userId = session?.user?.id;
  const proximity = issue._userProximity ?? null;
  const tooFar = proximity !== null && proximity > PROXIMITY_LIMIT;
  const isClaimant = userId === issue.claimedById;

  async function handleAction<T>(
    key: string,
    fn: () => Promise<{ success: boolean; error?: GuardError }>
  ) {
    setPending(key);
    const result = await fn();
    setPending(null);
    if (result.error) {
      toast.error(result.error.message, { duration: 6000 });
    } else {
      onActionComplete?.();
    }
    return result;
  }

  async function handleUpvote() {
    if (!userLat || !userLng) {
      toast.error("Location required to upvote.", { duration: 4000 });
      return;
    }
    const result = await handleAction("upvote", () =>
      upvoteAction(issue.id, userLat, userLng)
    );
    if (result.success) {
      setHasUpvoted(true);
      setLocalCount((c) => c + 1);
      if (localCount + 1 < 3) {
        toast.success(`Upvoted! ${localCount + 1}/3 to verify.`, { duration: 4000 });
      }
    }
  }

  // ── Unauthenticated ──────────────────────────────────────────────────────────
  if (!session) {
    return (
      <button
        onClick={() => signIn("google")}
        className="w-full text-xs text-amber-700 bg-amber-50 hover:bg-amber-100 rounded px-2 py-1.5 transition-colors"
      >
        Sign in to verify
      </button>
    );
  }

  // ── REPORTED ─────────────────────────────────────────────────────────────────
  if (issue.status === "REPORTED") {
    return (
      <div className="flex flex-col gap-1.5">
        {role === "ADMIN" && (
          <Button
            size="sm"
            className="w-full bg-amber-500 hover:bg-amber-600 text-white text-xs h-8"
            disabled={pending === "adminVerify"}
            onClick={() =>
              handleAction("adminVerify", () => adminVerifyAction(issue.id))
            }
          >
            <ShieldCheck className="h-3.5 w-3.5 mr-1.5" />
            {pending === "adminVerify" ? "Verifying..." : "Verify"}
          </Button>
        )}

        {tooFar ? (
          <p className="text-xs text-stone-600 text-center py-1">
            Move closer to verify (within 500m)
          </p>
        ) : hasUpvoted ? (
          <button
            disabled
            className="w-full text-xs text-amber-800/60 bg-amber-100/60 rounded px-2 py-1.5 cursor-not-allowed"
          >
            Upvoted ✓
          </button>
        ) : (
          <Button
            size="sm"
            variant="outline"
            className="w-full text-xs h-8 bg-amber-100 text-amber-700 hover:bg-amber-200 border-amber-200"
            disabled={pending === "upvote"}
            onClick={handleUpvote}
          >
            <ThumbsUp className="h-3.5 w-3.5 mr-1.5" />
            {pending === "upvote" ? "Upvoting..." : "Upvote"}
          </Button>
        )}

        {localCount > 0 && (
          <p className="text-[10px] text-stone-500 text-center">{localCount}/3 upvotes</p>
        )}
        {/* D-05: complaint letter for reporter */}
        {userId === issue.reporterId && (
          <>
            <Button
              size="sm"
              variant="outline"
              className="w-full text-xs h-8 mt-1"
              onClick={() => setLetterSheetOpen(true)}
            >
              <FileText className="h-3.5 w-3.5 mr-1.5" />
              Generate complaint letter
            </Button>
            <ComplaintLetterSheet
              issueId={issue.id}
              open={letterSheetOpen}
              onOpenChange={setLetterSheetOpen}
            />
          </>
        )}
      </div>
    );
  }

  // ── VERIFIED ─────────────────────────────────────────────────────────────────
  if (issue.status === "VERIFIED") {
    if (role === "REPAIRER" || role === "ADMIN") {
      if (showClaimConfirm) {
        return (
          <div className="flex flex-col gap-2">
            <p className="text-xs text-stone-700">
              Take responsibility for this {issue.category.name}?
            </p>
            <div className="flex gap-1.5">
              <Button
                size="sm"
                variant="outline"
                className="flex-1 text-xs h-8"
                onClick={() => setShowClaimConfirm(false)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                className="flex-1 text-xs h-8 bg-amber-500 hover:bg-amber-600 text-white"
                disabled={pending === "claim"}
                onClick={() => {
                  setShowClaimConfirm(false);
                  handleAction("claim", () => claimAction(issue.id));
                }}
              >
                {pending === "claim" ? "Claiming..." : "Confirm"}
              </Button>
            </div>
          </div>
        );
      }
      return (
        <Button
          size="sm"
          className="w-full text-xs h-8 bg-amber-500 hover:bg-amber-600 text-white"
          onClick={() => setShowClaimConfirm(true)}
        >
          <Briefcase className="h-3.5 w-3.5 mr-1.5" />
          Claim this issue
        </Button>
      );
    }
    // Citizen on VERIFIED
    return (
      <p className="text-[10px] text-amber-600 font-semibold text-center">
        3/3 upvotes ✓ · Verified!
      </p>
    );
  }

  // ── IN_PROGRESS ──────────────────────────────────────────────────────────────
  if (issue.status === "IN_PROGRESS") {
    if (isClaimant || role === "ADMIN") {
      if (showUnclaimConfirm) {
        return (
          <div className="flex flex-col gap-2">
            <p className="text-xs text-stone-700">
              Release this issue? It will return to Verified.
            </p>
            <div className="flex gap-1.5">
              <Button
                size="sm"
                variant="outline"
                className="flex-1 text-xs h-8"
                onClick={() => setShowUnclaimConfirm(false)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                variant="destructive"
                className="flex-1 text-xs h-8"
                disabled={pending === "unclaim"}
                onClick={() => {
                  setShowUnclaimConfirm(false);
                  handleAction("unclaim", () => unclaimAction(issue.id));
                }}
              >
                Release
              </Button>
            </div>
          </div>
        );
      }
      return (
        <div className="flex flex-col gap-1.5">
          <p className="text-[10px] text-stone-500">In Progress · Claimed by you</p>
          <div className="flex gap-1.5">
            <Button
              size="sm"
              className="flex-1 text-xs h-8 bg-amber-500 hover:bg-amber-600 text-white"
              onClick={onResolveOpen}
            >
              Resolve
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="flex-1 text-xs h-8"
              onClick={() => setShowUnclaimConfirm(true)}
            >
              Unclaim
            </Button>
          </div>
        </div>
      );
    }
    // Others see claimed-by info, no actions
    return (
      <p className="text-[10px] text-stone-500">
        In Progress · Claimed by {issue.claimedBy?.name ?? "a repairer"}
      </p>
    );
  }

  // ── RESOLVED ─────────────────────────────────────────────────────────────────
  if (issue.status === "RESOLVED") {
    const canReopen =
      role === "ADMIN" ||
      userId === issue.reporterId ||
      userId === issue.claimedById;

    if (!canReopen) return null;

    if (showReopenConfirm) {
      return (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-stone-700">
            Reopen this issue? It will return to Verified.
          </p>
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="outline"
              className="flex-1 text-xs h-8"
              onClick={() => setShowReopenConfirm(false)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              variant="destructive"
              className="flex-1 text-xs h-8"
              disabled={pending === "reopen"}
              onClick={() => {
                setShowReopenConfirm(false);
                handleAction("reopen", () => reopenAction(issue.id));
              }}
            >
              Reopen
            </Button>
          </div>
        </div>
      );
    }
    return (
      <Button
        size="sm"
        variant="outline"
        className="w-full text-xs h-8"
        onClick={() => setShowReopenConfirm(true)}
      >
        <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
        Reopen
      </Button>
    );
  }

  return null;
}
