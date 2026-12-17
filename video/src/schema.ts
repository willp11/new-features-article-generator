import { z } from "zod";

const box = z.object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() });
const point = z.object({ x: z.number(), y: z.number() });

export const sceneSchema = z.object({
  /** Path inside the run folder, e.g. "shots/02-select-all.png". */
  image: z.string(),
  /** The same screen just after the action (the manifest step's `after`); the scene cuts to it right after the click. */
  afterImage: z.string().optional(),
  caption: z.string().max(70),
  /** Where the cursor ends up, in screenshot viewport pixels. */
  cursor: z.object({ to: point, click: z.boolean().optional() }).optional(),
  /** Region to zoom into, in screenshot viewport pixels. */
  zoom: box.optional(),
  durationInFrames: z.number().int().min(45).max(450),
});

export const featureDemoSchema = z.object({
  title: z.string().max(40),
  subtitle: z.string().max(80).optional(),
  /** Screenshot viewport in CSS pixels; defaults to 1920x1080. */
  viewport: z.object({ width: z.number(), height: z.number() }).optional(),
  scenes: z.array(sceneSchema).min(1).max(12),
  outro: z.object({ cta: z.string().max(60), url: z.string().optional() }),
});

export type Scene = z.infer<typeof sceneSchema>;
export type FeatureDemoProps = z.infer<typeof featureDemoSchema>;
export type Point = z.infer<typeof point>;
export type Box = z.infer<typeof box>;
