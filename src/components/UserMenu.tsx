"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import useSWR from "swr";
import { Trophy, Wrench, LayoutDashboard, Mail, Lock, Bell } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { RoleChip } from "@/components/RoleChip";
import { BadgeIcon } from "@/components/gamification/BadgeIcon";
import { toast } from "sonner";
import { FollowZoneButton } from "@/components/notifications/FollowZoneButton";
import { PushManager } from "@/components/notifications/PushManager";
import { useFollowedZones } from "@/hooks/useFollowedZones";

export function UserMenu() {
  const { user, loading, signIn, signUp, signOut } = useAuth();
  const [signOutDialogOpen, setSignOutDialogOpen] = useState(false);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authPending, setAuthPending] = useState(false);

  const { data: profile } = useSWR<{ xp: number; badges: { name: string; icon: string }[] }>(
    user ? "/api/user/me" : null,
    (url: string) => fetch(url).then((r) => r.json())
  );
  
  const [notifDialogOpen, setNotifDialogOpen] = useState(false);
  const { data: followedZones = [] } = useFollowedZones();

  async function handleAuth(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAuthPending(true);
    try {
      if (isSignUp) {
        await signUp(email, password);
        toast.success("Account created! Welcome to Amend.");
      } else {
        await signIn(email, password);
        toast.success("Signed in successfully.");
      }
      setAuthDialogOpen(false);
      setEmail("");
      setPassword("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication failed";
      toast.error(msg);
    } finally {
      setAuthPending(false);
    }
  }

  if (loading) {
    return (
      <div className="fixed top-4 right-4 z-10">
        <Skeleton className="h-8 w-8 rounded-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <div className="fixed top-4 right-4 z-10">
          <DropdownMenu>
            <DropdownMenuTrigger
              className="inline-flex items-center justify-center rounded-md border bg-white/90 px-3 py-1.5 text-sm font-medium shadow-sm backdrop-blur hover:bg-white/95 focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 outline-none"
            >
              Sign in
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => { setIsSignUp(false); setAuthDialogOpen(true); }}>
                <Mail className="h-4 w-4 mr-2" />
                Sign in with Email
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => { setIsSignUp(true); setAuthDialogOpen(true); }}>
                <Lock className="h-4 w-4 mr-2" />
                Create Account
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <Dialog open={authDialogOpen} onOpenChange={setAuthDialogOpen}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>{isSignUp ? "Create Account" : "Sign in"}</DialogTitle>
              <DialogDescription>
                {isSignUp
                  ? "Enter your email and password to create an account."
                  : "Enter your email and password to sign in."}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAuth} className="flex flex-col gap-4">
              <Input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
              <Button type="submit" disabled={authPending}>
                {authPending ? "Please wait..." : isSignUp ? "Create Account" : "Sign in"}
              </Button>
              <p className="text-xs text-stone-500 text-center">
                {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
                <button
                  type="button"
                  className="text-amber-600 hover:underline"
                  onClick={() => setIsSignUp(!isSignUp)}
                >
                  {isSignUp ? "Sign in" : "Create one"}
                </button>
              </p>
            </form>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  const initials = user.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : user.email?.[0]?.toUpperCase() ?? "?";

  return (
    <>
      <div className="fixed top-4 right-4 z-10">
        <DropdownMenu>
          <DropdownMenuTrigger className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2">
            <Avatar className="h-8 w-8 cursor-pointer">
              <AvatarImage src={user.image ?? undefined} alt={user.name ?? "User"} />
              <AvatarFallback className="bg-amber-100 text-amber-900 text-xs">
                {initials}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium leading-none">{user.name}</p>
                <p className="text-xs text-stone-600 leading-none">{user.email}</p>
                <div className="mt-1">
                  <RoleChip role={user.role} />
                </div>
                {profile ? (
                  <p className={`text-xs mt-0.5 ${profile.xp > 0 ? "text-amber-600 font-medium" : "text-stone-500"}`}>
                    {profile.xp} XP
                  </p>
                ) : (
                  <Skeleton className="h-4 w-14 mt-0.5" />
                )}
                {profile?.badges && profile.badges.length > 0 && (
                  <div className="flex items-center gap-1 mt-0.5">
                    {profile.badges.map((badge) => (
                      <BadgeIcon key={badge.name} icon={badge.icon} name={badge.name} size={16} />
                    ))}
                  </div>
                )}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => window.location.href = "/leaderboard"}>
              <Trophy size={16} className="mr-2" />
              View Leaderboard
            </DropdownMenuItem>
            {(user.role === "REPAIRER" || user.role === "ADMIN") && (
              <DropdownMenuItem onClick={() => { window.location.href = "/repairer"; }}>
                <Wrench size={16} className="mr-2" />
                Repair Queue
              </DropdownMenuItem>
            )}
            {user.role === "ADMIN" && (
              <DropdownMenuItem onClick={() => { window.location.href = "/admin"; }}>
                <LayoutDashboard size={16} className="mr-2" />
                Admin Dashboard
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => setNotifDialogOpen(true)}>
              <Bell size={16} className="mr-2" />
              Notifications
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setSignOutDialogOpen(true)}>
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={signOutDialogOpen} onOpenChange={(open) => setSignOutDialogOpen(open)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Sign out of Amend?</DialogTitle>
            <DialogDescription>
              You can sign back in anytime with your account.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setSignOutDialogOpen(false)}>
              Stay signed in
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setSignOutDialogOpen(false);
                void signOut();
              }}
            >
              Sign out
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Phase 13: Notification management dialog ────────────────── */}
      <Dialog open={notifDialogOpen} onOpenChange={setNotifDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Notifications</DialogTitle>
            <DialogDescription>
              Manage your followed zones and push notification preferences.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Push subscription status */}
            <div className="space-y-2">
              <p className="text-xs text-stone-500 uppercase tracking-wide">Push Notifications</p>
              <PushManager />
            </div>

            <div className="border-t border-stone-200" />

            {/* Followed zones */}
            <div className="space-y-2">
              <p className="text-xs text-stone-500 uppercase tracking-wide">Followed Zones</p>
              {followedZones.length === 0 ? (
                <p className="text-sm text-stone-500">
                  No zones followed yet. Click the bell icon on a zone to follow it.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {followedZones.map((fz) => (
                    <div
                      key={fz.zoneId}
                      className="flex items-center justify-between py-1"
                    >
                      <span className="text-sm">{fz.zone?.name ?? fz.zoneId}</span>
                      <FollowZoneButton
                        zoneId={fz.zoneId}
                        zoneName={fz.zone?.name ?? fz.zoneId}
                        initiallyFollowing={true}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
