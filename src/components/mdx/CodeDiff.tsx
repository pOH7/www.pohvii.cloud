import type { FileDiffOptions } from "@pierre/diffs";
import type { PatchDiff as PatchDiffType } from "@pierre/diffs/react";
import { useEffect, useMemo, useState, type CSSProperties } from "react";

type PatchDiffComponent = typeof PatchDiffType;

const diffStyle = {
  "--diffs-font-family": "var(--font-mono)",
  "--diffs-header-font-family": "var(--font-mono)",
  "--diffs-font-size": "13px",
  "--diffs-line-height": "1.6",
} as CSSProperties;

function getCurrentTheme(): "dark" | "light" {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export default function CodeDiff({ patch }: { patch: string }) {
  const [theme, setTheme] = useState<"dark" | "light">(getCurrentTheme);
  const [PatchDiff, setPatchDiff] = useState<PatchDiffComponent | null>(null);

  useEffect(() => {
    let active = true;
    void import("@pierre/diffs/react").then((mod) => {
      if (active) setPatchDiff(() => mod.PatchDiff);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const sync = () => setTheme(getCurrentTheme());
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });
    window.addEventListener("pohvii:theme-change", sync);

    return () => {
      observer.disconnect();
      window.removeEventListener("pohvii:theme-change", sync);
    };
  }, []);

  const options = useMemo(
    () =>
      ({
        theme: { light: "pierre-light", dark: "pierre-dark" },
        themeType: theme,
        diffStyle: "unified",
        diffIndicators: "classic",
        hunkSeparators: "metadata",
        overflow: "scroll",
      }) satisfies FileDiffOptions<undefined, undefined>,
    [theme]
  );

  return (
    <section
      data-mdx-diff
      aria-label="Code changes"
      className="not-prose my-7 min-w-0 overflow-hidden rounded-lg border border-border bg-code"
      style={diffStyle}
    >
      {PatchDiff ? (
        <PatchDiff patch={patch} options={options} />
      ) : (
        <output className="block p-4 font-mono text-sm text-ink-muted">
          Loading diff...
        </output>
      )}
      <noscript>
        <pre className="overflow-x-auto p-4 font-mono text-sm">
          <code>{patch}</code>
        </pre>
      </noscript>
    </section>
  );
}
