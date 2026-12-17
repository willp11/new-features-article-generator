import { interpolate, useCurrentFrame } from "remotion";
import { theme } from "./theme";

export const Cursor = ({ x, y, clickAt }: { x: number; y: number; clickAt: number | null }) => {
  const frame = useCurrentFrame();
  const sinceClick = clickAt === null ? -1 : frame - clickAt;
  const pressed = sinceClick >= 0 && sinceClick < 6;
  const ripple = sinceClick >= 0 && sinceClick <= 20;
  const rippleRadius = interpolate(sinceClick, [0, 20], [8, 56], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const rippleOpacity = interpolate(sinceClick, [0, 20], [0.7, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <>
      {ripple ? (
        <div
          style={{
            position: "absolute",
            left: x - rippleRadius,
            top: y - rippleRadius,
            width: rippleRadius * 2,
            height: rippleRadius * 2,
            borderRadius: 999,
            border: `5px solid ${theme.accent}`,
            opacity: rippleOpacity,
          }}
        />
      ) : null}
      <svg
        width={44}
        height={44}
        viewBox="0 0 24 24"
        style={{
          position: "absolute",
          left: x - 10,
          top: y - 6,
          transform: `scale(${pressed ? 0.85 : 1})`,
          transformOrigin: "10px 6px",
          filter: "drop-shadow(0 4px 8px rgba(0, 0, 0, 0.35))",
        }}
      >
        <path d="M5.5 3.2 L5.5 19.6 L9.6 15.6 L12.4 21.4 L15.2 20.1 L12.5 14.4 L18.3 14.4 Z" fill="#111" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    </>
  );
};
