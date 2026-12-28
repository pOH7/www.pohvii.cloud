import type { Element, ElementContent, Root } from "hast";

function collectText(node: ElementContent | Element): string {
  if (node.type === "text") return node.value;
  if (node.type === "element") {
    return node.children.map(collectText).join("");
  }
  return "";
}

function getClasses(node: Element): string[] {
  const raw = node.properties.className;
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === "string") return raw.split(/\s+/).filter(Boolean);
  return [];
}

export default function rehypeMermaidPre() {
  return function transformer(tree: Root) {
    function visit(node: Root | Element) {
      for (const child of node.children) {
        if (child.type !== "element") continue;

        if (child.tagName === "pre") {
          const codeChild = child.children.find(
            (item): item is Element =>
              item.type === "element" && item.tagName === "code"
          );

          if (codeChild) {
            const classes = getClasses(codeChild);
            if (classes.includes("language-mermaid")) {
              const chart = collectText(codeChild).trim();
              child.properties["data-mermaid-chart"] = chart;
              codeChild.properties = {
                ...codeChild.properties,
                className: classes.filter((cls) => cls !== "language-mermaid"),
              };
              continue;
            }
          }
        }

        visit(child);
      }
    }

    visit(tree);
  };
}
