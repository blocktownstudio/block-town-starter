import React from "react";
import { Composition } from "remotion";
import { Starter, STARTER_FRAMES } from "./episodes/starter/Starter";

// Register every episode section here. Composition ids may not contain "_".
export const Root: React.FC = () => (
  <>
    <Composition id="Starter" component={Starter} durationInFrames={STARTER_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
