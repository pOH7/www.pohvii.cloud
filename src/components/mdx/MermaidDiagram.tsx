import mermaid from "mermaid";
import { useCallback, useEffect, useRef, useState } from "react";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";

type MermaidDiagramProps = {
  chart: string;
};

function getCurrentTheme(): "dark" | "light" {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getSvgLayoutSize(svgElement: SVGSVGElement) {
  const widthAttr = svgElement.getAttribute("width")?.trim();
  const heightAttr = svgElement.getAttribute("height")?.trim();

  if (widthAttr?.endsWith("%") || heightAttr?.endsWith("%")) {
    const rect = svgElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return { width: rect.width, height: rect.height };
    }
  }

  const width = svgElement.width.baseVal.value;
  const height = svgElement.height.baseVal.value;
  if (width > 0 && height > 0) return { width, height };

  const viewBox = svgElement.viewBox.baseVal;
  if (viewBox.width > 0 && viewBox.height > 0) {
    return { width: viewBox.width, height: viewBox.height };
  }

  const rect = svgElement.getBoundingClientRect();
  return { width: rect.width, height: rect.height };
}

export default function MermaidDiagram({ chart }: MermaidDiagramProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">(getCurrentTheme);
  const transformRef = useRef<{
    resetTransform: () => void;
    centerView: (scale?: number) => void;
  } | null>(null);
  const originalSvgSizeRef = useRef<{ width: number; height: number } | null>(
    null
  );
  const hasInitializedRef = useRef(false);
  const isFirstRenderRef = useRef(true);
  const isThemeChangeRef = useRef(false);
  const previousThemeRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    const sync = () => setTheme(getCurrentTheme());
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

  const mermaidTheme = theme === "dark" ? "dark" : "default";

  useEffect(() => {
    if (
      previousThemeRef.current !== undefined &&
      previousThemeRef.current !== mermaidTheme
    ) {
      isThemeChangeRef.current = true;
    }
    previousThemeRef.current = mermaidTheme;
  }, [mermaidTheme]);

  useEffect(() => {
    mermaid.initialize({
      startOnLoad: false,
      theme: mermaidTheme,
      securityLevel: "loose",
      fontFamily: "IBM Plex Sans, sans-serif",
    });

    const renderDiagram = async () => {
      if (!chart.trim()) {
        setError("Empty diagram");
        return;
      }

      try {
        const id = `mermaid-${Math.random().toString(36).slice(2, 11)}`;
        const { svg: renderedSvg } = await mermaid.render(id, chart);
        setSvg(renderedSvg);
        setError("");
      } catch (err) {
        console.error("Mermaid rendering error:", err);
        setError(
          err instanceof Error ? err.message : "Failed to render diagram"
        );
      }
    };

    void renderDiagram();
  }, [chart, mermaidTheme]);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(chart);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Fallback ignored
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error("Fullscreen error:", err);
    }
  };

  const fitToViewport = useCallback(() => {
    if (!transformRef.current || !containerRef.current) return;
    const wrapperDiv = containerRef.current.querySelector<HTMLElement>(
      "[data-mermaid-viewport]"
    );
    if (!wrapperDiv) return;

    const containerWidth = wrapperDiv.clientWidth;
    let containerHeight = wrapperDiv.clientHeight;
    if (containerHeight < 100) {
      containerHeight = document.fullscreenElement ? window.innerHeight : 480;
    }

    if (originalSvgSizeRef.current) {
      const { width: svgWidth, height: svgHeight } = originalSvgSizeRef.current;
      if (svgWidth && svgHeight && containerWidth && containerHeight) {
        const scaleX = containerWidth / svgWidth;
        const scaleY = containerHeight / svgHeight;
        const fitScale = Math.min(scaleX, scaleY);
        transformRef.current.centerView(Math.max(fitScale, 0.8));
      }
    }
  }, []);

  useEffect(() => {
    if (svg && containerRef.current && transformRef.current) {
      if (isThemeChangeRef.current) {
        isThemeChangeRef.current = false;
        return;
      }

      hasInitializedRef.current = false;

      const timeoutId = window.setTimeout(() => {
        requestAnimationFrame(() => {
          const container = containerRef.current;
          if (container && !hasInitializedRef.current && transformRef.current) {
            const wrapperDiv = container.querySelector(
              "[data-mermaid-viewport]"
            );
            const svgElement = wrapperDiv?.querySelector('svg[id^="mermaid-"]');
            if (svgElement) {
              originalSvgSizeRef.current = getSvgLayoutSize(
                svgElement as SVGSVGElement
              );
              hasInitializedRef.current = true;
              requestAnimationFrame(() => {
                fitToViewport();
              });
            }
          }
        });
      }, 150);

      return () => window.clearTimeout(timeoutId);
    }
  }, [svg, fitToViewport]);

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    if (hasInitializedRef.current && transformRef.current) {
      const timeoutId = window.setTimeout(() => {
        requestAnimationFrame(() => {
          fitToViewport();
        });
      }, 150);
      return () => window.clearTimeout(timeoutId);
    }
  }, [isFullscreen, fitToViewport]);

  if (error) {
    return (
      <div className="not-prose my-7 rounded-lg border border-accent-text/40 bg-accent-subtle p-5">
        <p className="mb-2 text-sm font-semibold text-accent-text">
          Mermaid Diagram Error
        </p>
        <pre className="overflow-auto font-mono text-sm text-ink-secondary">
          {error}
        </pre>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`group not-prose relative my-7 ${
        isFullscreen ? "fixed inset-0 z-50 m-0 bg-canvas" : ""
      }`}
    >
      <TransformWrapper
        initialScale={1}
        minScale={0.1}
        maxScale={100}
        limitToBounds={false}
        centerOnInit={false}
        centerZoomedOut={false}
        doubleClick={{ disabled: true }}
        wheel={{ step: 0.01 }}
        panning={{ velocityDisabled: true, disabled: false }}
      >
        {({ zoomIn, zoomOut, resetTransform, centerView }) => {
          transformRef.current = { resetTransform, centerView };

          return (
            <>
              <div className="absolute top-3 right-3 z-20 flex items-center gap-2 opacity-100 transition-opacity duration-150 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                <div className="flex items-center rounded-md border border-border-strong bg-surface/95 p-1 backdrop-blur-sm">
                  <button
                    type="button"
                    onClick={() => zoomIn()}
                    aria-label="Zoom in"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded text-sm text-ink transition-colors hover:bg-elevated"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => zoomOut()}
                    aria-label="Zoom out"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded text-sm text-ink transition-colors hover:bg-elevated"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={fitToViewport}
                    aria-label="Fit to viewport"
                    className="inline-flex h-8 cursor-pointer items-center justify-center rounded px-2 font-mono text-sm text-ink transition-colors hover:bg-elevated"
                  >
                    Fit
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleFullscreen()}
                    aria-label={
                      isFullscreen ? "Exit fullscreen" : "Enter fullscreen"
                    }
                    className="inline-flex h-8 cursor-pointer items-center justify-center rounded px-2 font-mono text-sm text-ink transition-colors hover:bg-elevated"
                  >
                    {isFullscreen ? "Exit" : "Full"}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void onCopy()}
                  aria-label="Copy diagram source"
                  className="inline-flex h-10 cursor-pointer items-center rounded-md border border-border-strong bg-surface/95 px-3 font-mono text-sm text-ink backdrop-blur-sm transition-colors hover:bg-elevated"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>

              <div
                data-mermaid-viewport
                className={`w-full overflow-hidden rounded-lg border border-border bg-code ${
                  isFullscreen
                    ? "h-screen w-screen rounded-none border-0"
                    : "h-[480px]"
                }`}
              >
                <TransformComponent
                  wrapperClass="w-full h-full"
                  wrapperStyle={{ width: "100%", height: "100%" }}
                >
                  <div
                    dangerouslySetInnerHTML={{ __html: svg }}
                    style={{ cursor: "grab" }}
                  />
                </TransformComponent>
              </div>
            </>
          );
        }}
      </TransformWrapper>
    </div>
  );
}
