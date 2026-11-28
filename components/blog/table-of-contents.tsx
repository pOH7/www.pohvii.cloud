"use client";

import { Activity, useEffect, useId, useRef, useState } from "react";
import { List } from "reicon-react/icons/List";
import { Xmark } from "reicon-react/icons/Xmark";

import { Button } from "@/components/ui/button";
import { UiIcon } from "@/components/ui/icon";
import { type TOCItem } from "@/hooks/use-reading-progress";

export interface TableOfContentsProps {
  items: TOCItem[];
  activeSection: string;
  onItemClick: (id: string) => void;
}

export function TableOfContents({
  items,
  activeSection,
  onItemClick,
}: TableOfContentsProps) {
  const baseId = useId();
  const mobileTitleId = `toc-title-${baseId}-mobile`;
  const desktopTitleId = `toc-title-${baseId}-desktop`;
  const mobilePanelId = `toc-panel-${baseId}`;
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const desktopScrollRef = useRef<HTMLDivElement>(null);
  const mobileScrollRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const centerActive = (container: HTMLElement | null) => {
      if (!container) return;
      if (container.scrollHeight <= container.clientHeight) return;
      const target = container.querySelector<HTMLElement>(
        `[data-id="${CSS.escape(activeSection)}"]`
      );
      if (!target) return;

      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const topWithin = targetRect.top - containerRect.top;
      const bandTop = container.clientHeight * 0.3;
      const bandBottom = container.clientHeight * 0.7;

      if (topWithin > bandTop && topWithin < bandBottom) return;

      const targetCenter = topWithin + targetRect.height / 2;
      const delta = targetCenter - container.clientHeight / 2;
      container.scrollTo({
        top: container.scrollTop + delta,
      });
    };

    const raf = requestAnimationFrame(() => {
      centerActive(desktopScrollRef.current);
      if (isMobileOpen) centerActive(mobileScrollRef.current);
    });
    return () => cancelAnimationFrame(raf);
  }, [activeSection, isMobileOpen]);

  const handleItemClick = (id: string) => {
    onItemClick(id);
    setIsMobileOpen(false);
  };

  if (items.length === 0) {
    return null;
  }

  return (
    <>
      <div className="fixed right-6 bottom-20 z-40 lg:hidden [&_button]:cursor-pointer">
        <Button
          onClick={() => setIsMobileOpen(true)}
          variant="secondary"
          size="icon"
          className="size-12 rounded-full border border-border bg-popover text-foreground shadow-sm hover:bg-accent"
          aria-label="Open table of contents"
          aria-expanded={isMobileOpen}
          aria-controls={mobilePanelId}
        >
          <UiIcon icon={List} />
        </Button>
      </div>

      <Activity mode={isMobileOpen ? "visible" : "hidden"} name="mobile-toc">
        {isMobileOpen && (
          <>
            <button
              type="button"
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs lg:hidden"
              onClick={() => setIsMobileOpen(false)}
              aria-label="Close table of contents"
            />

            <dialog
              open
              className="fixed inset-x-0 bottom-0 z-50 m-0 max-h-[80vh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-xl border-0 border-t border-border bg-popover p-0 text-foreground lg:hidden [&_button]:cursor-pointer"
              id={mobilePanelId}
              aria-modal="true"
              aria-labelledby={mobileTitleId}
              ref={mobileScrollRef}
            >
              <div className="space-y-4 p-6">
                <div className="flex items-center justify-between">
                  <h3
                    id={mobileTitleId}
                    className="text-base font-semibold text-foreground"
                  >
                    On this page
                  </h3>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsMobileOpen(false)}
                    className="size-8 rounded-full"
                    aria-label="Close table of contents"
                  >
                    <UiIcon icon={Xmark} />
                  </Button>
                </div>
                <nav className="space-y-1" aria-labelledby={mobileTitleId}>
                  {items.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleItemClick(item.id)}
                      data-id={item.id}
                      aria-current={
                        activeSection === item.id ? "true" : undefined
                      }
                      className={`block w-full rounded-sm py-2 pr-3 text-left text-sm transition-colors ${
                        item.level === 4
                          ? "pl-9"
                          : item.level === 3
                            ? "pl-6"
                            : "pl-3"
                      } ${
                        activeSection === item.id
                          ? "bg-accent font-medium text-primary"
                          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                      }`}
                    >
                      {item.title}
                    </button>
                  ))}
                </nav>
              </div>
            </dialog>
          </>
        )}
      </Activity>

      <aside
        className="sticky top-24 hidden max-h-[calc(100vh-8rem)] w-64 shrink-0 self-start overflow-y-auto overscroll-contain lg:block [&_button]:cursor-pointer"
        ref={desktopScrollRef}
      >
        <div className="space-y-4">
          <h3
            id={desktopTitleId}
            className="text-sm font-semibold text-foreground"
          >
            On this page
          </h3>
          <nav
            className="space-y-1 border-l border-border text-sm"
            aria-labelledby={desktopTitleId}
          >
            {items.map((item) => (
              <button
                key={item.id}
                onClick={() => onItemClick(item.id)}
                data-id={item.id}
                aria-current={activeSection === item.id ? "true" : undefined}
                className={`-ml-px block w-full border-l-2 py-1 pr-2 text-left leading-snug transition-colors ${
                  item.level === 4
                    ? "pl-6 text-xs"
                    : item.level === 3
                      ? "pl-5 text-xs"
                      : "pl-3 text-sm"
                } ${
                  activeSection === item.id
                    ? "border-l-primary font-medium text-foreground"
                    : "border-l-transparent text-muted-foreground hover:border-l-border hover:text-foreground"
                }`}
              >
                {item.title}
              </button>
            ))}
          </nav>
        </div>
      </aside>
    </>
  );
}
