import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import Logo from "@/components/Logo"
import { AuthLayout, AuthTextField } from "@/components/AuthLayout"
import { Turnstile } from "@/components/Turnstile"
import { useTheme } from "@/lib/theme"
import { useAuth, useAuthStatus } from "@/lib/auth"
import { ApiError } from "@/lib/api"
import { landingPathFor } from "@/lib/routing"

function SocialButtons() {
  const [hint, setHint] = useState<string | null>(null)
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex justify-center gap-2.5">
        {[
          { label: "f", bg: "#1877f2" },
          { label: "X", bg: "#0f172a" },
          { label: "G", bg: "#ea4335" },
        ].map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => setHint("Inicio de sesión social disponible próximamente")}
            className="grid h-10 w-10 place-items-center rounded-full text-sm font-bold text-white transition hover:opacity-85"
            style={{ background: s.bg }}
            aria-label={`Continuar con ${s.label}`}
          >
            {s.label}
          </button>
        ))}
      </div>
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </div>
  )
}

function Divider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-px flex-1 bg-border" />
      <span className="text-[11px] uppercase tracking-wider text-muted">{label}</span>
      <div className="h-px flex-1 bg-border" />
    </div>
  )
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <p className="flex items-start gap-2 rounded-[10px] border border-danger/40 bg-danger-light px-3 py-2.5 text-xs leading-relaxed text-danger">
      <span className="mt-px grid h-4 w-4 shrink-0 place-items-center rounded-full border border-current text-[9px] font-bold">
        !
      </span>
      {message}
    </p>
  )
}

type SplashProgressValue = 0 | 25 | 60 | 85 | 100

const SPLASH_PROGRESS: { value: SplashProgressValue; at: number }[] = [
  { value: 0, at: 0 },
  { value: 25, at: 900 },
  { value: 60, at: 1500 },
  { value: 85, at: 2100 },
  { value: 100, at: 2600 },
]

/* ─── Splash loader (carga inicial) ──────────────────────────── */
export function SplashLoaderScreen() {
  const navigate = useNavigate()
  const { status, user } = useAuthStatus()
  const [progress, setProgress] = useState<SplashProgressValue>(0)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const timers = SPLASH_PROGRESS.slice(1).map(({ value, at }) =>
      window.setTimeout(() => setProgress(value), at),
    )
    const leave = window.setTimeout(() => setLeaving(true), 3200)
    return () => {
      timers.forEach(window.clearTimeout)
      window.clearTimeout(leave)
    }
  }, [])

  useEffect(() => {
    if (!leaving || status === "loading") return
    navigate(status === "authenticated" && user ? landingPathFor(user) : "/inicio", {
      replace: true,
    })
  }, [leaving, status, user, navigate])

  return (
    <main
      className="auth-hero flex min-h-screen flex-col items-center justify-center px-6"
      aria-label="EmpleoNow está cargando"
    >
      <span className="auth-hero-wave w1" aria-hidden="true" />
      <span className="auth-hero-wave w2" aria-hidden="true" />
      <span className="auth-hero-wave w3" aria-hidden="true" />
      <span className="auth-hero-dots" aria-hidden="true" />

      <div className={`splash-content relative z-10 flex flex-col items-center ${leaving ? "is-leaving" : ""}`}>
        <div className="splash-logo">
          <Logo size="xl" variant="mark" className="!h-[180px] sm:!h-[220px]" />
        </div>
        <p className="splash-wordmark mt-6 font-display text-[28px] font-semibold tracking-[0.08em] text-text sm:text-[40px]">
          EMPLEONOW
        </p>
        <p className="splash-tagline mt-2 text-center text-[11px] font-medium tracking-[0.14em] text-muted">
          DONDE EMPIEZAN LAS OPORTUNIDADES
        </p>

        <div className="mt-12 w-[240px] sm:w-[320px]" aria-hidden="true">
          <div className="h-[3px] w-full overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-[width] duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[11px] font-medium text-muted">
            <span className="tracking-[0.12em]">CARGANDO</span>
            <span className="tabular-nums">{progress}%</span>
          </div>
        </div>
      </div>
    </main>
  )
}

/* ─── Portada / bienvenida (/inicio) ────────────────────────── */
export function SplashScreen() {
  const navigate = useNavigate()
  const { theme, toggle } = useTheme()

  const benefits = [
    "Vacantes verificadas por empresas reales",
    "Postúlate con un solo clic",
    "Notificaciones del estado de tu proceso",
  ]

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#F5F7FA] text-[#0F172A] transition-colors dark:bg-[#091322] dark:text-[#F8FAFC] lg:h-screen">
      {/* Decorative background */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {/* Dot matrix under logo area */}
        <div
          className="absolute left-8 top-28 hidden h-[54px] w-[108px] sm:block lg:left-[72px] lg:top-[120px]"
          style={{
            backgroundImage: "radial-gradient(#93C5FD 1.6px, transparent 1.6px)",
            backgroundSize: "12px 12px",
          }}
        />

        {/* Floating plus signs */}
        <span className="absolute right-[34%] top-[20%] text-2xl font-light text-[#93C5FD]">+</span>
        <span className="absolute bottom-[18%] left-[44%] hidden text-2xl font-light text-[#93C5FD] md:block">+</span>
        <span className="absolute right-[8%] top-[46%] hidden text-2xl font-light text-[#93C5FD] lg:block">+</span>

        {/* Concentric circles bottom-right */}
        <div className="absolute -bottom-[260px] -right-[220px] h-[420px] w-[420px] rounded-full bg-[#3B82F6]/85 sm:-bottom-[280px] sm:-right-[210px] sm:h-[600px] sm:w-[600px] lg:-bottom-[320px] lg:-right-[220px] lg:h-[820px] lg:w-[820px] dark:opacity-80" />
        <div className="absolute -bottom-[185px] -right-[150px] h-[290px] w-[290px] rounded-full bg-[#2F6FE4] sm:-bottom-[190px] sm:-right-[135px] sm:h-[430px] sm:w-[430px] lg:-bottom-[210px] lg:-right-[130px] lg:h-[580px] lg:w-[580px] dark:opacity-80" />
        <div className="absolute -bottom-[110px] -right-[85px] h-[170px] w-[170px] rounded-full bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] sm:-bottom-[100px] sm:-right-[60px] sm:h-[270px] sm:w-[270px] lg:-bottom-[100px] lg:-right-[40px] lg:h-[360px] lg:w-[360px] dark:opacity-90">
          {/* diagonal lines overlay */}
          <div
            className="absolute inset-0 rounded-full opacity-25"
            style={{
              backgroundImage:
                "repeating-linear-gradient(135deg, transparent, transparent 8px, rgba(255,255,255,0.55) 8px, rgba(255,255,255,0.55) 9px)",
              clipPath: "polygon(15% 0%, 100% 0%, 100% 100%, 55% 100%)",
            }}
          />
        </div>

        {/* small dot grid near bottom-right corner */}
        <div
          className="absolute bottom-6 right-6 h-[72px] w-[84px] opacity-60 sm:bottom-8 sm:right-10"
          style={{
            backgroundImage: "radial-gradient(rgba(147,197,253,0.95) 1.5px, transparent 1.5px)",
            backgroundSize: "12px 12px",
          }}
        />
      </div>

      <header className="relative z-10 flex items-center justify-between gap-4 px-6 py-6 sm:px-10 lg:px-[72px] lg:py-10">
        <Logo size="md" />
        <button
          type="button"
          onClick={toggle}
          aria-label={theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
          title={theme === "dark" ? "Cambiar a claro" : "Cambiar a oscuro"}
          className="grid h-11 w-11 place-items-center rounded-lg border border-[#E5E7EB] bg-white text-[#111827] shadow-sm transition hover:bg-[#F8FAFC] dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#F8FAFC]"
        >
          {theme === "dark" ? (
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path strokeLinecap="round" d="M12 2v2.5M12 19.5V22M4.22 4.22l1.77 1.77M17.01 17.01l1.77 1.77M2 12h2.5M19.5 12H22M4.22 19.78l1.77-1.77M17.01 6.99l1.77-1.77" />
            </svg>
          ) : (
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M21 12.79A9 9 0 1 1 11.21 3c.2 0 .4 0 .6.02A7 7 0 0 0 21 12.17c0 .21.01.41 0 .62Z" />
            </svg>
          )}
        </button>
      </header>

      <main className="relative z-10 flex flex-1 items-center px-6 pb-6 sm:px-10 lg:px-[72px] lg:pb-10">
        <div className="max-w-[620px] lg:max-w-[560px]">
          <h1 className="font-display text-[40px] font-extrabold leading-[1.08] tracking-[-0.035em] text-[#0F172A] dark:text-[#F8FAFC] sm:text-[48px] lg:text-[56px]">
            Encuentra el empleo
            <br />
            que se adapta
            <br />
            a tu vida.
          </h1>

          <ul className="mt-8 flex flex-col gap-4">
            {benefits.map((item) => (
              <li key={item} className="flex items-center gap-3 text-[15px] text-[#374151] dark:text-[#CBD5E1]">
                <span className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border border-[#93C5FD] bg-white text-[#2563EB] dark:bg-[#1E293B]">
                  <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="m5 13 4 4L19 7" />
                  </svg>
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <button
              onClick={() => navigate("/login")}
              className="inline-flex h-12 items-center justify-center rounded-full bg-[#2563EB] px-7 text-sm font-bold text-white shadow-[0_10px_24px_rgba(37,99,235,0.28)] transition hover:bg-[#1D4ED8]"
            >
              Iniciar sesión
            </button>
            <button
              onClick={() => navigate("/register")}
              className="inline-flex h-12 items-center justify-center rounded-full border border-[#374151] bg-transparent px-7 text-sm font-semibold text-[#111827] transition hover:bg-white/70 dark:border-[#94A3B8] dark:text-[#F8FAFC] dark:hover:bg-white/5"
            >
              Regístrate
            </button>
          </div>

          <button
            onClick={() => navigate("/register/company")}
            className="mt-5 text-xs font-medium text-[#6B7280] underline-offset-2 transition hover:text-[#2563EB] hover:underline dark:text-[#94A3B8]"
          >
            ¿Eres una empresa? Registra tu empresa
          </button>
        </div>
      </main>

      <footer className="relative z-10 px-6 pb-6 sm:px-10 lg:px-[72px] lg:pb-10">
        <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">© 2026 EmpleoNow · Todos los derechos reservados</p>
      </footer>
    </div>
  )
}

/* ─── Login ──────────────────────────────────────────────────── */
export function LoginScreen() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [email, setEmail] = useState("sandra.a@mail.com")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState("")
  const [turnstileReset, setTurnstileReset] = useState(0)

  const submit = async () => {
    setError(null)
    setLoading(true)
    try {
      await login(email.trim(), password, turnstileToken || undefined)
      // <PublicOnly /> redirige según el rol (candidato/empresa/admin).
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo iniciar sesión")
      setTurnstileReset((n) => n + 1)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Bienvenido de nuevo"
      subtitle="Ingresa tus credenciales para continuar."
      heroTitle="Encuentra el empleo que se adapta a tu vida."
      benefits={[
        "Vacantes verificadas por empresas reales",
        "Postúlate con un solo clic",
        "Notificaciones del estado de tu proceso",
      ]}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <AuthTextField
          label="Correo electrónico"
          icon="mail"
          type="email"
          autoComplete="email"
          placeholder="ejemplo@gmail.com"
          value={email}
          onChange={setEmail}
        />
        <AuthTextField
          label="Contraseña"
          icon="lock"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={setPassword}
        />

        <button
          type="button"
          onClick={() => navigate("/forgot-password")}
          className="-mt-1 self-end text-xs font-semibold text-primary hover:underline"
        >
          ¿Olvidaste tu contraseña?
        </button>

        <Turnstile onToken={setTurnstileToken} resetSignal={turnstileReset} />

        <button
          type="submit"
          disabled={loading}
          className="h-12 w-full rounded-[10px] bg-primary text-sm font-bold text-white transition hover:bg-primary-dark disabled:opacity-55"
        >
          {loading ? "Ingresando..." : "Iniciar sesión"}
        </button>

        {error && <ErrorBanner message={error} />}

        <Divider label="o continúa con" />
        <SocialButtons />

        <p className="text-center text-xs text-muted">
          ¿No tienes cuenta?{" "}
          <button
            type="button"
            onClick={() => navigate("/register")}
            className="font-semibold text-primary hover:underline"
          >
            Regístrate aquí
          </button>
        </p>
      </form>
    </AuthLayout>
  )
}

/* ─── Register ───────────────────────────────────────────────── */
export function RegisterScreen() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState("")
  const [turnstileReset, setTurnstileReset] = useState(0)

  const submit = async () => {
    setError(null)
    if (!name.trim() || !email.trim() || !password) {
      setError("Completa todos los campos para continuar")
      return
    }
    setLoading(true)
    try {
      const parts = name.trim().split(/\s+/)
      const nombres = parts[0]
      const apellidos = parts.slice(1).join(" ") || "."
      await register(nombres, apellidos, email.trim(), password, turnstileToken || undefined)
      // La redirección a /candidate/complete-profile la hace <PublicOnly />.
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo crear la cuenta")
      setTurnstileReset((n) => n + 1)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Crea tu perfil"
      subtitle="Solo te tomará un par de minutos."
      heroTitle="Tu próximo empleo empieza aquí."
      heroText="Crea tu perfil gratuito, agrega tu experiencia y postúlate con un solo clic."
      backAction={
        <button
          type="button"
          onClick={() => navigate("/login")}
          className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
        >
          ← Iniciar sesión
        </button>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <AuthTextField
          label="Nombre completo"
          icon="user"
          autoComplete="name"
          placeholder="Juan Pérez"
          value={name}
          onChange={setName}
        />
        <AuthTextField
          label="Correo electrónico"
          icon="mail"
          type="email"
          autoComplete="email"
          placeholder="ejemplo@gmail.com"
          value={email}
          onChange={setEmail}
        />
        <AuthTextField
          label="Contraseña"
          icon="lock"
          type="password"
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          value={password}
          onChange={setPassword}
        />

        <Turnstile onToken={setTurnstileToken} resetSignal={turnstileReset} />

        <button
          type="submit"
          disabled={loading}
          className="h-12 w-full rounded-[10px] bg-primary text-sm font-bold text-white transition hover:bg-primary-dark disabled:opacity-55"
        >
          {loading ? "Creando cuenta..." : "Crear cuenta"}
        </button>

        {error && <ErrorBanner message={error} />}

        <Divider label="o continúa con" />
        <SocialButtons />

        <div className="border-t border-border pt-4">
          <button
            type="button"
            onClick={() => navigate("/register/company")}
            className="h-11 w-full rounded-[10px] border border-accent/50 text-sm font-semibold text-accent transition hover:bg-primary-light"
          >
            Registrar mi empresa
          </button>
        </div>
      </form>
    </AuthLayout>
  )
}

/* ─── Forgot Password ────────────────────────────────────────── */
export function ForgotPasswordScreen() {
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [sent, setSent] = useState(false)

  return (
    <AuthLayout
      title={sent ? "Revisa tu correo" : "Recupera tu acceso"}
      subtitle={
        sent
          ? "Te enviamos instrucciones para restablecer tu contraseña."
          : "Ingresa tu correo y te enviaremos instrucciones."
      }
      heroTitle="Tu cuenta segura, tu proceso sin pausas."
      heroText="Recuperar el acceso toma menos de un minuto. Tus datos y postulaciones siguen intactos."
      backAction={
        <button
          type="button"
          onClick={() => navigate("/login")}
          className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
        >
          ← Volver a iniciar sesión
        </button>
      }
    >
      {sent ? (
        <div className="flex flex-col items-center text-center">
          <div className="mb-5 grid h-16 w-16 place-items-center rounded-full border border-accent/40 bg-primary-light text-2xl text-primary">
            ✉
          </div>
          <p className="text-sm text-muted">
            Enviamos las instrucciones a <strong className="text-text">{email || "tu correo"}</strong>.
          </p>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="mt-6 h-11 w-full rounded-[10px] border border-border text-sm font-semibold text-text hover:bg-surface-alt"
          >
            Usar otro correo
          </button>
        </div>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            setSent(true)
          }}
        >
          <AuthTextField
            label="Correo electrónico"
            icon="mail"
            type="email"
            autoComplete="email"
            placeholder="ejemplo@gmail.com"
            value={email}
            onChange={setEmail}
          />
          <button
            type="submit"
            className="h-12 w-full rounded-[10px] bg-primary text-sm font-bold text-white transition hover:bg-primary-dark"
          >
            Enviar instrucciones
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
