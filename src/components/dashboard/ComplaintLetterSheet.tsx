"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { generateComplaintLetterAction } from "@/app/actions/complaint";
import type { ComplaintLetterResult } from "@/types";

interface ComplaintLetterSheetProps {
  issueId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ComplaintLetterSheet({ issueId, open, onOpenChange }: ComplaintLetterSheetProps) {
  const [letter, setLetter] = useState<ComplaintLetterResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset on each open
  useEffect(() => {
    if (open) {
      setLetter(null);
      setError(null);
    }
  }, [open]);

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    try {
      const result = await generateComplaintLetterAction(issueId);
      if (result.success) {
        setLetter(result.data);
      } else {
        console.error("[ComplaintLetterSheet] Generation failed:", result.error);
        setError("Generation failed");
      }
    } catch (err) {
      console.error("[ComplaintLetterSheet] Generation failed:", err);
      setError("Generation failed");
    } finally {
      setLoading(false);
    }
  }

  function handleCopy() {
    if (!letter) return;
    navigator.clipboard.writeText(`${letter.subject}\n\n${letter.body}`);
    toast.success("Copied to clipboard");
  }

  function handleDownload() {
    if (!letter) return;
    const blob = new Blob([`${letter.subject}\n\n${letter.body}`], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `complaint-letter-${issueId.slice(0, 8)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[60vh] overflow-y-auto bg-black rounded-none border-t-2 border-x-2 border-white/20"
      >
        {/* Amber accent bar */}
        <div className="h-1 bg-amber-500 w-full rounded-none border-t-2 border-x-2 border-white/20 -mt-1 mb-4" />

        <SheetHeader className="mb-4">
          <SheetTitle>Complaint Letter</SheetTitle>
          <SheetDescription>
            A formal complaint letter generated from your issue details. Copy or download to share with authorities.
          </SheetDescription>
        </SheetHeader>

        {loading && <Skeleton className="h-48 w-full rounded-lg" />}

        {letter && !loading && (
          <div className="space-y-4">
            <p className="text-sm font-semibold text-white">{letter.subject}</p>
            <pre className="whitespace-pre-wrap text-sm text-zinc-300 font-sans leading-relaxed max-h-40 overflow-y-auto bg-zinc-900 p-3 rounded-lg">
              {letter.body}
            </pre>
            <div className="flex gap-2 pt-1">
              <Button onClick={handleCopy} className="bg-amber-500 hover:bg-amber-600 text-white" size="sm">
                Copy text
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownload}>
                Download .txt
              </Button>
            </div>
          </div>
        )}

        {!letter && !loading && !error && (
          <Button
            onClick={handleGenerate}
            className="w-full bg-amber-500 hover:bg-amber-600 text-white"
            size="sm"
          >
            Generate letter
          </Button>
        )}

        {error && !loading && (
          <div className="text-center py-4">
            <p className="text-sm text-zinc-500">
              Couldn&apos;t generate a letter. A template version is available below.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={handleGenerate}
              className="mt-2 border-amber-500 text-amber-600"
            >
              Try again
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
