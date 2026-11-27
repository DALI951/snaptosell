import type { LanguageOption, LaunchKit, ToneOption } from "./types";

export interface KitExportMeta {
  productName?: string;
  price: string;
  language: LanguageOption;
  tone: ToneOption;
  generatedAt?: string;
}

export function normalizeHashtag(tag: string): string {
  const cleaned = tag.trim().replace(/\s+/g, "");
  if (!cleaned) return "";
  return cleaned.startsWith("#") ? cleaned : `#${cleaned}`;
}

export function formatLaunchKitAsTxt(
  kit: LaunchKit,
  meta: KitExportMeta
): string {
  const divider = "=".repeat(56);
  const sectionDivider = "-".repeat(56);
  const formattedTags = kit.hashtags
    .map(normalizeHashtag)
    .filter(Boolean)
    .join(" ");

  const lines: string[] = [
    divider,
    "SNAPTOSELL — E-COMMERCE LAUNCH KIT",
    divider,
    `Product Title : ${kit.product_title}`,
    ...(meta.productName?.trim()
      ? [`Seller Note   : ${meta.productName.trim()}`]
      : []),
    `Price         : ${meta.price}`,
    `Language      : ${meta.language}`,
    `Tone          : ${meta.tone}`,
    `Generated     : ${meta.generatedAt ? new Date(meta.generatedAt).toLocaleString() : new Date().toLocaleString()}`,
    "",
    sectionDivider,
    "1. HIGH-CONVERTING AD CAPTIONS",
    sectionDivider,
    "",
  ];

  kit.ad_captions.forEach((caption, idx) => {
    lines.push(`[${idx + 1}] ${caption.angle.toUpperCase()}`);
    lines.push(caption.copy.trim());
    lines.push("");
  });

  lines.push(
    sectionDivider,
    "2. SHORT-FORM VIDEO / UGC SCRIPT (15–30s)",
    sectionDivider,
    "",
    "[HOOK — 0-3s]",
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
    "",
    sectionDivider,
    "3. PRODUCT LISTING COPY & HASHTAGS",
    sectionDivider,
    "",
    `Title: ${kit.product_title}`,
    "",
    "Key Benefits:"
  );

  kit.bullet_points.forEach((bullet, idx) => {
    lines.push(`  ${idx + 1}. ${bullet.trim()}`);
  });

  lines.push("", "Hashtags:", formattedTags, "", divider);

  return lines.join("\n");
}

export function buildExportFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `snaptosell-${slug || "launch-kit"}.txt`;
}
