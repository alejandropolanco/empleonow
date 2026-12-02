import type { InputHTMLAttributes, ReactNode } from "react";
import Logo from "@/components/Logo";
import { MoonIcon, SunIcon } from "@/components/icons";
import { useTheme } from "@/lib/theme";

type FieldIcon = "user" | "mail" | "lock" | "building" | "phone" | "location";

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  heroTitle: string;
  heroText?: string;
  benefits?: string[];
  steps?: { label: string; active?: boolean }[];
  eyebrow?: string;
  backAction?: ReactNode;
  children: ReactNode;
}

/**
 * Layout de autenticación: panel de marca (olas, orbes y puntos) + tarjeta
 * glass de 440 px. Un único layout responsive en lugar de vistas separadas.
 */
export function AuthLayout({
  title,
  subtitle,
  heroTitle,
  heroText,
  benefits,
  steps,
  eyebrow,
  backAction,
  children,
}: AuthLayoutProps) {
  const { theme, toggle } = useTheme();

  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-[1fr_1fr]">
      <aside className="auth-hero hidden flex-col p-10 text-text lg:flex xl:p-12">
        <span className="auth-orb left-[-90px] top-[-60px] h-64 w-64" aria-hidden="true" />
        <span className="auth-orb right-[-120px] top-24 h-72 w-72" aria-hidden="true" />

        <div className="relative z-10">
          <Logo size="lg" />
        </div>

        <div className="relative z-10 flex max-w-[460px] flex-1 flex-col justify-center py-12">
          {eyebrow && (
            <p className="mb-5 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
              {eyebrow}
            </p>
          )}
          <h1 className="font-display text-[40px] font-bold leading-[1.08] tracking-[-0.025em] text-text xl:text-[44px]">
            {heroTitle}
          </h1>
          {heroText && <p className="mt-5 text-[15px] leading-relaxed text-muted">{heroText}</p>}

          {benefits && benefits.length > 0 && (
            <ul className="mt-7 flex flex-col gap-3.5">
              {benefits.map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-text">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-primary/50 text-[11px] font-bold text-primary">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          )}

          {steps && steps.length > 0 && (
            <div className="mt-7 flex flex-col gap-4">
              {steps.map((step, index) => (
                <div key={step.label} className={`auth-step ${step.active ? "is-active" : ""}`}>
                  <span>{index + 1}</span>
                  <strong className="font-medium">{step.label}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="relative z-10 text-xs text-muted">© 2026 EmpleoNow · Todos los derechos reservados</p>

        <i className="auth-hero-wave w1" aria-hidden="true" />
        <i className="auth-hero-wave w2" aria-hidden="true" />
        <i className="auth-hero-wave w3" aria-hidden="true" />
        <i className="auth-hero-dots" aria-hidden="true" />
      </aside>

      <section className="flex min-h-screen items-center justify-center px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
        <div className="w-full max-w-[440px]">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <Logo size="md" />
            <ThemeButton theme={theme} toggle={toggle} />
          </div>

          <div className="auth-card p-6 sm:p-10">
            <div className="mb-6 hidden justify-end lg:flex">
              <ThemeButton theme={theme} toggle={toggle} />
            </div>

            {backAction && <div className="mb-4">{backAction}</div>}

            <h2 className="font-display text-[26px] font-bold leading-tight text-text">{title}</h2>
            {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}

            <div className="mt-6">{children}</div>
          </div>
        </div>
      </section>
    </div>
  );
}

function ThemeButton({ theme, toggle }: { theme: "light" | "dark"; toggle: () => void }) {
  return (
    <button
      type="button"
      onClick={toggle}
      title={theme === "dark" ? "Cambiar a claro" : "Cambiar a oscuro"}
      aria-label={theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
      className="grid h-9 w-9 place-items-center rounded-[10px] border border-border bg-surface text-muted transition-colors hover:text-primary"
    >
      {theme === "dark" ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
    </button>
  );
}

const ICON_PATHS: Record<FieldIcon, ReactNode> = {
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20c.7-4 3.4-6 7.5-6s6.8 2 7.5 6" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4.5 7 7.5 6 7.5-6" />
    </>
  ),
  lock: (
    <>
      <rect x="4" y="10" width="16" height="11" rx="3" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
    </>
  ),
  building: <path d="M4 21V5l8-3 8 3v16M2 21h20M8 8h2m4 0h2m-8 4h2m4 0h2m-8 4h2m4 0h2" />,
  phone: (
    <path d="M7 3H4.5A1.5 1.5 0 0 0 3 4.5C3 13.6 10.4 21 19.5 21a1.5 1.5 0 0 0 1.5-1.5V17l-5-1-1.2 2a15.5 15.5 0 0 1-8.8-8.8L8 8 7 3Z" />
  ),
  location: (
    <>
      <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
};

interface AuthTextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  label: string;
  icon?: FieldIcon;
  value: string;
  onChange: (value: string) => void;
  optional?: boolean;
}

export function AuthTextField({
  label,
  icon = "user",
  value,
  onChange,
  optional,
  type = "text",
  ...rest
}: AuthTextFieldProps) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
        {label}
        {!optional && <span className="text-danger"> *</span>}
      </span>
      <span className="relative block">
        <span className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-full w-full"
            aria-hidden="true"
          >
            {ICON_PATHS[icon]}
          </svg>
        </span>
        <input
          {...rest}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="auth-input auth-input--icon"
        />
      </span>
    </label>
  );
}
