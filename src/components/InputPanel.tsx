"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircle,
  ChevronDown,
  Crown,
  Flame,
  Globe,
  ImagePlus,
  Loader2,
  RefreshCw,
  Smile,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { PreparedImage } from "@/lib/image";
import {
  LANGUAGES,
  TONES,
  isRtlLanguage,
  type LanguageOption,
  type ToneOption,
} from "@/lib/types";

export interface InputPanelProps {
  image: PreparedImage | null;
  imageError: string | null;
  isPreparingImage: boolean;
  onImageSelect: (file: File) => void;
  onImageRemove: () => void;
  productName: string;
  onProductNameChange: (value: string) => void;
  price: string;
  onPriceChange: (value: string) => void;
  language: LanguageOption;
  onLanguageChange: (value: LanguageOption) => void;
  tone: ToneOption;
  onToneChange: (value: ToneOption) => void;
  isGenerating: boolean;
  validationError: string | null;
  missingFields: {
    image?: boolean;
    price?: boolean;
  };
  apiError: { message: string; details?: string } | null;
  onDismissApiError: () => void;
  onSubmit: () => void;
}

const TONE_META: Record<
  ToneOption,
  {
    subtitle: string;
    Icon: typeof Flame;
  }
> = {
  "Direct & Salesy": {
    subtitle: "Urgent & conversion-first",
    Icon: Flame,
  },
  "Luxury & Minimal": {
    subtitle: "Refined & editorial",
    Icon: Crown,
  },
  "Fun & Casual": {
    subtitle: "Friendly & scroll-native",
    Icon: Smile,
  },
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function InputPanel({
  image,
  imageError,
  isPreparingImage,
  onImageSelect,
  onImageRemove,
  productName,
  onProductNameChange,
  price,
  onPriceChange,
  language,
  onLanguageChange,
  tone,
  onToneChange,
  isGenerating,
  validationError,
  missingFields,
  apiError,
  onDismissApiError,
  onSubmit,
}: InputPanelProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openFilePicker = () => {
    if (isGenerating || isPreparingImage) return;
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImageSelect(file);
    }
    event.target.value = "";
  };

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isGenerating && !isPreparingImage) {
      setIsDragging(true);
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isGenerating && !isPreparingImage && !isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const related = event.relatedTarget as Node | null;
    if (!related || !event.currentTarget.contains(related)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (isGenerating || isPreparingImage) return;

    const file = event.dataTransfer.files?.[0];
    if (file) {
      onImageSelect(file);
    }
  };

  const handleDropzoneKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openFilePicker();
    }
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  const showRtlBadge = isRtlLanguage(language);

  return (
    <section
      aria-labelledby="input-panel-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2
            id="input-panel-heading"
            className="text-base font-bold tracking-tight text-slate-900"
          >
            Product Input
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Upload a clear photo and price to generate your launch kit.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
          Step 1 of 1
        </span>
      </div>

      <form onSubmit={handleFormSubmit} noValidate className="space-y-5">
        {/* Image Upload Dropzone */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="product-image-input"
              className="text-sm font-semibold text-slate-900"
            >
              Product Photo <span className="text-rose-600">*</span>
            </label>
            <span className="text-xs text-slate-500">JPG, PNG, WebP</span>
          </div>

          <input
            ref={fileInputRef}
            id="product-image-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="sr-only"
            disabled={isGenerating || isPreparingImage}
          />

          {image ? (
            <div
              onDragEnter={handleDragEnter}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`relative overflow-hidden rounded-xl border transition-colors ${
                isDragging
                  ? "border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-500/20"
                  : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="relative flex min-h-48 max-h-60 items-center justify-center bg-slate-100/70 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.previewUrl}
                  alt={productName.trim() || image.fileName || "Product preview"}
                  className="max-h-52 w-full rounded-lg object-contain"
                />
                {isDragging && (
                  <div className="absolute inset-0 flex items-center justify-center bg-indigo-600/15 backdrop-blur-[1px]">
                    <span className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-sm">
                      Drop to replace photo
                    </span>
                  </div>
                )}
                {isPreparingImage && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-[1px]">
                    <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                      Optimizing image…
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="truncate text-xs font-medium text-slate-800"
                    title={image.fileName}
                  >
                    {image.fileName}
                  </span>
                  <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                    {formatFileSize(image.originalSizeBytes)}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={openFilePicker}
                    disabled={isGenerating || isPreparingImage}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (fileInputRef.current) {
                        fileInputRef.current.value = "";
                      }
                      onImageRemove();
                    }}
                    disabled={isGenerating || isPreparingImage}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-600 transition-colors hover:border-rose-200 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div
              role="button"
              tabIndex={isGenerating || isPreparingImage ? -1 : 0}
              aria-label="Upload product photo"
              onClick={openFilePicker}
              onKeyDown={handleDropzoneKeyDown}
              onDragEnter={handleDragEnter}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                isDragging
                  ? "border-indigo-600 bg-indigo-50/70"
                  : missingFields.image || imageError
                    ? "border-rose-300 bg-rose-50/40 hover:border-rose-400"
                    : "border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/30"
              } ${isGenerating || isPreparingImage ? "pointer-events-none opacity-65" : ""}`}
            >
              <div
                className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl border transition-colors ${
                  isDragging
                    ? "border-indigo-200 bg-indigo-600 text-white"
                    : "border-slate-200 bg-white text-indigo-600 shadow-2xs group-hover:border-indigo-200 group-hover:bg-indigo-50"
                }`}
              >
                {isPreparingImage ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <ImagePlus className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <p className="text-sm font-semibold text-slate-900">
                {isPreparingImage
                  ? "Preparing your product photo…"
                  : isDragging
                    ? "Drop your product photo here"
                    : "Drag & drop your product photo"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                or{" "}
                <span className="font-semibold text-indigo-600 group-hover:text-indigo-700">
                  click to browse
                </span>{" "}
                from your device (max 15 MB)
              </p>
            </div>
          )}

          {imageError && (
            <p
              role="alert"
              className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{imageError}</span>
            </p>
          )}
        </div>

        {/* Product Name / Short Note (Optional) */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="product-name-input"
              className="text-sm font-semibold text-slate-900"
            >
              Product Name / Short Note
            </label>
            <span className="text-xs font-medium text-slate-400">Optional</span>
          </div>
          <input
            id="product-name-input"
            type="text"
            value={productName}
            onChange={(event) => onProductNameChange(event.target.value)}
            maxLength={160}
            disabled={isGenerating}
            placeholder="e.g., Wireless Earbuds — matte black, 24h battery"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
          />
        </div>

        {/* Price + Language Row */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="product-price-input"
                className="text-sm font-semibold text-slate-900"
              >
                Price <span className="text-rose-600">*</span>
              </label>
            </div>
            <input
              id="product-price-input"
              type="text"
              required
              value={price}
              onChange={(event) => onPriceChange(event.target.value)}
              maxLength={60}
              disabled={isGenerating}
              placeholder="e.g., 49 TND or $29"
              aria-invalid={Boolean(missingFields.price)}
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:ring-2 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 ${
                missingFields.price
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                  : "border-slate-200 hover:border-slate-300 focus:border-indigo-600 focus:ring-indigo-600/15"
              }`}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="language-select"
                className="text-sm font-semibold text-slate-900"
              >
                Language
              </label>
              {showRtlBadge && (
                <span className="inline-flex items-center gap-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
                  <Globe className="h-2.5 w-2.5" aria-hidden="true" />
                  RTL
                </span>
              )}
            </div>
            <div className="relative">
              <select
                id="language-select"
                value={language}
                onChange={(event) =>
                  onLanguageChange(event.target.value as LanguageOption)
                }
                disabled={isGenerating}
                style={{
                  appearance: "none",
                  WebkitAppearance: "none",
                  MozAppearance: "none",
                }}
                className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pr-9 pl-3.5 text-sm font-medium text-slate-900 transition-colors hover:border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* Tone Selector */}
        <div>
          <span
            id="tone-selector-label"
            className="mb-2 block text-sm font-semibold text-slate-900"
          >
            Brand Tone
          </span>
          <div
            role="radiogroup"
            aria-labelledby="tone-selector-label"
            className="grid grid-cols-1 gap-2 sm:grid-cols-3"
          >
            {TONES.map((toneOption) => {
              const isSelected = tone === toneOption;
              const { subtitle, Icon } = TONE_META[toneOption];

              return (
                <button
                  key={toneOption}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isGenerating}
                  onClick={() => onToneChange(toneOption)}
                  className={`flex cursor-pointer flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-50/70 text-indigo-950 ring-1 ring-indigo-600"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <div className="mb-1 flex w-full items-center justify-between gap-1.5">
                    <Icon
                      className={`h-4 w-4 ${
                        isSelected ? "text-indigo-600" : "text-slate-400"
                      }`}
                      aria-hidden="true"
                    />
                    <span
                      className={`h-2 w-2 rounded-full transition-colors ${
                        isSelected ? "bg-indigo-600" : "bg-slate-200"
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  <span className="text-xs font-semibold leading-tight text-slate-900">
                    {toneOption}
                  </span>
                  <span className="mt-0.5 text-[11px] leading-snug text-slate-500">
                    {subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Inline Validation Feedback */}
        {validationError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <span>{validationError}</span>
          </div>
        )}

        {/* API Error Alert Banner */}
        {apiError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-rose-900"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-rose-900">
                    {apiError.message}
                  </p>
                  {apiError.details && (
                    <p className="mt-1 break-words text-xs text-rose-700">
                      {apiError.details}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onDismissApiError}
                aria-label="Dismiss error"
                className="shrink-0 cursor-pointer rounded-md p-0.5 text-rose-500 transition-colors hover:bg-rose-100 hover:text-rose-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Primary CTA Button */}
        <div>
          <button
            type="submit"
            disabled={isGenerating || isPreparingImage}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-xs transition-all hover:bg-indigo-700 active:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:bg-indigo-400"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Generating Launch Kit...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Generate Launch Kit</span>
              </>
            )}
          </button>

          <p className="mt-2 text-center text-[11px] text-slate-500">
            {isGenerating
              ? `Inspecting your photo & writing native ${language} copy…`
              : "Generates 3 ad captions, a 15–30s UGC script, listing copy & 8 hashtags."}
          </p>
        </div>
      </form>
    </section>
  );
}
