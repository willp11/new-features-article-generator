import { theme } from "./theme";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Caption } from "./Caption";
import { Cursor } from "./Cursor";
import type { Box, Point, Scene } from "./schema";
import { HEIGHT, SCENE_TIMING, WIDTH } from "./timing";

const FRAME_WIDTH = 1600;
const TOOLBAR = 44;
const MAX_ZOOM = 2.5;

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/** The zoom level and top-left view origin that centre `zoom` in the frame. */
function zoomView(zoom: Box, viewport: { width: number; height: number }) {
  const z = clamp(Math.min(viewport.width / zoom.width, viewport.height / zoom.height), 1, MAX_ZOOM);
  const w = viewport.width / z;
  const h = viewport.height / z;
  return {
    z,
    ox: clamp(zoom.x + zoom.width / 2 - w / 2, 0, viewport.width - w),
    oy: clamp(zoom.y + zoom.height / 2 - h / 2, 0, viewport.height - h),
  };
}

export const SceneView = ({
  scene,
  viewport,
  cursorFrom,
}: {
  scene: Scene;
  viewport: { width: number; height: number };
  cursorFrom: Point;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = SCENE_TIMING;

  const contentHeight = (FRAME_WIDTH * viewport.height) / viewport.width;
  const left = (WIDTH - FRAME_WIDTH) / 2;
  const top = (HEIGHT - contentHeight - TOOLBAR) / 2;
  const base = FRAME_WIDTH / viewport.width;

  const zoomProgress = scene.zoom
    ? spring({ frame: frame - t.zoomStart, fps, config: { damping: 200 }, durationInFrames: 36 })
    : 0;
  const target = scene.zoom ? zoomView(scene.zoom, viewport) : { z: 1, ox: 0, oy: 0 };
  const z = interpolate(zoomProgress, [0, 1], [1, target.z]);
  const ox = interpolate(zoomProgress, [0, 1], [0, target.ox]);
  const oy = interpolate(zoomProgress, [0, 1], [0, target.oy]);
  const toScreen = (p: Point) => ({
    x: left + base * z * (p.x - ox),
    y: top + TOOLBAR + base * z * (p.y - oy),
  });

  const cursorProgress = spring({
    frame: frame - t.cursorStart,
    fps,
    config: { damping: 200 },
    durationInFrames: t.cursorEnd - t.cursorStart,
  });
  const cursorAt = scene.cursor
    ? toScreen({
        x: interpolate(cursorProgress, [0, 1], [cursorFrom.x, scene.cursor.to.x]),
        y: interpolate(cursorProgress, [0, 1], [cursorFrom.y, scene.cursor.to.y]),
      })
    : null;

  const opacity = interpolate(frame, [0, t.fadeIn], [0, 1], { extrapolateRight: "clamp" });
  const afterOpacity = interpolate(frame, [t.afterIn, t.afterIn + t.afterFade], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const imageStyle = {
    position: "absolute",
    width: viewport.width,
    height: viewport.height,
    transformOrigin: "0 0",
    transform: `scale(${base * z}) translate(${-ox}px, ${-oy}px)`,
  } as const;

  return (
    <AbsoluteFill style={{ opacity }}>
      <div
        style={{
          position: "absolute",
          left,
          top,
          width: FRAME_WIDTH,
          height: contentHeight + TOOLBAR,
          borderRadius: 12,
          overflow: "hidden",
          background: "#ffffff",
          boxShadow: "0 40px 120px rgba(45, 14, 46, 0.45)",
        }}
      >
        <div style={{ height: TOOLBAR, background: theme.navBackground, borderBottom: `1px solid ${theme.line}`, boxSizing: "border-box", display: "flex", alignItems: "center", gap: 8, paddingLeft: 18 }}>
          {[theme.pink, theme.orange, theme.violet].map((c) => (
            <div key={c} style={{ width: 13, height: 13, borderRadius: 999, background: c }} />
          ))}
          <div style={{ marginLeft: 24, width: 520, height: 24, borderRadius: 6, background: "#ffffff", border: `1px solid ${theme.line}` }} />
        </div>
        <div style={{ position: "relative", width: FRAME_WIDTH, height: contentHeight, overflow: "hidden" }}>
          <Img src={staticFile(scene.image)} style={imageStyle} />
          {scene.afterImage ? (
            <Img src={staticFile(scene.afterImage)} style={{ ...imageStyle, opacity: afterOpacity }} />
          ) : null}
        </div>
      </div>
      {cursorAt ? <Cursor x={cursorAt.x} y={cursorAt.y} clickAt={scene.cursor?.click ? t.click : null} /> : null}
      <Caption text={scene.caption} startFrame={t.captionIn} />
    </AbsoluteFill>
  );
};
