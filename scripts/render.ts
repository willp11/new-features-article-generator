// Renders a run's demo video, or one still per scene for a quick check.
// Usage: pnpm render <slug> [--stills]
import { existsSync } from "node:fs";
import { mkdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { featureDemoSchema } from "../video/src/schema.ts";
import { INTRO_FRAMES, SCENE_TIMING, sceneStarts } from "../video/src/timing.ts";

const [slug, ...flags] = process.argv.slice(2);
if (!slug) {
  console.error("Usage: pnpm render <slug> [--stills]");
  process.exit(1);
}
const dir = resolve("out", slug);

const parsed = featureDemoSchema.safeParse(JSON.parse(await readFile(join(dir, "props.json"), "utf8")));
if (!parsed.success) {
  console.error("props.json does not match the schema:");
  for (const issue of parsed.error.issues) console.error(`  ${issue.path.join(".")}: ${issue.message}`);
  process.exit(1);
}
const props = parsed.data;
const missing = props.scenes
  .flatMap((s) => (s.afterImage ? [s.image, s.afterImage] : [s.image]))
  .filter((image) => !existsSync(join(dir, image)));
if (missing.length) {
  console.error(`Missing images in ${dir}: ${missing.join(", ")}`);
  process.exit(1);
}

const serveUrl = await bundle({ entryPoint: resolve("video/index.ts"), publicDir: dir });
const composition = await selectComposition({ serveUrl, id: "FeatureDemo", inputProps: props });

if (flags.includes("--stills")) {
  await mkdir(join(dir, "stills"), { recursive: true });
  const starts = sceneStarts(props);
  const stills: [string, number][] = [
    // Once the intro has settled, before it fades out.
    ["intro", INTRO_FRAMES - 15],
    ...props.scenes.map((scene, i): [string, number] => [
      `scene-${String(i + 1).padStart(2, "0")}`,
      // After the zoom, cursor move and click have played out.
      starts[i] + Math.min(scene.durationInFrames - 1, SCENE_TIMING.click + 12),
    ]),
    ["outro", composition.durationInFrames - 1],
  ];
  for (const [name, frame] of stills) {
    const output = join(dir, "stills", `${name}.png`);
    await renderStill({ composition, serveUrl, output, frame, inputProps: props });
    console.log(`Wrote ${output}`);
  }
} else {
  const outputLocation = join(dir, "demo.mp4");
  let lastPercent = -1;
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation,
    inputProps: props,
    jpegQuality: 92,
    onProgress: ({ progress }) => {
      const percent = Math.floor(progress * 10) * 10;
      if (percent !== lastPercent) console.log(`Rendering ${percent}%`);
      lastPercent = percent;
    },
  });
  console.log(`Wrote ${outputLocation}`);
}
