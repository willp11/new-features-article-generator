import { AbsoluteFill, Series } from "remotion";
import { Intro } from "./Intro";
import { Outro } from "./Outro";
import { SceneView } from "./SceneView";
import type { FeatureDemoProps, Point } from "./schema";
import { background, theme } from "./theme";
import { INTRO_FRAMES, OUTRO_FRAMES } from "./timing";

export const FeatureDemo = (props: FeatureDemoProps) => {
  const viewport = props.viewport ?? { width: 1920, height: 1080 };
  let cursorFrom: Point = { x: viewport.width / 2, y: viewport.height / 2 };

  return (
    <AbsoluteFill style={{ background, fontFamily: theme.font }}>
      <Series>
        <Series.Sequence durationInFrames={INTRO_FRAMES}>
          <Intro title={props.title} subtitle={props.subtitle} />
        </Series.Sequence>
        {props.scenes.map((scene, i) => {
          const from = cursorFrom;
          if (scene.cursor) cursorFrom = scene.cursor.to;
          return (
            <Series.Sequence key={i} durationInFrames={scene.durationInFrames}>
              <SceneView scene={scene} viewport={viewport} cursorFrom={from} />
            </Series.Sequence>
          );
        })}
        <Series.Sequence durationInFrames={OUTRO_FRAMES}>
          <Outro cta={props.outro.cta} url={props.outro.url} />
        </Series.Sequence>
      </Series>
    </AbsoluteFill>
  );
};
