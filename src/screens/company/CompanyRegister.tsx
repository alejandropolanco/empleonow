import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthLayout, AuthTextField } from "@/components/AuthLayout";
import { Turnstile } from "@/components/Turnstile";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";


export default function CompanyRegister() {
  const navigate = useNavigate();
  const { registerCompany } = useAuth();
  const [nombreEmpresa, setNombreEmpresa] = useState("");
  const [nit, setNit] = useState("");
  const [correo, setCorreo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [sector, setSector] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [documents, setDocuments] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pendingMsg, setPendingMsg] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const allowedExt = [".pdf", ".doc", ".docx", ".png", ".jpg", ".jpeg", ".webp"];
  const onPickDocs = (files: FileList | null) => {
    if (!files) return;
    const next: File[] = [];
    for (const f of Array.from(files)) {
      const lower = f.name.toLowerCase();
      const ok = allowedExt.some((ext) => lower.endsWith(ext));
      if (!ok) { setError("Solo se permiten PDF, Word o imágenes (JPG/PNG/WebP)."); continue; }
      if (f.size > 5 * 1024 * 1024) { setError(`"${f.name}" supera 5 MB.`); continue; }
      next.push(f);
    }
    setDocuments((prev) => {
      const merged = [...prev];
      for (const n of next) {
        if (!merged.some((m) => m.name === n.name && m.size === n.size)) merged.push(n);
      }
      return merged.slice(0, 5);
    });
    if (fileRef.current) fileRef.current.value = "";
  };

  const submit = async () => {
    setError(null);
    if (!nombreEmpresa.trim() || !nit.trim() || !correo.trim() || contrasena.length < 8) {
      setError("Completa los campos obligatorios. La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (documents.length === 0) {
      setError("Debes adjuntar al menos un documento legal de la empresa (cámara de comercio, RUT, etc.).");
      return;
    }
    setLoading(true);
    try {
      const res = await registerCompany({
        nombreEmpresa: nombreEmpresa.trim(),
        nit: nit.trim(),
        correo: correo.trim(),
        contrasena,
        telefono: telefono.trim() || undefined,
        sector: sector.trim() || undefined,
        turnstileToken: turnstileToken || undefined,
        documents,
      });
      setPendingMsg(res.message || "Tu empresa quedó registrada y está pendiente de aprobación por un administrador.");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo registrar la empresa");
      setTurnstileReset((n) => n + 1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Registra tu empresa"
      subtitle="Crea la cuenta para publicar vacantes y gestionar postulantes."
      eyebrow="Panel empresas"
      heroTitle="Publica tus vacantes y encuentra talento."
      heroText="Miles de candidatos revisan nuevas vacantes cada día. Un perfil completo genera más postulaciones."
      steps={[
        { label: "Perfil de la empresa", active: true },
        { label: "Documentos legales" },
        { label: "Revisión y aprobación" },
      ]}
      backAction={
        <button
          type="button"
          onClick={() => navigate("/register")}
          className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
        >
          ← Soy candidato
        </button>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <AuthTextField
          label="Nombre de la empresa"
          icon="building"
          autoComplete="organization"
          placeholder="TechSoluciones SAS"
          value={nombreEmpresa}
          onChange={setNombreEmpresa}
        />
        <AuthTextField
          label="NIT"
          icon="building"
          placeholder="900.123.456-7"
          value={nit}
          onChange={setNit}
        />
        <AuthTextField
          label="Correo corporativo"
          icon="mail"
          type="email"
          autoComplete="email"
          placeholder="rrhh@empresa.com"
          value={correo}
          onChange={setCorreo}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <AuthTextField
            label="Teléfono"
            icon="phone"
            optional
            placeholder="601 123 4567"
            value={telefono}
            onChange={setTelefono}
          />
          <AuthTextField
            label="Sector"
            icon="location"
            optional
            placeholder="Tecnología"
            value={sector}
            onChange={setSector}
          />
        </div>
        <AuthTextField
          label="Contraseña"
          icon="lock"
          type="password"
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          value={contrasena}
          onChange={setContrasena}
        />

        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-text">
            Documentos legales <span className="text-danger">*</span>
          </label>
          <p className="mb-2 text-[11px] text-muted">
            Sube cámara de comercio, RUT u otro documento legal (PDF, Word o imagen, máx. 5 MB c/u, hasta 5 archivos).
          </p>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/*"
            className="hidden"
            onChange={(e) => onPickDocs(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-[10px] border border-dashed border-border bg-bg px-4 py-3 text-sm text-muted transition hover:border-primary hover:text-primary"
          >
            <span aria-hidden="true">📎</span> Adjuntar documentos
          </button>
          {documents.length > 0 && (
            <ul className="mt-2 space-y-1.5">
              {documents.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs text-text">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 text-primary" aria-hidden="true">📄</span>
                    <span className="truncate">{f.name}</span>
                    <span className="shrink-0 text-muted">({Math.max(1, Math.round(f.size / 1024))} KB)</span>
                  </span>
                  <button type="button" onClick={() => setDocuments((prev) => prev.filter((_, idx) => idx !== i))} className="text-muted hover:text-danger" aria-label={`Quitar ${f.name}`}>
                    <span aria-hidden="true">×</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <Turnstile onToken={setTurnstileToken} resetSignal={turnstileReset} />

        <button
          type="submit"
          disabled={loading || Boolean(pendingMsg)}
          className="h-12 w-full rounded-[10px] bg-primary text-sm font-bold text-white transition hover:bg-primary-dark disabled:opacity-55"
        >
          {loading ? "Enviando registro..." : pendingMsg ? "Registro enviado" : "Crear cuenta de empresa"}
        </button>

        {error && (
          <p className="rounded-[10px] border border-danger/40 bg-danger-light px-3 py-2.5 text-xs text-danger">
            {error}
          </p>
        )}
        {pendingMsg && (
          <div className="rounded-[10px] border border-success/30 bg-success-light px-4 py-4 text-sm text-success">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 shrink-0" aria-hidden="true">✓</span>
              <div>
                <p className="font-semibold">Registro recibido</p>
                <p className="mt-1 text-xs leading-relaxed text-text/80">{pendingMsg}</p>
                <button type="button" onClick={() => navigate('/login')} className="mt-3 text-xs font-semibold text-primary hover:underline">Ir a iniciar sesión</button>
              </div>
            </div>
          </div>
        )}

        <p className="text-center text-xs text-muted">
          ¿Ya tienes cuenta?{" "}
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="font-semibold text-primary hover:underline"
          >
            Inicia sesión
          </button>
        </p>
      </form>
    </AuthLayout>
  );
}
