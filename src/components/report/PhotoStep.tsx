"use client";

import { useEffect, useRef, useState } from "react";
import imageCompression from "browser-image-compression";
import { Camera, Image, MapPin, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGeolocation } from "@/hooks/useGeolocation";
import { MUMBAI_CENTER } from "@/lib/constants";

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

  // Report location once geolocation settles
  useEffect(() => {
    const lat = geo.lat ?? initialLat;
    const lng = geo.lng ?? initialLng;
    onLocationChange(lat, lng, "Mumbai"); // neighborhood resolved by reverse geocode in parent
  }, [geo.lat, geo.lng, initialLat, initialLng, onLocationChange]);

  async function handleFile(file: File) {
    setFormatError(false);

    // RESEARCH.md Pitfall 2: accept attr forces HEIC→JPEG; double-check type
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
      // Silent fallback to original file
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

  const neighborhood = "Mumbai"; // parent handles reverse geocoding

  return (
    <div className="flex flex-col gap-4 p-4 h-full">
      {/* Photo area */}
      <div className="relative flex-1 min-h-[200px] rounded-lg bg-stone-100 overflow-hidden flex items-center justify-center">
        {preview ? (
          <img
            src={preview}
            alt="Issue photo preview"
            className="w-full h-full object-contain rounded-lg"
          />
        ) : (
          <div className="text-stone-400 text-sm text-center px-4">
            {compressing ? (
              <p className="text-stone-600 text-xs">Optimizing...</p>
            ) : (
              <p>Take or select a photo</p>
            )}
          </div>
        )}
        {compressing && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/60 rounded-lg">
            <p className="text-xs text-stone-600">Optimizing...</p>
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
            className="flex-1 bg-amber-500 hover:bg-amber-600 text-white"
            disabled={compressing}
          >
            <Camera className="h-4 w-4 mr-2" />
            Take photo
          </Button>
          <Button
            variant="outline"
            onClick={() => galleryRef.current?.click()}
            className="flex-1 text-stone-600"
            disabled={compressing}
          >
            <Image className="h-4 w-4 mr-2" />
            Choose from gallery
          </Button>
        </div>
      ) : (
        <Button
          variant="outline"
          onClick={retake}
          className="text-stone-600 self-start"
        >
          <RotateCcw className="h-4 w-4 mr-2" />
          Retake
        </Button>
      )}

      {/* Format error */}
      {formatError && (
        <p className="text-xs text-red-600" role="alert">
          This photo format isn&apos;t supported. Try a JPEG or PNG.
        </p>
      )}

      {/* Location */}
      <div className="flex items-center gap-1">
        <MapPin className="h-3.5 w-3.5 text-amber-600 flex-shrink-0" />
        <span className="text-xs text-stone-600">Location: {neighborhood}</span>
      </div>

      {/* Next */}
      <Button
        onClick={onNext}
        disabled={!ready}
        className="bg-amber-500 hover:bg-amber-600 text-white self-end"
      >
        Next
      </Button>
    </div>
  );
}
