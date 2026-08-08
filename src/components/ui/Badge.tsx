import { cn } from "@/lib/utils";

type Variant = "default" | "success" | "warning" | "danger" | "info" | "accent";

interface BadgeProps {
  children: React.ReactNode;
  variant?: Variant;
  size?: "sm" | "md";
  className?: string;
}

const variantStyles: Record<Variant, string> = {
  default: "bg-[var(--background-highlight)] text-[var(--foreground)] border-[1.5px] border-[var(--foreground)]",
  success: "bg-[var(--color-success)] text-[var(--background)] border-[1.5px] border-[var(--foreground)]",
  warning: "bg-[var(--color-warning)] text-[var(--foreground)] border-[1.5px] border-[var(--foreground)]",
  danger: "bg-[var(--color-danger)] text-[var(--background)] border-[1.5px] border-[var(--foreground)]",
  info: "bg-[var(--color-blue-soft)] text-[var(--color-navy)] border border-[var(--color-navy)]",
  accent: "bg-[var(--color-navy)] text-[var(--color-beige)]",
};


export function Badge({ children, variant = "default", size = "sm", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center font-mono font-bold uppercase tracking-tight rounded-sm whitespace-nowrap",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm",
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
