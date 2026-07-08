"use client";

import { useEffect, useRef, useState } from "react";
import imageCompression from "browser-image-compression";
import { Camera, ImageIcon, MapPin, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGeolocation } from "@/hooks/useGeolocation";

interface PhotoStepProps {
  onPhotoReady: (file: File, preview: string) => void;
  onLocationChange: (lat: number, lng: number, neighborhood: string) => void;
  onNext: () => void;
  initialLat: number;
  initialLng: number;
}

export function PhotoStep({
  onPhotoReady,
  onLocationChange,
  onNext,
  initialLat,
  initialLng,
}: PhotoStepProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [ready, setReady] = useState(false);
  const [formatError, setFormatError] = useState(false);

  const geo = useGeolocation();

  useEffect(() => {
    const lat = geo.lat ?? initialLat;
    const lng = geo.lng ?? initialLng;
    onLocationChange(lat, lng, "Mumbai");
  }, [geo.lat, geo.lng, initialLat, initialLng, onLocationChange]);

  async function handleFile(file: File) {
    setFormatError(false);

    if (file.type && !file.type.startsWith("image/")) {
      setFormatError(true);
      return;
    }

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
      setPreview(url);
      setReady(true);
      onPhotoReady(compressed, url);
    } catch {
      const url = URL.createObjectURL(file);
      setPreview(url);
      setReady(true);
      onPhotoReady(file, url);
    } finally {
      setCompressing(false);
    }
  }

  function retake() {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setReady(false);
    setFormatError(false);
  }

  const neighborhood = "Mumbai";

  return (
    <div className="flex h-full flex-col gap-4 p-4">
      {/* Photo area */}
      <div className="relative flex min-h-[200px] flex-1 items-center justify-center overflow-hidden border-2 border-border bg-muted">
        {preview ? (
          <img
            src={preview}
            alt="Issue photo preview"
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="px-4 text-center text-sm text-muted-foreground">
            {compressing ? (
              <p className="text-xs text-muted-foreground">Optimizing...</p>
            ) : (
              <p>Take or select a photo</p>
            )}
          </div>
        )}
        {compressing && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/60">
            <p className="text-xs text-muted-foreground">Optimizing...</p>
          </div>
        )}
      </div>

      {/* Hidden file inputs */}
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

      {/* Buttons */}
      {!preview ? (
        <div className="flex gap-2">
          <Button
            onClick={() => cameraRef.current?.click()}
            className="flex-1 border-2 border-primary bg-primary text-sm font-bold uppercase tracking-widest text-primary-foreground hover:bg-primary/90"
            disabled={compressing}
          >
            <Camera className="mr-2 h-4 w-4" />
            Take photo
          </Button>
          <Button
            variant="outline"
            onClick={() => galleryRef.current?.click()}
            className="flex-1 border-2 border-border text-sm font-bold uppercase tracking-widest text-foreground hover:bg-muted"
            disabled={compressing}
          >
            <ImageIcon className="mr-2 h-4 w-4" />
            Choose from gallery
          </Button>
        </div>
      ) : (
        <Button
          variant="outline"
          onClick={retake}
          className="self-start border-2 border-border font-bold uppercase tracking-widest text-foreground hover:bg-muted"
        >
          <RotateCcw className="mr-2 h-4 w-4" />
          Retake
        </Button>
      )}

      {/* Format error */}
      {formatError && (
        <p className="text-xs text-destructive" role="alert">
          This photo format isn&apos;t supported. Try a JPEG or PNG.
        </p>
      )}

      {/* Location */}
      <div className="flex items-center gap-1">
        <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-primary" />
        <span className="text-xs text-muted-foreground">Location: {neighborhood}</span>
      </div>

      {/* Next */}
      <Button
        onClick={onNext}
        disabled={!ready}
        className="self-end border-2 border-primary bg-primary font-bold uppercase tracking-widest text-primary-foreground hover:bg-primary/90"
      >
        Next
      </Button>
    </div>
  );
}
