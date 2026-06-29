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
import type { AIResult } from "@/lib/services/ai.service";

// UI-SPEC lines 648-657: category icon mapping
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
  Low: "bg-green-500",
  Medium: "bg-amber-500",
  High: "bg-red-500",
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
    // Show "Skip AI" after 2 seconds (D-09)
    skipTimerRef.current = setTimeout(() => setShowSkip(true), 2000);

    // Convert photo to base64 and call Gemini
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      // data:image/jpeg;base64,<data>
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

  const hasContent = category || description;

  return (
    <div className="flex flex-col gap-4 p-4 h-full overflow-y-auto">
      {/* Photo + scanning overlay */}
      <div className="relative w-[120px] h-[90px] flex-shrink-0">
        <img
          src={photoPreview}
          alt="Issue photo"
          className="w-full h-full object-cover rounded-lg border border-stone-200"
        />
        <ScanningOverlay visible={scanning} />
      </div>

      {scanning ? (
        /* Skeleton placeholders during AI processing */
        <div className="flex flex-col gap-3" aria-live="polite">
          <Skeleton className="h-8 w-48 bg-amber-200" />
          <Skeleton className="h-8 w-28 bg-amber-200" />
          <Skeleton className="h-16 w-full bg-amber-200" />
          {showSkip && (
            <button
              onClick={handleSkip}
              className="text-xs text-amber-600 hover:text-amber-700 self-start"
            >
              Skip AI &amp; fill manually
            </button>
          )}
        </div>
      ) : (
        /* Editable form fields */
        <div className="flex flex-col gap-3 flex-1">
          {/* Category */}
          <div>
            <label className="text-xs text-stone-500 mb-1 block">Category</label>
            <Select value={category || null} onValueChange={(v) => setCategory(v as string)}>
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
            <label className="text-xs text-stone-500 mb-1 block">Severity</label>
            <Select value={severity} onValueChange={(v) => setSeverity(v as "Low" | "Medium" | "High")}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["Low", "Medium", "High"] as const).map((s) => (
                  <SelectItem key={s} value={s}>
                    <span className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${SEVERITY_DOTS[s]}`} />
                      {s}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div>
            <label className="text-xs text-stone-500 mb-1 block">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue briefly"
              rows={3}
              maxLength={200}
              className="resize-none text-sm"
            />
            <p className="text-xs text-stone-400 mt-0.5 text-right">{description.length}/200</p>
          </div>
        </div>
      )}

      {/* Navigation */}
      {!scanning && (
        <div className="flex justify-between items-center mt-auto">
          <Button variant="outline" onClick={onBack} className="text-stone-950">
            <ChevronLeft className="h-4 w-4 mr-1" />
            Back
          </Button>
          <Button
            onClick={() => {
              onAiResult({ category: category as AIResult["category"], severity, description });
              onNext();
            }}
            disabled={!hasContent}
            className="bg-amber-500 hover:bg-amber-600 text-white font-semibold"
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
