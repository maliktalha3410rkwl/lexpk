import React from "react";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => {
    const inputId = id || React.useId();
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-medium text-ink-muted">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "w-full rounded-[8px] border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 transition-smooth",
            error && "border-status-danger",
            className,
          )}
          {...props}
        />
        {error && <p className="text-xs text-status-danger">{error}</p>}
      </div>
    );
  },
);
Input.displayName = "Input";
