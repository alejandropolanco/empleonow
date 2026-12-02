import horizontalLogo from "@/imports/empleonow-horizontal-logo.png";
import verticalLogo from "@/imports/logo_vertical-1.png";
import { useTheme } from "@/lib/theme";

type LogoSize = "xs" | "sm" | "md" | "lg" | "xl";

interface LogoProps {
  size?: LogoSize;
  variant?: "horizontal" | "vertical";
  /** Fuerza el logo en blanco (para fondos oscuros/azules). */
  tone?: "auto" | "light";
  className?: string;
}

const heights: Record<LogoSize, string> = {
  xs: "h-6",
  sm: "h-7",
  md: "h-9",
  lg: "h-12",
  xl: "h-16",
};

const verticalHeights: Record<LogoSize, string> = {
  xs: "h-10",
  sm: "h-14",
  md: "h-20",
  lg: "h-28",
  xl: "h-36",
};

export default function Logo({
  size = "md",
  variant = "horizontal",
  tone = "auto",
  className = "",
}: LogoProps) {
  const { theme } = useTheme();
  const useLight = tone === "light" || theme === "dark";
  const src = variant === "horizontal" ? horizontalLogo : verticalLogo;
  const height = variant === "horizontal" ? heights[size] : verticalHeights[size];

  return (
    <img
      src={src}
      alt="EmpleoNow — Donde empiezan las oportunidades"
      className={`w-auto object-contain ${height} ${
        useLight ? "brightness-0 invert" : ""
      } ${className}`}
    />
  );
}
