"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clapperboard,
  Download,
  FileText,
  Film,
  Globe,
  Hash,
  ListChecks,
  Megaphone,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Video,
  Zap,
} from "lucide-react";
import { CopyButton, copyTextToClipboard } from "@/components/CopyButton";
import {
  buildExportFilename,
  formatLaunchKitAsTxt,
  normalizeHashtag,
} from "@/lib/format";
import {
  isRtlLanguage,
  type GenerateSuccessResponse,
  type LanguageOption,
  type ToneOption,
} from "@/lib/types";

type DashboardTab = "captions" | "script" | "listing";

export interface OutputDashboardProps {
  result: GenerateSuccessResponse | null;
  isGenerating: boolean;
  selectedLanguage: LanguageOption;
  selectedTone: ToneOption;
}

const ANGLE_BADGE_STYLES = [
  "border-rose-200 bg-rose-50 text-rose-700",
  "border-amber-200 bg-amber-50 text-amber-800",
  "border-indigo-200 bg-indigo-50 text-indigo-700",
] as const;

function EmptyState() {
  const deliverables = [
    {
      title: "3 High-Converting Ad Captions",
      badge: "Pain-Point • Urgency • Punchy",
      description:
        "Three distinct direct-response angles ready to paste into Instagram, Facebook, and TikTok ads.",
      Icon: FileText,
    },
    {
      title: "15–30s UGC Video Script",
      badge: "Hook • Demo • CTA • Visuals",
      description:
        "Scroll-stopping 0–3s hook, problem-to-demo body, conversion CTA, and shot-by-shot filming cues.",
      Icon: Video,
    },
    {
      title: "Listing Copy & 8 Hashtags",
      badge: "Title • 5 Benefits • #Tags",
      description:
        "Click-worthy product title, 5 benefit-driven bullet points, and 8 discoverable hashtags with 1-click copy.",
      Icon: ListChecks,
    },
  ];

  return (
    <section
      aria-label="Launch Kit Preview"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
    >
      <div className="mb-6 flex flex-col gap-3 border-b border-slate-100 pb-6">
        <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
          <Sparkles className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
          <span>Ready to generate</span>
        </div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          Your E-Commerce Launch Kit will appear here
        </h2>
        <p className="max-w-xl text-sm leading-relaxed text-slate-600">
          Upload a product photo, enter your price, and pick your target
          language and tone. SnapToSell inspects every detail of your product to
          deliver a complete, ready-to-post marketing kit in seconds.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {deliverables.map(({ title, badge, description, Icon }, index) => (
          <div
            key={title}
            className="flex items-start gap-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4 transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-indigo-600 shadow-2xs">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  <span className="mr-1.5 text-slate-400">0{index + 1}.</span>
                  {title}
                </h3>
                <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  {badge}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {description}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-900 px-4 py-3 text-xs text-slate-200">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Globe className="h-4 w-4 shrink-0 text-indigo-400" aria-hidden="true" />
          <span>
            Native copy in{" "}
            <strong className="font-semibold text-white">
              English, French, MSA &amp; Tunisian Darija
            </strong>{" "}
            with auto-RTL support.
          </span>
        </div>
        <span className="shrink-0 whitespace-nowrap rounded-md bg-white/10 px-2.5 py-1 font-medium text-white">
          Copy All &amp; .TXT Export
        </span>
      </div>
    </section>
  );
}

function LoadingSkeleton({
  language,
  tone,
}: {
  language: LanguageOption;
  tone: ToneOption;
}) {
  return (
    <section
      aria-busy="true"
      aria-label="Generating Launch Kit"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
    >
      {/* Top status bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-900 px-5 py-3 text-xs text-white">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-indigo-400 animate-ping" />
          <span className="font-medium">
            Crafting your Launch Kit in {language} ({tone})…
          </span>
        </div>
        <span className="text-slate-400">Usually takes ~8–12s</span>
      </div>

      {/* Summary bar skeleton */}
      <div className="border-b border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="flex-1 space-y-3">
            <div className="h-6 w-3/4 animate-pulse rounded-lg bg-slate-200" />
            <div className="flex flex-wrap gap-2">
              <div className="h-6 w-20 animate-pulse rounded-md bg-slate-100" />
              <div className="h-6 w-28 animate-pulse rounded-md bg-slate-100" />
              <div className="h-6 w-28 animate-pulse rounded-md bg-slate-100" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-9 w-24 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-9 w-36 animate-pulse rounded-lg bg-slate-200" />
          </div>
        </div>

        {/* Tabs skeleton */}
        <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1">
          <div className="h-9 animate-pulse rounded-lg bg-white shadow-2xs" />
          <div className="h-9 animate-pulse rounded-lg bg-slate-200/60" />
          <div className="h-9 animate-pulse rounded-lg bg-slate-200/60" />
        </div>
      </div>

      {/* Cards skeleton */}
      <div className="space-y-4 p-5 sm:p-6">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="h-6 w-36 animate-pulse rounded-md bg-slate-100" />
              <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-100" />
            </div>
            <div className="space-y-2.5">
              <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-11/12 animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-4/5 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function GeneratedDashboard({ result }: { result: GenerateSuccessResponse }) {
  const { kit, meta } = result;
  const [activeTab, setActiveTab] = useState<DashboardTab>("captions");
  const [copiedTag, setCopiedTag] = useState<string | null>(null);
  const tagTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (tagTimerRef.current) {
        clearTimeout(tagTimerRef.current);
      }
    };
  }, []);

  const isRtl = isRtlLanguage(meta.language);
  const copyDir = isRtl ? "rtl" : "ltr";
  const copyTextClass = isRtl
    ? "font-arabic text-right text-[15px] text-slate-800"
    : "text-[15px] leading-relaxed text-slate-800";

  const fullKitText = useMemo(
    () => formatLaunchKitAsTxt(kit, meta),
    [kit, meta]
  );

  const fullScriptText = useMemo(() => {
    return [
      "[HOOK — 0–3s]",
      kit.ugc_script.hook.trim(),
      "",
      "[BODY — PROBLEM & PRODUCT DEMO]",
      kit.ugc_script.body.trim(),
      "",
      "[CALL TO ACTION]",
      kit.ugc_script.cta.trim(),
      "",
      "[VISUAL & FILMING DIRECTIONS]",
      kit.ugc_script.visual_directions.trim(),
    ].join("\n");
  }, [kit.ugc_script]);

  const allBulletsText = useMemo(
    () => kit.bullet_points.map((b) => `• ${b.trim()}`).join("\n"),
    [kit.bullet_points]
  );

  const normalizedHashtags = useMemo(
    () => kit.hashtags.map(normalizeHashtag).filter(Boolean),
    [kit.hashtags]
  );

  const allHashtagsText = useMemo(
    () => normalizedHashtags.join(" "),
    [normalizedHashtags]
  );

  const handleDownloadTxt = useCallback(() => {
    const filename = buildExportFilename(kit.product_title);
    const blob = new Blob([fullKitText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [fullKitText, kit.product_title]);

  const handleCopySingleTag = useCallback(async (tag: string) => {
    const ok = await copyTextToClipboard(tag);
    if (!ok) return;

    setCopiedTag(tag);
    if (tagTimerRef.current) {
      clearTimeout(tagTimerRef.current);
    }
    tagTimerRef.current = setTimeout(() => {
      setCopiedTag(null);
      tagTimerRef.current = null;
    }, 1600);
  }, []);

  const tabs: {
    id: DashboardTab;
    label: string;
    badge: string;
    Icon: typeof FileText;
  }[] = [
    {
      id: "captions",
      label: "Ad Captions",
      badge: String(kit.ad_captions.length),
      Icon: FileText,
    },
    {
      id: "script",
      label: "Video Script",
      badge: "15–30s",
      Icon: Video,
    },
    {
      id: "listing",
      label: "Listing & Tags",
      badge: `${kit.bullet_points.length + normalizedHashtags.length}`,
      Icon: ListChecks,
    },
  ];

  const scriptSections = [
    {
      key: "hook",
      title: "Hook (0–3s)",
      badge: "Scroll-Stopper",
      text: kit.ugc_script.hook,
      Icon: Zap,
      badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
      cardClass: "border-slate-200 bg-white",
    },
    {
      key: "body",
      title: "Body (Problem & Demo)",
      badge: "3–22s",
      text: kit.ugc_script.body,
      Icon: Film,
      badgeClass: "border-indigo-200 bg-indigo-50 text-indigo-700",
      cardClass: "border-slate-200 bg-white",
    },
    {
      key: "cta",
      title: "Call-to-Action",
      badge: "22–30s • Conversion",
      text: kit.ugc_script.cta,
      Icon: Megaphone,
      badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
      cardClass: "border-slate-200 bg-white",
    },
    {
      key: "visuals",
      title: "Visual & Filming Directions",
      badge: "Shot Guide",
      text: kit.ugc_script.visual_directions,
      Icon: Clapperboard,
      badgeClass: "border-slate-200 bg-white text-slate-700",
      cardClass: "border-slate-200 bg-slate-50/80",
    },
  ];

  return (
    <section
      aria-label="Generated Launch Kit"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
    >
      {/* Top Summary Bar */}
      <div className="border-b border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Launch Kit Ready
              </span>
              {isRtl && (
                <span className="inline-flex items-center rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white">
                  RTL
                </span>
              )}
            </div>

            <h2
              dir={copyDir}
              className={`text-lg font-bold tracking-tight text-slate-900 sm:text-xl ${
                isRtl ? "font-arabic text-right" : ""
              }`}
            >
              {kit.product_title}
            </h2>

            {/* Metadata badges */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800">
                <Tag className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                {meta.price}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
                <Globe className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                {meta.language}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
                <SlidersHorizontal
                  className="h-3.5 w-3.5 text-slate-500"
                  aria-hidden="true"
                />
                {meta.tone}
              </span>
            </div>
          </div>

          {/* Primary export actions */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <CopyButton
              text={fullKitText}
              label="Copy All"
              copiedLabel="Copied All!"
              size="md"
            />
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 active:bg-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 sm:text-sm"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download as TXT</span>
            </button>
          </div>
        </div>

        {/* 3-Tab Switcher */}
        <div
          role="tablist"
          aria-label="Launch kit sections"
          className="mt-5 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1"
        >
          {tabs.map(({ id, label, badge, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                id={`tab-${id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`panel-${id}`}
                onClick={() => setActiveTab(id)}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 sm:text-sm ${
                  isActive
                    ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? "text-indigo-600" : "text-slate-400"
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{label}</span>
                <span
                  className={`hidden rounded-md px-1.5 py-0.5 text-[11px] font-semibold sm:inline-block ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700"
                      : "bg-slate-200/70 text-slate-600"
                  }`}
                >
                  {badge}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content Panels */}
      <div className="bg-slate-50/50 p-5 sm:p-6">
        {/* TAB 1: Ad Captions */}
        {activeTab === "captions" && (
          <div
            id="panel-captions"
            role="tabpanel"
            aria-labelledby="tab-captions"
            className="space-y-4"
          >
            {kit.ad_captions.map((caption, index) => {
              const badgeStyle =
                ANGLE_BADGE_STYLES[index % ANGLE_BADGE_STYLES.length];
              return (
                <article
                  key={`${caption.angle}-${index}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-xs font-bold text-white">
                        {index + 1}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${badgeStyle}`}
                      >
                        {caption.angle}
                      </span>
                    </div>
                    <CopyButton
                      text={caption.copy.trim()}
                      label="Copy"
                      ariaLabel={`Copy ${caption.angle} ad caption`}
                    />
                  </div>

                  <p
                    dir={copyDir}
                    className={`whitespace-pre-line ${copyTextClass}`}
                  >
                    {caption.copy.trim()}
                  </p>
                </article>
              );
            })}
          </div>
        )}

        {/* TAB 2: Video Script */}
        {activeTab === "script" && (
          <div
            id="panel-script"
            role="tabpanel"
            aria-labelledby="tab-script"
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  15–30s Short-Form UGC Script
                </h3>
                <p className="text-xs text-slate-500">
                  Structured for TikTok, Instagram Reels &amp; YouTube Shorts
                </p>
              </div>
              <CopyButton
                text={fullScriptText}
                label="Copy Full Script"
                copiedLabel="Script Copied!"
                variant="primary"
              />
            </div>

            {scriptSections.map(
              ({ key, title, badge, text, Icon, badgeClass, cardClass }) => (
                <article
                  key={key}
                  className={`rounded-xl border p-4 shadow-2xs sm:p-5 ${cardClass}`}
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-indigo-600">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <h4 className="text-sm font-bold text-slate-900">
                        {title}
                      </h4>
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                      >
                        {badge}
                      </span>
                    </div>
                    <CopyButton
                      text={text.trim()}
                      label="Copy"
                      ariaLabel={`Copy ${title}`}
                    />
                  </div>

                  <p
                    dir={copyDir}
                    className={`whitespace-pre-line ${copyTextClass}`}
                  >
                    {text.trim()}
                  </p>
                </article>
              )
            )}
          </div>
        )}

        {/* TAB 3: Listing & Tags */}
        {activeTab === "listing" && (
          <div
            id="panel-listing"
            role="tabpanel"
            aria-labelledby="tab-listing"
            className="space-y-4"
          >
            {/* Product Title Card */}
            <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Product Title
                </span>
                <CopyButton
                  text={kit.product_title.trim()}
                  label="Copy"
                  ariaLabel="Copy product title"
                />
              </div>
              <p
                dir={copyDir}
                className={`text-base font-bold text-slate-900 sm:text-lg ${
                  isRtl ? "font-arabic text-right" : ""
                }`}
              >
                {kit.product_title.trim()}
              </p>
            </article>

            {/* 5 Benefit-Driven Bullet Points Card */}
            <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Key Benefits
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    {kit.bullet_points.length} bullets
                  </span>
                </div>
                <CopyButton
                  text={allBulletsText}
                  label="Copy All Bullets"
                  copiedLabel="Bullets Copied!"
                />
              </div>

              <ol dir={copyDir} className="space-y-2.5">
                {kit.bullet_points.map((bullet, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                      {index + 1}
                    </span>
                    <span className={`flex-1 ${copyTextClass}`}>
                      {bullet.trim()}
                    </span>
                  </li>
                ))}
              </ol>
            </article>

            {/* 8 Hashtags Card */}
            <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Hash
                    className="h-4 w-4 text-indigo-600"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Hashtags
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    {normalizedHashtags.length} tags
                  </span>
                </div>
                <CopyButton
                  text={allHashtagsText}
                  label="Copy All Hashtags"
                  copiedLabel="Hashtags Copied!"
                />
              </div>

              <div
                dir={copyDir}
                className="flex flex-wrap gap-2"
                aria-label="Generated hashtags"
              >
                {normalizedHashtags.map((tag, index) => {
                  const isTagCopied = copiedTag === tag;
                  return (
                    <button
                      key={`${tag}-${index}`}
                      type="button"
                      onClick={() => handleCopySingleTag(tag)}
                      title={`Click to copy ${tag}`}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 sm:text-sm ${
                        isRtl ? "font-arabic" : ""
                      } ${
                        isTagCopied
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-slate-50 text-slate-800 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                      }`}
                    >
                      {isTagCopied && (
                        <Check
                          className="h-3.5 w-3.5 text-emerald-600"
                          aria-hidden="true"
                        />
                      )}
                      <span>{tag}</span>
                    </button>
                  );
                })}
              </div>

              <p className="mt-3 text-[11px] text-slate-500">
                Click any hashtag pill to copy it individually, or copy the full
                set above.
              </p>
            </article>
          </div>
        )}
      </div>
    </section>
  );
}

export function OutputDashboard({
  result,
  isGenerating,
  selectedLanguage,
  selectedTone,
}: OutputDashboardProps) {
  if (isGenerating) {
    return (
      <LoadingSkeleton language={selectedLanguage} tone={selectedTone} />
    );
  }

  if (!result) {
    return <EmptyState />;
  }

  return <GeneratedDashboard key={result.meta.generatedAt} result={result} />;
}
