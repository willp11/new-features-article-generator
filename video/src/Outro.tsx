import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Card } from "./Card";
import { buttonGradient, theme } from "./theme";

export const Outro = ({ cta, url }: { cta: string; url?: string }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <Card style={{ opacity: enter, transform: `scale(${0.94 + enter * 0.06})` }}>
        <div style={{ fontFamily: theme.serif, fontWeight: 300, fontSize: 104, lineHeight: 1.05, letterSpacing: "-0.03em" }}>{cta}</div>
        {url ? (
          <div
            style={{
              display: "inline-block",
              marginTop: 56,
              padding: "20px 44px",
              borderRadius: 14,
              background: buttonGradient,
              fontSize: 40,
            }}
          >
            {url} →
          </div>
        ) : null}
        <div style={{ fontFamily: theme.mono, fontSize: 30, letterSpacing: 3.4, textTransform: "uppercase", color: theme.mutedText, marginTop: 64 }}>
          {theme.brandName}
        </div>
      </Card>
    </AbsoluteFill>
  );
};
