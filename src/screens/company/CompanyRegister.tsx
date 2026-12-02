import { useState } from "react";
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
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const submit = async () => {
    setError(null);
    if (!nombreEmpresa.trim() || !nit.trim() || !correo.trim() || contrasena.length < 8) {
      setError("Completa los campos obligatorios. La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    setLoading(true);
    try {
      await registerCompany({
        nombreEmpresa: nombreEmpresa.trim(),
        nit: nit.trim(),
        correo: correo.trim(),
        contrasena,
        telefono: telefono.trim() || undefined,
        sector: sector.trim() || undefined,
        turnstileToken: turnstileToken || undefined,
      });
      // <PublicOnly /> redirige a /company/desktop.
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

        <Turnstile onToken={setTurnstileToken} resetSignal={turnstileReset} />

        <button
          type="submit"
          disabled={loading}
          className="h-12 w-full rounded-[10px] bg-primary text-sm font-bold text-white transition hover:bg-primary-dark disabled:opacity-55"
        >
          {loading ? "Creando cuenta..." : "Crear cuenta de empresa"}
        </button>

        {error && (
          <p className="rounded-[10px] border border-danger/40 bg-danger-light px-3 py-2.5 text-xs text-danger">
            {error}
          </p>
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
