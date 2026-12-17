import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadNewsreader } from "@remotion/google-fonts/Newsreader";
import { loadFont as loadRobotoMono } from "@remotion/google-fonts/RobotoMono";

// Bureau Serif and Bureau Sans are the site's licensed fonts; these are the closest free stand-ins.
const serif = loadNewsreader("normal", { weights: ["300"], subsets: ["latin"] }).fontFamily;
const sans = loadInter("normal", { weights: ["400", "600"], subsets: ["latin"] }).fontFamily;
const mono = loadRobotoMono("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily;

// Colours and fonts from clerq-ip.com, shared with page/template.html.
export const theme = {
  brandName: "Clerq",
  logoUrl: "https://cdn.prod.website-files.com/6a3527e9bbd65884b52a9c28/6a465ba14a18baae3c1e0ec7_clerq-logo.svg",
  serif: `"Bureau Serif", ${serif}, serif`,
  font: `"Bureau Sans", ${sans}, Arial, sans-serif`,
  mono: `"Roboto Mono", ${mono}, monospace`,
  plum: "#2d0e2e",
  pink: "#ff83ad",
  orange: "#ff6e00",
  violet: "#d674ef",
  line: "#e5e0e5",
  navBackground: "#f9f7f9",
  accent: "#ff6e00",
  text: "#ffffff",
  mutedText: "rgba(255, 255, 255, 0.72)",
  captionBackground: "rgba(45, 14, 46, 0.94)",
};

export const buttonGradient = `radial-gradient(circle at 50% 350%, ${theme.pink}, ${theme.orange} 51%, ${theme.violet})`;

// The site's CTA band: a pink-orange glow under an 11 × 6 line grid.
export const background = [
  "linear-gradient(to right, rgba(45, 14, 46, 0.16) 2px, transparent 2px) 0 0 / calc(100% / 11) 100%",
  "linear-gradient(rgba(45, 14, 46, 0.16) 2px, transparent 2px) 0 0 / 100% calc(100% / 6)",
  `radial-gradient(120% 140% at 50% 120%, ${theme.orange}, ${theme.pink} 55%, ${theme.violet})`,
].join(", ");
