import { useState } from "react"
import { useNavigate } from "react-router-dom"
import Logo from "@/components/Logo"
import { AuthLayout, AuthTextField } from "@/components/AuthLayout"
import { Turnstile } from "@/components/Turnstile"
import { useTheme } from "@/lib/theme"
import { useAuth } from "@/lib/auth"
import { ApiError } from "@/lib/api"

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

/* ─── Splash / portada ───────────────────────────────────────── */
export function SplashScreen() {
  const navigate = useNavigate()
  const { theme } = useTheme()
  const isDark = theme === "dark"

  return (
    <div className="auth-hero flex min-h-screen flex-col items-center justify-center gap-8 p-8">
      <span className="auth-hero-wave w1" aria-hidden="true" />
      <span className="auth-hero-wave w2" aria-hidden="true" />
      <span className="auth-hero-wave w3" aria-hidden="true" />

      <div className="relative z-10 flex flex-col items-center gap-3 text-center">
        <Logo size="xl" tone={isDark ? "light" : "auto"} />
        <p className="max-w-xs text-sm text-muted">
          Donde empiezan las oportunidades.
        </p>
      </div>

      <div className="relative z-10 flex w-full max-w-[340px] flex-col gap-3">
        <button
          onClick={() => navigate("/login")}
          className="h-12 w-full rounded-[10px] bg-primary text-sm font-bold text-white shadow-lg transition hover:bg-primary-dark"
        >
          Iniciar sesión
        </button>
        <button
          onClick={() => navigate("/register")}
          className="h-12 w-full rounded-[10px] border border-primary/35 bg-surface text-sm font-bold text-primary transition hover:bg-primary-light"
        >
          Crear cuenta
        </button>
        <button
          onClick={() => navigate("/register/company")}
          className="text-center text-xs font-medium text-muted transition hover:text-primary"
        >
          ¿Eres una empresa? Registra tu empresa
        </button>
      </div>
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
