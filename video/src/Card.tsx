import type { CSSProperties, ReactNode } from "react";
import { theme } from "./theme";

// The dark panel from the site's "Book a demo" band.
export const Card = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <div
    style={{
      background: theme.plum,
      color: theme.text,
      textAlign: "center",
      width: 1360,
      padding: "120px 80px 128px",
      boxShadow: "0 40px 120px rgba(45, 14, 46, 0.35)",
      ...style,
    }}
  >
    {children}
  </div>
);
