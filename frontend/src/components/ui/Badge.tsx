import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: "neutral" | "brand" | "accent" | "success" | "warning" | "danger";
}

export function Badge({ tone = "neutral", className, children, ...props }: BadgeProps) {
  const tones: Record<string, string> = {
    neutral: "bg-subtle text-ink-muted border-line",
    brand: "bg-brand/10 text-brand border-brand/20",
    accent: "bg-brand-accent/15 text-brand-accent border-brand-accent/30",
    success: "bg-status-success/10 text-status-success border-status-success/25",
    warning: "bg-status-warning/10 text-status-warning border-status-warning/25",
    danger: "bg-status-danger/10 text-status-danger border-status-danger/25",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
