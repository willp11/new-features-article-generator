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

// Screenshot viewport in CSS pixels, for crop boxes.
const manifestPath = join(dir, "manifest.json");
const viewport: { width: number; height: number } = existsSync(manifestPath)
  ? JSON.parse(await readFile(manifestPath, "utf8")).viewport
  : { width: 1920, height: 1080 };

// ![alt](shots/02-x.png#crop=x,y,width,height) shows only that region of the screenshot, in
// viewport pixels like a scene's zoom box. Cropped with CSS so the image file is unchanged.
marked.use({
  renderer: {
    image({ href, title, text }) {
      const match = /^(.*)#crop=(\d+),(\d+),(\d+),(\d+)$/.exec(href);
      if (!match) return false;
      const [, src, x, y, w, h] = match.map((v, i) => (i < 2 ? v : Number(v))) as [string, string, number, number, number, number];
      const pct = (n: number) => `${+(n * 100).toFixed(4)}%`;
      const titleAttr = title ? ` title="${escape(title)}"` : "";
      return (
        `<span class="crop" style="display:block;position:relative;overflow:hidden;aspect-ratio:${w}/${h};margin:40px auto">` +
        `<img src="${escape(src)}" alt="${escape(text)}"${titleAttr} style="position:absolute;max-width:none;height:auto;margin:0;` +
        `width:${pct(viewport.width / w)};left:${pct(-x / w)};top:${pct(-y / h)}"></span>`
      );
    },
  },
});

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
