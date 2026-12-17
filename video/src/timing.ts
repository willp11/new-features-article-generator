import type { FeatureDemoProps } from "./schema";

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const INTRO_FRAMES = 60;
export const OUTRO_FRAMES = 75;

/** Within a scene: when the zoom, cursor move and click happen. */
export const SCENE_TIMING = { fadeIn: 8, zoomStart: 6, cursorStart: 20, cursorEnd: 50, click: 54, afterIn: 58, afterFade: 6, captionIn: 10 };

export function sceneStarts(props: FeatureDemoProps): number[] {
  let t = INTRO_FRAMES;
  return props.scenes.map((scene) => {
    const start = t;
    t += scene.durationInFrames;
    return start;
  });
}

export function totalFrames(props: FeatureDemoProps): number {
  return INTRO_FRAMES + props.scenes.reduce((sum, s) => sum + s.durationInFrames, 0) + OUTRO_FRAMES;
}
