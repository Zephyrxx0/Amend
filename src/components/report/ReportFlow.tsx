"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  Sheet,
  SheetContent,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ProgressDots } from "./ProgressDots";
import { PhotoStep } from "./PhotoStep";
import { ReviewStep } from "./ReviewStep";
import { ConfirmStep } from "./ConfirmStep";
import type { AIResult } from "@/lib/services/ai.service";
import type { CreateIssueInput, IssueWithCategory, NearbyIssue } from "@/types";

type Step = "photo" | "review" | "confirm";

interface ReportFlowProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mapCenter: { lat: number; lng: number };
  onSubmitted: (issue: IssueWithCategory) => void;
  onNearbyIssues: (issues: NearbyIssue[]) => void;
}

export function ReportFlow({
  open,
  onOpenChange,
  mapCenter,
  onSubmitted,
  onNearbyIssues,
}: ReportFlowProps) {
  const { data: session } = useSession();

  const [step, setStep] = useState<Step>("photo");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [lat, setLat] = useState(mapCenter.lat);
  const [lng, setLng] = useState(mapCenter.lng);
  const [neighborhood, setNeighborhood] = useState("Mumbai");
  const [aiResult, setAiResult] = useState<AIResult | null>(null);
  const [transitioning, setTransitioning] = useState(false);
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false);

  // Reset state when sheet opens (new report)
  useEffect(() => {
    if (open) {
      setStep("photo");
      setPhotoFile(null);
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setPhotoPreview(null);
      setLat(mapCenter.lat);
      setLng(mapCenter.lng);
      setNeighborhood("Mumbai");
      setAiResult(null);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  function handleOpenChange(newOpen: boolean) {
    if (!newOpen && photoFile) {
      // Mid-flow dismiss — show discard dialog
      setDiscardDialogOpen(true);
    } else {
      onOpenChange(newOpen);
    }
  }

  function nextStep() {
    if (transitioning) return;
    setTransitioning(true);
    setStep((s) => (s === "photo" ? "review" : s === "review" ? "confirm" : s));
    setTimeout(() => setTransitioning(false), 250);
  }

  function prevStep() {
    if (transitioning) return;
    setTransitioning(true);
    setStep((s) => (s === "confirm" ? "review" : s === "review" ? "photo" : s));
    setTimeout(() => setTransitioning(false), 250);
  }

  function handleDiscard() {
    setDiscardDialogOpen(false);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(null);
    setPhotoFile(null);
    onOpenChange(false);
  }

  const sheetHeight =
    step === "photo"
      ? "h-[70vh] md:h-[68vh]"
      : step === "review"
      ? "h-[60vh] md:h-[55vh]"
      : "h-[55vh] md:h-[50vh]";

  const formData: CreateIssueInput = {
    title: aiResult?.description?.slice(0, 80) || aiResult?.category || "Civic issue",
    description: aiResult?.description || null,
    categoryId: aiResult?.category || "",
    photoUrl: null, // set by ConfirmStep after upload
    lat,
    lng,
    reporterId: session?.user?.id ?? "",
    severity: (aiResult?.severity as CreateIssueInput["severity"]) ?? "Medium",
  };

  return (
    <>
      <Sheet open={open} onOpenChange={handleOpenChange}>
        <SheetContent
          side="bottom"
          className={`${sheetHeight} rounded-t-2xl px-0 pb-0 transition-[height] duration-250 ease-out z-30`}
        >
          {/* Drag handle */}
          <div className="w-8 h-1 bg-stone-300 rounded-full mx-auto mt-3 mb-2" />

          {/* Progress dots */}
          <div className="px-4">
            <ProgressDots current={step} />
          </div>

          {/* Step content */}
          <div className="flex-1 overflow-hidden mt-3 h-[calc(100%-4rem)]">
            {step === "photo" && (
              <PhotoStep
                onPhotoReady={(file, preview) => {
                  setPhotoFile(file);
                  setPhotoPreview(preview);
                }}
                onLocationChange={(plat, plng, phood) => {
                  setLat(plat);
                  setLng(plng);
                  setNeighborhood(phood);
                }}
                onNext={nextStep}
                initialLat={mapCenter.lat}
                initialLng={mapCenter.lng}
              />
            )}
            {step === "review" && photoFile && photoPreview && (
              <ReviewStep
                photoPreview={photoPreview}
                photoFile={photoFile}
                onAiResult={setAiResult}
                onNext={nextStep}
                onBack={prevStep}
              />
            )}
            {step === "confirm" && (
              <ConfirmStep
                lat={lat}
                lng={lng}
                categoryName={aiResult?.category ?? ""}
                formData={formData}
                reporterId={session?.user?.id ?? ""}
                onBack={prevStep}
                onSubmitted={(issue) => {
                  onOpenChange(false);
                  onSubmitted(issue);
                }}
                onNearbyIssues={onNearbyIssues}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* "Discard report?" confirmation dialog */}
      <Dialog open={discardDialogOpen} onOpenChange={(o) => setDiscardDialogOpen(o)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Discard report?</DialogTitle>
            <DialogDescription>
              Your photo and details will not be saved.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setDiscardDialogOpen(false)}>
              Keep editing
            </Button>
            <Button variant="destructive" onClick={handleDiscard}>
              Discard
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
