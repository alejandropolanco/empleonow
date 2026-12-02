import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Logo from "@/components/Logo";
import Avatar from "@/components/Avatar";
import { PhotoUploadModal } from "@/components/PhotoUploadModal";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { markOnboardingHandled } from "@/lib/onboarding";
import { ExperienceModal, SkillModal, type Experience, type Skill } from "./profileForms";

type SkillEntry = Skill & { kind: "technical" | "soft" };

/* ─── Completar perfil (onboarding tras registro) ──────────── */
export default function CompleteProfile() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [cvName, setCvName] = useState<string | null>(null);
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [photo, setPhoto] = useState<string | null>(user?.foto ?? null);
  const [photoModal, setPhotoModal] = useState(false);

  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [skills, setSkills] = useState<SkillEntry[]>([]);

  const [expModal, setExpModal] = useState(false);
  const [skillModal, setSkillModal] = useState<"technical" | "soft" | null>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .profile()
      .then(({ profile }) => {
        setPhone(profile.telefono);
        setAddress(profile.ubicacion);
        setPhoto(profile.foto);
        setCvName(profile.cvFileName);
        setExperiences(profile.experiences);
        setSkills([
          ...profile.technicalSkills.map((s) => ({ ...s, kind: "technical" as const })),
          ...profile.softSkills.map((s) => ({ ...s, kind: "soft" as const })),
        ]);
      })
      .catch(() => {
        /* perfil aún no creado: se empieza desde cero */
      });
  }, []);

  const fullName = user ? `${user.nombres} ${user.apellidos}` : "Sandra Adams";

  const finish = async () => {
    setError(null);
    setSaving(true);
    try {
      if (cvFile) await api.uploadCv(cvFile);
      await api.completeProfile({
        telefono: phone.trim() || undefined,
        ubicacion: address.trim() || undefined,
        experiences: experiences.map((e) => ({ role: e.role, company: e.company, period: e.period })),
        technicalSkills: skills
          .filter((s) => s.kind === "technical")
          .map(({ name, level }) => ({ name, level })),
        softSkills: skills.filter((s) => s.kind === "soft").map(({ name, level }) => ({ name, level })),
      });
      markOnboardingHandled();
      navigate("/candidate/desktop");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo guardar el perfil");
    } finally {
      setSaving(false);
    }
  };

  const savePhoto = async (file: File) => {
    const { foto } = await api.uploadPhoto(file);
    setPhoto(foto);
    await refreshUser();
  };

  const removePhoto = async () => {
    await api.deletePhoto();
    setPhoto(null);
    await refreshUser();
  };

  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-[0.85fr_1.15fr]">
      {/* Panel de marca */}
      <aside className="auth-hero hidden flex-col p-10 lg:flex xl:p-12">
        <span className="auth-orb left-[-90px] top-[-60px] h-64 w-64" aria-hidden="true" />
        <div className="relative z-10">
          <Logo size="lg" />
        </div>
        <div className="relative z-10 flex max-w-[420px] flex-1 flex-col justify-center py-12">
          <h1 className="font-display text-[40px] font-bold leading-[1.08] tracking-[-0.025em] text-text">
            Completa tu perfil y destaca ante las empresas.
          </h1>
          <ul className="mt-7 flex flex-col gap-3.5">
            {[
              "Agrega tu experiencia laboral y CV",
              "Muestra tus habilidades técnicas y blandas",
              "Facilita que los reclutadores te contacten",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3 text-sm text-text">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-primary/50 text-[11px] font-bold text-primary">
                  ✓
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative z-10 text-xs text-muted">© 2026 EmpleoNow · Todos los derechos reservados</p>
        <i className="auth-hero-wave w1" aria-hidden="true" />
        <i className="auth-hero-wave w2" aria-hidden="true" />
        <i className="auth-hero-wave w3" aria-hidden="true" />
        <i className="auth-hero-dots" aria-hidden="true" />
      </aside>

      {/* Formulario */}
      <section className="flex flex-col items-center px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <div className="w-full max-w-[680px]">
          <div className="mb-5 flex items-center justify-between lg:hidden">
            <Logo size="md" />
            <button
              onClick={() => {
                markOnboardingHandled();
                navigate("/candidate/desktop");
              }}
              className="text-xs font-medium text-muted hover:text-primary"
            >
              Omitir →
            </button>
          </div>

          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="font-display text-2xl font-bold text-text">Completar perfil</h1>
              <p className="mt-1 text-sm text-muted">
                Completa tu información para que las empresas te encuentren más fácil.
              </p>
            </div>
            <button
              onClick={() => navigate("/register")}
              className="self-start text-xs font-medium text-muted hover:text-primary"
            >
              ← Volver a registro
            </button>
          </div>

          <div className="app-card overflow-hidden">
            <div className="flex flex-wrap items-center gap-4 border-b border-border p-5">
              <div className="relative">
                <Avatar name={fullName} src={photo} size={72} />
                <button
                  onClick={() => setPhotoModal(true)}
                  className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border-2 border-surface bg-primary text-xs text-white"
                  aria-label="Cambiar foto de perfil"
                >
                  ✎
                </button>
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-semibold text-text">{fullName}</h2>
                <p className="text-xs text-muted">Candidato</p>
                <button
                  onClick={() => setPhotoModal(true)}
                  className="mt-1 text-xs font-semibold text-primary hover:underline"
                >
                  {photo ? "Cambiar foto" : "Subir foto de perfil"}
                </button>
              </div>
            </div>

            <div className="space-y-4 p-5">
              {/* Contacto laboral */}
              <div className="rounded-2xl border border-border bg-bg p-4">
                <h3 className="app-label mb-3">Contacto laboral</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-muted">Teléfono de contacto</span>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="123-456-7890"
                      className="app-input"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-muted">Ubicación</span>
                    <input
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Cll 100 #51-20"
                      className="app-input"
                    />
                  </label>
                </div>
              </div>

              {/* CV */}
              <div className="rounded-2xl border border-border bg-bg p-4">
                <h3 className="app-label mb-3">Hoja de vida (CV)</h3>
                <label className="flex w-full cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-border px-4 py-3 text-sm text-muted transition-colors hover:border-primary/40 hover:text-primary">
                  {cvName ?? "+ Adjuntar CV"}
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setCvFile(file);
                        setCvName(file.name);
                      }
                    }}
                  />
                </label>
                <p className="mt-2 text-[11px] text-muted">PDF o Word · máx. 5 MB</p>
              </div>

              {/* Experiencia */}
              <div className="rounded-2xl border border-border bg-bg p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="app-label">Experiencia laboral</h3>
                  <button onClick={() => setExpModal(true)} className="text-xs font-semibold text-primary">
                    + Agregar
                  </button>
                </div>
                {experiences.length === 0 ? (
                  <p className="text-xs text-muted">Aún no has agregado experiencia.</p>
                ) : (
                  <div className="space-y-2">
                    {experiences.map((e, i) => (
                      <div key={i} className="rounded-xl border border-border bg-surface p-3">
                        <h4 className="text-sm font-semibold text-text">{e.role}</h4>
                        <p className="text-xs text-muted">
                          {e.company} · {e.period}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Habilidades */}
              <div className="rounded-2xl border border-border bg-bg p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="app-label">Habilidades</h3>
                  <div className="flex gap-3">
                    <button onClick={() => setSkillModal("technical")} className="text-xs font-semibold text-primary">
                      + Técnica
                    </button>
                    <button onClick={() => setSkillModal("soft")} className="text-xs font-semibold text-primary">
                      + Blanda
                    </button>
                  </div>
                </div>
                {skills.length === 0 ? (
                  <p className="text-xs text-muted">Aún no has agregado habilidades.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {skills.map((s, i) => (
                      <span key={i} className="app-badge app-badge-primary">
                        {s.name} · {s.level}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {error && (
                <p className="rounded-xl bg-danger-light px-3 py-2 text-xs text-danger">{error}</p>
              )}
            </div>

            <div className="flex flex-col gap-3 border-t border-border p-5 sm:flex-row sm:justify-end">
              <button
                onClick={() => {
                  markOnboardingHandled();
                  navigate("/candidate/desktop");
                }}
                className="app-btn-secondary"
              >
                Omitir por ahora
              </button>
              <button onClick={finish} disabled={saving} className="app-btn-primary">
                {saving ? "Guardando..." : "Guardar y continuar"}
              </button>
            </div>
          </div>
        </div>
      </section>

      <PhotoUploadModal
        open={photoModal}
        onClose={() => setPhotoModal(false)}
        initialUrl={photo}
        onSave={savePhoto}
        onRemove={removePhoto}
      />

      {expModal && (
        <ExperienceModal
          onSave={(e) => setExperiences((prev) => [...prev, e])}
          onClose={() => setExpModal(false)}
        />
      )}
      {skillModal && (
        <SkillModal
          kind={skillModal}
          onSave={(s) => setSkills((prev) => [...prev, { ...s, kind: skillModal }])}
          onClose={() => setSkillModal(null)}
        />
      )}
    </div>
  );
}
