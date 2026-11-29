"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MapPin,
  FileWarning,
  Send,
  Sparkles,
  AlertCircle,
  Camera,
  Upload,
  X,
  Crosshair,
  Check,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { LeafletMapView } from "./LeafletMapView";

export function ReportForm() {
  const router = useRouter();
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState<1 | 2 | 3>(1);
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (JPG, PNG, or WebP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be 5 MB or smaller.");
      return;
    }
    setError(null);
    setSelectedFile(file);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setPreviewUrl(typeof reader.result === "string" ? reader.result : null);
    };
    reader.readAsDataURL(file);
  }

  function clearPhoto() {
    setSelectedFile(null);
    setPreviewUrl(null);
    setFileName(null);
    if (uploadInputRef.current) uploadInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  }

  function handleUseGps() {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setCoords({ lat, lng });
        setLocation((prev) =>
          prev
            ? `${prev} (${lat.toFixed(5)}, ${lng.toFixed(5)})`
            : `Near coordinates ${lat.toFixed(5)}, ${lng.toFixed(5)} (Panabo City)`
        );
        setLocating(false);
      },
      () => {
        setError(
          "Could not access GPS location. Please type the location manually."
        );
        setLocating(false);
      }
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    setSubmitStage(1);
    let redirecting = false;

    try {
      let uploadedImageUrl: string | null = null;
      if (selectedFile) {
        const supabase = createClient();
        const ext = selectedFile.name.split(".").pop() || "jpg";
        const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("report-images")
          .upload(path, selectedFile, { upsert: false });

        if (uploadError) {
          setError(`Photo upload failed: ${uploadError.message}`);
          return;
        }

        const { data: urlData } = supabase.storage
          .from("report-images")
          .getPublicUrl(path);
        uploadedImageUrl = urlData.publicUrl;
      }

      setSubmitStage(2);

      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location,
          description,
          image_url: uploadedImageUrl,
          latitude: coords?.lat ?? null,
          longitude: coords?.lng ?? null,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to submit infrastructure report.");
        return;
      }

      redirecting = true;
      setSubmitStage(3);
      router.push(`/reports/${data.report.id}`);
      router.refresh();
    } catch {
      setError(
        "Network error while submitting report. Please check your connection and try again."
      );
    } finally {
      if (!redirecting) {
        setSubmitting(false);
      }
    }
  }

  const scannerSteps = [
    "Uploading photo & coordinates",
    "Scanning issue with Gemini AI Vision",
    "Saving report & opening tracker",
  ];

  return (
    <>
      {submitting && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 backdrop-blur-md p-4"
        >
          <div className="civix-modal-pop w-full max-w-md rounded-[28px] border border-theme bg-card p-7 shadow-2xl space-y-5 text-center">
            {previewUrl ? (
              <div className="relative mx-auto h-44 w-full overflow-hidden rounded-2xl border border-theme bg-card-alt">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Scanning damage photo"
                  className="h-full w-full object-cover brightness-90"
                />
                {/* Sweeping AI Laser Scan Bar */}
                <div className="civix-scan-sweep pointer-events-none absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent shadow-[0_0_16px_4px_rgba(56,189,248,0.8)]" />
                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1 text-[10px] font-bold text-[#38BDF8] backdrop-blur-sm">
                  <Sparkles className="h-3 w-3" />
                  AI Vision Scanning
                </span>
              </div>
            ) : (
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#B91C1C] to-[#DC2626] text-white shadow-lg">
                <Sparkles className="h-8 w-8 animate-pulse" />
              </div>
            )}

            <div>
              <h3 className="text-base font-extrabold text-primary">
                Submitting Infrastructure Report
              </h3>
              <p className="mt-1 text-xs text-muted">
                {submitStage === 1
                  ? "Securing your damage photo and GPS pin..."
                  : submitStage === 2
                    ? "Gemini AI is classifying category & urgency..."
                    : "Report saved! Opening your live status tracker..."}
              </p>
            </div>

            <div className="space-y-2 text-left">
              {scannerSteps.map((step, idx) => {
                const n = idx + 1;
                const done = submitStage > n;
                const active = submitStage === n;
                return (
                  <div
                    key={step}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs transition-all ${
                      active
                        ? "bg-[#DC2626]/10 border border-[#DC2626]/25 text-primary font-bold"
                        : done
                          ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-semibold"
                          : "bg-card-alt border border-theme text-muted opacity-65"
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${
                        done
                          ? "bg-emerald-600 text-white"
                          : active
                            ? "bg-[#DC2626] text-white"
                            : "bg-input text-muted"
                      }`}
                    >
                      {done ? (
                        <Check className="h-3 w-3" strokeWidth={3} />
                      ) : active ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        n
                      )}
                    </span>
                    <span>{step}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="civix-fade-up rounded-[26px] border border-theme bg-card p-6 sm:p-8 shadow-sm space-y-6"
      >
      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#DC2626]/40 bg-[#DC2626]/10 p-4 text-xs text-[#DC2626]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Damage Photo Capture / Upload Area */}
      <div>
        <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
          <Camera className="h-4 w-4 text-[#DC2626]" />
          Capture or Upload Damage Photo
        </label>

        <input
          ref={uploadInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        {previewUrl ? (
          <div className="mt-2.5 relative overflow-hidden rounded-2xl border border-theme bg-card-alt">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Captured infrastructure damage preview"
              className="h-60 w-full object-cover"
            />
            <div className="flex items-center justify-between px-4 py-2.5 text-xs text-muted bg-card">
              <span className="truncate font-medium text-primary">
                {fileName ?? "Captured damage photo"}
              </span>
              <button
                type="button"
                onClick={clearPhoto}
                className="inline-flex items-center gap-1 rounded-lg bg-[#DC2626]/10 px-2.5 py-1 text-[11px] font-bold text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition"
              >
                <X className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-2.5 rounded-2xl border-2 border-dashed border-theme bg-card-alt p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DC2626]/10 text-[#DC2626]">
              <Camera className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-bold text-primary">
              Take a live photo or upload damage evidence
            </p>
            <p className="mt-1 text-xs text-muted">
              Supports potholes, broken streetlights, clogged drainage, or
              damaged public facilities (JPG, PNG, WebP)
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#DC2626] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B91C1C] transition"
              >
                <Camera className="h-4 w-4" />
                Capture Damage
              </button>
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-2xl border border-theme bg-card px-4 py-2.5 text-xs font-bold text-primary hover:border-[#DC2626] transition"
              >
                <Upload className="h-4 w-4" />
                Upload Photo
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Location Input + GPS Helper */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="location"
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary"
          >
            <MapPin className="h-4 w-4 text-[#DC2626]" />
            Location of the Issue *
          </label>
          <button
            type="button"
            onClick={handleUseGps}
            disabled={locating}
            className="inline-flex items-center gap-1 rounded-full bg-[#9AD4FF]/30 px-3 py-1 text-[11px] font-bold text-primary hover:bg-[#9AD4FF]/50 transition"
          >
            <Crosshair className="h-3.5 w-3.5" />
            {locating ? "Locating..." : "Use Current GPS"}
          </button>
        </div>
        <input
          id="location"
          type="text"
          required
          minLength={3}
          maxLength={240}
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="e.g., Barangay Purok 3, near the public basketball court"
          className="mt-2 w-full rounded-2xl border border-theme bg-input px-4 py-3 text-sm text-primary placeholder:text-muted focus:border-[#DC2626] focus:outline-none"
        />

        {/* Interactive Click-to-Pin Panabo City Map */}
        <div className="mt-3 overflow-hidden rounded-2xl border border-theme bg-card-alt">
          <div className="flex items-center justify-between px-3.5 py-2 text-[11px] text-muted border-b border-theme">
            <span>
              Tap the map to pin exact damage coordinates (Panabo City Hall = HQ)
            </span>
            {coords && (
              <span className="font-mono font-semibold text-[#DC2626]">
                {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
              </span>
            )}
          </div>
          <LeafletMapView
            pickedCoords={coords}
            onPickLocation={(lat, lng) => {
              setCoords({ lat, lng });
              setLocation((prev) =>
                prev.trim()
                  ? prev
                  : `Pinned location (${lat.toFixed(5)}, ${lng.toFixed(5)}), Panabo City`
              );
            }}
            showCityHallHub
            className="h-[240px] w-full"
          />
        </div>
      </div>

      {/* Problem Description */}
      <div>
        <label
          htmlFor="description"
          className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary"
        >
          <FileWarning className="h-4 w-4 text-[#DC2626]" />
          Problem Description *
        </label>
        <textarea
          id="description"
          rows={4}
          required
          minLength={10}
          maxLength={2000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the damage, how long it has been there, and any safety hazards..."
          className="mt-2 w-full rounded-2xl border border-theme bg-input px-4 py-3 text-sm text-primary placeholder:text-muted focus:border-[#DC2626] focus:outline-none"
        />
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted">
          <span>Be specific so administrators can verify and dispatch fast.</span>
          <span>{description.length} / 2000</span>
        </div>
      </div>

      {/* AI Privacy Notice */}
      <div className="rounded-2xl border border-[#DC2626]/25 bg-[#DC2626]/5 p-4 text-xs text-muted flex items-start gap-3">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
        <p>
          <strong className="text-primary">AI Triage &amp; Privacy:</strong>{" "}
          Only the location and problem description are sent to AI to suggest a
          category and priority. Personal account data is excluded, and a City
          Administrator verifies every recommendation.
        </p>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#DC2626] px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-md hover:bg-[#B91C1C] transition disabled:opacity-60"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        {submitting ? "Scanning & Submitting..." : "Submit Infrastructure Report"}
      </button>
    </form>
    </>
  );
}
