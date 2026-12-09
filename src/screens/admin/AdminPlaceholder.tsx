import { useEffect, useState } from "react";
import type React from "react";
import { useNavigate } from "react-router-dom";
type IconProps = { size?: number; className?: string };
const I = ({ children, size=18, className='' }: IconProps & { children: React.ReactNode }) => <span className={className} style={{fontSize:size, lineHeight:1, display:'inline-flex'}} aria-hidden="true">{children}</span>;
const LayoutDashboard = (p:IconProps)=><I {...p}>▦</I>;
const Users = (p:IconProps)=><I {...p}>👥</I>;
const Building2 = (p:IconProps)=><I {...p}>🏢</I>;
const ShieldCheck = (p:IconProps)=><I {...p}>🛡</I>;
const Settings = (p:IconProps)=><I {...p}>⚙</I>;
const LogOut = (p:IconProps)=><I {...p}>↪</I>;
const Search = (p:IconProps)=><I {...p}>🔎</I>;
const Download = (p:IconProps)=><I {...p}>↓</I>;
const CheckCircle2 = (p:IconProps)=><I {...p}>✓</I>;
const XCircle = (p:IconProps)=><I {...p}>✕</I>;
const PauseCircle = (p:IconProps)=><I {...p}>⏸</I>;
const RefreshCw = (p:IconProps)=><I {...p}>↻</I>;
const FileText = (p:IconProps)=><I {...p}>📄</I>;
import Logo from "@/components/Logo";
import { useAuth } from "@/lib/auth";
import { api, type AdminCompanyRow, type AdminDashboardResponse, type AdminUserRow } from "@/lib/api";

type Tab = "dashboard" | "users" | "companies" | "validation" | "profile" | "settings";

const NAV: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "users", label: "Usuarios", icon: Users },
  { id: "companies", label: "Empresas", icon: Building2 },
  { id: "validation", label: "Validación", icon: ShieldCheck },
  { id: "profile", label: "Mi perfil", icon: Users },
  { id: "settings", label: "Configuración", icon: Settings },
];

function Badge({ status }: { status: string }) {
  const s = status.toLowerCase();
  const cls =
    s === "activa" || s === "activo"
      ? "bg-success-light text-success"
      : s === "pendiente"
        ? "bg-warning-light text-warning"
        : s === "rechazada" || s === "rechazado"
          ? "bg-danger-light text-danger"
          : "bg-bg text-muted";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${cls}`}>{status}</span>;
}

function StatCard({ label, value, tone = "text-text" }: { label: string; value: number | string; tone?: string }) {
  return (
    <div className="app-card p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 font-display text-2xl font-bold ${tone}`}>{value}</p>
    </div>
  );
}

export default function AdminPanel() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("dashboard");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [dash, setDash] = useState<AdminDashboardResponse | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [companies, setCompanies] = useState<AdminCompanyRow[]>([]);
  const [pending, setPending] = useState<AdminCompanyRow[]>([]);

  const [userQ, setUserQ] = useState("");
  const [userRole, setUserRole] = useState("all");
  const [userStatus, setUserStatus] = useState("all");
  const [companyQ, setCompanyQ] = useState("");
  const [companyStatus, setCompanyStatus] = useState("all");
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(null);
  const [selectedCompany, setSelectedCompany] = useState<AdminCompanyRow | null>(null);

  const loadDashboard = async () => {
    setLoading(true); setError(null);
    try {
      const d = await api.getAdminDashboard();
      setDash(d);
      const pendingRows: AdminCompanyRow[] = d.pendingCompanies.map((c) => ({
        id: c.id, name: c.name, nit: c.nit, sector: c.sector, contact: c.email,
        vacancies: 0, status: "Pendiente", statusRaw: "pendiente", documents: c.documents,
      }));
      setPending(pendingRows);
      if (!selectedCompanyId && pendingRows[0]) setSelectedCompanyId(pendingRows[0].id);
    } catch (e: any) { setError(e?.message || "No se pudo cargar el dashboard"); }
    finally { setLoading(false); }
  };

  const loadUsers = async () => {
    setLoading(true); setError(null);
    try { const r = await api.getAdminUsers({ role: userRole, status: userStatus, q: userQ }); setUsers(r.users); }
    catch (e: any) { setError(e?.message || "No se pudieron cargar usuarios"); }
    finally { setLoading(false); }
  };

  const loadCompanies = async () => {
    setLoading(true); setError(null);
    try { const r = await api.getAdminCompanies({ status: companyStatus, q: companyQ }); setCompanies(r.companies); }
    catch (e: any) { setError(e?.message || "No se pudieron cargar empresas"); }
    finally { setLoading(false); }
  };

  const loadCompanyDetail = async (id: number) => {
    try { const r = await api.getAdminCompany(id); setSelectedCompany(r.company); } catch { /* ignore */ }
  };

  useEffect(() => { void loadDashboard(); }, []);
  useEffect(() => { if (tab === "users") void loadUsers(); }, [tab, userRole, userStatus]);
  useEffect(() => { if (tab === "companies") void loadCompanies(); }, [tab, companyStatus]);
  useEffect(() => { if (tab === "validation") { void loadDashboard(); void loadCompanies(); } }, [tab]);
  useEffect(() => { if (selectedCompanyId) void loadCompanyDetail(selectedCompanyId); }, [selectedCompanyId]);

  const actOnCompany = async (id: number, status: string, successMsg: string) => {
    setError(null); setNotice(null);
    try {
      await api.updateAdminCompanyStatus(id, status);
      setNotice(successMsg);
      await Promise.all([loadDashboard(), loadCompanies()]);
      if (selectedCompanyId === id) await loadCompanyDetail(id);
    } catch (e: any) { setError(e?.message || "No se pudo actualizar la empresa"); }
  };

  const actOnUser = async (u: AdminUserRow, status: string) => {
    if (u.type === "admin") return;
    setError(null); setNotice(null);
    try {
      await api.updateAdminUserStatus(u.type, u.id, status);
      setNotice("Estado de usuario actualizado.");
      await loadUsers();
    } catch (e: any) { setError(e?.message || "No se pudo actualizar el usuario"); }
  };

  const doLogout = async () => { await logout(); navigate("/login"); };

  const selectedPending = selectedCompany ?? pending.find((c) => c.id === selectedCompanyId) ?? null;

  const navBtn = (item: { id: Tab; label: string; icon: typeof LayoutDashboard }) => {
    const Icon = item.icon;
    const active = tab === item.id;
    const badge = item.id === "validation" ? (dash?.stats.pendingReviews ?? 0) : 0;
    return (
      <button key={item.id} onClick={() => { setTab(item.id); setNotice(null); setError(null); }}
        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${active ? "bg-primary-light text-primary" : "text-muted hover:bg-bg hover:text-text"}`}>
        <Icon size={18} />
        <span className="flex-1 text-left">{item.label}</span>
        {badge > 0 && <span className="rounded-full bg-warning px-2 py-0.5 text-[10px] font-bold text-white">{badge}</span>}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-bg text-text">
      <div className="flex min-h-screen">
        <aside className="hidden w-[260px] shrink-0 border-r border-border bg-surface px-4 py-5 lg:flex lg:flex-col">
          <div className="mb-8 px-2"><Logo size="sm" /></div>
          <nav className="flex flex-col gap-1">{NAV.map(navBtn)}</nav>
          <div className="mt-auto border-t border-border pt-4">
            <div className="mb-3 flex items-center gap-3 px-2">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-primary text-sm font-bold text-white">A</div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-text">Administrador</p>
                <p className="truncate text-[11px] text-muted">admin@empleonow.com</p>
              </div>
            </div>
            <button onClick={() => void doLogout()} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted hover:bg-danger-light hover:text-danger">
              <LogOut size={16} /> Cerrar sesión
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 py-3 backdrop-blur lg:px-6">
            <div className="flex items-center gap-3">
              <div className="lg:hidden"><Logo size="sm" /></div>
              <div className="hidden lg:block">
                <h1 className="font-display text-lg font-bold text-text">{NAV.find(n => n.id === tab)?.label}</h1>
                <p className="text-xs text-muted">Panel de administración EmpleoNow</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => { if (tab === 'dashboard' || tab === 'validation') void loadDashboard(); if (tab === 'users') void loadUsers(); if (tab === 'companies') void loadCompanies(); }}
                className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted hover:text-text">
                <RefreshCw size={14} /> <span className="hidden sm:inline">Actualizar</span>
              </button>
              <button onClick={() => void doLogout()} className="lg:hidden inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted hover:text-danger">
                <LogOut size={14} />
              </button>
            </div>
          </header>

          <div className="flex gap-1 overflow-x-auto border-b border-border bg-surface px-3 py-2 lg:hidden">
            {NAV.filter(n => n.id !== "profile" && n.id !== "settings").map((item) => {
              const Icon = item.icon; const active = tab === item.id;
              return (
                <button key={item.id} onClick={() => setTab(item.id)} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${active ? "bg-primary-light text-primary" : "text-muted"}`}>
                  <Icon size={15} /> {item.label}
                </button>
              );
            })}
          </div>

          <main className="flex-1 p-4 lg:p-6">
            {error && <div className="mb-4 rounded-xl border border-danger/30 bg-danger-light px-4 py-3 text-sm text-danger">{error}</div>}
            {notice && <div className="mb-4 rounded-xl border border-success/30 bg-success-light px-4 py-3 text-sm text-success">{notice}</div>}
            {loading && <div className="mb-4 text-sm text-muted">Cargando...</div>}

            {tab === "dashboard" && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                  <StatCard label="Usuarios totales" value={dash?.stats.totalUsers ?? "—"} />
                  <StatCard label="Candidatos" value={dash?.stats.candidates ?? "—"} />
                  <StatCard label="Empresas" value={dash?.stats.companies ?? "—"} />
                  <StatCard label="Vacantes activas" value={dash?.stats.activeVacancies ?? "—"} tone="text-primary" />
                  <StatCard label="Pendientes revisión" value={dash?.stats.pendingReviews ?? "—"} tone="text-warning" />
                </div>
                <div className="grid gap-4 xl:grid-cols-2">
                  <div className="app-card p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="font-display text-base font-bold text-text">Empresas pendientes</h2>
                      <button onClick={() => setTab("validation")} className="text-xs font-semibold text-primary hover:underline">Ver validación</button>
                    </div>
                    <div className="space-y-3">
                      {(dash?.pendingCompanies ?? []).length === 0 && <p className="text-sm text-muted">No hay empresas pendientes.</p>}
                      {(dash?.pendingCompanies ?? []).slice(0, 5).map((c) => (
                        <div key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-text">{c.name}</p>
                            <p className="truncate text-xs text-muted">{c.sector || "Sin sector"} · {c.email}</p>
                          </div>
                          <Badge status="Pendiente" />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="app-card p-5">
                    <h2 className="mb-4 font-display text-base font-bold text-text">Actividad reciente</h2>
                    <div className="space-y-3">
                      {(dash?.recent ?? []).length === 0 && <p className="text-sm text-muted">Sin actividad reciente.</p>}
                      {(dash?.recent ?? []).map((r) => (
                        <div key={r.id} className="flex items-start gap-3 text-sm">
                          <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${r.tone === "warning" ? "bg-warning" : r.tone === "success" ? "bg-success" : "bg-primary"}`} />
                          <div>
                            <p className="text-text">{r.text}</p>
                            {r.time && <p className="text-[11px] text-muted">{r.time}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === "users" && (
              <div className="app-card p-5">
                <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <h2 className="font-display text-base font-bold text-text">Usuarios</h2>
                  <div className="flex flex-wrap gap-2">
                    <div className="relative">
                      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                      <input value={userQ} onChange={(e) => setUserQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void loadUsers(); }} placeholder="Buscar usuario..." className="h-9 rounded-lg border border-border bg-bg pl-9 pr-3 text-sm outline-none focus:border-primary" />
                    </div>
                    <select value={userRole} onChange={(e) => setUserRole(e.target.value)} className="h-9 rounded-lg border border-border bg-bg px-3 text-sm">
                      <option value="all">Todos los roles</option>
                      <option value="postulante">Candidatos</option>
                      <option value="empresa">Empresas</option>
                      <option value="admin">Administradores</option>
                    </select>
                    <select value={userStatus} onChange={(e) => setUserStatus(e.target.value)} className="h-9 rounded-lg border border-border bg-bg px-3 text-sm">
                      <option value="all">Todos los estados</option>
                      <option value="activo">Activo</option>
                      <option value="pendiente">Pendiente</option>
                      <option value="inactivo">Inactivo</option>
                      <option value="rechazado">Rechazado</option>
                      <option value="suspendido">Suspendido</option>
                    </select>
                    <button onClick={() => void loadUsers()} className="h-9 rounded-lg bg-primary px-4 text-sm font-semibold text-white">Filtrar</button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead><tr className="border-b border-border text-xs text-muted">
                      <th className="py-2 pr-3 font-medium">Nombre</th><th className="py-2 pr-3 font-medium">Correo</th><th className="py-2 pr-3 font-medium">Rol</th><th className="py-2 pr-3 font-medium">Estado</th><th className="py-2 font-medium">Acciones</th>
                    </tr></thead>
                    <tbody>
                      {users.map((u) => (
                        <tr key={`${u.type}-${u.id}`} className="border-b border-border/60 last:border-0">
                          <td className="py-3 pr-3 font-medium text-text">{u.name}</td>
                          <td className="py-3 pr-3 text-muted">{u.email}</td>
                          <td className="py-3 pr-3 text-muted">{u.role}</td>
                          <td className="py-3 pr-3"><Badge status={u.status} /></td>
                          <td className="py-3">
                            {u.editable ? (
                              <div className="flex flex-wrap gap-2">
                                {u.statusRaw !== 'activo' && <button onClick={() => void actOnUser(u, 'activo')} className="rounded-lg border border-success/30 px-2.5 py-1 text-[11px] font-semibold text-success hover:bg-success-light">Activar</button>}
                                {u.statusRaw !== 'inactivo' && u.statusRaw !== 'suspendido' && <button onClick={() => void actOnUser(u, u.type === 'empresa' ? 'suspendido' : 'inactivo')} className="rounded-lg border border-warning/30 px-2.5 py-1 text-[11px] font-semibold text-warning hover:bg-warning-light">{u.type === 'empresa' ? 'Suspender' : 'Desactivar'}</button>}
                              </div>
                            ) : <span className="text-xs text-muted">—</span>}
                          </td>
                        </tr>
                      ))}
                      {users.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-sm text-muted">No hay usuarios para este filtro.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === "companies" && (
              <div className="app-card p-5">
                <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <h2 className="font-display text-base font-bold text-text">Empresas</h2>
                  <div className="flex flex-wrap gap-2">
                    <div className="relative">
                      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                      <input value={companyQ} onChange={(e) => setCompanyQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void loadCompanies(); }} placeholder="Buscar empresa..." className="h-9 rounded-lg border border-border bg-bg pl-9 pr-3 text-sm outline-none focus:border-primary" />
                    </div>
                    <select value={companyStatus} onChange={(e) => setCompanyStatus(e.target.value)} className="h-9 rounded-lg border border-border bg-bg px-3 text-sm">
                      <option value="all">Todos</option>
                      <option value="activo">Activa</option>
                      <option value="pendiente">Pendiente</option>
                      <option value="suspendido">Suspendida</option>
                      <option value="rechazado">Rechazada</option>
                    </select>
                    <button onClick={() => void loadCompanies()} className="h-9 rounded-lg bg-primary px-4 text-sm font-semibold text-white">Filtrar</button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[860px] text-left text-sm">
                    <thead><tr className="border-b border-border text-xs text-muted">
                      <th className="py-2 pr-3 font-medium">Empresa</th><th className="py-2 pr-3 font-medium">NIT</th><th className="py-2 pr-3 font-medium">Sector</th><th className="py-2 pr-3 font-medium">Vacantes</th><th className="py-2 pr-3 font-medium">Estado</th><th className="py-2 font-medium">Acciones</th>
                    </tr></thead>
                    <tbody>
                      {companies.map((c) => (
                        <tr key={c.id} className="border-b border-border/60 last:border-0">
                          <td className="py-3 pr-3"><p className="font-medium text-text">{c.name}</p><p className="text-xs text-muted">{c.contact}</p></td>
                          <td className="py-3 pr-3 text-muted">{c.nit}</td>
                          <td className="py-3 pr-3 text-muted">{c.sector || "—"}</td>
                          <td className="py-3 pr-3 text-muted">{c.vacancies}</td>
                          <td className="py-3 pr-3"><Badge status={c.status} /></td>
                          <td className="py-3">
                            <div className="flex flex-wrap gap-2">
                              <button onClick={() => { setSelectedCompanyId(c.id); setTab('validation'); }} className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold text-text hover:bg-bg">Ver</button>
                              {c.statusRaw !== 'activo' && <button onClick={() => void actOnCompany(c.id, 'activo', 'Empresa aprobada/activada.')} className="rounded-lg border border-success/30 px-2.5 py-1 text-[11px] font-semibold text-success hover:bg-success-light">Aprobar</button>}
                              {c.statusRaw === 'pendiente' && <button onClick={() => void actOnCompany(c.id, 'rechazado', 'Empresa rechazada.')} className="rounded-lg border border-danger/30 px-2.5 py-1 text-[11px] font-semibold text-danger hover:bg-danger-light">Rechazar</button>}
                              {c.statusRaw === 'activo' && <button onClick={() => void actOnCompany(c.id, 'suspendido', 'Empresa suspendida.')} className="rounded-lg border border-warning/30 px-2.5 py-1 text-[11px] font-semibold text-warning hover:bg-warning-light">Suspender</button>}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {companies.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-sm text-muted">No hay empresas para este filtro.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === "validation" && (
              <div className="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
                <div className="app-card p-4">
                  <h2 className="mb-3 font-display text-base font-bold text-text">Empresas pendientes</h2>
                  <div className="space-y-2">
                    {(pending.length === 0) && <p className="text-sm text-muted">No hay solicitudes pendientes.</p>}
                    {pending.map((c) => (
                      <button key={c.id} onClick={() => setSelectedCompanyId(c.id)} className={`w-full rounded-xl border p-3 text-left transition ${selectedCompanyId === c.id ? 'border-primary bg-primary-light' : 'border-border bg-surface hover:bg-bg'}`}>
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-text">{c.name}</p>
                          <Badge status="Pendiente" />
                        </div>
                        <p className="mt-1 truncate text-xs text-muted">{c.sector || 'Sin sector'}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="app-card p-5">
                  {!selectedPending ? (
                    <p className="text-sm text-muted">Selecciona una empresa para revisar sus documentos.</p>
                  ) : (
                    <div className="space-y-5">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Revisión de empresa</p>
                          <h2 className="mt-1 font-display text-xl font-bold text-text">{selectedPending.name}</h2>
                          <p className="text-sm text-muted">{selectedPending.sector || 'Sin sector'}</p>
                        </div>
                        <Badge status={selectedPending.status} />
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl bg-bg p-3 text-sm"><p className="text-xs text-muted">NIT</p><p className="font-medium text-text">{selectedPending.nit || '—'}</p></div>
                        <div className="rounded-xl bg-bg p-3 text-sm"><p className="text-xs text-muted">Correo</p><p className="font-medium text-text break-all">{selectedPending.contact || '—'}</p></div>
                        <div className="rounded-xl bg-bg p-3 text-sm"><p className="text-xs text-muted">Teléfono</p><p className="font-medium text-text">{selectedPending.telefono || '—'}</p></div>
                        <div className="rounded-xl bg-bg p-3 text-sm"><p className="text-xs text-muted">Dirección</p><p className="font-medium text-text">{selectedPending.direccion || '—'}</p></div>
                      </div>
                      <div>
                        <h3 className="mb-2 text-sm font-semibold text-text">Documentos cargados</h3>
                        <div className="space-y-2">
                          {(selectedPending.documents ?? []).length === 0 && <p className="text-sm text-muted">No hay documentos cargados.</p>}
                          {(selectedPending.documents ?? []).map((d) => (
                            <div key={d.id} className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5">
                              <div className="flex min-w-0 items-center gap-2">
                                <FileText size={16} className="shrink-0 text-primary" />
                                <div className="min-w-0">
                                  <p className="truncate text-sm text-text">{d.name || d.fileName}</p>
                                  <p className="text-[11px] text-muted">{d.uploadedAt || ''}</p>
                                </div>
                              </div>
                              <button onClick={() => void api.downloadAdminDocument(selectedPending.id, d.id, d.fileName || d.name || 'documento')} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-text hover:bg-bg">
                                <Download size={14} /> Descargar
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                        <button onClick={() => void actOnCompany(selectedPending.id, 'activo', 'Empresa aprobada. Ya puede iniciar sesión.')} className="inline-flex items-center gap-2 rounded-xl bg-success px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"><CheckCircle2 size={16} /> Aprobar empresa</button>
                        <button onClick={() => void actOnCompany(selectedPending.id, 'rechazado', 'Empresa rechazada.')} className="inline-flex items-center gap-2 rounded-xl bg-danger px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"><XCircle size={16} /> Rechazar</button>
                        <button onClick={() => void actOnCompany(selectedPending.id, 'suspendido', 'Empresa suspendida.')} className="inline-flex items-center gap-2 rounded-xl border border-warning/40 bg-warning-light px-4 py-2.5 text-sm font-semibold text-warning hover:opacity-90"><PauseCircle size={16} /> Suspender</button>
                      </div>
                      <p className="text-[11px] text-muted">La aprobación activa la cuenta para inicio de sesión. No hay eliminación en esta fase; usa suspensión/rechazo.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === "profile" && (
              <div className="max-w-2xl app-card p-6">
                <h2 className="font-display text-lg font-bold text-text">Mi perfil</h2>
                <p className="mt-1 text-sm text-muted">Cuenta de administración de EmpleoNow.</p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-bg p-4"><p className="text-xs text-muted">Nombre</p><p className="mt-1 font-medium text-text">Administrador</p></div>
                  <div className="rounded-xl bg-bg p-4"><p className="text-xs text-muted">Correo</p><p className="mt-1 font-medium text-text">admin@empleonow.com</p></div>
                  <div className="rounded-xl bg-bg p-4"><p className="text-xs text-muted">Rol</p><p className="mt-1 font-medium text-text">Administrador</p></div>
                  <div className="rounded-xl bg-bg p-4"><p className="text-xs text-muted">Estado</p><p className="mt-1 font-medium text-success">Activo</p></div>
                </div>
              </div>
            )}

            {tab === "settings" && (
              <div className="max-w-2xl app-card p-6">
                <h2 className="font-display text-lg font-bold text-text">Configuración</h2>
                <p className="mt-1 text-sm text-muted">Configuración básica del panel (fase 1).</p>
                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between rounded-xl border border-border p-4">
                    <div><p className="text-sm font-medium text-text">Aprobación manual de empresas</p><p className="text-xs text-muted">Las empresas nuevas quedan pendientes hasta validación.</p></div>
                    <span className="rounded-full bg-success-light px-3 py-1 text-xs font-semibold text-success">Activa</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-border p-4">
                    <div><p className="text-sm font-medium text-text">Eliminación de registros</p><p className="text-xs text-muted">Deshabilitada en fase 1. Usa estados (suspender/rechazar/desactivar).</p></div>
                    <span className="rounded-full bg-bg px-3 py-1 text-xs font-semibold text-muted">Fase 2</span>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
