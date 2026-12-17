import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Card } from "./Card";
import { theme } from "./theme";

export const Intro = ({ title, subtitle }: { title: string; subtitle?: string }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });
  const exit = interpolate(frame, [durationInFrames - 10, durationInFrames], [1, 0], { extrapolateLeft: "clamp" });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: exit }}>
      <Card style={{ transform: `translateY(${(1 - enter) * 40}px)`, opacity: enter }}>
        <div style={{ fontFamily: theme.mono, fontSize: 30, letterSpacing: 3.4, textTransform: "uppercase", color: theme.pink }}>
          New in {theme.brandName}
        </div>
        <div style={{ fontFamily: theme.serif, fontWeight: 300, fontSize: 132, lineHeight: 1, letterSpacing: "-0.03em", marginTop: 40 }}>
          {title}
        </div>
        {subtitle ? <div style={{ color: theme.mutedText, fontSize: 44, marginTop: 36 }}>{subtitle}</div> : null}
      </Card>
    </AbsoluteFill>
  );
};
