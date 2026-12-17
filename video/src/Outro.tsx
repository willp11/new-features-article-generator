import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "./theme";

export const Outro = ({ cta, url }: { cta: string; url?: string }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ opacity: enter, transform: `scale(${0.92 + enter * 0.08})`, textAlign: "center" }}>
        <div style={{ color: theme.text, fontSize: 96, fontWeight: 800, letterSpacing: -1 }}>{cta}</div>
        {url ? <div style={{ color: theme.accent, fontSize: 44, marginTop: 28, fontWeight: 600 }}>{url}</div> : null}
        <div style={{ color: theme.mutedText, fontSize: 36, marginTop: 48, fontWeight: 700 }}>{theme.brandName}</div>
      </div>
    </AbsoluteFill>
  );
};
