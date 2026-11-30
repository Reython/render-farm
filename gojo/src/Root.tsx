import React from "react";
import { Composition, Sequence } from "remotion";
import { RengokuShort, RengokuTest, RENGOKU_FRAMES, TEST_FRAMES } from "./videos/rengoku/Bridge";
import { GojoAizenShort, GOJO_AIZEN_FRAMES, GOJO_AIZEN_FPS } from "./videos/gojoaizen/GojoAizen";

// Two-part split of the 67 s master at frame 1202 (user decision, 2026-11-30):
// Part 1 = master frames 0..1201 (1202 frames, 40.067 s), Part 2 = master
// frames 1202..2009 (808 frames, 26.933 s). The component is frame-driven by
// useCurrentFrame() throughout (GojoAizenShort top level, Inner, Subs via the
// frame prop), so Part 1 is just the same component in a shorter composition,
// and Part 2 shifts the frame origin with a negative-from Sequence: at
// composition frame 0 the Sequence-local frame is 0 - (-1202) = 1202, running
// to 1202 + 807 = 2009 at composition frame 807. The Sequence's own
// durationInFrames counts from its negative start, so it must span the 1202
// skipped frames plus the 808 shown ones = GOJO_AIZEN_FRAMES (2010); its
// interval is [-1202, 808), exactly covering this composition.
const GOJO_SPLIT_FRAME = 1202;

const GojoAizenPart2Comp: React.FC = () => (
  <Sequence from={-GOJO_SPLIT_FRAME} durationInFrames={GOJO_AIZEN_FRAMES}>
    <GojoAizenShort />
  </Sequence>
);

// Rengoku demon episode: generated plates + code animation (cameras, embers,
// captions) in Remotion, locked narration mix. Full comp + S1/S5 motion test.
export const Root: React.FC = () => (
  <>
    <Composition id="RengokuShort" component={RengokuShort} durationInFrames={RENGOKU_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RengokuTest" component={RengokuTest} durationInFrames={TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GojoAizenShort" component={GojoAizenShort} durationInFrames={GOJO_AIZEN_FRAMES} fps={GOJO_AIZEN_FPS} width={1080} height={1920} />
    <Composition id="GojoAizenShort2K" component={GojoAizenShort} durationInFrames={GOJO_AIZEN_FRAMES} fps={GOJO_AIZEN_FPS} width={1440} height={2560} />
    <Composition id="GojoAizenPart1" component={GojoAizenShort} durationInFrames={GOJO_SPLIT_FRAME} fps={GOJO_AIZEN_FPS} width={1080} height={1920} />
    <Composition id="GojoAizenPart2" component={GojoAizenPart2Comp} durationInFrames={GOJO_AIZEN_FRAMES - GOJO_SPLIT_FRAME} fps={GOJO_AIZEN_FPS} width={1080} height={1920} />
  </>
);
