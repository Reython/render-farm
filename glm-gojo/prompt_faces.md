# TASK: Character detail pass, file 1 of 2 — rewrite faces.ts ONLY

You are the character-code author for a Remotion anime versus short. Two fighters — Gojo Satoru (Jujutsu Kaisen) and Sosuke Aizen (Bleach) — are drawn entirely in code on a 2D canvas via a `Pen` helper. The producer REJECTED the current look: faces too simple, expressions unreadable at phone size.

This job is ONLY `faces.ts` (the shared facial rig). `fighters.ts` (bodies) is a separate follow-up job and must keep compiling against your faces.ts.

IMPORTANT — your previous attempt at this file (included at the bottom) was TRUNCATED mid-function at ~10.7 KB: drawFace was cut off inside the mouth section and drawBlindfold never arrived. This time:
- Output the COMPLETE file, start to finish.
- Be economical: rich detail, compact code. Target the whole file at roughly 14–18 KB. Reuse small helpers instead of repeating near-identical point tables; keep comments to one line per section.
- Do not spend output on prose. Exactly ONE fenced TypeScript block, preceded only by the line `faces.ts`.

## HARD CONSTRAINTS — breaking any of these is failure

1. Keep every exported name and signature EXACTLY as in the current faces.ts: types `P2`, `Eyes`, `Brows`, `MouthK`, `Emo`, `Face`, `M`; values `EMO_NEUTRAL`, `mapper`, `headPts`, `drawBrowCreases`, `drawFace`, `drawBlindfold` — same names, same signatures.
2. Keep the `Emo` unions EXACTLY: `Eyes = "open" | "half" | "narrow" | "wide"`, `Brows = "neutral" | "raised" | "angled"`, `MouthK = "calm" | "smirk" | "grin" | "shout" | "gritted"`, `Emo = { eyes: Eyes; brows: Brows; mouth: MouthK; blind: boolean }`.
3. Keep the import line exactly: `import { Pen, INK, shade, mix } from "../../toon";`. No new imports or dependencies.
4. TypeScript strict: must pass `npx tsc --noEmit` with 0 errors. No unused variables, no implicit `any`.
5. Geometry compatibility: `headPts`, the canonical head space (origin at head centre, 1.0 = half head width) and the mapper conventions stay compatible with the current file — arena.ts and fighters.ts position heads using them. Enrich WITHIN the existing geometry.
6. `emotions.ts` (included for reference) is NOT to be changed.

## Pen API (from toon.ts — `INK` is the ink colour; `shade(col, k)` darkens/lightens; `mix(a, b, k)` blends)

`P(x, y)`, `path(pts, close)`, `poly(pts, fill, ol?)`, `ell(cx, cy, rx, ry, fill, ol?, a0=0, a1=360, rot=0)`, `line(pts, fill, w, ink=true)`, `stroke(pts, w, fill=INK)`, `arc(cx, cy, rx, ry, a0, a1, w, fill=INK)`, `dot(cx, cy, r, fill=INK)`, `clip(pts, fn)`, `shadedFill(pts, base, shadow, light, R, shift=0.45, r0=1.05, r1=1.25)`, `gradFill(pts, base, shadow, light, flat=0.22)`, `inkRing(pts, w0, thick, k=0.45, col=INK)`, `band(pts, fill, w, rim, cap="butt")`.

## ART DIRECTION

True anime layered-card faces, cel shading, large expressive eyes with highlights and upper lashes, at least 4 mouth shapes. NO bean-heads, NO photoreal faces. Skin shading = hard-edged cel shadow shapes, not soft gradients.

## WHAT MUST IMPROVE (the producer's actual complaints)

1. Eyes are plain lines today. Give them real structure: weighted tapered upper lash line, eyelid crease, iris architecture (outer ring, inner glow ring, pupil) + highlight when open, lower lid line, small tear-line glint.
2. Expressions must READ at 540 px width (a phone screen). The Emo combinations behind smirk / grin / shout / gritted / calm and serene / contempt / surprise / sly / anger need clearly different brow angles, eye shapes and mouth shapes. Exaggerate more than feels safe.
3. Skin needs cel shading: jaw shadow shape, cheek plane shadow, neck shadow under the chin, an ear with an inner line, nose with a shadow side.
4. The blindfold (drawBlindfold) needs texture: fold strokes, a wrap panel, a knot with two tails, a sheen along the top edge. The Six Eyes look when `blind=false` comes from drawFace's eye rendering: layered iris rings + radial spokes + glow, NO catchlight dot.

## OUTPUT FORMAT

Exactly one fenced TypeScript code block with the COMPLETE faces.ts, preceded by the single line `faces.ts`. Nothing else.

---

## CURRENT faces.ts

```ts
// Facial rig shared by both fighters. Four channels: eyes, brows, mouth, blindfold.
// Everything is drawn in a canonical head space: origin at the head centre, 1.0 = half the head width,
// so the same code serves the body card (head scale 94) and the close-up card (head scale 150).
import { Pen, INK, shade, mix } from "../../toon";

export type P2 = [number, number];

export type Eyes = "open" | "half" | "narrow" | "wide";
export type Brows = "neutral" | "raised" | "angled";
export type MouthK = "calm" | "smirk" | "grin" | "shout" | "gritted";
export type Emo = { eyes: Eyes; brows: Brows; mouth: MouthK; blind: boolean };

export const EMO_NEUTRAL: Emo = { eyes: "open", brows: "neutral", mouth: "calm", blind: false };

/** maps canonical head space to design-canvas coordinates */
export type M = (x: number, y: number) => P2;
export const mapper = (ox: number, oy: number, s: number): M =>
  (x: number, y: number): P2 => [ox + x * s, oy + y * s];

const path = (M: M, pts: P2[]): P2[] => pts.map((q) => M(q[0], q[1]));

/** upper-lid lift and lower-lid drop, as fractions of eye height */
const LID: Record<Eyes, [number, number]> = {
  open: [0.62, 0.46],
  half: [0.22, 0.44],
  narrow: [0.10, 0.20],
  wide: [0.86, 0.72],
};
/** brow inner-end y and outer-end y, in head units */
const BROW: Record<Brows, [number, number]> = {
  neutral: [-0.30, -0.32],
  raised: [-0.38, -0.46],
  angled: [-0.22, -0.40],
};

export type Face = {
  skin: string;
  skinSh: string;
  skinRim: string;
  hair: string;
  hairSh: string;
  hairRim: string;
  sclera: string;
  iris: string;
  irisRim: string;
  irisCore: string;
  pupil: string;
  /** chin y in head units; bigger is a longer face */
  chin: number;
  /** jaw half-width factor at the cheekbone */
  jawW: number;
  eyeX: number;
  eyeY: number;
  eyeW: number;
  eyeH: number;
  lash: number;
  noseY: number;
  mouthY: number;
  mouthW: number;
  /** draws the glowing structured iris instead of a flat one */
  sixEyes: boolean;
};

/** head silhouette: rounded cranium tapering to a narrow chin */
export const headPts = (F: Face): P2[] => {
  const c = F.chin;
  const w = F.jawW;
  return [
    [0.0, -1.25],
    [0.52 * w, -1.19],
    [0.88 * w, -0.88],
    [1.0 * w, -0.42],
    [0.98 * w, 0.02],
    [0.88 * w, 0.33],
    [0.66 * w, 0.72],
    [0.36 * w, c - 0.16],
    [0.0, c],
    [-0.36 * w, c - 0.16],
    [-0.66 * w, 0.72],
    [-0.88 * w, 0.33],
    [-0.98 * w, 0.02],
    [-1.0 * w, -0.42],
    [-0.88 * w, -0.88],
    [-0.52 * w, -1.19],
  ];
};

/** one eye, centred on the origin of its own local frame */
const eyePts = (F: Face, e: Eyes): P2[] => {
  const hw = F.eyeW * 0.5;
  const u = F.eyeH * LID[e][0];
  const l = F.eyeH * LID[e][1];
  return [
    [-hw, 0.05],
    [-hw * 0.45, -u],
    [hw * 0.35, -u * 0.92],
    [hw, 0.02],
    [hw * 0.4, l],
    [-hw * 0.45, l * 0.95],
  ];
};

const drawEye = (p: Pen, F: Face, e: Emo, M: M, s: number, side: 1 | -1) => {
  const ex = F.eyeX * side;
  const ey = F.eyeY;
  const E = mapper(M(ex, ey)[0], M(ex, ey)[1], s);
  const shape = eyePts(F, e.eyes);
  const poly = path(E, shape);

  // sclera
  p.poly(poly, F.sclera, 0);

  // iris and pupil, clipped to the lid opening
  const ir = F.eyeH * 0.60;
  const irx = F.eyeH * 0.54;
  p.clip(poly, () => {
    const ic = E(0, 0.03);
    p.ell(ic[0], ic[1], irx * s, ir * s, F.iris, 0);
    if (F.sixEyes) {
      // structured Six Eyes: outer rim, radial spokes, inner glow ring, dark pupil
      p.arc(ic[0], ic[1], irx * s * 0.96, ir * s * 0.96, 0, 360, Math.max(2, s * 0.030), F.irisRim);
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 + 0.16;
        const r0 = 0.30;
        const r1 = 0.92;
        p.stroke(
          [
            [ic[0] + Math.cos(a) * irx * s * r0, ic[1] + Math.sin(a) * ir * s * r0],
            [ic[0] + Math.cos(a) * irx * s * r1, ic[1] + Math.sin(a) * ir * s * r1],
          ],
          Math.max(1.5, s * 0.018),
        );
      }
      p.arc(ic[0], ic[1], irx * s * 0.54, ir * s * 0.54, 0, 360, Math.max(2, s * 0.034), F.irisCore);
      p.ell(ic[0], ic[1], irx * s * 0.30, ir * s * 0.32, F.pupil, 0);
    } else {
      p.arc(ic[0], ic[1], irx * s * 0.94, ir * s * 0.94, 0, 360, Math.max(1.5, s * 0.024), F.irisRim);
      p.ell(ic[0], ic[1], irx * s * 0.40, ir * s * 0.42, F.pupil, 0);
    }
    // lid shadow across the top of the eyeball
    const a = E(-F.eyeW * 0.5, -F.eyeH * LID[e.eyes][0]);
    const b = E(F.eyeW * 0.5, 0.0);
    p.band([a, b], shade(F.sclera, 0.82), Math.max(2, s * 0.05), 0);
  });

  // upper lash band: the heaviest line on the face
  const up = path(E, [shape[0], shape[1], shape[2], shape[3]]);
  p.stroke(up, Math.max(2.5, s * F.lash));
  // lower lid, lighter
  const lo = path(E, [shape[3], shape[4], shape[5]]);
  p.stroke(lo, Math.max(1.5, s * F.lash * 0.45));
  // outer canthus tick
  const oc = E(side === 1 ? F.eyeW * 0.52 : -F.eyeW * 0.52, 0.03);
  p.dot(oc[0], oc[1], Math.max(1.5, s * 0.022), INK);
};

const drawBrow = (p: Pen, F: Face, e: Emo, M: M, s: number, side: 1 | -1) => {
  const [yi, yo] = BROW[e.brows];
  const xi = 0.18 * side;
  const xm = 0.46 * side;
  const xo = 0.80 * side;
  const pts: P2[] = [
    [xi, yi],
    [xm, yi - 0.055],
    [xo, yo],
  ];
  p.stroke(path(M, pts), Math.max(2.5, s * 0.055));
  // a second, thinner stroke under the outer half gives the brow weight
  p.stroke(path(M, [[xm, yi - 0.02], [xo * 0.94, yo + 0.035]]), Math.max(1.5, s * 0.03));
};

/** two tension creases above the blindfold: how Gojo acts with his eyes covered */
export const drawBrowCreases = (p: Pen, e: Emo, M: M, s: number) => {
  if (e.brows === "neutral") return;
  const drop = e.brows === "angled" ? 0.0 : -0.07;
  for (const side of [1, -1] as const) {
    const a: P2 = [0.22 * side, -0.52 + drop];
    const b: P2 = [0.52 * side, -0.60 + drop + (e.brows === "angled" ? 0.09 : -0.03)];
    p.stroke(path(M, [a, b]), Math.max(1.8, s * 0.034));
  }
  if (e.brows === "angled") {
    p.stroke(path(M, [[0.0, -0.56], [0.0, -0.46]]), Math.max(1.5, s * 0.026));
  }
};

const drawNose = (p: Pen, F: Face, M: M, s: number) => {
  const y = F.noseY;
  p.stroke(path(M, [[0.10, y - 0.17], [0.15, y], [0.02, y + 0.03]]), Math.max(1.8, s * 0.030));
  p.poly(path(M, [[0.03, y + 0.02], [0.16, y + 0.01], [0.09, y + 0.07]]), shade(F.skin, 0.9), 0);
};

const drawMouth = (p: Pen, F: Face, e: Emo, M: M, s: number) => {
  const y = F.mouthY;
  const w = F.mouthW;
  const lw = Math.max(2.2, s * 0.046);
  const dark = mix(INK, "#5a2630", 0.35);

  if (e.mouth === "calm") {
    p.stroke(path(M, [[-w * 0.5, y], [0, y + 0.015], [w * 0.5, y - 0.005]]), lw);
    return;
  }
  if (e.mouth === "smirk") {
    p.stroke(path(M, [[-w * 0.44, y + 0.045], [0, y + 0.02], [w * 0.56, y - 0.075]]), lw);
    // crease at the lifted corner, and a small shadow under it
    p.stroke(path(M, [[w * 0.52, y - 0.06], [w * 0.60, y - 0.14]]), Math.max(1.5, s * 0.026));
    p.poly(
      path(M, [[w * 0.2, y + 0.03], [w * 0.56, y - 0.06], [w * 0.5, y + 0.02]]),
      shade(F.skin, 0.9),
      0,
    );
    return;
  }
  if (e.mouth === "grin") {
    const lip: P2[] = [
      [-w * 0.58, y - 0.03],
      [-w * 0.2, y + 0.14],
      [w * 0.3, y + 0.13],
      [w * 0.62, y - 0.08],
      [w * 0.3, y + 0.02],
      [-w * 0.2, y + 0.03],
    ];
    p.poly(path(M, lip), dark, 0);
    p.poly(
      path(M, [[-w * 0.46, y + 0.0], [w * 0.5, y - 0.03], [w * 0.36, y + 0.045], [-w * 0.3, y + 0.05]]),
      "#f6f1ea",
      0,
    );
    p.stroke(path(M, [lip[0], lip[1], lip[2], lip[3]]), lw);
    return;
  }
  if (e.mouth === "shout") {
    const o: P2[] = [
      [-w * 0.42, y - 0.06],
      [0, y - 0.12],
      [w * 0.42, y - 0.05],
      [w * 0.3, y + 0.26],
      [0, y + 0.34],
      [-w * 0.32, y + 0.25],
    ];
    p.poly(path(M, o), dark, Math.max(2.4, s * 0.05));
    // tongue shade at the bottom of the opening
    p.poly(
      path(M, [[-w * 0.22, y + 0.17], [w * 0.22, y + 0.16], [w * 0.12, y + 0.3], [-w * 0.12, y + 0.3]]),
      mix(dark, "#9c4452", 0.5),
      0,
    );
    // upper teeth strip
    p.poly(
      path(M, [[-w * 0.36, y - 0.04], [w * 0.36, y - 0.035], [w * 0.3, y + 0.03], [-w * 0.3, y + 0.03]]),
      "#f6f1ea",
      0,
    );
    // strain lines either side of a shout
    p.stroke(path(M, [[-w * 0.56, y - 0.02], [-w * 0.68, y + 0.08]]), Math.max(1.5, s * 0.026));
    p.stroke(path(M, [[w * 0.56, y - 0.02], [w * 0.68, y + 0.08]]), Math.max(1.5, s * 0.026));
    return;
  }
  // gritted
  const g: P2[] = [
    [-w * 0.56, y - 0.02],
    [0, y + 0.03],
    [w * 0.56, y - 0.02],
    [w * 0.46, y + 0.13],
    [0, y + 0.17],
    [-w * 0.46, y + 0.12],
  ];
  p.poly(path(M, g), dark, Math.max(2.2, s * 0.045));
  p.poly(
    path(M, [[-w * 0.46, y + 0.01], [w * 0.46, y + 0.01], [w * 0.4, y + 0.1], [-w * 0.4, y + 0.1]]),
    "#f2ece3",
    0,
  );
  // tooth divisions: four short verticals
  for (let k = -1; k <= 2; k++) {
    const x = w * 0.18 * k;
    p.stroke(path(M, [[x, y + 0.015], [x, y + 0.095]]), Math.max(1.2, s * 0.018));
  }
  p.stroke(path(M, [g[0], g[1], g[2]]), Math.max(2.2, s * 0.045));
};

/** cheek and jaw shading, drawn before the features */
const drawShaping = (p: Pen, F: Face, M: M, s: number) => {
  // shadow side of the face: the sun is low and behind camera-left, so the right cheek goes down a stop
  p.poly(
    path(M, [
      [0.30, -0.70],
      [0.92 * F.jawW, -0.52],
      [0.90 * F.jawW, 0.22],
      [0.58 * F.jawW, 0.76],
      [0.22, F.chin - 0.14],
      [0.26, 0.10],
    ]),
    shade(F.skin, 0.90),
    0,
  );
  // warm rim down the lit edge
  p.stroke(
    path(M, [
      [-0.86 * F.jawW, -0.62],
      [-0.98 * F.jawW, -0.10],
      [-0.84 * F.jawW, 0.42],
      [-0.52 * F.jawW, 0.82],
    ]),
    Math.max(2, s * 0.042),
  );
  // jaw crease under the cheekbone
  p.stroke(path(M, [[-0.62 * F.jawW, 0.12], [-0.46 * F.jawW, 0.40]]), Math.max(1.3, s * 0.022));
  p.stroke(path(M, [[0.62 * F.jawW, 0.10], [0.48 * F.jawW, 0.38]]), Math.max(1.3, s * 0.022));
};

/** ear on the shadow side only: the lit side is covered by hair in both designs */
const drawEar = (p: Pen, F: Face, M: M, s: number) => {
  const e: P2[] = [
    [0.97 * F.jawW, -0.34],
    [1.18 * F.jawW, -0.30],
    [1.22 * F.jawW, -0.02],
    [1.02 * F.jawW, 0.14],
  ];
  p.poly(path(M, e), shade(F.skin, 0.94), Math.max(2, s * 0.034));
  p.stroke(path(M, [[1.08 * F.jawW, -0.24], [1.12 * F.jawW, -0.02]]), Math.max(1.2, s * 0.02));
};

/** full face: shaping, ear, features. Hair and blindfold are drawn by the fighter file around this. */
export const drawFace = (p: Pen, F: Face, e: Emo, M: M, s: number) => {
  drawShaping(p, F, M, s);
  drawEar(p, F, M, s);
  drawNose(p, F, M, s);
  if (e.blind) {
    drawBrowCreases(p, e, M, s);
  } else {
    drawBrow(p, F, e, M, s, 1);
    drawBrow(p, F, e, M, s, -1);
    drawEye(p, F, e, M, s, 1);
    drawEye(p, F, e, M, s, -1);
  }
  drawMouth(p, F, e, M, s);
};

/** Gojo's blindfold: band, folds, eye-side wrap panel, knot with two tails, sheen */
export const drawBlindfold = (p: Pen, M: M, s: number, cloth: string, rim: string) => {
  const dark = shade(cloth, 0.72);
  const band: P2[] = [
    [-1.06, -0.74],
    [1.06, -0.70],
    [1.08, -0.30],
    [0.34, -0.22],
    [-0.30, -0.30],
    [-1.04, -0.36],
  ];
  p.gradFill(path(M, band), cloth, dark, -2.2, 0.3);
  p.inkRing(path(M, band), Math.max(3, s * 0.07), 1.0, 0.45);
  // heavier wrap panel over the left eye, the dipped shape from the reference
  p.poly(
    path(M, [[-1.02, -0.56], [-0.18, -0.46], [-0.12, -0.08], [-0.56, 0.04], [-0.98, -0.16]]),
    dark,
    Math.max(2.5, s * 0.05),
  );
  // three fold strokes following the wrap
  p.stroke(path(M, [[-0.86, -0.64], [0.10, -0.54], [0.84, -0.56]]), Math.max(1.8, s * 0.032));
  p.stroke(path(M, [[-0.70, -0.44], [0.22, -0.36], [0.92, -0.40]]), Math.max(1.5, s * 0.028));
  p.stroke(path(M, [[-0.40, -0.28], [0.46, -0.26]]), Math.max(1.3, s * 0.024));
  // knot at the right temple plus two tails
  p.poly(
    path(M, [[0.98, -0.62], [1.26, -0.70], [1.34, -0.40], [1.04, -0.32]]),
    shade(cloth, 0.86),
    Math.max(2.2, s * 0.045),
  );
  p.poly(path(M, [[1.22, -0.58], [1.62, -0.52], [1.54, -0.38], [1.20, -0.44]]), dark, Math.max(2, s * 0.038));
  p.poly(path(M, [[1.20, -0.44], [1.52, -0.26], [1.40, -0.14], [1.14, -0.34]]), dark, Math.max(2, s * 0.038));
  // sunset sheen along the top edge
  p.band([M(-0.92, -0.70), M(0.92, -0.66)], rim, Math.max(2, s * 0.034), 0);
};

```

## CURRENT emotions.ts (reference only — do NOT change)

```ts
// Bridge between the emotion TABLE (string names, written for humans in story.ts) and the facial RIG
// (the four-channel object faces.ts draws from). faces.ts is not modified: this file only maps onto it.
//
// Names are prefixed by fighter because `blind` is part of the rig and only Gojo wears a blindfold.
// For a blindfolded Gojo the eyes channel is ignored by drawFace, which draws brow-tension creases above
// the band instead, so the eye values on the g- presets only matter on the one shot where the band lifts.
import type { Emo } from "./faces";

export type EmoName =
  | "g-smirk"
  | "g-grin"
  | "g-calm"
  | "g-focus"
  | "g-grit"
  | "g-shout"
  | "g-reveal"
  | "a-serene"
  | "a-contempt"
  | "a-commit"
  | "a-surprise"
  | "a-sly"
  | "a-anger";

export const EMO: Record<EmoName, Emo> = {
  // Gojo: playful -> focus -> the one reveal -> strain
  "g-smirk": { eyes: "open", brows: "neutral", mouth: "smirk", blind: true },
  "g-grin": { eyes: "open", brows: "raised", mouth: "grin", blind: true },
  "g-calm": { eyes: "open", brows: "neutral", mouth: "calm", blind: true },
  "g-focus": { eyes: "narrow", brows: "angled", mouth: "calm", blind: true },
  "g-grit": { eyes: "narrow", brows: "angled", mouth: "gritted", blind: true },
  "g-shout": { eyes: "wide", brows: "angled", mouth: "shout", blind: true },
  "g-reveal": { eyes: "wide", brows: "raised", mouth: "smirk", blind: false },

  // Aizen: serene contempt -> commitment -> surprise -> smirking recovery -> anger
  "a-serene": { eyes: "half", brows: "neutral", mouth: "calm", blind: false },
  "a-contempt": { eyes: "narrow", brows: "angled", mouth: "calm", blind: false },
  "a-commit": { eyes: "narrow", brows: "angled", mouth: "gritted", blind: false },
  "a-surprise": { eyes: "wide", brows: "raised", mouth: "shout", blind: false },
  "a-sly": { eyes: "half", brows: "neutral", mouth: "smirk", blind: false },
  "a-anger": { eyes: "narrow", brows: "angled", mouth: "gritted", blind: false },
};

export const resolveEmo = (n: EmoName): Emo => EMO[n];

```

## YOUR PREVIOUS ATTEMPT (truncated mid-drawFace — rewrite it COMPLETE and more economical)

faces.ts

```ts
// Facial rig shared by both fighters. Four channels: eyes, brows, mouth, blindfold.
// Everything is drawn in a canonical head space: origin at the head centre, 1.0 = half the head width,
// so the same code serves the body card (head scale 94) and the close-up card (head scale 150).
// Detail pass: structured anime eyes (tapered lash, crease, iris architecture, tear glint),
// exaggerated brow/lid tables that read at 540 px, and hard-edged cel shading on the skin.
import { Pen, INK, shade, mix } from "../../toon";

export type P2 = [number, number];

export type Eyes = "open" | "half" | "narrow" | "wide";
export type Brows = "neutral" | "raised" | "angled";
export type MouthK = "calm" | "smirk" | "grin" | "shout" | "gritted";
export type Emo = { eyes: Eyes; brows: Brows; mouth: MouthK; blind: boolean };

export const EMO_NEUTRAL: Emo = { eyes: "open", brows: "neutral", mouth: "calm", blind: false };

/** maps canonical head space to design-canvas coordinates */
export type M = (x: number, y: number) => P2;
export const mapper = (ox: number, oy: number, s: number): M =>
  (x: number, y: number): P2 => [ox + x * s, oy + y * s];

const path = (M: M, pts: P2[]): P2[] => pts.map((q) => M(q[0], q[1]));

/** upper-lid lift and lower-lid drop, as fractions of eye height — pushed hard so poses read on a phone */
const LID: Record<Eyes, [number, number]> = {
  open: [0.66, 0.46],
  half: [0.24, 0.44],
  narrow: [0.12, 0.18],
  wide: [0.94, 0.76],
};
/** brow inner-end y and outer-end y, in head units: angled slants steeply, raised lifts high */
const BROW: Record<Brows, [number, number]> = {
  neutral: [-0.31, -0.34],
  raised: [-0.47, -0.41],
  angled: [-0.14, -0.47],
};

export type Face = {
  skin: string;
  skinSh: string;
  skinRim: string;
  hair: string;
  hairSh: string;
  hairRim: string;
  sclera: string;
  iris: string;
  irisRim: string;
  irisCore: string;
  pupil: string;
  /** chin y in head units; bigger is a longer face */
  chin: number;
  /** jaw half-width factor at the cheekbone */
  jawW: number;
  eyeX: number;
  eyeY: number;
  eyeW: number;
  eyeH: number;
  lash: number;
  noseY: number;
  mouthY: number;
  mouthW: number;
  /** draws the glowing structured iris instead of a flat one */
  sixEyes: boolean;
};

/** head silhouette: rounded cranium tapering to a narrow chin, with cheek and chin-break points */
export const headPts = (F: Face): P2[] => {
  const c = F.chin;
  const w = F.jawW;
  return [
    [0.0, -1.25],
    [0.55 * w, -1.18],
    [0.9 * w, -0.86],
    [1.0 * w, -0.4],
    [0.97 * w, 0.04],
    [0.86 * w, 0.36],
    [0.62 * w, 0.74],
    [0.34 * w, c - 0.18],
    [0.12 * w, c - 0.04],
    [0.0, c],
    [-0.12 * w, c - 0.04],
    [-0.34 * w, c - 0.18],
    [-0.62 * w, 0.74],
    [-0.86 * w, 0.36],
    [-0.97 * w, 0.04],
    [-1.0 * w, -0.4],
    [-0.9 * w, -0.86],
    [-0.55 * w, -1.18],
  ];
};

/** one eye. Local frame: +x points away from the nose, so the shape mirrors cleanly per side. */
const drawEye = (p: Pen, F: Face, e: Emo, M: M, s: number, side: 1 | -1) => {
  const c = M(F.eyeX * side, F.eyeY);
  const L = (x: number, y: number): P2 => [c[0] + x * s * side, c[1] + y * s];
  const hw = F.eyeW * 0.5;
  const uy = -F.eyeH * LID[e.eyes][0];
  const ly = F.eyeH * LID[e.eyes][1];

  // lid opening: pointed inner corner, tall outer half
  const open: P2[] = [
    L(-hw, 0.06),
    L(-hw * 0.52, uy * 0.48),
    L(-hw * 0.02, uy),
    L(hw * 0.56, uy * 0.84),
    L(hw, -0.03),
    L(hw * 0.55, ly * 0.92),
    L(hw * 0.04, ly),
    L(-hw * 0.48, ly * 0.78),
  ];
  p.poly(open, F.sclera, 0);

  const irx = F.eyeH * 0.5;
  const ir = F.eyeH * 0.58;
  const ic = L(0.03, 0.05);
  p.clip(open, () => {
    if (F.sixEyes) {
      // Six Eyes: outer bleed glow, ocean iris, built rim, radial spokes, inner glow ring, dark pupil.
      // Deliberately NO catchlight dot — the eye glows from its own structure.
      p.ell(ic[0], ic[1], irx * s * 1.12, ir * s * 1.12, mix(F.sclera, F.iris, 0.45), 0);
      p.ell(ic[0], ic[1], irx * s, ir * s, F.iris, 0);
      p.arc(ic[0], ic[1], irx * s * 0.94, ir * s * 0.94, 0, 360, Math.max(2, s * 0.032), F.irisRim);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 + 0.18;
        p.stroke(
          [
            [ic[0] + Math.cos(a) * irx * s * 0.34, ic[1] + Math.sin(a) * ir * s * 0.34],
            [ic[0] + Math.cos(a) * irx * s * 0.9, ic[1] + Math.sin(a) * ir * s * 0.9],
          ],
          Math.max(1.4, s * 0.018),
          F.irisRim,
        );
      }
      p.arc(ic[0], ic[1], irx * s * 0.52, ir * s * 0.52, 0, 360, Math.max(2.4, s * 0.036), F.irisCore);
      p.ell(ic[0], ic[1], irx * s * 0.28, ir * s * 0.3, F.pupil, 0);
    } else {
      // human iris: shadowed upper mass, lit lower arc, rim, pupil, catchlights from camera-left
      p.ell(ic[0], ic[1], irx * s, ir * s, F.iris, 0);
      p.arc(ic[0], ic[1], irx * s * 0.96, ir * s * 0.96, 190, 350, Math.max(3, s * 0.07), shade(F.iris, 0.72));
      p.arc(ic[0], ic[1], irx * s * 0.99, ir * s * 0.99, 0, 360, Math.max(1.6, s * 0.026), F.irisRim);
      p.arc(ic[0], ic[1], irx * s * 0.62, ir * s * 0.62, 15, 150, Math.max(2, s * 0.036), F.irisCore);
      p.ell(ic[0], ic[1], irx * s * 0.38, ir * s * 0.42, F.pupil, 0);
      p.dot(ic[0] - irx * s * 0.36, ic[1] - ir * s * 0.34, Math.max(1.6, s * 0.032), "#ffffff");
      p.dot(ic[0] + irx * s * 0.3, ic[1] + ir * s * 0.42, Math.max(1.1, s * 0.02), "#ffffff");
    }
    // hard lid shadow across the top of the eyeball
    p.band([L(-hw * 0.55, uy * 0.72), L(hw * 0.62, uy * 0.5)], shade(F.sclera, 0.8), Math.max(2.5, s * 0.055), 0);
  });

  // heavy tapered upper lash, winged past the outer corner — the weightiest line on the face
  const t0 = F.eyeH * 0.14;
  const t1 = F.eyeH * (0.3 + F.lash * 1.6);
  const lash: P2[] = [
    L(hw + 0.055, 0.015),
    L(hw * 0.55, uy * 0.84),
    L(-hw * 0.02, uy),
    L(-hw * 0.52, uy * 0.48),
    L(-hw * 0.86, 0.05),
    L(-hw * 0.5, uy * 0.48 - t0),
    L(-hw * 0.02, uy - t0 * 1.25),
    L(hw * 0.55, uy * 0.84 - t1 * 0.75),
    L(hw + 0.02, -t1),
  ];
  p.poly(lash, INK, 0);
  // eyelid crease above the lash
  p.stroke(
    [L(-hw * 0.35, uy - t0 * 1.25 - F.eyeH * 0.16), L(hw * 0.4, uy * 0.9 - t1 * 0.55 - F.eyeH * 0.08)],
    Math.max(1.4, s * 0.026),
    mix(F.skin, INK, 0.42),
  );
  // lower lid line
  p.stroke(
    [L(hw * 0.9, ly * 0.25), L(hw * 0.45, ly * 0.9), L(-hw * 0.15, ly)],
    Math.max(1.4, s * 0.024),
    mix(F.skin, INK, 0.32),
  );
  // tear-line glint on the lit (screen-left) half of the lower lid
  const gl = L(-hw * 0.42 * side, ly * 0.85);
  p.dot(gl[0], gl[1], Math.max(1.2, s * 0.02), "#ffffff");
  // outer canthus tick
  const oc = L(hw + 0.02, -0.01);
  p.dot(oc[0], oc[1], Math.max(1.5, s * 0.02), INK);
};

const drawBrow = (p: Pen, F: Face, e: Emo, M: M, s: number, side: 1 | -1) => {
  const [yi, yo] = BROW[e.brows];
  const th = 0.07 + F.lash * 0.55;
  const xi = 0.17 * side;
  const xm = 0.5 * side;
  const xo = 0.85 * side;
  const ym = (yi + yo) * 0.5 + (e.brows === "raised" ? -0.06 : -0.015);
  // tapered blade: blunt at the nose end, a point at the temple end
  p.poly(
    path(M, [
      [xi, yi + th * 0.4],
      [xm, ym + th * 0.1],
      [xo, yo],
      [xm, ym - th * 0.45],
      [xi + 0.02 * side, yi - th * 0.62],
    ]),
    mix(F.hairSh, INK, 0.72),
    0,
  );
  // brow-ridge shadow hugging the underside sells the plane above the eye
  p.stroke(
    path(M, [
      [xi + 0.04 * side, yi + th * 0.6],
      [xm, ym + th * 0.45],
    ]),
    Math.max(1.6, s * 0.03),
    shade(F.skin, 0.86),
  );
};

/** brow tension above the blindfold band: how Gojo acts with his eyes covered.
 *  The band tops out around y = -0.74 and the crown hair hangs to about y = -0.98,
 *  so every mark lives on the strip of forehead between the two. */
export const drawBrowCreases = (p: Pen, e: Emo, M: M, s: number) => {
  if (e.brows === "neutral") return;
  if (e.brows === "raised") {
    // two lifted arcs: shock / delight
    for (const side of [1, -1] as const) {
      p.stroke(path(M, [[0.2 * side, -0.82], [0.46 * side, -0.94], [0.72 * side, -0.86]]), Math.max(2, s * 0.032));
    }
    return;
  }
  // angled: a hard V driving toward the centre of the forehead
  for (const side of [1, -1] as const) {
    p.stroke(path(M, [[0.54 * side, -0.92], [0.16 * side, -0.76]]), Math.max(2.2, s * 0.036));
    p.stroke(path(M, [[0.7 * side, -0.82], [0.44 * side, -0.74]]), Math.max(1.6, s * 0.026));
  }
  p.stroke(path(M, [[0, -0.9], [0, -0.78]]), Math.max(1.8, s * 0.03));
};

const drawNose = (p: Pen, F: Face, M: M, s: number) => {
  const y = F.noseY;
  // straight bridge, hard shadow sliver on the dark side, base tick, lit tip glint
  p.stroke(path(M, [[0.09, y - 0.2], [0.13, y - 0.04], [0.1, y]]), Math.max(1.8, s * 0.028));
  p.poly(path(M, [[0.11, y - 0.18], [0.17, y - 0.02], [0.06, y + 0.02]]), shade(F.skin, 0.9), 0);
  p.stroke(path(M, [[0.11, y], [0.02, y + 0.035]]), Math.max(1.8, s * 0.03));
  const nt = M(-0.02, y + 0.05);
  p.dot(nt[0], nt[1], Math.max(1.2, s * 0.018), shade(F.skin, 0.72));
  const tg = M(0.02, y - 0.1);
  p.dot(tg[0], tg[1], Math.max(1.2, s * 0.02), "#ffffff");
};

const drawMouth = (p: Pen, F: Face, e: Emo, M: M, s: number) => {
  const y = F.mouthY;
  const w = F.mouthW;
  const lw = Math.max(2.4, s * 0.05);
  const dark = mix(INK, "#5a2630", 0.35);
  const teeth = "#f6f1ea";

  if (e.mouth === "calm") {
    // straight and thin, with an under-lip shade so it is not a floating line
    p.stroke(path(M, [[-w * 0.5, y], [0, y + 0.02], [w * 0.5, y - 0.01]]), lw * 0.9);
    p.band([M(-w * 0.3, y + 0.09), M(w * 0.3, y + 0.07)], shade(F.skin, 0.88), Math.max(2, s * 0.05), 0);
    return;
  }
  if (e.mouth === "smirk") {
    p.stroke(path(M, [[-w * 0.42, y + 0.055], [w * 0.04, y + 0.035], [w * 0.6, y - 0.1]]), lw);
    // dimple crease off the lifted corner + taut upper-lip shadow
    p.stroke(path(M, [[w * 0.55, y - 0.09], [w * 0.66, y - 0.19]]), Math.max(1.6, s * 0.028));
    p.poly(path(M, [[w * 0.18, y + 0.045], [w * 0.58, y - 0.075], [w * 0.52, y + 0.015]]), shade(F.skin, 0.88), 0);
    return;
  }
  if (e.mouth === "grin") {
    const lip: P2[] = [
      [-w * 0.62, y - 0.045],
      [-w * 0.2, y + 0.17],
      [w * 0.34, y + 0.16],
      [w * 0.66, y - 0.11],
      [w * 0.34, y + 0.02],
      [-w * 0.22, y + 0.025],
    ];
    p.poly(path(M, lip), dark, 0);
    p.poly(
      path(M, [[-w * 0.5, y - 0.005], [w * 0.54, y - 0.045], [w * 0.38, y + 0.05], [-w * 0.32, y + 0.055]]),
      teeth,
      0,
    );
    // two tooth divisions keep it a grin, not a maw
    p.stroke(path(M, [[-w * 0.1