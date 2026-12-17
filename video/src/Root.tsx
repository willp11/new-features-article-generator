import { Composition } from "remotion";
import { FeatureDemo } from "./FeatureDemo";
import { featureDemoSchema, type FeatureDemoProps } from "./schema";
import { FPS, HEIGHT, totalFrames, WIDTH } from "./timing";

const sampleProps: FeatureDemoProps = {
  title: "Sample feature",
  subtitle: "Render a real run with: pnpm render <slug>",
  scenes: [{ image: "shots/01-start.png", caption: "Open the page", durationInFrames: 90 }],
  outro: { cta: "Available now" },
};

export const Root = () => (
  <Composition
    id="FeatureDemo"
    component={FeatureDemo}
    schema={featureDemoSchema}
    defaultProps={sampleProps}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    durationInFrames={totalFrames(sampleProps)}
    calculateMetadata={({ props }) => ({ durationInFrames: totalFrames(props) })}
  />
);
