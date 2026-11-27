"use client";

import { useCallback, useRef, useState } from "react";
import { Camera, Sparkles } from "lucide-react";
import { InputPanel } from "@/components/InputPanel";
import { OutputDashboard } from "@/components/OutputDashboard";
import { prepareProductImage, type PreparedImage } from "@/lib/image";
import type {
  GenerateErrorResponse,
  GenerateRequestPayload,
  GenerateSuccessResponse,
  LanguageOption,
  ToneOption,
} from "@/lib/types";

export function SnapToSellApp() {
  const [image, setImage] = useState<PreparedImage | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isPreparingImage, setIsPreparingImage] = useState(false);

  const [productName, setProductName] = useState("");
  const [price, setPrice] = useState("");
  const [language, setLanguage] = useState<LanguageOption>("English");
  const [tone, setTone] = useState<ToneOption>("Direct & Salesy");

  const [isGenerating, setIsGenerating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [missingFields, setMissingFields] = useState<{
    image?: boolean;
    price?: boolean;
  }>({});
  const [apiError, setApiError] = useState<{
    message: string;
    details?: string;
  } | null>(null);
  const [result, setResult] = useState<GenerateSuccessResponse | null>(null);

  const outputRef = useRef<HTMLDivElement | null>(null);

  const handleImageSelect = useCallback(async (file: File) => {
    setImageError(null);
    setValidationError(null);
    setMissingFields((prev) => ({ ...prev, image: false }));
    setIsPreparingImage(true);

    try {
      const prepared = await prepareProductImage(file);
      setImage(prepared);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Could not process the selected image. Please try a JPG, PNG, or WebP file.";
      setImageError(message);
    } finally {
      setIsPreparingImage(false);
    }
  }, []);

  const handleImageRemove = useCallback(() => {
    setImage(null);
    setImageError(null);
  }, []);

  const handlePriceChange = useCallback((value: string) => {
    setPrice(value);
    if (value.trim()) {
      setMissingFields((prev) => ({ ...prev, price: false }));
      setValidationError(null);
    }
  }, []);

  const handleGenerate = useCallback(async () => {
    const missingImage = !image || !image.base64;
    const missingPrice = !price.trim();

    if (missingImage || missingPrice) {
      setMissingFields({ image: missingImage, price: missingPrice });
      if (missingImage && missingPrice) {
        setValidationError(
          "Please upload a product photo and enter your product price before generating."
        );
      } else if (missingImage) {
        setValidationError(
          "Please upload a product photo (JPG, PNG, or WebP) before generating."
        );
      } else {
        setValidationError(
          "Please enter a product price (e.g., 49 TND or $29) before generating."
        );
      }
      return;
    }

    setValidationError(null);
    setMissingFields({});
    setApiError(null);
    setIsGenerating(true);

    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      requestAnimationFrame(() => {
        outputRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    }

    const payload: GenerateRequestPayload = {
      imageBase64: image.base64,
      mimeType: image.mimeType,
      price: price.trim(),
      ...(productName.trim() ? { productName: productName.trim() } : {}),
      language,
      tone,
    };

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      let data: unknown = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok) {
        const errPayload = data as Partial<GenerateErrorResponse> | null;
        setApiError({
          message:
            errPayload?.error ||
            `Generation failed (HTTP ${response.status}). Please try again.`,
          details: errPayload?.details,
        });
        return;
      }

      const successPayload = data as GenerateSuccessResponse | null;
      if (!successPayload?.kit || !successPayload?.meta) {
        setApiError({
          message: "Received an unexpected response format from the server.",
        });
        return;
      }

      setResult(successPayload);
    } catch (err: unknown) {
      const details =
        err instanceof Error ? err.message : "Network connection failed.";
      setApiError({
        message: "Unable to reach the generation service. Please try again.",
        details,
      });
    } finally {
      setIsGenerating(false);
    }
  }, [image, price, productName, language, tone]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {/* SnapToSell Logo Mark */}
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <div className="relative flex items-center justify-center">
                <Camera className="h-4.5 w-4.5" aria-hidden="true" />
                <Sparkles
                  className="absolute -top-1.5 -right-1.5 h-2.5 w-2.5 text-indigo-200"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="flex min-w-0 flex-col sm:flex-row sm:items-center sm:gap-3">
              <h1 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                SnapToSell
              </h1>
              <span
                className="hidden h-4 w-px bg-slate-200 sm:inline-block"
                aria-hidden="true"
              />
              <p className="truncate text-xs font-medium text-slate-500 sm:text-sm">
                One photo → Complete E-Commerce Launch Kit
              </p>
            </div>
          </div>

          {/* Subtle Slate-900 Status Pill */}
          <div className="hidden shrink-0 items-center gap-2 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white sm:inline-flex">
            <span
              className="h-1.5 w-1.5 rounded-full bg-emerald-400"
              aria-hidden="true"
            />
            <span>Gemini 2.5 Flash • ~10s</span>
          </div>
        </div>
      </header>

      {/* Two-Column Desktop / Stacked Mobile Workspace */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <InputPanel
              image={image}
              imageError={imageError}
              isPreparingImage={isPreparingImage}
              onImageSelect={handleImageSelect}
              onImageRemove={handleImageRemove}
              productName={productName}
              onProductNameChange={setProductName}
              price={price}
              onPriceChange={handlePriceChange}
              language={language}
              onLanguageChange={setLanguage}
              tone={tone}
              onToneChange={setTone}
              isGenerating={isGenerating}
              validationError={validationError}
              missingFields={missingFields}
              apiError={apiError}
              onDismissApiError={() => setApiError(null)}
              onSubmit={handleGenerate}
            />
          </div>

          <div ref={outputRef} className="scroll-mt-20 lg:col-span-7">
            <OutputDashboard
              result={result}
              isGenerating={isGenerating}
              selectedLanguage={language}
              selectedTone={tone}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
