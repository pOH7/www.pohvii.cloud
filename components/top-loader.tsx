"use client";

import { useEffect, useState } from "react";

type TopLoaderProps = {
  color?: string;
  height?: number;
  shadow?: string;
  zIndex?: number;
};

export function TopLoader({
  color = "var(--primary)",
  height = 2,
  shadow = "none",
  zIndex = 1050,
}: TopLoaderProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!("navigation" in window)) return;

    const navigation = window.navigation;
    let signal: AbortSignal | undefined;
    let intervalId: number | undefined;

    function stopAnimation() {
      signal?.removeEventListener("abort", resetProgress);
      signal = undefined;
      window.clearInterval(intervalId);
    }

    function resetProgress() {
      stopAnimation();
      setProgress(0);
    }

    function handleNavigate(event: NavigateEvent) {
      if (
        event.destination.sameDocument ||
        event.downloadRequest !== null ||
        new URL(event.destination.url).origin !== window.location.origin
      ) {
        return;
      }

      stopAnimation();
      signal = event.signal;
      signal.addEventListener("abort", resetProgress, { once: true });
      setProgress((current) => Math.max(current, 0.62));

      intervalId = window.setInterval(() => {
        setProgress((current) =>
          Math.min(current + (1 - current) * 0.18, 0.92)
        );
      }, 280);
    }

    navigation.addEventListener("navigate", handleNavigate);
    window.addEventListener("pageshow", resetProgress);

    return () => {
      stopAnimation();
      navigation.removeEventListener("navigate", handleNavigate);
      window.removeEventListener("pageshow", resetProgress);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 right-0 left-0"
      style={{ height, zIndex }}
    >
      <div
        className="h-full origin-left"
        style={{
          backgroundColor: color,
          boxShadow: shadow,
          opacity: progress > 0 ? 1 : 0,
          transform: `scaleX(${progress})`,
        }}
      />
    </div>
  );
}
