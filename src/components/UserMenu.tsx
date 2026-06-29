"use client";

import { useState } from "react";
import { useSession, signIn, signOut } from "next-auth/react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { RoleChip } from "@/components/RoleChip";

// D-03: full user menu in top-right — avatar + role chip + sign out
// D-02: inline button morph for unauthenticated state
export function UserMenu() {
  const { data: session, status } = useSession();
  const [signOutDialogOpen, setSignOutDialogOpen] = useState(false);

  if (status === "loading") {
    return (
      <div className="fixed top-4 right-4 z-10">
        <Skeleton className="h-8 w-8 rounded-full" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <div className="fixed top-4 right-4 z-10">
        <DropdownMenu>
          <DropdownMenuTrigger
            className="inline-flex items-center justify-center rounded-md border bg-white/90 px-3 py-1.5 text-sm font-medium shadow-sm backdrop-blur hover:bg-white/95 focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 outline-none"
          >
            Sign in
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {/* UI-SPEC copy: "Sign in with Google" */}
            <DropdownMenuItem onClick={() => signIn("google")}>
              Sign in with Google
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  const user = session!.user;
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
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {/* UI-SPEC copy: "Sign out" — triggers confirmation dialog */}
            <DropdownMenuItem onClick={() => setSignOutDialogOpen(true)}>
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Sign out confirmation dialog — UI-SPEC copy contract */}
      <Dialog open={signOutDialogOpen} onOpenChange={(open) => setSignOutDialogOpen(open)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            {/* UI-SPEC: "Sign out of Amend?" */}
            <DialogTitle>Sign out of Amend?</DialogTitle>
            {/* UI-SPEC: "You can sign back in anytime with your Google account." */}
            <DialogDescription>
              You can sign back in anytime with your Google account.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
            {/* UI-SPEC: "Stay signed in" */}
            <Button variant="outline" onClick={() => setSignOutDialogOpen(false)}>
              Stay signed in
            </Button>
            {/* UI-SPEC: "Sign out" (destructive) */}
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
    </>
  );
}
