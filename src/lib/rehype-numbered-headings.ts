interface HastNode {
  type: string;
  tagName?: string;
  children?: HastNode[];
  value?: string;
}

function isElement(node: HastNode): boolean {
  return node.type === "element";
}

function isHeading(node: HastNode) {
  return (
    node.tagName === "h2" || node.tagName === "h3" || node.tagName === "h4"
  );
}

export default function rehypeNumberedHeadings() {
  return function transformer(tree: HastNode) {
    if (tree.children) {
      const firstElementIndex = tree.children.findIndex(
        (child) => child.type === "element"
      );
      if (
        firstElementIndex !== -1 &&
        tree.children[firstElementIndex]?.tagName === "h1"
      ) {
        tree.children.splice(firstElementIndex, 1);
      }
    }

    const counters = [0, 0, 0, 0, 0, 0];

    function numberForLevel(level: number) {
      const idx = level - 1;
      counters[idx] += 1;
      for (let i = idx + 1; i < counters.length; i++) counters[i] = 0;

      const parts: number[] = [];
      for (let i = 1; i <= idx; i++) {
        parts.push(counters[i] === 0 ? 0 : counters[i]);
      }
      return `${parts.join(".")}. `;
    }

    function visit(node: HastNode) {
      if (!isElement(node)) {
        for (const child of node.children ?? []) visit(child);
        return;
      }

      if (isHeading(node) && node.tagName) {
        const level = Number.parseInt(node.tagName.slice(1), 10);
        const prefix = numberForLevel(level);

        const firstChild = node.children?.[0];
        const firstText =
          firstChild && firstChild.type === "text"
            ? (firstChild.value ?? "").trim()
            : "";
        const seemsNumbered = /^\d+(?:\.\d+)*\.?\s/.test(firstText);

        if (!seemsNumbered) {
          node.children = [
            { type: "text", value: prefix },
            ...(node.children ?? []),
          ];
        }
      }

      for (const child of node.children ?? []) visit(child);
    }

    visit(tree);
  };
}
