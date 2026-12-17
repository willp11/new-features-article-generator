import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "./theme";

export const Caption = ({ text, startFrame }: { text: string; startFrame: number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - startFrame, fps, config: { damping: 200 } });

  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 64, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          opacity: enter,
          transform: `translateY(${(1 - enter) * 24}px)`,
          padding: "20px 40px",
          borderRadius: 12,
          background: theme.captionBackground,
          color: theme.text,
          fontSize: 44,
          fontWeight: 400,
          boxShadow: "0 12px 40px rgba(45, 14, 46, 0.4)",
        }}
      >
        {text}
      </div>
    </div>
  );
};
