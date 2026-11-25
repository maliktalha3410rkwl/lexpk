import React from "react";
import { Button } from "./Button";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-line bg-surface/60 px-6 py-12 text-center">
      <svg
        className="mb-4 h-16 w-16 text-brand/70"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <rect x="12" y="8" width="32" height="44" rx="4" stroke="currentColor" strokeWidth="2" />
        <path d="M20 20h16M20 28h16M20 36h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="46" cy="46" r="10" fill="var(--bg-canvas)" stroke="var(--brand-accent)" strokeWidth="2" />
        <path d="M46 42v8M42 46h8" stroke="var(--brand-accent)" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-ink-muted">{description}</p>
      {actionLabel && onAction && (
        <Button className="mt-5" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
