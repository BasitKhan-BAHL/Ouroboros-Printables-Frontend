// Shrinks images in the browser before they are saved.
//
// Category and product images are stored as base64 inside the database, and
// every category or product list sends all of them. A 3 MB PNG makes every
// visit 3 MB heavier. The site shows these images in cards a few hundred
// pixels wide, so 1200px WebP (JPEG where the browser can't encode WebP,
// e.g. older Safari) looks the same at a few percent of the size.

export const IMAGE_MAX_SIDE = 1200;
export const IMAGE_TARGET_BYTES = 300 * 1024;
// Must match MAX_IMAGE_BYTES in ouroboros-printables-backend/src/utils/files.js.
export const MAX_IMAGE_BYTES = 500 * 1024;

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error("Couldn't read the file."));
    reader.readAsDataURL(file);
  });
}

/** Decoded size in bytes of a base64 data URL, without decoding it. */
export function dataUrlBytes(dataUrl) {
  const b64 = String(dataUrl || "").split(",")[1] || "";
  const padding = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
}

export function formatBytes(bytes) {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("This file isn't an image the browser can open."));
    img.src = src;
  });
}

let webpSupported;
function canEncodeWebp() {
  if (webpSupported === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    webpSupported = canvas.toDataURL("image/webp").startsWith("data:image/webp");
  }
  return webpSupported;
}

/**
 * Returns a smaller data URL for an image File or data URL: at most
 * IMAGE_MAX_SIDE px on its longest side and, where possible, under
 * IMAGE_TARGET_BYTES. Leaves alone anything already under IMAGE_TARGET_BYTES
 * (so saving again doesn't re-compress it), anything that isn't an inline
 * image (a URL such as /db-images/1.jpeg), and SVGs and GIFs.
 */
export async function compressImage(source, { maxSide = IMAGE_MAX_SIDE, targetBytes = IMAGE_TARGET_BYTES } = {}) {
  const src = typeof source === "string" ? source : await readFileAsDataUrl(source);
  if (!src.startsWith("data:image/")) return src;
  if (/^data:image\/(svg|gif)/i.test(src)) return src;
  if (dataUrlBytes(src) <= targetBytes) return src;

  const img = await loadImage(src);
  const longest = Math.max(img.naturalWidth, img.naturalHeight);

  const type = canEncodeWebp() ? "image/webp" : "image/jpeg";
  let scale = Math.min(1, maxSide / longest);
  let best = src;

  for (let attempt = 0; attempt < 4; attempt++) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (type === "image/jpeg") {
      // JPEG has no transparency; without this, transparent areas turn black.
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.82, 0.72, 0.62]) {
      const out = canvas.toDataURL(type, quality);
      if (dataUrlBytes(out) < dataUrlBytes(best)) best = out;
      if (dataUrlBytes(out) <= targetBytes) return out;
    }
    scale *= 0.75;
  }
  return best;
}
