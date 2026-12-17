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
  /** A screenshot taken just after the action, from `snapAfter()`. */
  after?: string;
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
  /**
   * How to scroll before the shot. By default `focus` is scrolled into view only if it is
   * off screen. Pass `{ block: "center" }` to place it, `{ to, block: "start" }` to scroll
   * another element (say, the first of the rows you just changed) to the top of its
   * scroll container instead, or `false` to leave the page as it is.
   */
  scroll?: false | { to?: Locator; block?: "start" | "center" | "end" | "nearest" };
  /** Leave the mouse where the script put it, for example to keep a hover menu open. */
  keepPointer?: boolean;
}

export interface AfterOptions {
  settleMs?: number;
  /** Defaults to true when the step's action is "hover", so the hover state stays visible. */
  keepPointer?: boolean;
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
  snapAfter: (afterOptions?: AfterOptions) => Promise<ManifestStep>;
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

  async function settle(settleMs = 300, keepPointer = false) {
    await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
    await page.evaluate(() => document.fonts.ready);
    // The script's own clicks leave the pointer over an element, which then shows a hover
    // state that the video's cursor doesn't explain. Move it out of the viewport.
    if (!keepPointer) await page.mouse.move(-10, -10);
    await page.waitForTimeout(settleMs);
  }

  async function snap(name: string, snapOptions: SnapOptions = {}): Promise<ManifestStep> {
    const { scroll } = snapOptions;
    if (scroll) {
      const target = scroll.to ?? snapOptions.focus;
      if (!target) throw new Error(`snap("${name}"): scroll needs a "to" locator or a focus`);
      await target.evaluate((el, block) => el.scrollIntoView({ block }), scroll.block ?? "nearest");
    } else if (scroll === undefined && snapOptions.focus) {
      await snapOptions.focus.scrollIntoViewIfNeeded();
    }
    await settle(snapOptions.settleMs, snapOptions.keepPointer);

    let focus: Box | null = null;
    if (snapOptions.focus) {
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

  /**
   * Screenshots the result of the last snap's action, for the video to cut to right after
   * the click. Use it when the next snap won't show that result where the viewer is
   * looking: a ticked checkbox, a toggled switch, an opened menu.
   */
  async function snapAfter(afterOptions: AfterOptions = {}): Promise<ManifestStep> {
    const step = manifest.steps.at(-1);
    if (!step) throw new Error("snapAfter() needs a snap() before it");
    await settle(afterOptions.settleMs, afterOptions.keepPointer ?? step.action === "hover");
    step.after = step.image.replace(/\.png$/, "-after.png");
    await page.screenshot({ path: join(options.outDir, step.after) });
    await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
    return step;
  }

  async function finish(): Promise<Manifest> {
    await browser.close();
    return manifest;
  }

  return { page, snap, snapAfter, finish };
}
