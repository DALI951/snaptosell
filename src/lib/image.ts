import {
  SUPPORTED_IMAGE_TYPES,
  type SupportedImageMimeType,
} from "./types";

const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024; // 15 MB raw phone photo limit
const MAX_DIMENSION_PX = 1600;
const RESIZE_THRESHOLD_BYTES = 1.5 * 1024 * 1024; // Resize if > 1.5 MB or > 1600px

export interface PreparedImage {
  base64: string;
  mimeType: SupportedImageMimeType;
  previewUrl: string;
  fileName: string;
  originalSizeBytes: number;
}

export function isSupportedImageType(
  mimeType: string
): mimeType is SupportedImageMimeType {
  return (SUPPORTED_IMAGE_TYPES as readonly string[]).includes(mimeType);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read image file."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read the selected file."));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Invalid or corrupted image file."));
    img.src = src;
  });
}

export async function prepareProductImage(file: File): Promise<PreparedImage> {
  if (!isSupportedImageType(file.type)) {
    throw new Error(
      "Unsupported file format. Please upload a JPG, PNG, or WebP image."
    );
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error(
      "Image is too large (max 15 MB). Please choose a smaller photo."
    );
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  const needsResize =
    img.width > MAX_DIMENSION_PX ||
    img.height > MAX_DIMENSION_PX ||
    file.size > RESIZE_THRESHOLD_BYTES;

  if (!needsResize) {
    const base64 = rawDataUrl.split(",")[1] ?? "";
    return {
      base64,
      mimeType: file.type,
      previewUrl: rawDataUrl,
      fileName: file.name,
      originalSizeBytes: file.size,
    };
  }

  const scale = Math.min(
    1,
    MAX_DIMENSION_PX / Math.max(img.width, img.height)
  );
  const targetWidth = Math.max(1, Math.round(img.width * scale));
  const targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    const base64 = rawDataUrl.split(",")[1] ?? "";
    return {
      base64,
      mimeType: file.type,
      previewUrl: rawDataUrl,
      fileName: file.name,
      originalSizeBytes: file.size,
    };
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
  const outputMime: SupportedImageMimeType =
    file.type === "image/png" ? "image/png" : "image/jpeg";
  const quality = outputMime === "image/jpeg" ? 0.86 : undefined;
  const compressedDataUrl = canvas.toDataURL(outputMime, quality);
  const base64 = compressedDataUrl.split(",")[1] ?? "";

  return {
    base64,
    mimeType: outputMime,
    previewUrl: compressedDataUrl,
    fileName: file.name,
    originalSizeBytes: file.size,
  };
}
