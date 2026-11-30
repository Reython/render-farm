// Gojo and Aizen as flat ink-outline cards, drawn with the template Pen in the 600 x 1000 design space
// (soles at y = 975), the same space cast.ts BODY geometry expects.
// Deliberate, documented deviation from the style bible: these are 4.2 head-heights, not 3.5, because they are
// adult shonen fighters in long coats. Everything else follows the bible: superellipse bean heads via blobPts,
// plum ink, thick-thin outline via inkRing, painted crescents via shadedFill / gradFill, no blush, no catchlights.
import { Pen, INK, blobPts, shade, mix, Blob } from "../../toon";
import type { GojoPose, AizenPose } from "./story";

type P2 = [number, number];

// palettes. Both read as rim-lit silhouettes against the sunset, so the coats are high-value and the
// shadow colours lean violet rather than grey.
const G_COAT = "#eef2f6", G_COAT_SH = "#9fa9bd", G_HAIR = "#f8fafc", G_HAIR_SH = "#c9d2e0", G_BAND = "#2b2340";
const A_COAT = "#f4f1ea", A_COAT_SH = "#b3a898", A_HAIR = "#4a3b33", A_HAIR_SH = "#2f251f", A_OPEN = "#6d5a4e";
const SKIN = "#f2cfae";
const SKIN_SH = shade(SKIN, 0.82);

/** canvas angle the light comes FROM: the sun sits low behind and camera-left, so the lit edge is upper-left */
const LIGHT = -2.25;

const headBlob = (seed: number, a: number, b: number): Blob => ({
  a, b, nTop: 1.75, nBot: 2.3, egg: -0.12, asym: 0.045, rot: 0, noise: 0.012, seed,
});

// ---------------- Gojo ----------------
// Reads: tall narrow silhouette, high-collar coat, three flat hair spikes, one dark blindfold bar.
export const drawGojo = (p: Pen, pose: GojoPose) => {
  p.ol = 11;
  const armUp = pose === "charge" || pose === "seal";
  const kneel = false;

  // legs
  const legL: P2[] = [[258, 596], [302, 596], [308, 975], [252, 975]];
  const legR: P2[] = [[302, 596], [346, 596], [354, 975], [300, 975]];
  p.poly(legL, G_COAT_SH, 9);
  p.poly(legR, shade(G_COAT_SH, 0.92), 9);

  // coat: narrow through the chest, flaring at the hem
  const coat: P2[] = [
    [238, 300], [364, 300], [392, 620], [374, 700], [228, 700], [210, 620],
  ];
  p.gradFill(coat, G_COAT, G_COAT_SH, LIGHT, 0.26);
  p.inkRing(coat, 12, LIGHT + Math.PI, 0.45);

  // open seam down the front, so the coat reads as a coat even in silhouette
  p.band([[300, 318], [300, 668]], shade(G_COAT_SH, 0.86), 7, 2);

  // high collar
  const collar: P2[] = [[248, 312], [300, 266], [354, 312], [334, 332], [266, 332]];
  p.poly(collar, G_COAT, 10);

  // arms
  if (armUp) {
    const armL: P2[] = [[242, 330], [198, 418], [152, 468], [130, 440], [176, 384], [216, 316]];
    const armR: P2[] = [[360, 330], [404, 418], [450, 468], [472, 440], [426, 384], [386, 316]];
    p.poly(armL, G_COAT, 10);
    p.poly(armR, shade(G_COAT, 0.93), 10);
    p.ell(138, 456, 25, 25, SKIN, 9);
    p.ell(464, 456, 25, 25, SKIN_SH, 9);
  } else {
    p.poly([[242, 330], [216, 556], [254, 562], [274, 340]], G_COAT, 10);
    p.poly([[360, 330], [386, 556], [348, 562], [328, 340]], shade(G_COAT, 0.93), 10);
  }

  // head
  const head = blobPts(300, 206, headBlob(3, 72, 82)) as P2[];
  p.shadedFill(head, SKIN, SKIN_SH, LIGHT, 82, 0.45);
  p.inkRing(head, 13, LIGHT + Math.PI, 0.5);

  // hair: three flat spikes as one shape
  const hair: P2[] = [
    [226, 198], [242, 92], [286, 150], [300, 74], [332, 148], [370, 94], [378, 200], [300, 162],
  ];
  p.shadedFill(hair, G_HAIR, G_HAIR_SH, LIGHT, 100, 0.4);
  p.inkRing(hair, 11, LIGHT + Math.PI, 0.4);

  // blindfold bar: the single strongest read
  p.poly([[222, 194], [380, 186], [382, 226], [224, 234]], G_BAND, 8);
  p.band([[222, 206], [380, 198]], mix(G_BAND, "#6a5ea0", 0.45), 5, 0);

  // mouth: flat and confident
  p.stroke([[282, 262], [320, 260]], 7);

  // two-finger seal in front of the chest
  if (pose === "seal") {
    p.poly([[286, 392], [314, 392], [316, 316], [284, 316]], SKIN_SH, 9);
    p.stroke([[300, 320], [300, 388]], 5);
  }
  // victor: coat hem lifted on one side, weight on the back foot
  if (pose === "victor") {
    p.poly([[374, 700], [404, 742], [360, 736]], G_COAT_SH, 9);
  }
  if (kneel) return;
};

// ---------------- Aizen ----------------
// Reads: broad shoulders, open long coat, swept-back hair with one loose strand, calm flat mouth.
export const drawAizen = (p: Pen, pose: AizenPose) => {
  p.ol = 11;
  const dy = pose === "kneel" ? 118 : 0;
  const folded = pose === "folded" || pose === "frozen";
  const Y = (y: number): number => y + dy;

  // legs
  p.poly([[250, Y(606)], [300, Y(606)], [302, 975], [242, 975]], A_COAT_SH, 9);
  p.poly([[302, Y(606)], [354, Y(606)], [364, 975], [304, 975]], shade(A_COAT_SH, 0.92), 9);

  // body: broader than Gojo's
  const coat: P2[] = [
    [214, Y(306)], [388, Y(306)], [412, Y(636)], [388, Y(712)], [214, Y(712)], [190, Y(636)],
  ];
  p.gradFill(coat, A_COAT, A_COAT_SH, LIGHT, 0.24);
  p.inkRing(coat, 12, LIGHT + Math.PI, 0.45);

  // open front: a dark V that survives at silhouette size
  p.poly([[268, Y(310)], [334, Y(310)], [302, Y(472)]], A_OPEN, 8);

  // arms
  if (folded) {
    p.poly([[222, Y(350)], [380, Y(406)], [372, Y(450)], [214, Y(396)]], A_COAT, 10);
    p.poly([[380, Y(352)], [224, Y(410)], [232, Y(454)], [388, Y(398)]], shade(A_COAT, 0.9), 10);
  } else {
    p.poly([[222, Y(340)], [196, Y(576)], [238, Y(584)], [258, Y(352)]], A_COAT, 10);
    p.poly([[380, Y(340)], [406, Y(576)], [364, Y(584)], [344, Y(352)]], shade(A_COAT, 0.93), 10);
  }

  // head
  const head = blobPts(300, Y(212), headBlob(5, 74, 84)) as P2[];
  p.shadedFill(head, SKIN, SKIN_SH, LIGHT, 84, 0.45);
  p.inkRing(head, 13, LIGHT + Math.PI, 0.5);

  // hair swept back
  const hair: P2[] = [
    [226, Y(208)], [238, Y(130)], [300, Y(100)], [366, Y(132)], [376, Y(210)], [330, Y(168)], [270, Y(168)],
  ];
  p.shadedFill(hair, A_HAIR, A_HAIR_SH, LIGHT, 96, 0.4);
  p.inkRing(hair, 11, LIGHT + Math.PI, 0.4);

  // the loose strand: his strongest read
  p.poly([[298, Y(126)], [320, Y(136)], [300, Y(238)], [282, Y(230)]], A_HAIR, 7);

  // eyes: calm and lidded; the frozen pose opens them wide
  if (pose === "frozen") {
    p.ell(268, Y(212), 17, 20, "#ffffff", 8);
    p.ell(336, Y(212), 17, 20, "#ffffff", 8);
    p.dot(268, Y(214), 7, INK);
    p.dot(336, Y(214), 7, INK);
  } else {
    p.stroke([[250, Y(212)], [286, Y(208)]], 8);
    p.stroke([[318, Y(208)], [354, Y(212)]], 8);
  }
  p.stroke([[282, Y(272)], [322, Y(270)]], 7);
};

// ---------------- eye close-up card ----------------
// Used for the hypnosis beats. The reflected horizon inside the iris is flipped, which is the only honest
// visual tell that the five senses are being rewritten.
export const drawEye = (p: Pen, iris: string, ring: string) => {
  p.ol = 12;
  const lid: P2[] = [
    [20, 500], [120, 392], [300, 348], [480, 392], [580, 500],
    [480, 608], [300, 652], [120, 608],
  ];
  p.poly(lid, "#fdf6ef", 14);
  p.clip(lid, () => {
    p.ell(300, 500, 122, 122, iris, 10);
    p.arc(300, 500, 96, 96, 0, 360, 11, ring);
    // flipped horizon inside the iris
    p.poly([[182, 500], [418, 500], [418, 560], [182, 560]], "#ffc47c", 0);
    p.poly([[182, 560], [418, 560], [418, 622], [182, 622]], "#3a2a3f", 0);
    p.ell(300, 500, 48, 48, INK, 0);
  });
  p.inkRing(lid, 15, -2.2, 0.5);
};
