import symbolLogo from "@/imports/empleonow-symbol-negative.png";
import { useTheme } from "@/lib/theme";

type LogoSize = "xs" | "sm" | "md" | "lg" | "xl";

interface LogoProps {
  size?: LogoSize;
  /** "horizontal" muestra símbolo + wordmark; "vertical"/"mark" muestra solo el símbolo. */
  variant?: "horizontal" | "vertical" | "mark";
  /** Fuerza el logo en blanco (para fondos oscuros/azules). */
  tone?: "auto" | "light" | "dark";
  className?: string;
}

const symbolHeights: Record<LogoSize, string> = {
  xs: "h-6",
  sm: "h-8",
  md: "h-10",
  lg: "h-14",
  xl: "h-20",
};

const wordmarkSizes: Record<LogoSize, string> = {
  xs: "text-sm tracking-[0.08em]",
  sm: "text-base tracking-[0.08em]",
  md: "text-lg tracking-[0.08em]",
  lg: "text-2xl tracking-[0.08em]",
  xl: "text-3xl tracking-[0.08em]",
};

const taglineSizes: Record<LogoSize, string> = {
  xs: "text-[7px]",
  sm: "text-[8px]",
  md: "text-[9px]",
  lg: "text-[10px]",
  xl: "text-[11px]",
};

/** Marca principal de EmpleoNow (negra por defecto, blanca en fondos oscuros). */
export default function Logo({
  size = "md",
  variant = "horizontal",
  tone = "auto",
  className = "",
}: LogoProps) {
  const { theme } = useTheme();
  const useLight = tone === "light" || (tone === "auto" && theme === "dark");
  const useDark = tone === "dark" || (tone === "auto" && theme === "light");
  // Monocromático: negro en modo claro, blanco en modo oscuro/fondos oscuros.
  const symbolFilter = useLight ? "brightness-0 invert" : "brightness-0";
  const textColor = useLight ? "text-white" : "text-[#0f172a]";
  const mutedColor = useLight ? "text-white/75" : "text-[#475569]";

  if (variant === "vertical" || variant === "mark") {
    return (
      <img
        src={symbolLogo}
        alt="EmpleoNow"
        className={`w-auto object-contain ${symbolHeights[size]} ${symbolFilter} ${className}`}
        draggable={false}
      />
    );
  }

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <img
        src={symbolLogo}
        alt=""
        aria-hidden="true"
        className={`w-auto object-contain ${symbolHeights[size]} ${symbolFilter}`}
        draggable={false}
      />
      <span className="flex min-w-0 flex-col">
        <span className={`font-semibold leading-none ${wordmarkSizes[size]} ${textColor}`}>
          EMPLEONOW
        </span>
        <span className={`mt-1 font-medium uppercase tracking-[0.14em] ${taglineSizes[size]} ${mutedColor}`}>
          Donde empiezan las oportunidades
        </span>
      </span>
    </div>
  );
}
