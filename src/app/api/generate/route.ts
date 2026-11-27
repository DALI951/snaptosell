import { NextResponse } from "next/server";
import { ApiError, GoogleGenAI, Type, type Schema } from "@google/genai";
import { normalizeHashtag } from "@/lib/format";
import {
  LANGUAGES,
  SUPPORTED_IMAGE_TYPES,
  TONES,
  type AdCaption,
  type GenerateErrorResponse,
  type GenerateRequestPayload,
  type GenerateSuccessResponse,
  type LanguageOption,
  type LaunchKit,
  type SupportedImageMimeType,
  type ToneOption,
  type UgcScript,
} from "@/lib/types";

const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
const MAX_BASE64_LENGTH = 15 * 1024 * 1024; // 15 MB base64 string ceiling
const MAX_PRICE_LENGTH = 60;
const MAX_PRODUCT_NAME_LENGTH = 160;
const DATA_URL_PREFIX_REGEX = /^data:image\/[a-zA-Z0-9.+-]+;base64,/i;
const INVALID_BASE64_CHAR_REGEX = /[^A-Za-z0-9+/=]/;

const MISSING_API_KEY_ERROR =
  "GEMINI_API_KEY is not configured. Copy .env.example to .env.local and add your Gemini API key.";

const DEFAULT_AD_ANGLES = [
  "Pain-Point",
  "Urgency/Offer",
  "Short & Punchy",
] as const;

const PLACEHOLDER_API_KEYS = new Set([
  "your_gemini_api_key_here",
  "your-gemini-api-key-here",
  "your_gemini_api_key",
  "your-gemini-api-key",
  "your_api_key_here",
  "your-api-key-here",
  "your_api_key",
  "your-api-key",
  "gemini_api_key",
  "replace_me",
  "replace-me",
  "placeholder",
  "changeme",
  "change_me",
  "xxx",
  "todo",
]);

const LAUNCH_KIT_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  description:
    "Complete, high-converting social e-commerce launch kit grounded in the uploaded product photo.",
  required: [
    "product_title",
    "bullet_points",
    "ad_captions",
    "ugc_script",
    "hashtags",
  ],
  propertyOrdering: [
    "product_title",
    "bullet_points",
    "ad_captions",
    "ugc_script",
    "hashtags",
  ],
  properties: {
    product_title: {
      type: Type.STRING,
      description:
        "Clear, scroll-stopping, benefit-led e-commerce product title in the requested language and tone.",
    },
    bullet_points: {
      type: Type.ARRAY,
      description:
        "Exactly 5 scannable, benefit-driven product bullet points grounded in the visible features of the product photo.",
      minItems: "5",
      maxItems: "5",
      items: {
        type: Type.STRING,
      },
    },
    ad_captions: {
      type: Type.ARRAY,
      description:
        "Exactly 3 ready-to-post Instagram, Facebook, and TikTok ad captions covering Pain-Point, Urgency/Offer, and Short & Punchy angles.",
      minItems: "3",
      maxItems: "3",
      items: {
        type: Type.OBJECT,
        required: ["angle", "copy"],
        propertyOrdering: ["angle", "copy"],
        properties: {
          angle: {
            type: Type.STRING,
            description:
              'Exact angle label: "Pain-Point", "Urgency/Offer", or "Short & Punchy".',
          },
          copy: {
            type: Type.STRING,
            description:
              "Ready-to-publish social media ad caption written natively in the selected language and tone, integrating the product price naturally.",
          },
        },
      },
    },
    ugc_script: {
      type: Type.OBJECT,
      description:
        "15-30 second vertical short-form video UGC script tailored for TikTok, Instagram Reels, and YouTube Shorts.",
      required: ["hook", "body", "cta", "visual_directions"],
      propertyOrdering: ["hook", "body", "cta", "visual_directions"],
      properties: {
        hook: {
          type: Type.STRING,
          description:
            "0-3 second spoken scroll-stopping opening line delivered to camera.",
        },
        body: {
          type: Type.STRING,
          description:
            "Problem agitation + concise product demo beats highlighting real visible details from the photo.",
        },
        cta: {
          type: Type.STRING,
          description:
            "Closing spoken call-to-action driving immediate order, DM, or link click while naturally including the exact price.",
        },
        visual_directions: {
          type: Type.STRING,
          description:
            "Concise shot-by-shot camera framing, hand-demo actions, transitions, and on-screen text cues.",
        },
      },
    },
    hashtags: {
      type: Type.ARRAY,
      description:
        "Exactly 8 high-intent niche and discovery hashtags (each prefixed with #, no spaces inside a tag) for Instagram, TikTok, and Facebook.",
      minItems: "8",
      maxItems: "8",
      items: {
        type: Type.STRING,
      },
    },
  },
};

const LANGUAGE_INSTRUCTIONS: Record<LanguageOption, string> = {
  English:
    "Write 100% in sharp, natural, modern e-commerce English. Sound like a seasoned DTC copywriter — avoid robotic AI clichés ('elevate your lifestyle', 'game-changer', 'unleash').",
  French:
    "Write 100% in authentic, fluid, native contemporary French as used by top francophone e-commerce brands on Instagram, TikTok, and Facebook. Use natural idiomatic phrasing and proper accents — zero awkward literal translations from English.",
  "Arabic (Modern Standard)":
    "Write 100% in crisp, persuasive, modern commercial Modern Standard Arabic (الفصحى العصرية الإعلانية) using Arabic script. Keep phrasing natural, punchy, and conversion-focused — zero stiff machine-translated expressions.",
  "Arabic (Tunisian/Darija)":
    "Write 100% in authentic, everyday spoken Tunisian Arabic written in natural Arabic script (الدارجة التونسية الحقيقية بالحروف العربية) — the exact natural voice used by high-converting Tunisian Instagram, TikTok, and Facebook online shops. Use genuine Tunisian vocabulary, rhythm, and expressions naturally matched to the chosen tone (never Egyptian, Gulf, Levantine, or clunky word-for-word translations from English/French). Keep hashtags tailored for Tunisian/Maghreb social commerce discovery.",
};

const TONE_INSTRUCTIONS: Record<ToneOption, string> = {
  "Direct & Salesy":
    "Tone: Direct & Salesy. Bold, punchy, conversion-first direct-response voice. Lead with unmistakable value-for-money, clear problem/solution contrast, urgency, and strong immediate order/DM calls to action.",
  "Luxury & Minimal":
    "Tone: Luxury & Minimal. Editorial, poised, refined, and sensory. Spotlight craftsmanship, silhouette, texture, and understated elegance with clean restraint — avoid emoji clutter, hypey exclamation spam, or cheap discount phrasing.",
  "Fun & Casual":
    "Tone: Fun & Casual. Warm, relatable, energetic creator-to-friend voice. Conversational pacing, playful hooks, and light tasteful emojis suited for organic TikTok and Instagram Reels.",
};

interface ValidatedPayload {
  imageBase64: string;
  mimeType: SupportedImageMimeType;
  price: string;
  productName?: string;
  language: LanguageOption;
  tone: ToneOption;
}

class RequestValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RequestValidationError";
  }
}

class MalformedModelOutputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MalformedModelOutputError";
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPlaceholderApiKey(key: string): boolean {
  const normalized = key.trim().toLowerCase();
  if (!normalized) return true;
  if (PLACEHOLDER_API_KEYS.has(normalized)) return true;
  if (
    normalized.startsWith("your_") ||
    normalized.startsWith("your-") ||
    normalized.startsWith("<") ||
    normalized.startsWith("[")
  ) {
    return true;
  }
  return false;
}

function isSupportedMimeType(value: unknown): value is SupportedImageMimeType {
  return (
    typeof value === "string" &&
    (SUPPORTED_IMAGE_TYPES as readonly string[]).includes(value)
  );
}

function isLanguageOption(value: unknown): value is LanguageOption {
  return (
    typeof value === "string" &&
    (LANGUAGES as readonly string[]).includes(value)
  );
}

function isToneOption(value: unknown): value is ToneOption {
  return (
    typeof value === "string" && (TONES as readonly string[]).includes(value)
  );
}

function validateRequestPayload(body: unknown): ValidatedPayload {
  if (!isPlainObject(body)) {
    throw new RequestValidationError(
      "Invalid request payload. Expected a JSON object."
    );
  }

  const raw = body as Partial<Record<keyof GenerateRequestPayload, unknown>>;

  if (typeof raw.imageBase64 !== "string") {
    throw new RequestValidationError("A product image (imageBase64) is required.");
  }

  if (raw.imageBase64.length > MAX_BASE64_LENGTH + 1024 * 1024) {
    throw new RequestValidationError(
      "Image payload exceeds the 15 MB limit. Please upload a smaller photo."
    );
  }

  const strippedBase64 = raw.imageBase64
    .trim()
    .replace(DATA_URL_PREFIX_REGEX, "")
    .replace(/\s+/g, "");

  if (!strippedBase64) {
    throw new RequestValidationError(
      "Uploaded image data is empty. Please select a valid product photo."
    );
  }

  if (strippedBase64.length > MAX_BASE64_LENGTH) {
    throw new RequestValidationError(
      "Image payload exceeds the 15 MB limit. Please upload a smaller photo."
    );
  }

  if (INVALID_BASE64_CHAR_REGEX.test(strippedBase64)) {
    throw new RequestValidationError(
      "Invalid base64 image encoding. Please re-upload the product photo."
    );
  }

  if (!isSupportedMimeType(raw.mimeType)) {
    throw new RequestValidationError(
      `Unsupported image mimeType. Allowed types: ${SUPPORTED_IMAGE_TYPES.join(", ")}.`
    );
  }

  if (typeof raw.price !== "string") {
    throw new RequestValidationError("Product price is required.");
  }
  const price = raw.price.trim();
  if (!price) {
    throw new RequestValidationError("Product price cannot be empty.");
  }
  if (price.length > MAX_PRICE_LENGTH) {
    throw new RequestValidationError(
      `Product price must be at most ${MAX_PRICE_LENGTH} characters.`
    );
  }

  let productName: string | undefined;
  if (raw.productName !== undefined && raw.productName !== null) {
    if (typeof raw.productName !== "string") {
      throw new RequestValidationError(
        "productName must be a string when provided."
      );
    }
    const trimmedName = raw.productName.trim();
    if (trimmedName.length > MAX_PRODUCT_NAME_LENGTH) {
      throw new RequestValidationError(
        `productName must be at most ${MAX_PRODUCT_NAME_LENGTH} characters.`
      );
    }
    if (trimmedName.length > 0) {
      productName = trimmedName;
    }
  }

  if (!isLanguageOption(raw.language)) {
    throw new RequestValidationError(
      `Invalid language. Supported options: ${LANGUAGES.join(", ")}.`
    );
  }

  if (!isToneOption(raw.tone)) {
    throw new RequestValidationError(
      `Invalid tone. Supported options: ${TONES.join(", ")}.`
    );
  }

  return {
    imageBase64: strippedBase64,
    mimeType: raw.mimeType,
    price,
    productName,
    language: raw.language,
    tone: raw.tone,
  };
}

function buildSystemInstruction(): string {
  return [
    "You are an elite direct-response e-commerce copywriter, creative strategist, and short-form UGC director.",
    "You turn raw smartphone product photos into ready-to-launch social commerce campaigns for Instagram, TikTok, and Facebook sellers.",
    "CORE RULES:",
    "1. Visual grounding first: Inspect the uploaded product photo carefully — identify the exact product type, silhouette, colors, materials, finishes, textures, details, and real-world use case. Anchor every claim, benefit, and visual cue to what is genuinely visible in the photo (plus the seller's optional name/note if provided). Never invent fake certifications, misleading specs, or invisible features.",
    "2. Native fluency only: Write every buyer-facing word natively in the requested language with zero awkward literal translations.",
    "3. Tone fidelity: Strictly follow the requested brand tone across title, bullets, captions, and script.",
    "4. Commercial readiness: Naturally integrate the seller's exact price string (preserving their currency/format) and write crisp, thumb-stopping copy built for mobile shoppers.",
    "5. Strict JSON compliance: Return only valid JSON matching the provided response schema.",
  ].join("\n");
}

function buildUserPrompt(payload: ValidatedPayload): string {
  const sellerContextLines = [
    `Price: ${payload.price}`,
    payload.productName
      ? `Seller Product Name / Note: ${payload.productName}`
      : "Seller Product Name / Note: Not provided — infer the exact product cleanly from the photo.",
    `Target Language: ${payload.language}`,
    `Target Brand Tone: ${payload.tone}`,
  ];

  return [
    "Carefully examine the attached product photo and generate a complete e-commerce social launch kit.",
    "",
    "SELLER INPUTS:",
    ...sellerContextLines,
    "",
    "LANGUAGE REQUIREMENT:",
    LANGUAGE_INSTRUCTIONS[payload.language],
    "",
    "TONE REQUIREMENT:",
    TONE_INSTRUCTIONS[payload.tone],
    "",
    "REQUIRED DELIVERABLES (return strictly in the JSON schema):",
    "1. product_title: One high-converting, clear product title reflecting what is shown in the photo.",
    "2. bullet_points: Exactly 5 scannable, benefit-driven bullet points focused on tangible visual details, materials/design, and everyday buyer payoff.",
    "3. ad_captions: Exactly 3 distinct social media ad captions for Instagram, TikTok, and Facebook in this exact order:",
    '   - Item 1 (angle: "Pain-Point"): Call out a real buyer frustration solved by this product, showcase the visual payoff, and close with a strong CTA and price.',
    '   - Item 2 (angle: "Urgency/Offer"): Spotlight the strong value at the exact price, create authentic buying urgency, and drive immediate DM/order action.',
    '   - Item 3 (angle: "Short & Punchy"): Ultra-concise, scroll-stopping micro-caption built for Reels, TikTok, or high-velocity product drops with the price and crisp CTA.',
    '   Keep each object\'s "angle" field as the exact label ("Pain-Point", "Urgency/Offer", "Short & Punchy") and write each "copy" field 100% natively in the target language.',
    "4. ugc_script: A 15-30 second vertical video script for TikTok, Instagram Reels, and YouTube Shorts:",
    "   - hook: 0-3s spoken scroll-stopping opening line.",
    "   - body: Spoken problem + live product demo beats referencing actual visible details from the photo.",
    "   - cta: Spoken closing call-to-action integrating the exact price and prompting an immediate DM, comment, or link order.",
    "   - visual_directions: Concise shot-by-shot camera framing, hand gestures, demo shots, and on-screen text cues.",
    "5. hashtags: Exactly 8 targeted hashtags (each prefixed with #, no internal spaces) blending niche buyer intent and social discovery for Instagram, TikTok, and Facebook.",
  ].join("\n");
}

function stripJsonCodeFences(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fencedMatch ? fencedMatch[1].trim() : trimmed;
}

function readTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function parseAndNormalizeLaunchKit(rawText: string): LaunchKit {
  const cleanedJson = stripJsonCodeFences(rawText);
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleanedJson);
  } catch (err) {
    throw new MalformedModelOutputError(
      `Model returned invalid JSON: ${err instanceof Error ? err.message : "JSON parse error"}`
    );
  }

  if (!isPlainObject(parsed)) {
    throw new MalformedModelOutputError(
      "Model returned a non-object JSON payload."
    );
  }

  const productTitle = readTrimmedString(parsed.product_title);
  if (!productTitle) {
    throw new MalformedModelOutputError("Missing product_title in model output.");
  }

  const bulletPoints = Array.isArray(parsed.bullet_points)
    ? parsed.bullet_points
        .map((item) => readTrimmedString(item))
        .filter((item) => item.length > 0)
    : [];

  if (bulletPoints.length === 0) {
    throw new MalformedModelOutputError("Missing bullet_points in model output.");
  }

  const adCaptions: AdCaption[] = Array.isArray(parsed.ad_captions)
    ? parsed.ad_captions
        .map((entry, idx): AdCaption | null => {
          if (!isPlainObject(entry)) return null;
          const copy = readTrimmedString(entry.copy);
          if (!copy) return null;
          const angle =
            readTrimmedString(entry.angle) ||
            DEFAULT_AD_ANGLES[idx] ||
            `Angle ${idx + 1}`;
          return { angle, copy };
        })
        .filter((item): item is AdCaption => item !== null)
    : [];

  if (adCaptions.length === 0) {
    throw new MalformedModelOutputError("Missing ad_captions in model output.");
  }

  if (!isPlainObject(parsed.ugc_script)) {
    throw new MalformedModelOutputError("Missing ugc_script in model output.");
  }

  const ugcScript: UgcScript = {
    hook: readTrimmedString(parsed.ugc_script.hook),
    body: readTrimmedString(parsed.ugc_script.body),
    cta: readTrimmedString(parsed.ugc_script.cta),
    visual_directions: readTrimmedString(parsed.ugc_script.visual_directions),
  };

  if (
    !ugcScript.hook ||
    !ugcScript.body ||
    !ugcScript.cta ||
    !ugcScript.visual_directions
  ) {
    throw new MalformedModelOutputError(
      "Incomplete ugc_script fields in model output."
    );
  }

  const seenTags = new Set<string>();
  const hashtags: string[] = [];
  if (Array.isArray(parsed.hashtags)) {
    for (const rawTag of parsed.hashtags) {
      if (typeof rawTag !== "string") continue;
      const normalized = normalizeHashtag(rawTag.trim().replace(/^#+/, ""));
      if (!normalized || normalized === "#") continue;
      const dedupeKey = normalized.toLowerCase();
      if (!seenTags.has(dedupeKey)) {
        seenTags.add(dedupeKey);
        hashtags.push(normalized);
      }
    }
  }

  if (hashtags.length === 0) {
    throw new MalformedModelOutputError("Missing hashtags in model output.");
  }

  return {
    product_title: productTitle,
    bullet_points: bulletPoints,
    ad_captions: adCaptions,
    ugc_script: ugcScript,
    hashtags,
  };
}

function sanitizeErrorDetails(message: string): string {
  return message
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_KEY]")
    .replace(/([?&]key=)[^&\s]+/gi, "$1[REDACTED]")
    .slice(0, 400);
}

function extractHttpStatus(error: unknown): number | undefined {
  if (error instanceof ApiError && typeof error.status === "number") {
    return error.status;
  }
  if (isPlainObject(error)) {
    if (typeof error.status === "number") return error.status;
    if (typeof error.statusCode === "number") return error.statusCode;
  }
  return undefined;
}

function buildErrorResponse(error: unknown): NextResponse<GenerateErrorResponse> {
  if (error instanceof RequestValidationError) {
    return NextResponse.json<GenerateErrorResponse>(
      { error: error.message },
      { status: 400 }
    );
  }

  if (error instanceof MalformedModelOutputError) {
    return NextResponse.json<GenerateErrorResponse>(
      {
        error:
          "Gemini returned an unexpected launch kit format. Please try generating again.",
        details: sanitizeErrorDetails(error.message),
      },
      { status: 502 }
    );
  }

  const rawMessage =
    error instanceof Error ? error.message : "Unknown upstream error";
  const lower = rawMessage.toLowerCase();
  const status = extractHttpStatus(error);
  const details = sanitizeErrorDetails(rawMessage);

  if (
    status === 401 ||
    status === 403 ||
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("invalid api key") ||
    lower.includes("permission_denied")
  ) {
    return NextResponse.json<GenerateErrorResponse>(
      {
        error:
          "Invalid or unauthorized Gemini API key. Check GEMINI_API_KEY in .env.local and try again.",
        details,
      },
      { status: 401 }
    );
  }

  if (
    status === 429 ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("too many requests")
  ) {
    return NextResponse.json<GenerateErrorResponse>(
      {
        error:
          "Gemini API rate limit or quota exceeded. Please wait a moment and try again.",
        details,
      },
      { status: 429 }
    );
  }

  if (
    status === 400 ||
    lower.includes("invalid_argument") ||
    lower.includes("unable to process input image")
  ) {
    return NextResponse.json<GenerateErrorResponse>(
      {
        error:
          "Gemini could not read the uploaded image. Please try a clearer JPG, PNG, or WebP photo.",
        details,
      },
      { status: 400 }
    );
  }

  if (status === 404 || lower.includes("not found")) {
    return NextResponse.json<GenerateErrorResponse>(
      {
        error: `Model "${GEMINI_MODEL}" is unavailable for this API key.`,
        details,
      },
      { status: 502 }
    );
  }

  if (
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    lower.includes("unavailable") ||
    lower.includes("overloaded") ||
    lower.includes("fetch failed") ||
    lower.includes("enotfound") ||
    lower.includes("econnrefused") ||
    lower.includes("etimedout") ||
    lower.includes("network")
  ) {
    return NextResponse.json<GenerateErrorResponse>(
      {
        error:
          "Could not reach the Gemini API right now. Please check your connection and try again shortly.",
        details,
      },
      { status: 503 }
    );
  }

  return NextResponse.json<GenerateErrorResponse>(
    {
      error: "Failed to generate your launch kit. Please try again.",
      details,
    },
    { status: 500 }
  );
}

export async function POST(request: Request) {
  const apiKey =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    "";
  if (isPlaceholderApiKey(apiKey)) {
    return NextResponse.json<GenerateErrorResponse>(
      { error: MISSING_API_KEY_ERROR },
      { status: 500 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<GenerateErrorResponse>(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  let validated: ValidatedPayload;
  try {
    validated = validateRequestPayload(body);
  } catch (error) {
    return buildErrorResponse(error);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          inlineData: {
            mimeType: validated.mimeType,
            data: validated.imageBase64,
          },
        },
        {
          text: buildUserPrompt(validated),
        },
      ],
      config: {
        systemInstruction: buildSystemInstruction(),
        responseMimeType: "application/json",
        responseSchema: LAUNCH_KIT_RESPONSE_SCHEMA,
        temperature: 0.75,
      },
    });

    const blockReason = response.promptFeedback?.blockReason;
    const finishReason = response.candidates?.[0]?.finishReason;
    if (blockReason || finishReason === "SAFETY") {
      return NextResponse.json<GenerateErrorResponse>(
        {
          error:
            "This product photo could not be processed due to Gemini safety filters. Try a different product photo.",
          details: `Blocked by safety filter: ${blockReason ?? finishReason}`,
        },
        { status: 422 }
      );
    }

    const responseText = response.text;
    if (!responseText || !responseText.trim()) {
      throw new MalformedModelOutputError(
        `Gemini returned an empty response body${finishReason ? ` (finishReason: ${finishReason})` : ""}.`
      );
    }

    const kit = parseAndNormalizeLaunchKit(responseText);

    const successPayload: GenerateSuccessResponse = {
      kit,
      meta: {
        language: validated.language,
        tone: validated.tone,
        price: validated.price,
        productName: validated.productName,
        generatedAt: new Date().toISOString(),
      },
    };

    return NextResponse.json<GenerateSuccessResponse>(successPayload, {
      status: 200,
    });
  } catch (error) {
    return buildErrorResponse(error);
  }
}
