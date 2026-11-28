import type { IconComponent } from "reicon-react/createIcon";

import { cn } from "@/lib/utils";

export interface UiIconProps {
  icon: IconComponent;
  className?: string;
  iconClassName?: string;
  weight?: "Outline" | "Filled";
}

/**
 * Renders a Reicon glyph at 18px with 1.5px stroke inside a transparent 24px x 24px frame.
 */
export function UiIcon({
  icon: Icon,
  className,
  iconClassName,
  weight = "Outline",
}: UiIconProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-6 shrink-0 items-center justify-center bg-transparent",
        className
      )}
    >
      <Icon
        size={18}
        strokeWidth={1.5}
        weight={weight}
        aria-hidden="true"
        className={iconClassName}
      />
    </span>
  );
}
