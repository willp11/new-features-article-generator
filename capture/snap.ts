import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium, type Locator, type Page } from "playwright";
import { AUTH_STATE } from "./env.ts";

export const VIEWPORT = { width: 1920, height: 1080 };
export const SCALE = 2;

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type StepAction = "click" | "type" | "hover" | "none";

export interface ManifestStep {
  name: string;
  /** Relative to the run folder, e.g. "shots/02-select-all.png". */
  image: string;
  /** The element the viewer should look at, in viewport CSS pixels. */
  focus: Box | null;
  /** What the cursor does to `focus` after this screenshot. */
  action: StepAction;
  hint?: string;
}

export interface Manifest {
  viewport: { width: number; height: number; scale: number };
  steps: ManifestStep[];
}

export interface SnapOptions {
  focus?: Locator;
  action?: StepAction;
  /** A short note for the caption writer: what this step shows. */
  hint?: string;
  /** Extra wait after the page settles, for animations. */
  settleMs?: number;
}

export interface CaptureOptions {
  /** The run folder, e.g. "out/bulk-export". */
  outDir: string;
  baseURL?: string;
  /** Saved session to start from; false starts signed out. */
  storageState?: string | false;
}

/**
 * Starts a capture session. Each `snap()` is taken BEFORE its action: it shows
 * the screen with the element about to be used, and the next snap shows the
 * result. The video's cursor then moves to `focus` and performs `action`.
 */
export async function startCapture(options: CaptureOptions): Promise<{
  page: Page;
  snap: (name: string, snapOptions?: SnapOptions) => Promise<ManifestStep>;
  finish: () => Promise<Manifest>;
}> {
  const storageState = options.storageState ?? AUTH_STATE;
  if (storageState && !existsSync(storageState)) {
    throw new Error(`No saved session at ${storageState}. Run "pnpm auth" first.`);
  }

  await mkdir(join(options.outDir, "shots"), { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: SCALE,
    baseURL: options.baseURL,
    storageState: storageState || undefined,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const manifest: Manifest = { viewport: { ...VIEWPORT, scale: SCALE }, steps: [] };
  const manifestPath = join(options.outDir, "manifest.json");

  async function snap(name: string, snapOptions: SnapOptions = {}): Promise<ManifestStep> {
    await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(snapOptions.settleMs ?? 300);

    let focus: Box | null = null;
    if (snapOptions.focus) {
      await snapOptions.focus.scrollIntoViewIfNeeded();
      const box = await snapOptions.focus.boundingBox();
      if (!box) throw new Error(`snap("${name}"): the focus element is not visible`);
      focus = {
        x: Math.round(box.x),
        y: Math.round(box.y),
        width: Math.round(box.width),
        height: Math.round(box.height),
      };
    }

    const index = String(manifest.steps.length + 1).padStart(2, "0");
    const image = `shots/${index}-${name}.png`;
    await page.screenshot({ path: join(options.outDir, image) });

    const step: ManifestStep = {
      name,
      image,
      focus,
      action: snapOptions.action ?? (focus ? "click" : "none"),
      hint: snapOptions.hint,
    };
    manifest.steps.push(step);
    await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
    return step;
  }

  async function finish(): Promise<Manifest> {
    await browser.close();
    return manifest;
  }

  return { page, snap, finish };
}
