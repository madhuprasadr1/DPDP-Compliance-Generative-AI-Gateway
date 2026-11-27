import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "./cn";

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...rest }) => (
  <div className={cn("rounded-2xl border border-line bg-white shadow-card", className)} {...rest} />
);

type Tone = "neutral" | "brand" | "accent" | "success" | "warning" | "danger" | "dark";

const BADGE_TONES: Record<Tone, string> = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
  brand: "bg-brand-50 text-brand-700 ring-brand-200",
  accent: "bg-accent-50 text-accent-700 ring-accent-200",
  success: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  warning: "bg-amber-50 text-amber-800 ring-amber-200",
  danger: "bg-rose-50 text-rose-700 ring-rose-200",
  dark: "bg-ink text-white ring-ink",
};

export const Badge: React.FC<{
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
}> = ({ tone = "neutral", className, children }) => (
  <span
    className={cn(
      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset",
      BADGE_TONES[tone],
      className
    )}
  >
    {children}
  </span>
);

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-600 text-white shadow-sm hover:bg-brand-700 active:bg-brand-800 disabled:bg-brand-300",
  secondary:
    "border border-line bg-white text-ink hover:bg-slate-50 hover:border-slate-300 disabled:text-ink-muted",
  ghost: "text-ink-soft hover:bg-slate-100 hover:text-ink",
  danger: "bg-rose-600 text-white hover:bg-rose-700",
};

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    size?: "sm" | "md" | "lg";
    loading?: boolean;
    icon?: React.ReactNode;
  }
> = ({ variant = "secondary", size = "md", loading, icon, className, children, disabled, ...rest }) => (
  <button
    type="button"
    disabled={disabled || loading}
    className={cn(
      "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:cursor-not-allowed",
      size === "sm" && "px-3 py-1.5 text-xs",
      size === "md" && "px-4 py-2 text-sm",
      size === "lg" && "px-5 py-3 text-sm",
      BUTTON_VARIANTS[variant],
      className
    )}
    {...rest}
  >
    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
    {children}
  </button>
);

export const IconButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }
> = ({ label, active, className, children, ...rest }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className={cn(
      "inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-slate-100 hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent",
      active && "bg-brand-50 text-brand-700",
      className
    )}
    {...rest}
  >
    {children}
  </button>
);

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string; icon?: React.ReactNode }>;
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex rounded-xl bg-slate-100 p-0.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-all",
              active ? "bg-white text-ink shadow-sm" : "text-ink-soft hover:text-ink"
            )}
          >
            {o.icon}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export const PageHeader: React.FC<{
  title: string;
  description: string;
  actions?: React.ReactNode;
}> = ({ title, description, actions }) => (
  <div className="flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0">
      <h1 className="text-2xl font-semibold tracking-tight text-ink text-balance">{title}</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink-soft text-pretty">{description}</p>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const Alert: React.FC<{
  tone: "danger" | "success" | "warning" | "info";
  title?: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
}> = ({ tone, title, children, icon }) => {
  const tones = {
    danger: "border-rose-200 bg-rose-50 text-rose-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    info: "border-brand-200 bg-brand-50 text-brand-900",
  } as const;
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex items-start gap-3 rounded-xl border px-4 py-3 text-sm animate-fade-in", tones[tone])}
    >
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0">
        {title && <div className="font-semibold">{title}</div>}
        <div className={cn("text-[13px] leading-relaxed", title && "mt-0.5")}>{children}</div>
      </div>
    </div>
  );
};

export const StatCard: React.FC<{
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: React.ReactNode;
  tone?: "brand" | "success" | "danger" | "accent";
  delay?: number;
}> = ({ label, value, hint, icon, tone = "brand", delay = 0 }) => {
  const iconTones = {
    brand: "bg-brand-50 text-brand-600",
    success: "bg-emerald-50 text-emerald-600",
    danger: "bg-rose-50 text-rose-600",
    accent: "bg-accent-50 text-accent-600",
  } as const;
  return (
    <Card className="p-5 animate-fade-up" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-start justify-between">
        <span className="text-[13px] font-medium text-ink-soft">{label}</span>
        <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", iconTones[tone])}>{icon}</span>
      </div>
      <div className="mt-3 text-3xl font-semibold tracking-tight tabular-nums text-ink">{value}</div>
      {hint && <div className="mt-1 text-xs text-ink-muted">{hint}</div>}
    </Card>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  children?: React.ReactNode;
}> = ({ icon, title, children }) => (
  <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-ink-muted">
      {icon}
    </div>
    <div className="text-sm font-semibold text-ink">{title}</div>
    {children && <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-muted">{children}</p>}
  </div>
);

export const Spinner: React.FC<{ label?: string }> = ({ label }) => (
  <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-muted" role="status">
    <Loader2 className="h-4 w-4 animate-spin" />
    {label}
  </div>
);

export const Field: React.FC<{ label: string; htmlFor: string; children: React.ReactNode }> = ({
  label,
  htmlFor,
  children,
}) => (
  <div>
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold text-ink-soft">
      {label}
    </label>
    {children}
  </div>
);

export const inputClass =
  "w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-slate-300 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20";
