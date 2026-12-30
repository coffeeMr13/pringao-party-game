"use client";

/**
 * Center-crops and compresses a user selfie to a lightweight 180x180 JPEG data URL
 * (~6-12 KB) so it syncs instantaneously over Firebase Realtime Database without
 * requiring a separate Storage bucket.
 */
const MAX_SELFIE_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export function processSelfieFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type || !file.type.startsWith("image/") || file.type === "image/svg+xml") {
      reject(new Error("Solo se permiten fotos JPG, PNG o WebP."));
      return;
    }
    if (file.size > MAX_SELFIE_FILE_BYTES) {
      reject(new Error("La imagen es demasiado grande (máximo 10 MB)."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Formato de imagen no soportado."));
      img.onload = () => {
        const size = 180;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas no disponible."));
          return;
        }

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        // Slightly bias vertical crop upward to frame faces naturally
        const sy = Math.max(0, (img.height - minSide) * 0.35);

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.74);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
