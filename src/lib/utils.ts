
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}


export function formatEffort(units: number): string {
  const hours = units * 0.5;
  if (hours < 1) return `${units * 30} min`;
  if (hours === 1) return "1 hr";
  return `${hours} hrs`;
}


export const TIER_MULTIPLIERS: Record<string, number> = {
  general: 1.0,
  skilled: 1.5,
  custom: 2.0,
};


export function computeEffortValue(effortUnits: number, tier: string): number {
  const multiplier = TIER_MULTIPLIERS[tier] ?? 1.0;
  return effortUnits * 0.5 * multiplier;
}


export function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = timestamp - now;
  const absDiff = Math.abs(diff);
  const isFuture = diff > 0;

  if (absDiff < 60_000) return "just now";

  const minutes = Math.floor(absDiff / 60_000);
  if (minutes < 60) {
    const label = `${minutes} min${minutes > 1 ? "s" : ""}`;
    return isFuture ? `in ${label}` : `${label} ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const label = `${hours} hr${hours > 1 ? "s" : ""}`;
    return isFuture ? `in ${label}` : `${label} ago`;
  }

  const days = Math.floor(hours / 24);
  const label = `${days} day${days > 1 ? "s" : ""}`;
  return isFuture ? `in ${label}` : `${label} ago`;
}


export const CATEGORY_CONFIG: Record<string, { label: string; color: string; darkColor: string }> = {
  academic: { label: "ACADEMIC", color: "bg-[var(--color-teal)] text-[var(--background)] border-[1.5px] border-[var(--foreground)]", darkColor: "" },
  creative: { label: "CREATIVE", color: "bg-[var(--color-coral)] text-[var(--background)] border-[1.5px] border-[var(--foreground)]", darkColor: "" },
  technical: { label: "TECHNICAL", color: "bg-[var(--color-amber)] text-[var(--foreground)] border-[1.5px] border-[var(--foreground)]", darkColor: "" },
  physical: { label: "PHYSICAL", color: "bg-[var(--foreground)] text-[var(--background)] border-[1.5px] border-[var(--foreground)]", darkColor: "" },
  misc: { label: "MISC", color: "bg-[var(--background-offset)] text-[var(--foreground)] border-[1.5px] border-[var(--foreground)]", darkColor: "" },
};


export const TIER_CONFIG: Record<string, { label: string; color: string; darkColor: string }> = {
  general: { label: "GEN", color: "bg-[var(--background-highlight)] text-[var(--foreground)] border-[1.5px] border-[var(--foreground)]", darkColor: "" },
  skilled: { label: "PRO", color: "bg-[var(--background)] text-[var(--foreground)] border-[1.5px] border-[var(--foreground)] font-bold", darkColor: "" },
  custom: { label: "CUSTOM", color: "bg-[var(--foreground)] text-[var(--background)] border-[1.5px] border-[var(--foreground)]", darkColor: "" },
};
