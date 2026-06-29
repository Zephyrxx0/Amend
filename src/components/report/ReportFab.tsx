"use client";

import { useSession, signIn } from "next-auth/react";
import { Plus } from "lucide-react";

interface ReportFabProps {
  onClick: () => void;
  visible: boolean; // false = hidden (sheet is open)
}

/** Fixed amber FAB — "Report issue" / "Sign in to report". Hides when sheet is open. */
export function ReportFab({ onClick, visible }: ReportFabProps) {
  const { data: session } = useSession();

  const label = session ? "Report issue" : "Sign in to report";

  function handleClick() {
    if (!session) {
      signIn("google");
    } else {
      onClick();
    }
  }

  return (
    <button
      onClick={handleClick}
      aria-label={label}
      className={`
        fixed bottom-6 right-6 z-20
        flex items-center gap-2 rounded-full
        bg-amber-500 px-5 py-3.5
        text-sm font-medium text-white
        shadow-lg shadow-amber-500/25
        transition-all duration-300
        hover:bg-amber-600 hover:shadow-amber-500/40
        focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 outline-none
        md:bottom-8 md:right-8
        ${visible ? "scale-100 opacity-100" : "scale-0 opacity-0 pointer-events-none"}
      `}
    >
      <Plus className="h-5 w-5" aria-hidden="true" />
      {label}
    </button>
  );
}
