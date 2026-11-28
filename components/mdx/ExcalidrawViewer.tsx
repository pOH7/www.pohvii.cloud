"use client";

import type {
  ExcalidrawImperativeAPI,
  ExcalidrawInitialDataState,
} from "@excalidraw/excalidraw/types";
import { useTheme } from "next-themes";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import "@excalidraw/excalidraw/index.css";

const Excalidraw = dynamic(
  () => import("@excalidraw/excalidraw").then((mod) => mod.Excalidraw),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        Loading Excalidraw…
      </div>
    ),
  }
);

export interface ExcalidrawViewerProps {
  src?: string;
  initialData?: ExcalidrawInitialDataState | null;
  readOnly?: boolean;
  height?: number | string;
  className?: string;
}

const DEFAULT_HEIGHT = 520;

export function ExcalidrawViewer({
  src,
  initialData = null,
  readOnly = true,
  height = DEFAULT_HEIGHT,
  className,
}: ExcalidrawViewerProps) {
  const excalidrawApiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const centeredSceneRef = useRef<ExcalidrawInitialDataState | null>(null);
  const [fetchedScene, setFetchedScene] =
    useState<ExcalidrawInitialDataState | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(src && !initialData));
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [apiVersion, setApiVersion] = useState(0);
  const { resolvedTheme } = useTheme();
  const viewerTheme: "light" | "dark" =
    resolvedTheme === "dark" ? "dark" : "light";
  const viewerUiOptions = useMemo(
    () => ({
      canvasActions: {
        toggleTheme: false,
      },
    }),
    []
  );

  const sceneData = src ? fetchedScene : (initialData ?? null);
  const error = src ? fetchError : null;

  useEffect(() => {
    let cancelled = false;

    if (!src) return;

    async function loadScene(source: string) {
      setLoading(true);
      setFetchError(null);
      try {
        const response = await fetch(source);
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }
        const data = (await response.json()) as ExcalidrawInitialDataState;
        if (!cancelled) {
          setFetchedScene(data);
        }
      } catch (err) {
        if (!cancelled) {
          setFetchError(
            err instanceof Error ? err.message : "Unknown error fetching scene"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadScene(src);

    return () => {
      cancelled = true;
    };
  }, [src]);

  const resolvedHeight = useMemo(() => {
    if (typeof height === "number") {
      return `${height}px`;
    }
    return height;
  }, [height]);

  useEffect(() => {
    const api = excalidrawApiRef.current;
    if (!api) return;
    if (api.getAppState().theme === viewerTheme) return;

    api.updateScene({
      appState: {
        theme: viewerTheme,
      },
    });
  }, [viewerTheme, apiVersion]);

  useEffect(() => {
    if (loading || !apiVersion || !sceneData) return;
    if (centeredSceneRef.current === sceneData) return;
    const api = excalidrawApiRef.current;
    if (!api) return;

    const frameId = requestAnimationFrame(() => {
      api.scrollToContent(undefined, {
        fitToViewport: true,
        viewportZoomFactor: 0.9,
        animate: true,
      });
      centeredSceneRef.current = sceneData;
    });

    return () => cancelAnimationFrame(frameId);
  }, [loading, apiVersion, sceneData]);

  const handleExcalidrawApi = useCallback((api: ExcalidrawImperativeAPI) => {
    excalidrawApiRef.current = api;
    setApiVersion((prev) => prev + 1);
  }, []);

  if (error) {
    return (
      <div
        className={cn(
          "rounded-lg border border-destructive/40 bg-destructive/10 p-6 text-sm text-destructive",
          className
        )}
      >
        Failed to load Excalidraw scene: {error}
      </div>
    );
  }

  if (loading) {
    return (
      <div
        className={cn(
          "flex w-full items-center justify-center rounded-lg border border-border bg-card text-sm text-muted-foreground",
          className
        )}
        style={{ height: resolvedHeight }}
      >
        Fetching Excalidraw scene…
      </div>
    );
  }

  return (
    <div
      className={cn(
        "my-6 overflow-hidden rounded-lg border border-border",
        className
      )}
      style={{ height: resolvedHeight }}
    >
      <Excalidraw
        initialData={sceneData ?? null}
        viewModeEnabled={readOnly}
        excalidrawAPI={handleExcalidrawApi}
        theme={viewerTheme}
        UIOptions={viewerUiOptions}
      />
    </div>
  );
}
