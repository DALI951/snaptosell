export const LANGUAGES = [
  "English",
  "French",
  "Arabic (Modern Standard)",
  "Arabic (Tunisian/Darija)",
] as const;

export type LanguageOption = (typeof LANGUAGES)[number];

export const TONES = [
  "Direct & Salesy",
  "Luxury & Minimal",
  "Fun & Casual",
] as const;

export type ToneOption = (typeof TONES)[number];

export const SUPPORTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type SupportedImageMimeType = (typeof SUPPORTED_IMAGE_TYPES)[number];

export interface AdCaption {
  angle: string;
  copy: string;
}

export interface UgcScript {
  hook: string;
  body: string;
  cta: string;
  visual_directions: string;
}

export interface LaunchKit {
  product_title: string;
  bullet_points: string[];
  ad_captions: AdCaption[];
  ugc_script: UgcScript;
  hashtags: string[];
}

export interface GenerateRequestPayload {
  imageBase64: string;
  mimeType: SupportedImageMimeType;
  productName?: string;
  price: string;
  language: LanguageOption;
  tone: ToneOption;
}

export interface GenerateSuccessResponse {
  kit: LaunchKit;
  meta: {
    language: LanguageOption;
    tone: ToneOption;
    price: string;
    productName?: string;
    generatedAt: string;
  };
}

export interface GenerateErrorResponse {
  error: string;
  details?: string;
}

export function isRtlLanguage(language: LanguageOption): boolean {
  return (
    language === "Arabic (Modern Standard)" ||
    language === "Arabic (Tunisian/Darija)"
  );
}
