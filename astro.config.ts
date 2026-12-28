import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import type { Element, Text } from "hast";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import {
  createHighlighter,
  createJavaScriptRegexEngine,
  type BundledHighlighterOptions,
  type BundledLanguage,
  type BundledTheme,
} from "shiki";

import rehypeMermaidPre from "./src/lib/rehype-mermaid.ts";
import rehypeNumberedHeadings from "./src/lib/rehype-numbered-headings.ts";

function getJsHighlighter(
  options: BundledHighlighterOptions<BundledLanguage, BundledTheme>
) {
  return createHighlighter({
    ...options,
    engine: createJavaScriptRegexEngine(),
  });
}

export default defineConfig({
  site: "https://www.pohvii.cloud",
  output: "static",
  trailingSlash: "always",
  integrations: [mdx(), react()],
  markdown: {
    syntaxHighlight: false,
    processor: unified({
      remarkPlugins: [remarkGfm],
      rehypePlugins: [
        rehypeSlug,
        rehypeNumberedHeadings,
        rehypeMermaidPre,
        [
          rehypePrettyCode,
          {
            keepBackground: false,
            theme: {
              light: "github-light-default",
              dark: "github-dark-default",
            },
            getHighlighter: getJsHighlighter,
            onVisitLine(node: Element) {
              if (node.children.length === 0) {
                const space: Text = { type: "text", value: " " };
                node.children = [space];
              }

              const first = node.children[0];
              if (first && "type" in first && first.type === "text") {
                const value = first.value;
                const mark = value.trimStart().charAt(0);
                const leading = value.match(/^\s*/)?.[0] ?? "";
                if (
                  mark === "+" ||
                  mark === "-" ||
                  mark === "~" ||
                  mark === "!"
                ) {
                  const map: Record<string, string> = {
                    "+": "add",
                    "-": "remove",
                    "~": "change",
                    "!": "change",
                  };
                  if (!node.properties) node.properties = {};
                  node.properties["data-diff"] = map[mark];
                  first.value =
                    leading + value.trimStart().slice(1).replace(/^\s/, "");
                }
              }
            },
          },
        ],
        [
          rehypeAutolinkHeadings,
          {
            behavior: "prepend",
            properties: {
              className: ["heading-anchor"],
              ariaLabel: "Link to this section",
            },
            content: {
              type: "text",
              value: "",
            },
          },
        ],
      ],
    }),
  },
  vite: {
    plugins: [
      tailwindcss(),
      {
        name: "dev-root-redirect",
        configureServer({ middlewares }) {
          // Match the Worker before Astro strips the query from static routes.
          middlewares.use((req, res, next) => {
            if (req.url?.split("?")[0] !== "/") return next();
            res.writeHead(307, { Location: `/en${req.url}` }).end();
          });
        },
      },
    ],
    css: {
      postcss: {
        plugins: [
          {
            postcssPlugin: "ibm-plex-font-display",
            Declaration: {
              "font-display"(decl) {
                // Keep the first visible font if Plex misses the initial paint.
                const file = decl.source?.input.file;
                if (file && /@fontsource[/\\]ibm-plex-/.test(file)) {
                  decl.value = "optional";
                }
              },
            },
          },
        ],
      },
    },
    define: {
      __GISCUS_REPO__: JSON.stringify(
        process.env.PUBLIC_GISCUS_REPO ??
          process.env.NEXT_PUBLIC_GISCUS_REPO ??
          "pOH7/www.pohvii.cloud"
      ),
      __GISCUS_REPO_ID__: JSON.stringify(
        process.env.PUBLIC_GISCUS_REPO_ID ??
          process.env.NEXT_PUBLIC_GISCUS_REPO_ID ??
          "R_kgDOPlOFvA"
      ),
      __GISCUS_CATEGORY__: JSON.stringify(
        process.env.PUBLIC_GISCUS_CATEGORY ??
          process.env.NEXT_PUBLIC_GISCUS_CATEGORY ??
          ""
      ),
      __GISCUS_CATEGORY_ID__: JSON.stringify(
        process.env.PUBLIC_GISCUS_CATEGORY_ID ??
          process.env.NEXT_PUBLIC_GISCUS_CATEGORY_ID ??
          ""
      ),
    },
  },
});
