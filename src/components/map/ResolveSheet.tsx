"use client";

import { useEffect, useRef, useState } from "react";
import imageCompression from "browser-image-compression";
import { Camera, ImageIcon, RotateCcw, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { CheckCircle, AlertTriangle } from "lucide-react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { comparePhotos, COMPARISON_FALLBACK } from "@/lib/services/ai.service";
import { uploadResolutionPhoto } from "@/lib/services/storage.service";
import { resolveAction } from "@/app/actions/status";
import type { PhotoComparisonResult } from "@/lib/services/ai.service";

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

  // Reset on open
  useEffect(() => {
    if (open) {
      setStep(0);
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setPhotoFile(null);
      setPhotoPreview(null);
      setAiResult(null);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Run AI comparison when entering step 1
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

  const sheetHeight = step === 0 ? "h-[70vh] sm:h-[68vh]" : "h-[55vh] sm:h-[50vh]";

  return (
    <>
      <Sheet open={open} onOpenChange={handleOpenChange}>
        <SheetContent
          side="bottom"
          className={`${sheetHeight} rounded-t-2xl px-0 pb-0 z-30`}
        >
          {/* Drag handle */}
          <div className="w-8 h-1 bg-stone-300 rounded-full mx-auto mt-3 mb-2" />

          {/* 2-step progress */}
          <div className="flex justify-center gap-6 mb-3">
            {(["Photo", "Review"] as const).map((label, i) => (
              <div key={label} className="flex flex-col items-center gap-1">
                <div
                  className={`h-2 w-2 rounded-full transition-transform duration-200 ${
                    i === step
                      ? "bg-amber-500 scale-110"
                      : i < step
                      ? "bg-stone-500"
                      : "bg-stone-300"
                  }`}
                />
                <span className={`text-xs ${i === step ? "font-semibold text-amber-600" : "text-stone-400"}`}>
                  {label}
                </span>
              </div>
            ))}
          </div>

          {/* Step 0: Photo capture */}
          {step === 0 && (
            <div className="flex flex-col gap-3 px-4 h-[calc(100%-5rem)] overflow-y-auto">
              <p className="text-base font-semibold text-stone-900">Resolve issue</p>

              <div className="relative flex-1 min-h-[160px] rounded-lg bg-stone-100 overflow-hidden flex items-center justify-center">
                {photoPreview ? (
                  <img src={photoPreview} className="w-full h-full object-cover rounded-lg" alt="Resolution photo" />
                ) : (
                  <p className="text-xs text-stone-400">
                    {compressing ? "Optimizing..." : "Take or select a photo"}
                  </p>
                )}
                {compressing && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/60">
                    <p className="text-xs text-stone-600">Optimizing...</p>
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
                    className="flex-1 bg-amber-500 hover:bg-amber-600 text-white text-sm"
                    onClick={() => cameraRef.current?.click()}
                    disabled={compressing}
                  >
                    <Camera className="h-4 w-4 mr-2" />
                    Take photo
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 text-sm"
                    onClick={() => galleryRef.current?.click()}
                    disabled={compressing}
                  >
                    <ImageIcon className="h-4 w-4 mr-2" />
                    Choose from gallery
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="self-start text-sm"
                  onClick={() => {
                    if (photoPreview) URL.revokeObjectURL(photoPreview);
                    setPhotoFile(null);
                    setPhotoPreview(null);
                  }}
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Retake
                </Button>
              )}

              <Button
                className="self-end bg-amber-500 hover:bg-amber-600 text-white"
                disabled={!photoFile}
                onClick={() => setStep(1)}
              >
                Next
              </Button>
            </div>
          )}

          {/* Step 1: AI comparison + confirm */}
          {step === 1 && (
            <div className="flex flex-col gap-3 px-4 h-[calc(100%-5rem)] overflow-y-auto">
              <p className="text-base font-semibold text-stone-900">Review fix</p>

              {/* Before/After photos */}
              <div className="flex gap-2">
                {[
                  { label: "Before", src: originalPhotoUrl },
                  { label: "After", src: photoPreview },
                ].map(({ label, src }) => (
                  <div key={label} className="flex-1">
                    <p className="text-xs text-stone-500 mb-1">{label}</p>
                    {aiLoading ? (
                      <Skeleton className="w-full aspect-square rounded-md bg-amber-200" />
                    ) : src ? (
                      <img
                        src={src}
                        className={`w-full aspect-square object-cover rounded-md border-2 ${
                          aiResult?.match ? "border-green-300" : aiResult ? "border-amber-300" : "border-stone-200"
                        }`}
                        alt={label}
                      />
                    ) : (
                      <div className="w-full aspect-square bg-stone-100 rounded-md flex items-center justify-center">
                        <p className="text-xs text-stone-400">No photo</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* AI result badge */}
              {aiLoading ? (
                <div className="flex flex-col gap-1.5">
                  <Skeleton className="h-3.5 w-3/4 bg-amber-200" />
                  <Skeleton className="h-3 w-1/2 bg-amber-200" />
                </div>
              ) : aiResult && (
                <div
                  className={`flex items-start gap-2 rounded-lg px-3 py-2 text-xs ${
                    aiResult.match
                      ? "bg-green-100 text-green-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {aiResult.match ? (
                    <CheckCircle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
                  )}
                  <div>
                    <p className="font-semibold">
                      {aiResult.match ? "✓ Fix confirmed" : "⚠ Photos differ"}
                    </p>
                    <p className="text-[11px] opacity-90">{aiResult.explanation}</p>
                  </div>
                </div>
              )}

              <div className="flex gap-2 mt-auto">
                <Button variant="outline" className="flex-1 text-sm" onClick={() => setStep(0)}>
                  Back
                </Button>
                <Button
                  className="flex-1 bg-amber-500 hover:bg-amber-600 text-white text-sm"
                  disabled={submitting}
                  onClick={handleConfirmResolve}
                >
                  {submitting ? (
                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Resolving...</>
                  ) : (
                    "Confirm resolve"
                  )}
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Discard dialog */}
      <Dialog open={discardDialogOpen} onOpenChange={(o) => setDiscardDialogOpen(o)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Discard resolution?</DialogTitle>
            <DialogDescription>Your photo and review will not be saved.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setDiscardDialogOpen(false)}>
              Keep editing
            </Button>
            <Button
              variant="destructive"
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
