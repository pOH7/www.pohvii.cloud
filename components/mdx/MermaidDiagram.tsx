"use client";

import mermaid from "mermaid";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useRef, useState } from "react";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";
import { Check } from "reicon-react/icons/Check";
import { Copy } from "reicon-react/icons/Copy";
import { ExitFullscreen } from "reicon-react/icons/ExitFullscreen";
import { Fullscreen } from "reicon-react/icons/Fullscreen";
import { Maximize } from "reicon-react/icons/Maximize";
import { SearchZoomIn } from "reicon-react/icons/SearchZoomIn";
import { SearchZoomOut } from "reicon-react/icons/SearchZoomOut";

import { UiIcon } from "@/components/ui/icon";

type MermaidDiagramProps = {
  chart: string;
};

function getSvgLayoutSize(svgElement: SVGSVGElement) {
  const widthAttribute = svgElement.getAttribute("width")?.trim();
  const heightAttribute = svgElement.getAttribute("height")?.trim();

  if (widthAttribute?.endsWith("%") || heightAttribute?.endsWith("%")) {
    const rect = svgElement.getBoundingClientRect();

    if (rect.width > 0 && rect.height > 0) {
      return { width: rect.width, height: rect.height };
    }
  }

  const width = svgElement.width.baseVal.value;
  const height = svgElement.height.baseVal.value;

  if (width > 0 && height > 0) {
    return { width, height };
  }

  const viewBox = svgElement.viewBox.baseVal;

  if (viewBox.width > 0 && viewBox.height > 0) {
    return { width: viewBox.width, height: viewBox.height };
  }

  const rect = svgElement.getBoundingClientRect();

  return { width: rect.width, height: rect.height };
}

export default function MermaidDiagram({ chart }: MermaidDiagramProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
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

  const { resolvedTheme } = useTheme();
  const mermaidTheme = resolvedTheme === "dark" ? "dark" : "default";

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
      fontFamily: "inherit",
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
      // oxlint-disable-next-line typescript/no-unnecessary-condition
      if ("clipboard" in navigator && navigator.clipboard) {
        await navigator.clipboard.writeText(chart);
      } else {
        throw new Error("clipboard API not available");
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = chart;
        ta.setAttribute("readonly", "");
        ta.style.position = "absolute";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      } catch {
        // noop
      }
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      const nowFullscreen = !!document.fullscreenElement;
      setIsFullscreen(nowFullscreen);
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

    const container = containerRef.current;
    const wrapperDiv = container.querySelector<HTMLElement>(
      "[data-mermaid-viewport]"
    );
    if (!wrapperDiv) return;

    const containerWidth = wrapperDiv.clientWidth;
    let containerHeight = wrapperDiv.clientHeight;

    if (containerHeight < 100) {
      containerHeight = document.fullscreenElement ? window.innerHeight : 500;
    }

    if (originalSvgSizeRef.current) {
      const { width: svgWidth, height: svgHeight } = originalSvgSizeRef.current;

      if (svgWidth && svgHeight && containerWidth && containerHeight) {
        const scaleX = containerWidth / svgWidth;
        const scaleY = containerHeight / svgHeight;
        const fitScale = Math.min(scaleX, scaleY);
        const finalScale = Math.max(fitScale, 0.8);

        transformRef.current.centerView(finalScale);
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

      const timeoutId = setTimeout(() => {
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

      return () => clearTimeout(timeoutId);
    }
  }, [svg, fitToViewport]);

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    if (hasInitializedRef.current && transformRef.current) {
      const timeoutId = setTimeout(() => {
        requestAnimationFrame(() => {
          fitToViewport();
        });
      }, 150);

      return () => clearTimeout(timeoutId);
    }
  }, [isFullscreen, fitToViewport]);

  if (error) {
    return (
      <div className="my-6 rounded-lg border border-destructive/40 bg-destructive/10 p-6">
        <p className="mb-2 text-sm font-semibold text-destructive">
          Mermaid Diagram Error
        </p>
        <pre className="overflow-auto text-xs text-muted-foreground">
          {error}
        </pre>
        <details className="mt-4">
          <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
            View source
          </summary>
          <pre className="mt-2 max-h-[200px] overflow-auto rounded-sm bg-muted p-3 text-xs">
            {chart}
          </pre>
        </details>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`group relative my-6 ${isFullscreen ? "fixed inset-0 z-50 m-0 bg-background" : ""}`}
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
        panning={{
          velocityDisabled: true,
          disabled: false,
        }}
      >
        {({ zoomIn, zoomOut, resetTransform, centerView }) => {
          transformRef.current = { resetTransform, centerView };

          return (
            <>
              <div className="absolute top-3 right-3 z-20 flex items-center gap-2 opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                <div className="flex items-center rounded-sm border border-border bg-popover/90 p-1 backdrop-blur-sm">
                  <button
                    type="button"
                    onClick={() => zoomIn()}
                    aria-label="Zoom in"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-sm text-foreground transition-colors hover:bg-accent"
                  >
                    <UiIcon icon={SearchZoomIn} />
                  </button>
                  <button
                    type="button"
                    onClick={() => zoomOut()}
                    aria-label="Zoom out"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-sm text-foreground transition-colors hover:bg-accent"
                  >
                    <UiIcon icon={SearchZoomOut} />
                  </button>
                  <button
                    type="button"
                    onClick={fitToViewport}
                    aria-label="Fit to viewport"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-sm text-foreground transition-colors hover:bg-accent"
                  >
                    <UiIcon icon={Maximize} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleFullscreen()}
                    aria-label={
                      isFullscreen ? "Exit fullscreen" : "Enter fullscreen"
                    }
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-sm text-foreground transition-colors hover:bg-accent"
                  >
                    <UiIcon icon={isFullscreen ? ExitFullscreen : Fullscreen} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void onCopy()}
                  aria-label="Copy diagram source"
                  className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-sm border border-border bg-popover/90 px-3 text-xs font-medium text-foreground backdrop-blur-sm transition-colors hover:bg-accent"
                >
                  <UiIcon icon={copied ? Check : Copy} />
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>

              <div
                data-mermaid-viewport
                className={`w-full overflow-hidden rounded-lg border border-border bg-card ${isFullscreen ? "h-screen w-screen rounded-none border-0" : "h-[500px]"}`}
              >
                <TransformComponent
                  wrapperClass="w-full h-full"
                  wrapperStyle={{
                    width: "100%",
                    height: "100%",
                  }}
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
