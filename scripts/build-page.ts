// Builds out/<slug>/index.html from out/<slug>/article.md and page/template.html.
// Usage: pnpm page <slug>
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import { theme } from "../video/src/theme.ts";

const slug = process.argv[2];
if (!slug) {
  console.error("Usage: pnpm page <slug>");
  process.exit(1);
}
const dir = join("out", slug);

const { data, content } = matter(await readFile(join(dir, "article.md"), "utf8"));
for (const key of ["title", "summary", "date"]) {
  if (!data[key]) {
    console.error(`article.md frontmatter is missing "${key}"`);
    process.exit(1);
  }
}

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const date = new Date(data.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const video = String(data.video ?? "demo.mp4");
if (!existsSync(join(dir, video))) console.warn(`Warning: ${video} is not in ${dir} yet`);

const values: Record<string, string> = {
  brand: escape(theme.brandName),
  title: escape(String(data.title)),
  summary: escape(String(data.summary)),
  date: escape(date),
  author: escape(String(data.author ?? `The ${theme.brandName} team`)),
  year: String(new Date().getFullYear()),
  logo: escape(theme.logoUrl),
  video: escape(video),
  body: await marked.parse(content),
};

const template = await readFile("page/template.html", "utf8");
const html = template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => values[key] ?? "");
await writeFile(join(dir, "index.html"), html);
console.log(`Wrote ${join(dir, "index.html")}`);
