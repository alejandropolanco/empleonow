import type { ReactNode } from "react";
import Logo from "@/components/Logo";
import Avatar from "@/components/Avatar";
import { LogoutIcon, MoonIcon, SunIcon } from "@/components/icons";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";

export interface ShellNavItem<T extends string> {
  id: T;
  label: string;
  icon: (active: boolean) => ReactNode;
}

interface AppShellProps<T extends string> {
  nav: ShellNavItem<T>[];
  active: T;
  onSelect: (id: T) => void;
  roleLabel: string;
  onLogout: () => void;
  children: ReactNode;
}

/**
 * Layout único y responsive para todos los paneles.
 * - Desktop (lg+): sidebar de 260px y contenido a pantalla completa.
 * - Móvil/tablet: barra superior de 52px + bottom navigation.
 */
export function AppShell<T extends string>({
  nav,
  active,
  onSelect,
  roleLabel,
  onLogout,
  children,
}: AppShellProps<T>) {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const displayName =
    user?.nombre || [user?.nombres, user?.apellidos].filter(Boolean).join(" ") || user?.correo || "Usuario";
  const photo = user?.foto ?? user?.logo ?? null;

  return (
    <div className="flex min-h-screen flex-col bg-bg lg:h-screen lg:flex-row lg:overflow-hidden">
      {/* Sidebar escritorio */}
      <aside className="hidden w-[260px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="px-5 pb-5 pt-6">
          <Logo size="md" />
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3" aria-label={`Navegación de ${roleLabel.toLowerCase()}`}>
          {nav.map((n) => {
            const isActive = active === n.id;
            return (
              <button
                key={n.id}
                onClick={() => onSelect(n.id)}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex items-center gap-3 rounded-[10px] px-3.5 py-2.5 text-left text-sm transition-colors ${
                  isActive
                    ? "bg-sidebar-active font-semibold text-sidebar-active-text"
                    : "text-sidebar-text hover:bg-sidebar-hover"
                }`}
              >
                {isActive && (
                  <span className="absolute inset-y-2.5 left-0 w-[3px] rounded-r-[3px] bg-primary" />
                )}
                <span className={isActive ? "text-sidebar-active-text" : "text-sidebar-muted"}>{n.icon(isActive)}</span>
                <span className="truncate">{n.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-3 pb-4">
          <div className="mb-2 flex items-center gap-3 rounded-[14px] border border-sidebar-border bg-surface-alt px-3 py-3">
            <Avatar name={displayName} src={photo} size={38} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-text">{displayName}</p>
              <p className="text-[11px] text-muted">{roleLabel}</p>
            </div>
          </div>
          <div className="flex items-center justify-between px-1">
            <button
              onClick={onLogout}
              className="flex items-center gap-2 rounded-[10px] px-2 py-2 text-xs font-medium text-muted transition-colors hover:text-danger"
            >
              <LogoutIcon className="h-4 w-4" />
              Cerrar sesión
            </button>
            <button
              onClick={toggle}
              title={theme === "dark" ? "Cambiar a claro" : "Cambiar a oscuro"}
              aria-label={theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
              className="grid h-8 w-8 place-items-center rounded-[10px] border border-border bg-surface text-muted transition-colors hover:text-primary"
            >
              {theme === "dark" ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Barra superior móvil */}
      <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between gap-3 border-b border-border bg-surface px-4 lg:hidden">
        <Logo size="sm" />
        <div className="flex items-center gap-2">
          <button
            onClick={toggle}
            aria-label={theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
            className="grid h-9 w-9 place-items-center rounded-[10px] text-muted hover:text-primary"
          >
            {theme === "dark" ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          </button>
          <Avatar name={displayName} src={photo} size={32} />
          <button onClick={onLogout} aria-label="Cerrar sesión" className="rounded-[10px] p-1.5 text-muted hover:text-danger">
            <LogoutIcon className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="flex min-w-0 flex-1 flex-col pb-20 lg:min-h-0 lg:overflow-hidden lg:pb-0">
        {children}
      </main>

      {/* Bottom navigation móvil */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-border bg-surface px-1 py-1.5 lg:hidden">
        {nav.map(({ id, label, icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              onClick={() => onSelect(id)}
              aria-current={isActive ? "page" : undefined}
              className="flex flex-1 flex-col items-center gap-0.5 rounded-lg px-1 py-1"
            >
              <span className={isActive ? "text-sidebar-active-text" : "text-muted"}>{icon(isActive)}</span>
              <span className={`text-[10px] ${isActive ? "font-semibold text-sidebar-active-text" : "font-medium text-muted"}`}>
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
