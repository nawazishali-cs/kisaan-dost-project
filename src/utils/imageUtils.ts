export interface PreparedImage {
  base64: string;
  mimeType: "image/jpeg";
  dataUrl: string;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image"));
    img.src = src;
  });
}

function compressImageElement(img: HTMLImageElement, maxEdge = 1200, quality = 0.84): PreparedImage {
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  const scale = Math.min(1, maxEdge / Math.max(width, height, 1));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context unavailable");
  }
  ctx.drawImage(img, 0, 0, targetW, targetH);
  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  const base64 = dataUrl.split(",")[1] ?? "";
  return {
    base64,
    mimeType: "image/jpeg",
    dataUrl,
  };
}

export async function prepareImageFile(
  file: File,
  maxEdge = 1200,
  quality = 0.84
): Promise<PreparedImage> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    return compressImageElement(img, maxEdge, quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function prepareImageFromUrl(url: string): Promise<PreparedImage> {
  const img = await loadImageElement(url);
  return compressImageElement(img);
}

export async function createThumbnailDataUrl(
  dataUrl: string,
  maxEdge = 360,
  quality = 0.65
): Promise<string> {
  try {
    const img = await loadImageElement(dataUrl);
    return compressImageElement(img, maxEdge, quality).dataUrl;
  } catch {
    return dataUrl;
  }
}

export function prepareImageFromVideo(video: HTMLVideoElement): PreparedImage {
  if (!video.videoWidth || !video.videoHeight || video.readyState < 2) {
    throw new Error("Camera stream is not ready yet");
  }
  const width = video.videoWidth;
  const height = video.videoHeight;
  const scale = Math.min(1, 1200 / Math.max(width, height, 1));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context unavailable");
  }
  ctx.drawImage(video, 0, 0, targetW, targetH);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
  const base64 = dataUrl.split(",")[1] ?? "";
  return {
    base64,
    mimeType: "image/jpeg",
    dataUrl,
  };
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const base64 = result.split(",")[1] ?? "";
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Could not read audio data"));
    reader.readAsDataURL(blob);
  });
}
