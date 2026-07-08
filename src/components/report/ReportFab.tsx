"use client";

import { useAuth } from "@/lib/auth-context";
import { Plus } from "lucide-react";

interface ReportFabProps {
  onClick: () => void;
  visible: boolean;
}

export function ReportFab({ onClick, visible }: ReportFabProps) {
  const { user } = useAuth();

  const label = user ? "Report issue" : "Sign in to report";

  function handleClick() {
    onClick();
  }

  return (
    <button
      onClick={handleClick}
      aria-label={label}
      className={`
        fixed bottom-6 right-6 z-20
        flex items-center gap-2
        border-2 border-primary bg-primary px-5 py-3.5
        text-sm font-bold uppercase tracking-widest text-primary-foreground
        transition-colors duration-150
        hover:bg-primary/90
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
        md:bottom-8 md:right-8
        ${visible ? "scale-100 opacity-100" : "scale-0 opacity-0 pointer-events-none"}
      `}
    >
      <Plus className="h-5 w-5" aria-hidden="true" />
      {label}
    </button>
  );
}
