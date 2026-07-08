"use client";

import { useEffect, useRef, useState } from "react";
import imageCompression from "browser-image-compression";
import { Camera, ImageIcon, RotateCcw, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { CheckCircle, AlertTriangle } from "lucide-react";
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
import { comparePhotos } from "@/lib/services/ai.service";
import { COMPARISON_FALLBACK } from "@/lib/services/ai.types";
import type { PhotoComparisonResult } from "@/lib/services/ai.types";
import { uploadResolutionPhoto } from "@/lib/services/storage.service";
import { resolveAction } from "@/app/actions/status";

interface ResolveSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  issueId: string;
  originalPhotoUrl: string | null;
  onResolved: () => void;
}

export function ResolveSheet({
  open,
  onOpenChange,
  issueId,
  originalPhotoUrl,
  onResolved,
}: ResolveSheetProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<0 | 1>(0);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [aiResult, setAiResult] = useState<PhotoComparisonResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setStep(0);
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setPhotoFile(null);
      setPhotoPreview(null);
      setAiResult(null);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (step !== 1 || !photoFile || !originalPhotoUrl) return;

    setAiLoading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      const [header, afterBase64] = dataUrl.split(",");
      const afterMime = header.match(/:(.*?);/)?.[1] ?? "image/jpeg";

      try {
        const beforeResp = await fetch(originalPhotoUrl);
        const beforeBuf = await beforeResp.arrayBuffer();
        const beforeBase64 = Buffer.from(beforeBuf).toString("base64");
        const result = await comparePhotos(beforeBase64, afterBase64, "image/jpeg", afterMime);
        setAiResult(result);
      } catch {
        setAiResult(COMPARISON_FALLBACK);
      } finally {
        setAiLoading(false);
      }
    };
    reader.readAsDataURL(photoFile);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleFile(file: File) {
    setCompressing(true);
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.5,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
        initialQuality: 0.75,
        fileType: "image/jpeg",
      });
      const url = URL.createObjectURL(compressed);
      setPhotoFile(compressed);
      setPhotoPreview(url);
    } catch {
      const url = URL.createObjectURL(file);
      setPhotoFile(file);
      setPhotoPreview(url);
    } finally {
      setCompressing(false);
    }
  }

  function handleOpenChange(newOpen: boolean) {
    if (!newOpen && photoFile) {
      setDiscardDialogOpen(true);
    } else {
      onOpenChange(newOpen);
    }
  }

  async function handleConfirmResolve() {
    if (!photoFile) return;
    setSubmitting(true);

    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve) => {
        reader.onload = () => {
          const data = (reader.result as string).split(",")[1];
          resolve(data);
        };
        reader.readAsDataURL(photoFile);
      });

      const photoUrl = await uploadResolutionPhoto(base64);
      const result = await resolveAction(issueId, photoUrl);

      if (result.success) {
        toast.success("Issue resolved! Thank you for fixing it.", { duration: 4000 });
        onResolved();
        onOpenChange(false);
      } else {
        toast.error(result.error?.message ?? "Resolve failed.", { duration: 6000 });
        setSubmitting(false);
      }
    } catch {
      toast.error("Couldn't submit resolution. Check your connection and try again.", { duration: 6000 });
      setSubmitting(false);
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="border-2 border-border p-0 max-h-[85vh] overflow-hidden sm:max-w-lg">
          {/* 2-step progress */}
          <div className="flex justify-center gap-6 pt-5 pb-2">
            {(["Photo", "Review"] as const).map((label, i) => (
              <div key={label} className="flex flex-col items-center gap-1">
                <div
                  className={`h-2 w-2 transition-transform duration-200 ${
                    i === step
                      ? "scale-110 bg-primary"
                      : i < step
                      ? "bg-muted-foreground"
                      : "bg-border"
                  }`}
                />
                <span className={`text-xs font-bold uppercase tracking-wider ${
                  i === step ? "text-primary" : "text-muted-foreground"
                }`}>
                  {label}
                </span>
              </div>
            ))}
          </div>

          {/* Step 0: Photo capture */}
          {step === 0 && (
            <div className="flex flex-col gap-3 overflow-y-auto px-4 pb-4">
              <p className="text-base font-bold text-foreground">Resolve issue</p>

              <div className="relative flex min-h-[180px] items-center justify-center overflow-hidden border-2 border-border bg-muted">
                {photoPreview ? (
                  <img src={photoPreview} className="h-full w-full object-cover" alt="Resolution photo" />
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {compressing ? "Optimizing..." : "Take or select a photo"}
                  </p>
                )}
                {compressing && (
                  <div className="absolute inset-0 flex items-center justify-center bg-background/60">
                    <p className="text-xs text-muted-foreground">Optimizing...</p>
                  </div>
                )}
              </div>

              <input
                ref={cameraRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
              <input
                ref={galleryRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />

              {!photoPreview ? (
                <div className="flex gap-2">
                  <Button
                    className="flex-1 border-2 border-primary bg-primary text-sm font-bold uppercase tracking-widest text-primary-foreground hover:bg-primary/90"
                    onClick={() => cameraRef.current?.click()}
                    disabled={compressing}
                  >
                    <Camera className="mr-2 h-4 w-4" />
                    Take photo
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 border-2 border-border text-sm font-bold uppercase tracking-widest text-foreground hover:bg-muted"
                    onClick={() => galleryRef.current?.click()}
                    disabled={compressing}
                  >
                    <ImageIcon className="mr-2 h-4 w-4" />
                    Choose from gallery
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="self-start border-2 border-border text-sm font-bold uppercase tracking-widest text-foreground hover:bg-muted"
                  onClick={() => {
                    if (photoPreview) URL.revokeObjectURL(photoPreview);
                    setPhotoFile(null);
                    setPhotoPreview(null);
                  }}
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Retake
                </Button>
              )}

              <Button
                className="self-end border-2 border-primary bg-primary font-bold uppercase tracking-widest text-primary-foreground hover:bg-primary/90"
                disabled={!photoFile}
                onClick={() => setStep(1)}
              >
                Next
              </Button>
            </div>
          )}

          {/* Step 1: AI comparison + confirm */}
          {step === 1 && (
            <div className="flex flex-col gap-3 overflow-y-auto px-4 pb-4">
              <p className="text-base font-bold text-foreground">Review fix</p>

              {/* Before/After photos */}
              <div className="flex gap-2">
                {[
                  { label: "Before", src: originalPhotoUrl },
                  { label: "After", src: photoPreview },
                ].map(({ label, src }) => (
                  <div key={label} className="flex-1">
                    <p className="mb-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
                    {aiLoading ? (
                      <Skeleton className="aspect-square w-full bg-muted" />
                    ) : src ? (
                      <img
                        src={src}
                        className={`aspect-square w-full border-2 object-cover ${
                          aiResult?.match ? "border-emerald-500" : aiResult ? "border-primary" : "border-border"
                        }`}
                        alt={label}
                      />
                    ) : (
                      <div className="flex aspect-square w-full items-center justify-center bg-muted">
                        <p className="text-xs text-muted-foreground">No photo</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* AI result badge */}
              {aiLoading ? (
                <div className="flex flex-col gap-1.5">
                  <Skeleton className="h-3.5 w-3/4 bg-muted" />
                  <Skeleton className="h-3 w-1/2 bg-muted" />
                </div>
              ) : aiResult && (
                <div
                  className={`flex items-start gap-2 border-2 px-3 py-2 text-xs ${
                    aiResult.match
                      ? "border-emerald-500 bg-emerald-500/10 text-emerald-400"
                      : "border-primary bg-primary/10 text-foreground"
                  }`}
                >
                  {aiResult.match ? (
                    <CheckCircle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-primary" />
                  )}
                  <div>
                    <p className="font-bold">
                      {aiResult.match ? "Fix confirmed" : "Photos differ"}
                    </p>
                    <p className="text-[11px] opacity-90">{aiResult.explanation}</p>
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Button variant="outline" className="flex-1 border-2 border-border font-bold uppercase tracking-widest text-foreground hover:bg-muted" onClick={() => setStep(0)}>
                  Back
                </Button>
                <Button
                  className="flex-1 border-2 border-primary bg-primary font-bold uppercase tracking-widest text-primary-foreground hover:bg-primary/90"
                  disabled={submitting}
                  onClick={handleConfirmResolve}
                >
                  {submitting ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Resolving...</>
                  ) : (
                    "Confirm resolve"
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Discard dialog */}
      <Dialog open={discardDialogOpen} onOpenChange={(o) => setDiscardDialogOpen(o)}>
        <DialogContent className="sm:max-w-sm border-2 border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">Discard resolution?</DialogTitle>
            <DialogDescription className="text-muted-foreground">Your photo and review will not be saved.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
            <Button variant="outline" className="border-2 border-border font-bold uppercase tracking-widest" onClick={() => setDiscardDialogOpen(false)}>
              Keep editing
            </Button>
            <Button
              variant="destructive"
              className="font-bold uppercase tracking-widest"
              onClick={() => {
                setDiscardDialogOpen(false);
                if (photoPreview) URL.revokeObjectURL(photoPreview);
                setPhotoFile(null);
                setPhotoPreview(null);
                onOpenChange(false);
              }}
            >
              Discard
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
