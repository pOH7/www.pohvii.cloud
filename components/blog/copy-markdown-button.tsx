"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Check } from "reicon-react/icons/Check";
import { Copy } from "reicon-react/icons/Copy";

import { Button } from "@/components/ui/button";
import { UiIcon } from "@/components/ui/icon";

interface CopyMarkdownButtonProps {
  onCopy?: () => Promise<boolean>;
}

function CopyMarkdownButton({ onCopy }: CopyMarkdownButtonProps) {
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== undefined) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopyClick = useCallback(async () => {
    if (!onCopy) return;

    const didCopy = await onCopy();
    if (!didCopy) return;

    setCopied(true);
    if (resetTimerRef.current !== undefined) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => setCopied(false), 1500);
  }, [onCopy]);

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => void handleCopyClick()}
      disabled={!onCopy}
    >
      <UiIcon icon={copied ? Check : Copy} />
      {copied ? "Copied" : "Copy Markdown"}
    </Button>
  );
}

export const MemoizedCopyMarkdownButton = memo(CopyMarkdownButton);
