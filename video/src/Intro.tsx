import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "./theme";

export const Intro = ({ title, subtitle }: { title: string; subtitle?: string }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });
  const exit = interpolate(frame, [durationInFrames - 10, durationInFrames], [1, 0], { extrapolateLeft: "clamp" });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: exit }}>
      <div style={{ transform: `translateY(${(1 - enter) * 40}px)`, opacity: enter, textAlign: "center" }}>
        <div
          style={{
            display: "inline-block",
            padding: "10px 24px",
            borderRadius: 999,
            background: "rgba(255, 255, 255, 0.12)",
            color: theme.mutedText,
            fontSize: 30,
            fontWeight: 600,
            letterSpacing: 2,
            textTransform: "uppercase",
          }}
        >
          New in {theme.brandName}
        </div>
        <div style={{ color: theme.text, fontSize: 120, fontWeight: 800, marginTop: 32, letterSpacing: -2 }}>{title}</div>
        {subtitle ? <div style={{ color: theme.mutedText, fontSize: 44, marginTop: 20 }}>{subtitle}</div> : null}
      </div>
    </AbsoluteFill>
  );
};
