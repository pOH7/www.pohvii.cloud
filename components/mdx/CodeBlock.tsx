"use client";

import React from "react";
import { Check } from "reicon-react/icons/Check";
import { Code } from "reicon-react/icons/Code";
import { Copy } from "reicon-react/icons/Copy";
import type { SimpleIcon } from "simple-icons";
import {
  siC,
  siCplusplus,
  siCss,
  siDocker,
  siDotnet,
  siGo,
  siGnubash,
  siHtml5,
  siJavascript,
  siJson,
  siKotlin,
  siLua,
  siMarkdown,
  siMysql,
  siNginx,
  siNodedotjs,
  siOpenjdk,
  siPhp,
  siPostgresql,
  siPython,
  siR,
  siReact,
  siRuby,
  siRust,
  siSwift,
  siTypescript,
  siXml,
  siYaml,
  siZsh,
} from "simple-icons";

import { UiIcon } from "@/components/ui/icon";

import MermaidDiagram from "./MermaidDiagram";

type DataProps = {
  children?: React.ReactNode;
  className?: string;
  class?: string;
  "data-language"?: string;
  "data-line"?: string | boolean;
};

type PreProps = React.ComponentProps<"pre"> & {
  children: React.ReactNode;
};

type CopyCodeButtonProps = {
  onCopy: () => Promise<boolean>;
};

const LANGUAGE_ICONS: Partial<Record<string, SimpleIcon>> = {
  bash: siGnubash,
  c: siC,
  "c#": siDotnet,
  "c++": siCplusplus,
  cpp: siCplusplus,
  cs: siDotnet,
  css: siCss,
  docker: siDocker,
  dockerfile: siDocker,
  go: siGo,
  golang: siGo,
  html: siHtml5,
  java: siOpenjdk,
  javascript: siJavascript,
  js: siJavascript,
  json: siJson,
  jsx: siReact,
  kotlin: siKotlin,
  lua: siLua,
  markdown: siMarkdown,
  md: siMarkdown,
  mdx: siMarkdown,
  mysql: siMysql,
  nginx: siNginx,
  node: siNodedotjs,
  "node.js": siNodedotjs,
  nodejs: siNodedotjs,
  php: siPhp,
  postgres: siPostgresql,
  postgresql: siPostgresql,
  py: siPython,
  python: siPython,
  r: siR,
  rb: siRuby,
  react: siReact,
  ruby: siRuby,
  rs: siRust,
  rust: siRust,
  sh: siGnubash,
  shell: siGnubash,
  sql: siPostgresql,
  swift: siSwift,
  ts: siTypescript,
  tsx: siReact,
  typescript: siTypescript,
  xml: siXml,
  yaml: siYaml,
  yml: siYaml,
  zsh: siZsh,
};

function LanguageIcon({ language }: { language: string }) {
  const icon = LANGUAGE_ICONS[language];
  if (!icon) {
    return <UiIcon icon={Code} />;
  }

  const hex = icon.hex.toLowerCase();
  const fill =
    hex === "000000" || hex === "ffffff" ? "currentColor" : `#${icon.hex}`;

  return (
    <span
      aria-hidden="true"
      className="inline-flex size-6 shrink-0 items-center justify-center"
    >
      <svg
        viewBox="0 0 24 24"
        className="size-4 shrink-0"
        aria-hidden="true"
        focusable="false"
      >
        <path d={icon.path} fill={fill} />
      </svg>
    </span>
  );
}

function CopyCodeButton({ onCopy }: CopyCodeButtonProps) {
  const [copied, setCopied] = React.useState(false);
  const timeoutRef = React.useRef<number | undefined>(undefined);

  React.useEffect(() => {
    return () => {
      if (timeoutRef.current !== undefined) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleCopy = React.useCallback(async () => {
    const didCopy = await onCopy();
    if (!didCopy) return;
    setCopied(true);
    if (timeoutRef.current !== undefined) {
      window.clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = window.setTimeout(() => setCopied(false), 1500);
  }, [onCopy]);

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label="Copy code"
      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-sm px-2 text-xs font-medium text-muted-foreground opacity-100 transition-all hover:bg-accent hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
    >
      <UiIcon icon={copied ? Check : Copy} />
      <span>{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}

export default function CodeBlock(props: PreProps) {
  const { children, className = "", ...rest } = props;

  let codeText = "";
  let language: string | undefined;

  if (React.isValidElement(children)) {
    const child = children as React.ReactElement<DataProps>;
    const raw = child.props.children;
    const cls: string | undefined = child.props.className || child.props.class;
    const dataLang: string | undefined = child.props["data-language"];
    if (typeof dataLang === "string" && dataLang.trim()) {
      language = dataLang;
    } else if (typeof cls === "string") {
      const match = cls.match(/language-([\w-]+)/);
      language = match?.[1];
    }

    const getText = (node: React.ReactNode): string => {
      if (typeof node === "string") return node;
      if (Array.isArray(node)) return node.map(getText).join("");
      if (React.isValidElement(node)) {
        const n = node as React.ReactElement<DataProps>;
        const nodeCls: string | undefined = n.props.className || n.props.class;
        const isLine =
          (typeof nodeCls === "string" && /(^|\s)line(\s|$)/.test(nodeCls)) ||
          n.props["data-line"] !== undefined;
        const text = getText(n.props.children);
        return isLine ? (text ? text + "\n" : "\n") : text;
      }
      return "";
    };
    codeText = getText(raw).replace(/\s+$/g, "");
  }

  const preRef = React.useRef<HTMLPreElement>(null);

  const onCopy = React.useCallback(async (): Promise<boolean> => {
    const pre = preRef.current;
    const code = pre?.querySelector("code");
    let text = codeText;
    if (code) {
      const lines = code.querySelectorAll("[data-line]");
      if (lines.length > 0) {
        const collected: string[] = [];
        lines.forEach((ln) => {
          collected.push((ln.textContent || "").replace(/\u00A0/g, " "));
        });
        text = collected.join("\n").replace(/\s+$/g, "");
      } else {
        text = (code.textContent || codeText).replace(/\s+$/g, "");
      }
    }

    try {
      // oxlint-disable-next-line typescript/no-unnecessary-condition
      if ("clipboard" in navigator && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error("clipboard API not available");
      }
      return true;
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "absolute";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        return true;
      } catch {
        return false;
      }
    }
  }, [codeText]);

  if (language === "mermaid") {
    return <MermaidDiagram chart={codeText} />;
  }

  const languageLabel = (language ?? "text").trim().toLowerCase();

  return (
    <div
      data-mdx-code-block
      className="group my-6 overflow-hidden rounded-lg border border-border bg-(--md-pre-bg)"
    >
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-2">
        <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
          <LanguageIcon language={languageLabel} />
          {languageLabel}
        </span>
        <CopyCodeButton onCopy={onCopy} />
      </div>

      <div data-mdx-code-scroll className="overflow-x-auto">
        <pre ref={preRef} {...rest} className={`p-4 ${className}`.trim()}>
          {children}
        </pre>
      </div>
    </div>
  );
}
