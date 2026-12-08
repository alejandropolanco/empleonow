import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell, type ShellNavItem } from "@/components/AppShell";
import Avatar from "@/components/Avatar";
import { PhotoUploadModal } from "@/components/PhotoUploadModal";
import {
  ApplicationsIcon,
  DashboardIcon,
  FavoritesIcon,
  NotificationsIcon,
  OffersIcon,
  ProfileIcon,
} from "@/components/icons";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import type { Vacancy, Application, Notification } from "@/lib/data";
import { ExperienceModal, SkillModal, type Experience, type Skill } from "./profileForms";

type Section = "offers" | "profile" | "favorites" | "notifications" | "applications";

const NAV: ShellNavItem<Section>[] = [
  { id: "offers", label: "Ofertas", icon: (a) => <OffersIcon active={a} /> },
  { id: "profile", label: "Mi perfil", icon: (a) => <ProfileIcon active={a} /> },
  { id: "favorites", label: "Favoritos", icon: (a) => <FavoritesIcon active={a} /> },
  { id: "notifications", label: "Alertas", icon: (a) => <NotificationsIcon active={a} /> },
  { id: "applications", label: "Postulaciones", icon: (a) => <ApplicationsIcon active={a} /> },
];

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    "En revisión": "bg-warning-light text-warning",
    Aceptado: "bg-success-light text-success",
    Rechazado: "bg-danger-light text-danger",
  };
  return <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${map[status] ?? "bg-surface-alt text-muted"}`}>{status}</span>;
}


/* ─── Header ─────────────────────────────────────────────── */
function Header({ title, subtitle, searchValue, onSearch, compact = false }: {
  title: string;
  subtitle?: string;
  searchValue?: string;
  onSearch?: (s: string) => void;
  compact?: boolean;
}) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border bg-surface ${compact ? "px-4 py-3" : "px-4 lg:px-8 py-4 lg:py-5"}`}>
      {!compact && (
        <div>
          <h1 className="font-display font-bold text-lg lg:text-xl text-text">{title}</h1>
          {subtitle && <p className="text-sm text-muted mt-0.5">{subtitle}</p>}
        </div>
      )}
      {onSearch && (
        <div className={`flex items-center gap-3 bg-bg border border-border rounded-xl px-3 py-2 w-full ${compact ? "sm:w-full" : "sm:w-64"}`}>
          <svg className="w-4 h-4 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" strokeLinecap="round" /></svg>
          <input
            className="flex-1 bg-transparent text-sm text-text placeholder:text-muted outline-none"
            placeholder="Buscar..."
            value={searchValue ?? ""}
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
      )}
    </div>
  );
}

/* ─── Offers section ─────────────────────────────────────── */
function OffersSection({ vacancies, onRefresh, preselect }: {
  vacancies: Vacancy[] | null;
  onRefresh: () => void;
  preselect: Vacancy | null;
}) {
  const [selected, setSelected] = useState<Vacancy | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const filters = ["Medio tiempo", "Tiempo completo", "Sin experiencia", "Con experiencia", "Idiomas", "Más filtros"];

  useEffect(() => {
    if (preselect && vacancies) {
      setSelected(vacancies.find((v) => v.id === preselect.id) ?? preselect);
    }
  }, [preselect, vacancies]);

  useEffect(() => {
    if (!preselect && selected) {
      const fresh = vacancies?.find((v) => v.id === selected.id);
      if (fresh) setSelected(fresh);
    }
  }, [vacancies]);

  const term = search.trim().toLowerCase();
  const filtered = (vacancies ?? []).filter((v) => {
    if (term && ![v.title, v.company, v.location, v.area].join(" ").toLowerCase().includes(term)) return false;
    if (!filter) return true;
    if (filter === "Medio tiempo" || filter === "Tiempo completo") return v.type === filter;
    if (filter === "Sin experiencia") return v.experience === "Sin experiencia";
    if (filter === "Con experiencia") return v.experience === "Con experiencia";
    return true;
  });

  const apply = async () => {
    if (!selected) return;
    setNotice(null);
    try {
      await api.apply(selected.id);
      onRefresh();
    } catch (e) {
      setNotice(e instanceof ApiError ? e.message : "No se pudo enviar la postulación");
    }
  };

  const toggleSave = async () => {
    if (!selected) return;
    try {
      const res = await api.toggleFavorite(selected.id);
      setSelected((v) => (v ? { ...v, saved: res.saved } : v));
      onRefresh();
    } catch (e) {
      setNotice(e instanceof ApiError ? e.message : "No se pudo actualizar el favorito");
    }
  };

  const applied = selected?.applied ?? false;

  return (
    <div className="flex flex-1 min-h-0 relative">
      {/* List */}
      <div className={`flex flex-col border-r border-border min-w-0 ${selected ? "hidden lg:flex lg:w-96" : "flex-1"}`}>
        <Header
          title="Ofertas"
          subtitle={selected ? undefined : "Explora las vacantes disponibles y filtra según lo que buscas."}
          searchValue={search}
          onSearch={setSearch}
          compact={Boolean(selected)}
        />
        <div className={`px-4 lg:px-6 flex gap-2 flex-wrap border-b border-border bg-surface ${selected ? "py-2.5" : "py-3"}`}>
          {filters.map((f) => (
            <button key={f} onClick={() => setFilter(filter === f ? null : f)} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${filter === f ? "bg-primary text-white border-primary" : "bg-surface text-muted border-border hover:border-primary/40"}`}>{f}</button>
          ))}
          <span className="text-xs text-muted flex items-center">{filtered.length} vacantes encontradas</span>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-bg">
          {!vacancies ? (
            <p className="text-center text-xs text-muted py-10">Cargando...</p>
          ) : filtered.length === 0 ? (
            <p className="text-center text-xs text-muted py-10">No se encontraron vacantes.</p>
          ) : (
            filtered.map((v) => (
              <button
                key={v.id}
                onClick={() => { setSelected(v); setNotice(null); }}
                className={`w-full text-left app-card p-4 shadow-sm border transition-all hover:shadow-md ${selected?.id === v.id ? "app-list-item-selected" : "border-border hover:border-primary/25"}`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-primary-light rounded-xl flex items-center justify-center text-primary font-bold text-sm flex-shrink-0">{v.company.charAt(0)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <h3 className="font-semibold text-text text-sm">{v.title}</h3>
                      <span className="text-xs px-2 py-0.5 rounded-full ml-2 flex-shrink-0 bg-primary-light text-primary">{v.type}</span>
                    </div>
                    <p className="text-xs text-muted">{v.company} · {v.location.split(",")[0]}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-muted">{v.experience}</span>
                      <span className="text-xs font-medium text-success">{v.salary}</span>
                    </div>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Detail panel */}
      {selected && (
        <div className="flex-1 min-w-0 flex flex-col bg-surface absolute inset-0 z-20 lg:static lg:inset-auto">
          <div className="px-4 lg:px-8 py-4 lg:py-5 border-b border-border flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base lg:text-lg text-text truncate">{selected.title} — {selected.company}</h2>
              <p className="text-sm text-muted">📍 {selected.location}</p>
            </div>
            <button onClick={() => setSelected(null)} className="w-8 h-8 shrink-0 flex items-center justify-center rounded-full hover:bg-surface-alt text-muted" aria-label="Cerrar detalle">✕</button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 lg:px-8 py-5 lg:py-6">
            <div className="flex flex-wrap gap-2 mb-6">
              {[selected.type, selected.modality, selected.experience].map((t) => (
                <span key={t} className="px-3 py-1 bg-surface-alt text-muted text-xs rounded-full">{t}</span>
              ))}
              <span className="px-3 py-1 bg-success-light text-success text-xs rounded-full font-medium">{selected.salary}</span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-text text-sm mb-2">Descripción</h3>
                <p className="text-sm text-muted leading-relaxed">{selected.description}</p>
              </div>
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-text text-sm mb-2">Requisitos</h3>
                  <ul className="space-y-1">{selected.requirements.map((r) => <li key={r} className="flex items-start gap-2 text-sm text-muted"><span className="text-accent">•</span>{r}</li>)}</ul>
                </div>
                <div>
                  <h3 className="font-semibold text-text text-sm mb-2">Beneficios</h3>
                  <ul className="space-y-1">{selected.benefits.map((b) => <li key={b} className="flex items-start gap-2 text-sm text-muted"><span className="text-success">✓</span>{b}</li>)}</ul>
                </div>
              </div>
            </div>
            {notice && <p className="mt-4 text-xs text-danger bg-danger-light rounded-xl px-3 py-2">{notice}</p>}
          </div>
          <div className="px-4 lg:px-8 pb-6 pt-3 border-t border-border">
            {applied ? (
              <div className="flex items-center gap-4 bg-success-light border border-success/30 rounded-xl p-4">
                <span className="text-2xl">✓</span>
                <div>
                  <p className="text-success font-semibold text-sm">¡Ya estás postulado a esta vacante!</p>
                  <p className="text-success text-xs">Usted se ha postulado correctamente. Espere que la empresa se comunique por correo.</p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-3">
                <button onClick={apply} className="app-btn-primary">Postularme</button>
                <button onClick={toggleSave} className={`px-4 py-3 border rounded-xl text-sm transition-all ${selected.saved ? "border-danger/30 bg-danger-light text-danger" : "border-border text-muted hover:bg-bg"}`}>
                  {selected.saved ? "♥ Guardado" : "♡ Guardar"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Profile section ────────────────────────────────────── */
type SkillD = Skill & { desc?: string };

function ProfileSection() {
  const [tab, setTab] = useState<"experience" | "technical" | "soft">("experience");
  const { user, refreshUser } = useAuth();

  const [profile, setProfile] = useState<Awaited<ReturnType<typeof api.profile>>["profile"] | null>(null);
  const [expModal, setExpModal] = useState<{ id: number | null } | null>(null);
  const [skillModal, setSkillModal] = useState<{ kind: "technical" | "soft"; id: number | null } | null>(null);
  const [photoModal, setPhotoModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    api.profile().then((d) => setProfile(d.profile)).catch(() => setError("No se pudo cargar el perfil"));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const experiences = profile?.experiences ?? [];
  const technicalSkills = profile?.technicalSkills ?? [];
  const softSkills = profile?.softSkills ?? [];

  const saveExperience = async (exp: Experience) => {
    const current = expModal?.id != null ? experiences.find((e) => e.id === expModal.id) : null;
    try {
      if (current) await api.updateExperience(current.id, exp);
      else await api.createExperience(exp);
      reload();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo guardar la experiencia");
    }
  };

  const saveSkill = async (s: Skill) => {
    const kind = skillModal?.kind ?? "technical";
    const list = kind === "technical" ? technicalSkills : softSkills;
    const current = skillModal?.id != null ? list.find((x) => x.id === skillModal.id) : null;
    try {
      if (current) await api.updateSkill(current.id, s);
      else await api.createSkill(kind, s);
      reload();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo guardar la habilidad");
    }
  };

  const deleteExperience = async (id: number) => {
    await api.deleteExperience(id);
    reload();
  };

  const deleteSkill = async (id: number) => {
    await api.deleteSkill(id);
    reload();
  };

  const savePhoto = async (file: File) => {
    const { foto } = await api.uploadPhoto(file);
    setProfile((prev) => (prev ? { ...prev, foto } : prev));
    await refreshUser();
  };

  const removePhoto = async () => {
    await api.deletePhoto();
    setProfile((prev) => (prev ? { ...prev, foto: null } : prev));
    await refreshUser();
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="px-4 lg:px-8 py-4 lg:py-5 border-b border-border bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-lg lg:text-xl text-text">Experiencia y habilidades</h1>
          <p className="text-sm text-muted mt-0.5">Administra tu experiencia laboral y tus habilidades técnicas y blandas.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setPhotoModal(true)}
            className="app-btn-secondary"
          >
            {profile?.foto ? "Cambiar foto" : "Subir foto"}
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4 lg:p-8 bg-bg">
        {error && <p className="mb-4 text-xs text-danger bg-danger-light rounded-xl px-3 py-2">{error}</p>}
        {!profile ? (
          <p className="text-center text-xs text-muted py-10">Cargando...</p>
        ) : (
          <>
            <div className="app-card mb-5 flex flex-wrap items-center gap-4 p-5">
              <Avatar name={user ? `${user.nombres} ${user.apellidos}` : "Candidato"} src={profile.foto} size={64} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-text">
                  {user ? `${user.nombres} ${user.apellidos}` : "Tu perfil"}
                </p>
                <p className="text-xs text-muted">Candidato</p>
              </div>
              <button onClick={() => setPhotoModal(true)} className="text-xs font-semibold text-primary hover:underline">
                {profile.foto ? "Cambiar foto de perfil" : "Subir foto de perfil"}
              </button>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-6">
              <div className="flex flex-wrap gap-2 lg:gap-4">
                {[{ id: "experience", label: "Experiencia" }, { id: "technical", label: "Hab. técnicas" }, { id: "soft", label: "Hab. blandas" }].map((t) => (
                  <button key={t.id} onClick={() => setTab(t.id as typeof tab)} className={`px-3 lg:px-4 py-2 rounded-xl text-sm font-medium transition-all ${tab === t.id ? "bg-primary text-white" : "bg-surface border border-border text-muted hover:border-primary/40"}`}>{t.label}</button>
                ))}
              </div>
              <button
                onClick={() => (tab === "experience" ? setExpModal({ id: null }) : setSkillModal({ kind: tab === "technical" ? "technical" : "soft", id: null }))}
                className="app-btn-primary"
              >
                {tab === "experience" ? "+ Agregar experiencia" : "+ Agregar habilidad"}
              </button>
            </div>

            {tab === "experience" && (
              <div className="space-y-3">
                {experiences.map((e) => (
                  <div key={e.id} className="app-card p-5 border border-border flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-text">{e.role}</h3>
                      <p className="text-sm text-muted">{e.company}</p>
                      <p className="text-xs text-muted mt-1">{e.period}</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setExpModal({ id: e.id })} className="px-3 py-1.5 text-xs text-primary border border-primary/25 rounded-lg hover:bg-primary-light">Editar</button>
                      <button onClick={() => deleteExperience(e.id)} className="px-3 py-1.5 text-xs text-danger border border-danger/30 rounded-lg hover:bg-danger-light">Eliminar</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "technical" && (
              <div className="space-y-3">
                {technicalSkills.map((s) => (
                  <div key={s.id} className="app-card p-5 border border-border flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-text text-sm">{s.name}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${s.level === "Avanzado" ? "bg-success-light text-success" : s.level === "Intermedio" ? "bg-primary-light text-primary" : "bg-surface-alt text-muted"}`}>{s.level}</span>
                      </div>
                      {(s as SkillD).desc && <p className="text-xs text-muted">{(s as SkillD).desc}</p>}
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setSkillModal({ kind: "technical", id: s.id })} className="px-3 py-1.5 text-xs text-primary border border-primary/25 rounded-lg hover:bg-primary-light">Editar</button>
                      <button onClick={() => deleteSkill(s.id)} className="px-3 py-1.5 text-xs text-danger border border-danger/30 rounded-lg hover:bg-danger-light">Eliminar</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "soft" && (
              <div className="space-y-3">
                {softSkills.map((s) => (
                  <div key={s.id} className="app-card p-4 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="font-medium text-text text-sm">{s.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-success-light text-success">{s.level}</span>
                      <button onClick={() => setSkillModal({ kind: "soft", id: s.id })} className="text-xs text-primary font-medium hover:underline">Editar</button>
                      <button onClick={() => deleteSkill(s.id)} className="text-xs text-danger font-medium hover:underline">Eliminar</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {expModal && (
        <ExperienceModal
          initial={expModal.id != null ? experiences.find((e) => e.id === expModal.id) : undefined}
          onSave={saveExperience}
          onClose={() => setExpModal(null)}
        />
      )}
      {skillModal && (
        <SkillModal
          kind={skillModal.kind}
          initial={skillModal.id != null ? (skillModal.kind === "technical" ? technicalSkills : softSkills).find((x) => x.id === skillModal.id) : undefined}
          onSave={saveSkill}
          onClose={() => setSkillModal(null)}
        />
      )}

      <PhotoUploadModal
        open={photoModal}
        initialUrl={profile?.foto ?? null}
        onClose={() => setPhotoModal(false)}
        onSave={savePhoto}
        onRemove={removePhoto}
      />
    </div>
  );
}

/* ─── Favorites section ──────────────────────────────────── */
function FavoritesSection({ onExplore }: { onExplore: (v: Vacancy) => void }) {
  const [favs, setFavs] = useState<Vacancy[] | null>(null);

  const reload = useCallback(() => {
    api.favorites().then((d) => setFavs(d.favorites)).catch(() => setFavs([]));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const unfavorite = async (v: Vacancy) => {
    await api.toggleFavorite(v.id);
    setFavs((prev) => prev?.filter((x) => x.id !== v.id) ?? prev);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <Header title="Favoritos" subtitle="Las vacantes que has guardado para revisar más tarde." />
      <div className="flex-1 overflow-y-auto p-4 lg:p-8 bg-bg">
        {!favs ? (
          <p className="text-center text-xs text-muted py-10">Cargando...</p>
        ) : (
          <div className="space-y-3">
            {favs.map((v) => (
              <div key={v.id} className="app-card p-4 lg:p-5 border border-border flex flex-wrap items-center gap-4">
                <div className="w-12 h-12 bg-primary-light rounded-xl flex items-center justify-center text-primary font-bold">{v.company.charAt(0)}</div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-text">{v.title}</h3>
                  <p className="text-sm text-muted">{v.type} · {v.experience}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={() => unfavorite(v)} className="text-lg text-danger hover:text-danger" aria-label="Quitar de favoritos">♥</button>
                  <button onClick={() => onExplore(v)} className="px-4 py-2 text-sm text-primary border border-primary/25 rounded-xl hover:bg-primary-light">Mirar →</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Notifications section ──────────────────────────────── */
function NotificationsSection() {
  const [notifications, setNotifications] = useState<Notification[] | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    api.notifications().then((d) => setNotifications(d.notifications)).catch(() => setNotifications([]));
  }, []);

  const term = search.trim().toLowerCase();
  const filtered = (notifications ?? []).filter((n) =>
    term ? `${n.title} ${n.subtitle}`.toLowerCase().includes(term) : true,
  );

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <Header title="Notificaciones" subtitle="Mantente al día del estado de tus postulaciones y tu perfil." searchValue={search} onSearch={setSearch} />
      <div className="flex-1 overflow-y-auto p-4 lg:p-8 bg-bg">
        {!notifications ? (
          <p className="text-center text-xs text-muted py-10">Cargando...</p>
        ) : (
          <div className="space-y-3">
            {filtered.map((n) => (
              <div key={n.id} className="app-card p-4 lg:p-5 border border-border flex items-center gap-4">
                <div className="w-12 h-12 bg-primary-light rounded-xl flex items-center justify-center text-2xl shrink-0">{n.icon}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-text">{n.title}</p>
                  <p className="text-sm text-muted">{n.subtitle}</p>
                </div>
                <span className="text-xs text-muted shrink-0">{n.time}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Applications section ───────────────────────────────── */
function ApplicationsSection({ vacancies, onRefresh }: { vacancies: Vacancy[] | null; onRefresh: () => void }) {
  const [apps, setApps] = useState<Application[] | null>(null);
  const [selected, setSelected] = useState<Application | null>(null);
  const [withdrawn, setWithdrawn] = useState(false);
  const [search, setSearch] = useState("");

  const reload = useCallback(() => {
    api.applications().then((d) => setApps(d.applications)).catch(() => setApps([]));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const list = apps ?? [];
  const stats = [
    { label: "Total", value: list.length, color: "bg-surface-alt text-text" },
    { label: "En revisión", value: list.filter((a) => a.status === "En revisión").length, color: "bg-warning-light text-warning" },
    { label: "Aceptadas", value: list.filter((a) => a.status === "Aceptado").length, color: "bg-success-light text-success" },
    { label: "Rechazadas", value: list.filter((a) => a.status === "Rechazado").length, color: "bg-danger-light text-danger" },
  ];

  const term = search.trim().toLowerCase();
  const filtered = list.filter((a) => (term ? a.title.toLowerCase().includes(term) : true));
  const vacancy = selected ? (vacancies ?? []).find((v) => v.id === selected.vacancyId) : null;

  const withdraw = async () => {
    if (!selected) return;
    await api.withdraw(selected.id);
    setWithdrawn(true);
    setApps((prev) => prev?.filter((a) => a.id !== selected.id) ?? prev);
    onRefresh();
  };

  return (
    <div className="flex flex-1 min-h-0 relative">
      {/* List */}
      <div className={`flex flex-col border-r border-border min-w-0 ${selected && vacancy ? "hidden lg:flex lg:w-96" : "flex-1"}`}>
        <Header title="Postulaciones" subtitle="Haz seguimiento al estado de cada una de tus postulaciones." searchValue={search} onSearch={setSearch} />
        <div className="flex-1 overflow-y-auto p-4 lg:p-8 bg-bg">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 mb-6">
            {stats.map((s) => (
              <div key={s.label} className={`rounded-2xl p-4 text-center ${s.color}`}>
                <p className="font-display font-bold text-2xl">{s.value}</p>
                <p className="text-xs mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
          {!apps ? (
            <p className="text-center text-xs text-muted py-10">Cargando...</p>
          ) : (
            <div className="space-y-3">
              {filtered.map((a) => (
                <button
                  key={a.id}
                  onClick={() => { setSelected(a); setWithdrawn(false); }}
                  className={`w-full text-left app-card p-5 border transition-all hover:shadow-md ${selected?.id === a.id ? "border-primary ring-1 ring-primary/30" : "border-border hover:border-primary/25"} flex items-center justify-between`}
                >
                  <div>
                    <h3 className="font-semibold text-text">{a.title}</h3>
                    <p className="text-sm text-muted">Postulado: {a.appliedDate}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Detail panel */}
      {selected && vacancy && (
        <div className="flex-1 min-w-0 flex flex-col bg-surface absolute inset-0 z-20 lg:static lg:inset-auto">
          <div className="px-4 lg:px-8 py-4 lg:py-5 border-b border-border flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base lg:text-lg text-text truncate">{vacancy.title} — {vacancy.company}</h2>
              <p className="text-sm text-muted">📍 {vacancy.location}</p>
            </div>
            <button onClick={() => setSelected(null)} className="w-8 h-8 shrink-0 flex items-center justify-center rounded-full hover:bg-surface-alt text-muted" aria-label="Cerrar detalle">✕</button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 lg:px-8 py-5 lg:py-6">
            <div className="flex flex-wrap gap-2 mb-6">
              {[vacancy.type, vacancy.modality, vacancy.experience].map((t) => (
                <span key={t} className="px-3 py-1 bg-surface-alt text-muted text-xs rounded-full">{t}</span>
              ))}
              <span className="px-3 py-1 bg-success-light text-success text-xs rounded-full font-medium">{vacancy.salary}</span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-text text-sm mb-2">Descripción</h3>
                <p className="text-sm text-muted leading-relaxed">{vacancy.description}</p>
              </div>
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-text text-sm mb-2">Requisitos</h3>
                  <ul className="space-y-1">{vacancy.requirements.map((r) => <li key={r} className="flex items-start gap-2 text-sm text-muted"><span className="text-accent">•</span>{r}</li>)}</ul>
                </div>
                <div>
                  <h3 className="font-semibold text-text text-sm mb-2">Beneficios</h3>
                  <ul className="space-y-1">{vacancy.benefits.map((b) => <li key={b} className="flex items-start gap-2 text-sm text-muted"><span className="text-success">✓</span>{b}</li>)}</ul>
                </div>
              </div>
            </div>
          </div>
          <div className="px-4 lg:px-8 pb-6 pt-3 border-t border-border">
            {withdrawn ? (
              <div className="flex items-center gap-4 bg-bg border border-border rounded-xl p-4">
                <span className="text-2xl">↩</span>
                <div>
                  <p className="text-text font-semibold text-sm">Postulación retirada</p>
                  <p className="text-muted text-xs">Ya no apareces como postulante en esta vacante.</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <StatusBadge status={selected.status} />
                  <span className="text-xs text-muted">Postulado: {selected.appliedDate}</span>
                </div>
                <button onClick={withdraw} className="px-6 py-3 border border-danger/30 text-danger rounded-xl font-semibold text-sm hover:bg-danger-light transition-all">Retirar postulación</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Desktop Shell ──────────────────────────────────────── */
export default function DesktopCandidate() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [section, setSection] = useState<Section>("offers");
  const [vacancies, setVacancies] = useState<Vacancy[] | null>(null);
  const [preselect, setPreselect] = useState<Vacancy | null>(null);

  const reloadVacancies = useCallback(() => {
    api.vacancies().then((d) => setVacancies(d.vacancies)).catch(() => setVacancies([]));
  }, []);

  useEffect(() => {
    reloadVacancies();
  }, [reloadVacancies]);

  const exploreFav = (v: Vacancy) => {
    setPreselect(v);
    setSection("offers");
  };

  const doLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <AppShell nav={NAV} active={section} onSelect={setSection} roleLabel="Candidato" onLogout={doLogout}>
      {section === "offers" && <OffersSection vacancies={vacancies} onRefresh={reloadVacancies} preselect={preselect} />}
      {section === "profile" && <ProfileSection />}
      {section === "favorites" && <FavoritesSection onExplore={exploreFav} />}
      {section === "notifications" && <NotificationsSection />}
      {section === "applications" && <ApplicationsSection vacancies={vacancies} onRefresh={reloadVacancies} />}
    </AppShell>
  );
}