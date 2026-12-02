import { useEffect, useRef, useState } from "react";
import { prepareSquareImage, validateImageFile } from "@/lib/image";

interface PhotoUploadModalProps {
  open: boolean;
  kind?: "photo" | "logo";
  title?: string;
  subtitle?: string;
  initialUrl?: string | null;
  onClose: () => void;
  onSave: (file: File) => Promise<void> | void;
  onRemove?: () => Promise<void> | void;
}

/**
 * Modal de recorte cuadrado (512×512) para foto de perfil y logo.
 * Valida formato/magic bytes y procesa la imagen en el cliente antes de subirla.
 */
export function PhotoUploadModal({
  open,
  kind = "photo",
  title,
  subtitle,
  initialUrl,
  onClose,
  onSave,
  onRemove,
}: PhotoUploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setFile(null);
    setPreview(null);
    setError(null);
    setBusy(false);
    setDragging(false);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!open) return null;

  const choose = async (candidate?: File | null) => {
    if (!candidate) return;
    setError(null);
    const problem = await validateImageFile(candidate);
    if (problem) {
      setError(problem);
      return;
    }
    try {
      const prepared = await prepareSquareImage(candidate);
      setFile(prepared);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo procesar la imagen.");
    }
  };

  const save = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      await onSave(file);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar la imagen.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!onRemove) return;
    setBusy(true);
    setError(null);
    try {
      await onRemove();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo eliminar la imagen.");
    } finally {
      setBusy(false);
    }
  };

  const shape = kind === "photo" ? "rounded-full" : "rounded-2xl";
  const shown = preview ?? initialUrl ?? null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="photo-modal-title"
        className="w-full max-w-[440px] rounded-t-3xl border border-border bg-surface p-5 shadow-2xl sm:rounded-[20px] sm:p-6"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="photo-modal-title" className="font-display text-lg font-bold text-text">
              {title ?? (kind === "photo" ? "Foto de perfil" : "Logo de la empresa")}
            </h2>
            <p className="mt-1 text-xs text-muted">
              {subtitle ?? "Se recortará al centro en formato cuadrado."}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface-alt"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col items-center gap-4">
          <div className={`h-36 w-36 overflow-hidden border border-border bg-surface-alt ${shape}`}>
            {shown ? (
              <img src={shown} alt="Vista previa" className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full w-full place-items-center text-3xl text-muted">
                {kind === "photo" ? "👤" : "🏢"}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragEnter={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void choose(e.dataTransfer.files?.[0]);
            }}
            className={`flex w-full flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition-colors ${
              dragging
                ? "border-accent bg-primary-light/60"
                : "border-border hover:border-accent hover:bg-surface-alt"
            }`}
          >
            <span className="text-sm font-semibold text-primary">
              {shown ? "Cambiar imagen" : "Elegir imagen"}
            </span>
            <span className="mt-1 text-[11px] text-muted">PNG, JPG o WebP · máx. 2 MB</span>
          </button>

          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={(e) => {
              void choose(e.target.files?.[0]);
              e.target.value = "";
            }}
          />

          {error && (
            <p className="w-full rounded-xl bg-danger-light px-3 py-2 text-xs text-danger">{error}</p>
          )}
        </div>

        <div className="mt-5 flex gap-3">
          {initialUrl && onRemove && (
            <button
              type="button"
              onClick={() => void remove()}
              disabled={busy}
              className="app-btn-secondary text-danger"
            >
              Quitar
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="app-btn-secondary flex-1"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void save()}
            disabled={!file || busy}
            className="app-btn-primary flex-1"
          >
            {busy ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  );
}
