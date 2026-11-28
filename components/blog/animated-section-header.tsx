"use client";

import type { ReactNode } from "react";

interface AnimatedSectionHeaderProps {
  title: string;
  subtitle?: string | ReactNode;
}

export function AnimatedSectionHeader({
  title,
  subtitle,
}: AnimatedSectionHeaderProps) {
  return (
    <div className="space-y-3">
      <h1 className="text-3xl/tight font-semibold tracking-tight md:text-4xl/tight">
        {title}
      </h1>
      {subtitle && (
        <p className="text-sm text-muted-foreground md:text-base">{subtitle}</p>
      )}
    </div>
  );
}
