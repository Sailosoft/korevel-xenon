// btFunctions.image.ts — client-side image intake helpers.
//
// Images are read as data URLs, resized so the longest edge is at most
// BT_LIMITS.maxImageEdgePx, and re-encoded as JPEG/PNG to keep the payload under
// the serverless request budget. Every function is a no-op safe guard in SSR.

import { BT_LIMITS } from "./btFunctions";

/** Read a File/Blob into a data URL. */
export function btFileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

/** True when a MIME type is an image we can pass to the vision model. */
export function btIsSupportedImageType(type: string): boolean {
  return /^image\/(png|jpe?g|webp|gif)$/i.test(type);
}

/**
 * Resize a data URL so its longest edge is at most `maxEdge` pixels and the
 * result stays under `maxBytes` when possible. Returns the original data URL if
 * the browser cannot decode it.
 */
export async function btResizeImageDataUrl(
  dataUrl: string,
  maxEdge = BT_LIMITS.maxImageEdgePx,
  maxBytes = BT_LIMITS.maxImageDataUrlBytes,
): Promise<string> {
  if (typeof document === "undefined") return dataUrl;

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error("Could not decode image."));
    element.src = dataUrl;
  }).catch(() => null);

  if (!image) return dataUrl;

  const longest = Math.max(image.width, image.height);
  const scale = longest > maxEdge ? maxEdge / longest : 1;
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return dataUrl;
  context.drawImage(image, 0, 0, width, height);

  let quality = 0.92;
  let result = canvas.toDataURL("image/jpeg", quality);
  while (btDataUrlBytes(result) > maxBytes && quality > 0.4) {
    quality -= 0.12;
    result = canvas.toDataURL("image/jpeg", quality);
  }
  return result;
}

/** Read + validate + resize a user-selected image file. */
export async function btPrepareImageFile(file: File): Promise<string> {
  if (!btIsSupportedImageType(file.type)) {
    throw new Error(
      `Unsupported image type "${file.type || "unknown"}". Use PNG, JPEG, WebP, or GIF.`,
    );
  }
  const dataUrl = await btFileToDataUrl(file);
  return btResizeImageDataUrl(dataUrl);
}

/** Approximate byte size of a base64 data URL payload. */
export function btDataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(",");
  if (comma < 0) return dataUrl.length;
  const base64 = dataUrl.slice(comma + 1);
  return Math.floor((base64.length * 3) / 4);
}
