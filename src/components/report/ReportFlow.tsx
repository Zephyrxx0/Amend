"use client";

import { useEffect, useRef, useState } from "react";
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
import type { AIResult } from "@/lib/services/ai.types";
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
  const [step, setStep] = useState<Step>("photo");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [lat, setLat] = useState(mapCenter.lat);
  const [lng, setLng] = useState(mapCenter.lng);
  const [aiResult, setAiResult] = useState<AIResult | null>(null);
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false);

  const mapCenterRef = useRef(mapCenter);
  mapCenterRef.current = mapCenter;
  const photoPreviewRef = useRef(photoPreview);
  photoPreviewRef.current = photoPreview;

  useEffect(() => {
    if (open) {
      setStep("photo");
      setPhotoFile(null);
      const preview = photoPreviewRef.current;
      if (preview) URL.revokeObjectURL(preview);
      setPhotoPreview(null);
      setAiResult(null);
      setLat(mapCenterRef.current.lat);
      setLng(mapCenterRef.current.lng);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  function nextStep() {
    const next: Record<Step, Step> = { photo: "review", review: "confirm", confirm: "confirm" };
    setStep(next[step]);
  }

  function prevStep() {
    const prev: Record<Step, Step> = { photo: "photo", review: "photo", confirm: "review" };
    setStep(prev[step]);
  }

  function handleOpenChange(newOpen: boolean) {
    if (!newOpen && photoFile) {
      setDiscardDialogOpen(true);
    } else {
      onOpenChange(newOpen);
    }
  }

  function handleDiscard() {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(null);
    setPhotoPreview(null);
    onOpenChange(false);
    setDiscardDialogOpen(false);
  }

  const formData: CreateIssueInput = {
    title: aiResult?.description?.slice(0, 80) || aiResult?.category || "Civic issue",
    description: aiResult?.description || null,
    categoryId: aiResult?.category || "",
    photoUrl: null,
    lat,
    lng,
    severity: (aiResult?.severity as CreateIssueInput["severity"]) ?? "Medium",
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="border-2 border-border p-0 max-h-[85vh] overflow-hidden sm:max-w-lg">
          <div className="px-4 pt-5">
            <ProgressDots current={step} />
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-4">
            {step === "photo" && (
              <PhotoStep
                onPhotoReady={(file, preview) => {
                  setPhotoFile(file);
                  setPhotoPreview(preview);
                }}
                onLocationChange={(plat, plng) => {
                  setLat(plat);
                  setLng(plng);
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
                onBack={prevStep}
                onSubmitted={(issue) => {
                  onOpenChange(false);
                  onSubmitted(issue);
                }}
                onNearbyIssues={onNearbyIssues}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={discardDialogOpen} onOpenChange={(o) => setDiscardDialogOpen(o)}>
        <DialogContent className="sm:max-w-sm border-2 border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">Discard report?</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Your photo and details will not be saved.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
            <Button variant="outline" className="border-2 border-border font-bold uppercase tracking-widest" onClick={() => setDiscardDialogOpen(false)}>
              Keep editing
            </Button>
            <Button variant="destructive" className="font-bold uppercase tracking-widest" onClick={handleDiscard}>
              Discard
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
