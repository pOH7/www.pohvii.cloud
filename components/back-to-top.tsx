"use client";

import { useLenis } from "lenis/react";
import * as React from "react";
import { ArrowUp } from "reicon-react/icons/ArrowUp";

import { Button } from "@/components/ui/button";
import { UiIcon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

interface BackToTopProps {
  threshold?: number;
  className?: string;
}

export function BackToTop({ threshold = 300, className }: BackToTopProps) {
  const [isVisible, setIsVisible] = React.useState(false);
  const lenis = useLenis();

  React.useEffect(() => {
    const updateVisibility = () => {
      setIsVisible(window.scrollY > threshold);
    };

    window.addEventListener("scroll", updateVisibility, { passive: true });
    updateVisibility();

    return () => {
      window.removeEventListener("scroll", updateVisibility);
    };
  }, [threshold]);

  const scrollToTop = () => {
    if (lenis) {
      lenis.scrollTo(0);
      return;
    }

    window.scrollTo({ top: 0 });
  };

  return (
    <div
      className={cn(
        "fixed right-6 bottom-6 z-30 transition-opacity duration-200",
        isVisible ? "opacity-100" : "pointer-events-none opacity-0",
        className
      )}
    >
      <Button
        onClick={scrollToTop}
        variant="secondary"
        size="icon"
        className="size-12 rounded-full border border-border bg-popover text-foreground shadow-sm hover:bg-accent"
        aria-label="Back to top"
      >
        <UiIcon icon={ArrowUp} />
      </Button>
    </div>
  );
}
