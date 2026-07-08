"use client";

import { useEffect, useRef, useState } from "react";
import {
  Construction,
  Lightbulb,
  Trash2,
  Droplets,
  AlertTriangle,
  FileWarning,
  ChevronLeft,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScanningOverlay } from "./ScanningOverlay";
import { categorizePhoto } from "@/lib/services/ai.service";
import type { AIResult } from "@/lib/services/ai.types";

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Pothole: <Construction className="h-4 w-4" />,
  Streetlight: <Lightbulb className="h-4 w-4" />,
  Garbage: <Trash2 className="h-4 w-4" />,
  "Water Leakage": <Droplets className="h-4 w-4" />,
  "Illegal Dumping": <AlertTriangle className="h-4 w-4" />,
  "Damaged Signage": <FileWarning className="h-4 w-4" />,
};

const CATEGORIES = [
  "Pothole",
  "Streetlight",
  "Garbage",
  "Water Leakage",
  "Illegal Dumping",
  "Damaged Signage",
] as const;

const SEVERITY_DOTS: Record<string, string> = {
  Low: "bg-emerald-500",
  Medium: "bg-primary",
  High: "bg-destructive",
};

interface ReviewStepProps {
  photoPreview: string;
  photoFile: File;
  onAiResult: (result: AIResult) => void;
  onNext: () => void;
  onBack: () => void;
}

export function ReviewStep({
  photoPreview,
  photoFile,
  onAiResult,
  onNext,
  onBack,
}: ReviewStepProps) {
  const [scanning, setScanning] = useState(true);
  const [showSkip, setShowSkip] = useState(false);
  const [category, setCategory] = useState("");
  const [severity, setSeverity] = useState<"Low" | "Medium" | "High">("Medium");
  const [description, setDescription] = useState("");
  const skipTimerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    skipTimerRef.current = setTimeout(() => setShowSkip(true), 2000);

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      const [header, base64] = dataUrl.split(",");
      const mimeType = header.match(/:(.*?);/)?.[1] ?? "image/jpeg";

      const result = await categorizePhoto(base64, mimeType);
      clearTimeout(skipTimerRef.current);
      setCategory(result.category ?? "");
      setSeverity((result.severity as "Low" | "Medium" | "High") ?? "Medium");
      setDescription(result.description ?? "");
      onAiResult(result);
      setScanning(false);
    };
    reader.readAsDataURL(photoFile);

    return () => clearTimeout(skipTimerRef.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function handleSkip() {
    clearTimeout(skipTimerRef.current);
    setScanning(false);
    onAiResult({ category: "" as AIResult["category"], severity: "Medium", description: "" });
  }

  const hasContent = category.length > 0;

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
      {/* Photo + scanning overlay */}
      <div className="relative h-[90px] w-[120px] flex-shrink-0">
        <img
          src={photoPreview}
          alt="Issue photo"
          className="h-full w-full border-2 border-border object-cover"
        />
        <ScanningOverlay visible={scanning} />
      </div>

      {scanning ? (
        <div className="flex flex-col gap-3" aria-live="polite">
          <Skeleton className="h-8 w-48 bg-muted" />
          <Skeleton className="h-8 w-28 bg-muted" />
          <Skeleton className="h-16 w-full bg-muted" />
          {showSkip && (
            <button
              onClick={handleSkip}
              className="self-start text-xs font-bold uppercase tracking-wider text-primary hover:underline"
            >
              Skip AI &amp; fill manually
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-3">
          {/* Category */}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">Category</label>
            <Select value={category} onValueChange={(v) => setCategory(v as string)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    <span className="flex items-center gap-2">
                      {CATEGORY_ICONS[cat]}
                      {cat}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Severity */}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">Severity</label>
            <Select value={severity} onValueChange={(v) => setSeverity(v as "Low" | "Medium" | "High")}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["Low", "Medium", "High"] as const).map((s) => (
                  <SelectItem key={s} value={s}>
                    <span className="flex items-center gap-2">
                      <span className={`h-2 w-2 ${SEVERITY_DOTS[s]}`} />
                      {s}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue briefly"
              rows={3}
              maxLength={200}
              className="resize-none text-sm"
            />
            <p className="mt-0.5 text-right text-xs text-muted-foreground">{description.length}/200</p>
          </div>
        </div>
      )}

      {/* Navigation */}
      {!scanning && (
        <div className="mt-auto flex items-center justify-between">
          <Button variant="outline" onClick={onBack} className="border-2 border-border font-bold uppercase tracking-widest text-foreground hover:bg-muted">
            <ChevronLeft className="mr-1 h-4 w-4" />
            Back
          </Button>
          <Button
            onClick={() => {
              onAiResult({ category: category as AIResult["category"], severity, description });
              onNext();
            }}
            disabled={!hasContent}
            className="border-2 border-primary bg-primary font-bold uppercase tracking-widest text-primary-foreground hover:bg-primary/90"
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
