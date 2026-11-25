import React from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    const variants: Record<string, string> = {
      primary: "bg-brand text-white hover:bg-brand-hover shadow-sm",
      secondary: "bg-subtle text-ink hover:opacity-90 border border-line",
      outline: "border border-line bg-surface text-ink hover:bg-subtle",
      ghost: "bg-transparent text-ink-muted hover:text-ink hover:bg-subtle",
      danger: "bg-status-danger text-white hover:opacity-90 shadow-sm",
    };
    const sizes: Record<string, string> = {
      sm: "px-3 py-1.5 text-xs rounded-[8px]",
      md: "px-4 py-2 text-sm rounded-[10px]",
      lg: "px-5 py-2.5 text-base rounded-[10px]",
    };
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-medium transition-smooth disabled:opacity-50 disabled:pointer-events-none",
          variants[variant],
          sizes[size],
          className,
        )}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
