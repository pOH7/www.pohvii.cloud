import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

import matter from "gray-matter";

const root = process.cwd();
const maxFreeWorkerGzipKiB = 3 * 1024;
const staticBundleDir = "bundled-static";

function fail(message) {
  console.error(`FAIL: ${message}`);
  process.exitCode = 1;
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function exists(relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

function readText(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function generateSlug(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function normalizePostId(value) {
  if (typeof value === "string") return value.trim().toLowerCase();
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(Math.trunc(value));
  }
  return "";
}

function toValidDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === "string") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date(0);
}

function getEnglishPostFixtures() {
  const dir = path.join(root, "content", "blog", "en");
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".mdx") || file.endsWith(".md"))
    .map((file) => {
      const raw = fs.readFileSync(path.join(dir, file), "utf8");
      const fallbackSlug = file.replace(/\.(mdx?|MDX?)$/, "");
      const { data } = matter(raw);
      const title = data.title?.trim() || fallbackSlug;
      const id = normalizePostId(data.id);
      return {
        title,
        slug: id ? `${generateSlug(title)}-${id}` : generateSlug(title),
        publishedAt: toValidDate(data.date),
        updatedAt: toValidDate(data.lastModified ?? data.date),
        hasCodeBlock: raw.includes("```"),
      };
    });
}

function walk(dir, predicate, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const absolutePath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(absolutePath, predicate, acc);
    } else if (predicate(absolutePath)) {
      acc.push(absolutePath);
    }
  }
  return acc;
}

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  const output = `${result.stdout}${result.stderr}`;
  if (result.status !== 0) {
    console.error(output);
    throw new Error(`${command} ${args.join(" ")} failed`);
  }
  return output;
}

function assertBuildProducesStaticAssets() {
  const expectedPostsPerPage = 10;
  run("pnpm", ["run", "build"]);

  assert(
    exists("dist/en/index.html") &&
      exists("dist/zh/index.html") &&
      exists("dist/en/blog/index.html") &&
      exists("dist/en/tag/index.html") &&
      exists("dist/en/about/index.html") &&
      exists("dist/en/contact/index.html") &&
      exists("dist/404.html") &&
      exists("dist/rss.xml") &&
      exists("dist/sitemap.xml") &&
      exists("dist/robots.txt"),
    "Astro static build must emit all HTML pages and static feeds into dist/"
  );

  const posts = getEnglishPostFixtures().toSorted(
    (a, b) => b.publishedAt.getTime() - a.publishedAt.getTime()
  );
  const expectedVisible = Math.min(posts.length, expectedPostsPerPage);
  const blogHtml = readText("dist/en/blog/index.html");
  const renderedCount = (blogHtml.match(/<article data-index=/g) ?? []).length;

  assert(
    renderedCount === expectedVisible,
    `English blog index must render ${expectedVisible} visible rows; got ${renderedCount}`
  );
  assert(
    blogHtml.includes(
      `Showing 1-${expectedVisible} of ${posts.length} articles`
    ),
    "English blog index must render the article count summary"
  );

  if (posts.length > expectedPostsPerPage) {
    assert(
      exists("dist/en/blog/page/2/index.html"),
      "Astro static build must emit page 2 of English blog index"
    );
  }

  const codePost = posts.find((post) => post.hasCodeBlock);
  assert(Boolean(codePost), "Expected at least one English post with code");
  if (codePost) {
    const detailPath = `dist/en/blog/${codePost.slug}/index.html`;
    assert(exists(detailPath), `Missing static detail page ${detailPath}`);
    const detailHtml = readText(detailPath);
    assert(
      detailHtml.includes(codePost.title),
      "Blog detail page must render the article title"
    );
    assert(
      detailHtml.includes("data-mdx-code-block"),
      "Blog detail page must render compiled MDX code blocks"
    );
  }
}

function assertWorkerDryRunFitsFreePlan() {
  fs.rmSync(path.join(root, staticBundleDir), { recursive: true, force: true });

  run("pnpm", [
    "exec",
    "wrangler",
    "deploy",
    "--config",
    "wrangler.jsonc",
    "--env",
    "staging",
    "--dry-run",
    "--outdir",
    staticBundleDir,
  ]);

  const bundleRoot = path.join(root, staticBundleDir);
  const workerJsFiles = walk(bundleRoot, (filePath) =>
    filePath.endsWith(".js")
  );
  assert(
    workerJsFiles.length > 0,
    "wrangler dry-run must emit a Worker script"
  );

  const workerGzipKiB =
    workerJsFiles.reduce(
      (total, filePath) =>
        total + zlib.gzipSync(fs.readFileSync(filePath)).byteLength,
      0
    ) / 1024;

  assert(
    workerGzipKiB <= maxFreeWorkerGzipKiB,
    `Worker script gzip size must fit the ${maxFreeWorkerGzipKiB} KiB free limit; got ${workerGzipKiB.toFixed(2)} KiB`
  );
}

assertBuildProducesStaticAssets();
assertWorkerDryRunFitsFreePlan();

if (!process.exitCode) {
  process.stdout.write("Static Astro blog verification passed.\n");
}
