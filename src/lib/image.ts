const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp"])
const MAX_BYTES = 2 * 1024 * 1024
const MAX_OUTPUT = 512

export type ImageKind = "png" | "jpeg" | "webp";

function detectMagic(bytes: Uint8Array): ImageKind | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  const riff = String.fromCharCode(bytes[0]!, bytes[1]!, bytes[2]!, bytes[3]!);
  const webp = String.fromCharCode(bytes[8]!, bytes[9]!, bytes[10]!, bytes[11]!);
  if (riff === "RIFF" && webp === "WEBP") return "webp";
  return null;
}

/** Valida MIME, tamaño y magic bytes. Devuelve el mensaje de error o null. */
export async function validateImageFile(file: File): Promise<string | null> {
  if (!ALLOWED.has(file.type)) return "Formato no válido. Usa PNG, JPG o WebP.";
  if (file.size > MAX_BYTES) return "La imagen supera los 2 MB.";
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!detectMagic(head)) return "El archivo no parece una imagen válida.";
  return null;
}

/**
 * Recorta la imagen al centro en un cuadrado de 512×512 y la recomprime.
 * PNG/WebP conservan transparencia (logos); JPEG se queda en JPEG.
 */
export async function prepareSquareImage(file: File, size = MAX_OUTPUT): Promise<File> {
  const kind = detectMagic(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  if (!kind) throw new Error("El archivo no parece una imagen válida.");

  const bitmap = await createImageBitmap(file);
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    const sx = Math.floor((bitmap.width - side) / 2);
    const sy = Math.floor((bitmap.height - side) / 2);

    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Tu navegador no pudo procesar la imagen.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);

    const mime = kind === "jpeg" ? "image/jpeg" : "image/png";
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, mime, 0.92),
    );
    if (!blob) throw new Error("No se pudo procesar la imagen.");
    if (blob.size > MAX_BYTES) throw new Error("La imagen procesada supera los 2 MB.");

    const ext = kind === "jpeg" ? "jpg" : kind === "png" ? "png" : "webp";
    return new File([blob], `imagen-${Date.now()}.${ext}`, { type: mime, lastModified: Date.now() });
  } finally {
    bitmap.close();
  }
}
