import React from "react";
import { Composition } from "remotion";
import { RengokuShort, RengokuTest, RENGOKU_FRAMES, TEST_FRAMES } from "./videos/rengoku/Bridge";
import { DuelShort, DUEL_FRAMES } from "./videos/duel/Duel";

// Rengoku demon episode: generated plates + code animation (cameras, embers,
// captions) in Remotion, locked narration mix. Full comp + S1/S5 motion test.
export const Root: React.FC = () => (
  <>
    <Composition id="RengokuShort" component={RengokuShort} durationInFrames={RENGOKU_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RengokuTest" component={RengokuTest} durationInFrames={TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DuelShort" component={DuelShort} durationInFrames={DUEL_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
