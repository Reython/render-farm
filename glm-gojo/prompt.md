# TASK: Character detail pass — Gojo & Aizen (rewrite faces.ts + fighters.ts)

You are the character-code author for a Remotion anime versus short. Two fighters — Gojo Satoru (Jujutsu Kaisen) and Sosuke Aizen (Bleach) — are drawn entirely in code on a 2D canvas via a `Pen` helper. The current versions compile and render, but the producer REJECTED the look: faces too simple, expressions unreadable at phone size, hair reads as low-poly rocks. Rewrite `faces.ts` and `fighters.ts` IN FULL at a visibly richer level of detail. Everything else in the project (story.ts, arena.ts, fx.ts, the composition) stays untouched and must keep compiling against your files.

## HARD CONSTRAINTS — breaking any of these is failure

1. Output EXACTLY two complete files: `faces.ts` and `fighters.ts`. Full contents, no truncation, no "// rest unchanged", no placeholders.
2. Keep every exported name and signature EXACTLY as in the current files:
   - faces.ts: types `P2`, `Eyes`, `Brows`, `MouthK`, `Emo`, `Face`, `M`; values `EMO_NEUTRAL`, `mapper`, `headPts`, `drawBrowCreases`, `drawFace`, `drawBlindfold` — same names, same signatures.
   - fighters.ts: types `GojoPose`, `AizenPose`; functions `drawGojo(p, pose, emo)`, `drawAizen(p, pose, emo)`, `drawGojoHead(p, emo)`, `drawAizenHead(p, emo)`.
3. Keep the `Emo` unions EXACTLY: `Eyes = "open" | "half" | "narrow" | "wide"`, `Brows = "neutral" | "raised" | "angled"`, `MouthK = "calm" | "smirk" | "grin" | "shout" | "gritted"`, `Emo = { eyes: Eyes; brows: Brows; mouth: MouthK; blind: boolean }`.
4. Keep every import line exactly as it is in the current files. No new imports, no new dependencies, no other files changed. `emotions.ts` (included below for reference) is NOT to be changed.
5. TypeScript strict mode: the result must pass `npx tsc --noEmit` with 0 errors. No unused variables, no implicit `any`.
6. Geometry compatibility: `arena.ts` positions the fighters using the same anchors/proportions as the current code. Do NOT change overall body proportions, head size, or anchor geometry — enrich WITHIN the existing silhouettes and coordinate conventions (study how `mapper`/`M` and the unit `u` are used).
7. Performance: these functions draw every frame. Keep each fighter under roughly 400 path points.

## Pen API (from toon.ts — `INK` is the ink colour; `shade(col, k)` darkens/lightens; `mix(a, b, k)` blends)

`P(x, y)`, `path(pts, close)`, `poly(pts, fill, ol?)`, `ell(cx, cy, rx, ry, fill, ol?, a0=0, a1=360, rot=0)`, `line(pts, fill, w, ink=true)`, `stroke(pts, w, fill=INK)`, `arc(cx, cy, rx, ry, a0, a1, w, fill=INK)`, `dot(cx, cy, r, fill=INK)`, `clip(pts, fn)`, `shadedFill(pts, base, shadow, light, R, shift=0.45, r0=1.05, r1=1.25)`, `gradFill(pts, base, shadow, light, flat=0.22)`, `inkRing(pts, w0, thick, k=0.45, col=INK)`, `band(pts, fill, w, rim, cap="butt")`.

## ART DIRECTION (the producer's block — follow it exactly)

True anime layered-card characters, 6–7 heads tall, cel shading, large expressive eyes with highlights and upper lashes, at least 4 mouth shapes, hair and cloth as separate trailing layers. NO bean-heads, NO stick limbs, NO photoreal faces. Skin and cloth shading = hard-edged cel shadow shapes, not soft gradients.

## DETAIL MINIMUMS

GOJO — layered spiky white hair with per-clump shadow slivers and strand separation lines; textured blindfold (fold strokes, wrap panel over one eye, knot with two tails, sheen along the top edge); the Six Eyes variant when `blind=false` (sclera, outer iris ring, inner glow ring, radial spokes, dark pupil, outer bleed glow — NO catchlight dot); high dark collar with a darker inner face; jacket seams (shoulder yoke, centre closure, two chest darts, sleeve seam shoulder→cuff); two slash pockets with stitch line and shadow lip; belt with rectangular buckle and tail; trousers with thigh/shin fold strokes and cuff break; shoes with sole line and lit toe edge.

AIZEN — layered swept-back brown hair (7+ clumps, shaded undersides, strand lines); ONE single strand falling from the crown down the centre of the face, drawn last so it crosses the brow; detailed calm face (heavy upper lash line, defined brow ridge, straight nose with a shadow side, thin mouth); white haori (open front, lapels, flaring hem) with black trim following both lapel edges and the hem; wide flared sleeves with hanging fold and dark inner mouth; dark obi with knot block and two tails; hakama with 5+ vertical pleats, each with a shaded trough; Kyoka Suigetsu — wrapped tsuka with crossing diamond pattern, oval tsuba, saya angled behind the left hip.

## WHAT MUST IMPROVE vs the current render (the producer's actual complaints)

1. Faces are too simple — eyes are plain lines. Give eyes real structure: weighted upper lash line, eyelid crease, iris + highlight when open (Aizen always; Gojo when the blindfold is lifted), lower lid line, small tear-line glint.
2. Expressions must READ at 540 px width (a phone screen). The Emo combinations behind Gojo's smirk / grin / shout / gritted / calm and Aizen's serene / contempt / commit / surprise / sly / anger need clearly different brow angles, eye shapes and mouth shapes. Exaggerate more than feels safe.
3. Skin needs cel shading: jaw shadow shape, cheek plane shadow, neck shadow under the chin, an ear with an inner line.
4. Hair must read as layered anime hair, not faceted rocks: more clumps, deliberate overlap order, a shadow sliver AND one strand line per clump.
5. Cloth needs hard-edged cel shadow shapes, fold strokes and seam lines everywhere the minimums list them.
6. `drawGojoHead` / `drawAizenHead` must stay visually consistent with the full-body heads — same face construction, ideally the same code path.

## OUTPUT FORMAT

Reply with exactly two fenced TypeScript code blocks, each preceded by its file name on its own line (`faces.ts`, then `fighters.ts`). Complete files only. No prose outside the blocks except a one-line note before each file name if you must.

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

## CURRENT fighters.ts

```ts
// Gojo and Aizen as layered ink-outline cards. 600 x 1000 design canvas, soles at y = 975, head centre at
// (300, 192) with head scale 94: head 237 units on a 970-unit figure, about 4.08 head-heights.
// Deliberate documented deviation from the style bible's 3.5 head-heights: these are adult shonen fighters
// and the brief requires a readable face at phone size.
// Nothing here is traced. Every shape is a polygon written from canon descriptions.
import { Pen, INK, shade, mix } from "../../toon";
import {
  P2, Emo, Face, M, mapper, headPts, drawFace, drawBlindfold,
} from "./faces";

export type GojoPose = "neutral" | "charge" | "seal" | "point";
export type AizenPose = "neutral" | "blur" | "folded" | "draw";

// ---- shared geometry ----
const HEAD_X = 300;
const HEAD_Y = 192;
const HEAD_S = 94;
const SOLE = 975;

const SKIN = "#f0cfae";
const SKIN_SH = shade(SKIN, 0.88);
const SKIN_RIM = "#ffd9a8";

/** light comes from low and behind camera-left: lit edge is the figure's left side on screen */
const LIGHT = -2.25;

const fold = (p: Pen, a: P2, b: P2, w: number) => {
  p.stroke([a, b], w);
};

// ================= GOJO =================
const G_UNI = "#1b1826";
const G_UNI_SH = "#100e18";
const G_UNI_RIM = "#6f5aa8";
const G_COLLAR = "#17141f";
const G_HAIR = "#f7f8fb";
const G_HAIR_SH = "#b9c0d4";
const G_HAIR_RIM = "#ffe0bb";
const G_SHOE = "#15131c";

const GOJO_FACE: Face = {
  skin: SKIN,
  skinSh: SKIN_SH,
  skinRim: SKIN_RIM,
  hair: G_HAIR,
  hairSh: G_HAIR_SH,
  hairRim: G_HAIR_RIM,
  sclera: "#f4fbff",
  iris: "#3aa8e8",
  irisRim: "#bdf0ff",
  irisCore: "#eafbff",
  pupil: "#10243c",
  chin: 1.02,
  jawW: 0.82,
  eyeX: 0.44,
  eyeY: -0.14,
  eyeW: 0.56,
  eyeH: 0.34,
  lash: 0.05,
  noseY: 0.26,
  mouthY: 0.60,
  mouthW: 0.44,
  sixEyes: true,
};

/** nine back spikes and four front clumps, each with a shaded underside */
const gojoHairBack = (p: Pen, M: M, s: number) => {
  const spikes: P2[][] = [
    [[-1.02, -0.70], [-1.62, -1.46], [-0.82, -1.12]],
    [[-0.86, -0.96], [-1.28, -1.92], [-0.52, -1.30]],
    [[-0.56, -1.08], [-0.78, -2.12], [-0.18, -1.34]],
    [[-0.22, -1.16], [-0.16, -2.26], [0.24, -1.36]],
    [[0.16, -1.14], [0.52, -2.18], [0.60, -1.28]],
    [[0.52, -1.04], [1.06, -1.96], [0.90, -1.14]],
    [[0.84, -0.90], [1.52, -1.60], [1.08, -0.96]],
    [[1.02, -0.70], [1.74, -1.14], [1.14, -0.58]],
    [[-1.08, -0.44], [-1.76, -0.74], [-1.04, -0.22]],
  ];
  for (const sp of spikes) {
    const q: P2[] = sp.map((v) => M(v[0], v[1]));
    p.gradFill(q, G_HAIR, G_HAIR_SH, LIGHT, 0.38);
    p.inkRing(q, Math.max(2.2, s * 0.045), LIGHT + Math.PI, 0.4);
    // shaded underside sliver along the lower edge of each clump
    p.poly([q[0], q[2], M((sp[0][0] + sp[2][0]) / 2, (sp[0][1] + sp[2][1]) / 2 + 0.16)], G_HAIR_SH, 0);
  }
};

const gojoHairFront = (p: Pen, M: M, s: number) => {
  const clumps: P2[][] = [
    [[-1.00, -0.62], [-0.70, -1.14], [-0.34, -0.58], [-0.66, -0.44]],
    [[-0.40, -0.70], [-0.06, -1.26], [0.26, -0.66], [-0.08, -0.52]],
    [[0.20, -0.72], [0.56, -1.22], [0.84, -0.62], [0.50, -0.50]],
    [[0.76, -0.64], [1.10, -1.02], [1.12, -0.46], [0.86, -0.42]],
  ];
  for (const c of clumps) {
    const q: P2[] = c.map((v) => M(v[0], v[1]));
    p.gradFill(q, G_HAIR, G_HAIR_SH, LIGHT, 0.34);
    p.inkRing(q, Math.max(2, s * 0.04), LIGHT + Math.PI, 0.42);
  }
  // warm rim along the crown
  p.stroke([M(-0.92, -0.74), M(-0.2, -0.92), M(0.5, -0.88), M(1.02, -0.66)], Math.max(2, s * 0.034));
};

export const drawGojo = (p: Pen, pose: GojoPose, emo: Emo) => {
  p.ol = 10;
  const M = mapper(HEAD_X, HEAD_Y, HEAD_S);
  const s = HEAD_S;

  // ---- legs: thigh and shin panels with folds ----
  const legL: P2[] = [[254, 598], [300, 598], [304, 790], [262, 790]];
  const legLs: P2[] = [[262, 790], [304, 790], [306, 936], [268, 936]];
  const legR: P2[] = [[300, 598], [348, 598], [346, 790], [304, 790]];
  const legRs: P2[] = [[304, 790], [346, 790], [344, 936], [306, 936]];
  p.gradFill(legL, G_UNI, G_UNI_SH, LIGHT, 0.3);
  p.gradFill(legLs, G_UNI, G_UNI_SH, LIGHT, 0.26);
  p.gradFill(legR, shade(G_UNI, 0.9), G_UNI_SH, LIGHT, 0.3);
  p.gradFill(legRs, shade(G_UNI, 0.9), G_UNI_SH, LIGHT, 0.26);
  p.inkRing([...legL, ...legLs.slice(2)], 10, LIGHT + Math.PI, 0.45);
  p.inkRing([...legR, ...legRs.slice(2)], 10, LIGHT + Math.PI, 0.45);
  // fold strokes
  fold(p, [268, 650], [292, 668], 2.4);
  fold(p, [266, 700], [296, 714], 2.0);
  fold(p, [272, 830], [300, 842], 2.2);
  fold(p, [312, 646], [338, 662], 2.4);
  fold(p, [310, 706], [340, 718], 2.0);
  fold(p, [314, 834], [342, 844], 2.2);
  // cuff break above the shoe
  p.band([[266, 922], [306, 922]], G_UNI_SH, 5, 0);
  p.band([[308, 922], [344, 922]], G_UNI_SH, 5, 0);
  // violet rim down the lit leg edge
  p.band([[256, 606], [266, 930]], G_UNI_RIM, 3.4, 0);

  // ---- shoes ----
  p.poly([[252, 930], [312, 930], [320, 968], [244, 968]], G_SHOE, 9);
  p.poly([[310, 930], [360, 930], [366, 968], [304, 968]], shade(G_SHOE, 0.9), 9);
  p.band([[246, 962], [318, 962]], "#2b2838", 4, 0);
  p.band([[306, 962], [364, 962]], "#2b2838", 4, 0);
  p.band([[252, 936], [300, 934]], G_UNI_RIM, 2.6, 0);

  // ---- torso ----
  const torso: P2[] = [
    [214, 352],
    [386, 352],
    [398, 500],
    [392, 614],
    [208, 614],
    [202, 500],
  ];
  p.gradFill(torso, G_UNI, G_UNI_SH, LIGHT, 0.32);
  p.inkRing(torso, 11, LIGHT + Math.PI, 0.46);
  // shoulder yoke seam
  p.stroke([[220, 392], [300, 408], [380, 392]], 2.6);
  // centre closure
  p.stroke([[300, 408], [300, 606]], 2.8);
  // chest darts
  p.stroke([[262, 430], [272, 512]], 2.0);
  p.stroke([[338, 430], [328, 512]], 2.0);
  // slash pockets with a shadow lip
  p.poly([[228, 540], [272, 534], [274, 550], [230, 556]], G_UNI_SH, 4);
  p.poly([[328, 534], [372, 540], [370, 556], [326, 550]], G_UNI_SH, 4);
  p.stroke([[230, 538], [272, 532]], 1.8);
  p.stroke([[328, 532], [370, 538]], 1.8);
  // belt
  p.poly([[206, 578], [394, 578], [394, 604], [206, 604]], "#0d0b13", 6);
  p.poly([[282, 576], [320, 576], [320, 606], [282, 606]], "#423c56", 5);
  p.band([[322, 590], [360, 592]], "#0a0810", 4, 0);
  // violet fold-rim down the lit side of the torso
  p.band([[216, 364], [208, 606]], G_UNI_RIM, 4.2, 0);
  p.band([[300, 420], [296, 580]], mix(G_UNI_RIM, G_UNI, 0.55), 2.4, 0);

  // ---- arms ----
  if (pose === "charge") {
    // both hands forward and apart, palms open: Blue in one, Red in the other
    const armL: P2[] = [[222, 366], [150, 430], [104, 486], [138, 512], [188, 452], [252, 400]];
    const armR: P2[] = [[378, 366], [450, 430], [496, 486], [462, 512], [412, 452], [348, 400]];
    p.gradFill(armL, G_UNI, G_UNI_SH, LIGHT, 0.3);
    p.gradFill(armR, shade(G_UNI, 0.92), G_UNI_SH, LIGHT, 0.3);
    p.inkRing(armL, 10, LIGHT + Math.PI, 0.45);
    p.inkRing(armR, 10, LIGHT + Math.PI, 0.45);
    fold(p, [196, 420], [214, 438], 2.0);
    fold(p, [404, 420], [386, 438], 2.0);
    p.band([[224, 372], [146, 440]], G_UNI_RIM, 3, 0);
    p.ell(112, 500, 26, 24, SKIN, 8);
    p.ell(488, 500, 26, 24, SKIN_SH, 8);
    // fingers
    for (let k = 0; k < 3; k++) {
      p.stroke([[96 + k * 13, 486], [92 + k * 13, 466]], 2.6);
      p.stroke([[474 + k * 13, 486], [478 + k * 13, 466]], 2.6);
    }
  } else if (pose === "seal" || pose === "point") {
    const armL: P2[] = [[222, 366], [192, 470], [216, 540], [252, 532], [238, 468], [258, 392]];
    const armR: P2[] = [[378, 366], [412, 446], [372, 500], [338, 486], [366, 440], [342, 392]];
    p.gradFill(armL, G_UNI, G_UNI_SH, LIGHT, 0.3);
    p.gradFill(armR, shade(G_UNI, 0.92), G_UNI_SH, LIGHT, 0.3);
    p.inkRing(armL, 10, LIGHT + Math.PI, 0.45);
    p.inkRing(armR, 10, LIGHT + Math.PI, 0.45);
    p.band([[224, 372], [196, 470]], G_UNI_RIM, 3, 0);
    // right hand raised: two fingers up for the seal, one for the point
    p.ell(352, 476, 24, 24, SKIN, 8);
    p.stroke([[346, 458], [342, 420]], 3.4);
    if (pose === "seal") p.stroke([[358, 458], [362, 424]], 3.4);
    p.ell(236, 546, 23, 22, SKIN_SH, 8);
  } else {
    const armL: P2[] = [[222, 366], [196, 486], [206, 586], [248, 582], [240, 484], [258, 392]];
    const armR: P2[] = [[378, 366], [404, 486], [394, 586], [352, 582], [360, 484], [342, 392]];
    p.gradFill(armL, G_UNI, G_UNI_SH, LIGHT, 0.3);
    p.gradFill(armR, shade(G_UNI, 0.92), G_UNI_SH, LIGHT, 0.3);
    p.inkRing(armL, 10, LIGHT + Math.PI, 0.45);
    p.inkRing(armR, 10, LIGHT + Math.PI, 0.45);
    // sleeve seams
    p.stroke([[228, 400], [214, 500]], 2.2);
    p.stroke([[372, 400], [386, 500]], 2.2);
    fold(p, [204, 520], [234, 532], 2.0);
    fold(p, [396, 520], [366, 532], 2.0);
    p.band([[224, 372], [200, 584]], G_UNI_RIM, 3.2, 0);
    // cuffs and hands
    p.band([[204, 576], [248, 574]], G_UNI_SH, 6, 0);
    p.band([[352, 574], [396, 576]], G_UNI_SH, 6, 0);
    p.ell(224, 606, 23, 22, SKIN, 8);
    p.ell(376, 606, 23, 22, SKIN_SH, 8);
  }

  // ---- neck and collar ----
  p.poly([[274, 300], [326, 300], [330, 356], [270, 356]], SKIN_SH, 8);
  const collar: P2[] = [
    [228, 346],
    [268, 300],
    [300, 316],
    [332, 300],
    [372, 346],
    [366, 374],
    [234, 374],
  ];
  p.gradFill(collar, G_COLLAR, shade(G_COLLAR, 0.8), LIGHT, 0.28);
  p.inkRing(collar, 10, LIGHT + Math.PI, 0.45);
  // standing collar inner face
  p.poly([[268, 302], [300, 318], [332, 302], [326, 328], [274, 328]], "#0b0912", 5);
  p.band([[232, 352], [268, 312]], G_UNI_RIM, 3, 0);

  // ---- head ----
  gojoHairBack(p, M, s);
  const head = headPts(GOJO_FACE).map((q) => M(q[0], q[1]));
  p.gradFill(head, SKIN, SKIN_SH, LIGHT, 0.3);
  p.inkRing(head, 11, LIGHT + Math.PI, 0.48);
  drawFace(p, GOJO_FACE, emo, M, s);
  if (emo.blind) drawBlindfold(p, M, s, "#15121d", "#ffbe86");
  gojoHairFront(p, M, s);
};

// ================= AIZEN =================
const A_HAORI = "#f3efe6";
const A_HAORI_SH = "#b7ae9d";
const A_TRIM = "#15131a";
const A_BLACK = "#1a1820";
const A_BLACK_SH = "#0e0d13";
const A_OBI = "#2a2630";
const A_HAIR = "#6d4a2c";
const A_HAIR_SH = "#432b18";
const A_HAIR_RIM = "#c98b4e";
const A_RIM = "#ffd2a0";

const AIZEN_FACE: Face = {
  skin: "#e8bf98",
  skinSh: shade("#e8bf98", 0.87),
  skinRim: "#ffd3a0",
  hair: A_HAIR,
  hairSh: A_HAIR_SH,
  hairRim: A_HAIR_RIM,
  sclera: "#f7f2ea",
  iris: "#7a5634",
  irisRim: "#c69356",
  irisCore: "#e8c58a",
  pupil: "#1d1208",
  chin: 1.06,
  jawW: 0.86,
  eyeX: 0.45,
  eyeY: -0.12,
  eyeW: 0.58,
  eyeH: 0.30,
  lash: 0.058,
  noseY: 0.28,
  mouthY: 0.64,
  mouthW: 0.42,
  sixEyes: false,
};

/** seven swept-back clumps */
const aizenHairBack = (p: Pen, M: M, s: number) => {
  const clumps: P2[][] = [
    [[-1.06, -0.62], [-1.74, -1.10], [-1.00, -1.06]],
    [[-0.86, -0.92], [-1.46, -1.66], [-0.62, -1.22]],
    [[-0.50, -1.08], [-0.92, -1.90], [-0.18, -1.30]],
    [[-0.14, -1.16], [0.16, -2.00], [0.38, -1.30]],
    [[0.34, -1.08], [0.92, -1.80], [0.80, -1.12]],
    [[0.74, -0.92], [1.44, -1.44], [1.04, -0.84]],
    [[0.98, -0.60], [1.66, -0.84], [1.08, -0.34]],
  ];
  for (const c of clumps) {
    const q: P2[] = c.map((v) => M(v[0], v[1]));
    p.gradFill(q, A_HAIR, A_HAIR_SH, LIGHT, 0.4);
    p.inkRing(q, Math.max(2.2, s * 0.045), LIGHT + Math.PI, 0.42);
    p.poly([q[0], q[2], M((c[0][0] + c[2][0]) / 2, (c[0][1] + c[2][1]) / 2 + 0.18)], A_HAIR_SH, 0);
  }
};

const aizenHairFront = (p: Pen, M: M, s: number) => {
  // swept crown mass
  const crown: P2[] = [
    [-1.04, -0.56],
    [-0.62, -1.06],
    [0.04, -1.22],
    [0.72, -1.04],
    [1.06, -0.54],
    [0.56, -0.78],
    [-0.16, -0.86],
    [-0.66, -0.76],
  ];
  const q: P2[] = crown.map((v) => M(v[0], v[1]));
  p.gradFill(q, A_HAIR, A_HAIR_SH, LIGHT, 0.36);
  p.inkRing(q, Math.max(2.4, s * 0.048), LIGHT + Math.PI, 0.44);
  p.stroke([M(-0.88, -0.72), M(-0.2, -0.94), M(0.56, -0.84)], Math.max(2, s * 0.032));
  // THE strand: one clump from the crown down the centre of the face, drawn last
  const strand: P2[] = [[-0.08, -1.04], [0.20, -0.98], [0.10, 0.08], [-0.14, 0.46], [-0.22, 0.02]];
  const sq: P2[] = strand.map((v) => M(v[0], v[1]));
  p.gradFill(sq, A_HAIR, A_HAIR_SH, LIGHT, 0.3);
  p.inkRing(sq, Math.max(2.2, s * 0.042), LIGHT + Math.PI, 0.45);
  p.stroke([M(-0.02, -0.88), M(0.02, 0.22)], Math.max(1.4, s * 0.022));
};

export const drawAizen = (p: Pen, pose: AizenPose, emo: Emo) => {
  p.ol = 10;
  const M = mapper(HEAD_X, HEAD_Y, HEAD_S);
  const s = HEAD_S;

  // ---- hakama: wide, flaring, pleated ----
  const hakama: P2[] = [[196, 576], [404, 576], [438, 820], [446, 940], [154, 940], [162, 820]];
  p.gradFill(hakama, A_BLACK, A_BLACK_SH, LIGHT, 0.34);
  p.inkRing(hakama, 11, LIGHT + Math.PI, 0.46);
  // five pleats, each with a shaded trough beside it
  for (let k = 0; k < 5; k++) {
    const x = 214 + k * 43;
    const xb = 192 + k * 54;
    p.stroke([[x, 590], [xb, 934]], 2.6);
    p.poly([[x + 3, 590], [xb + 3, 934], [xb + 13, 934], [x + 11, 590]], A_BLACK_SH, 0);
  }
  p.band([[200, 584], [166, 934]], A_RIM, 3.2, 0);
  // hem shadow
  p.band([[156, 930], [444, 930]], "#07060b", 7, 0);

  // ---- tabi and sandals ----
  p.poly([[198, 930], [262, 930], [268, 962], [190, 962]], "#efe9de", 8);
  p.poly([[330, 930], [394, 930], [402, 962], [324, 962]], shade("#efe9de", 0.9), 8);
  p.poly([[182, 958], [274, 958], [276, 972], [180, 972]], "#5a4a38", 7);
  p.poly([[318, 958], [410, 958], [412, 972], [316, 972]], "#4e4030", 7);
  p.stroke([[228, 932], [228, 956]], 2.2);
  p.stroke([[360, 932], [360, 956]], 2.2);

  // ---- black shitagi torso under the haori ----
  const torso: P2[] = [[222, 350], [378, 350], [392, 500], [386, 596], [214, 596], [208, 500]];
  p.gradFill(torso, A_BLACK, A_BLACK_SH, LIGHT, 0.3);
  p.inkRing(torso, 10, LIGHT + Math.PI, 0.44);
  // crossed shitagi collar showing at the chest
  p.poly([[268, 352], [300, 440], [332, 352], [316, 348], [300, 396], [284, 348]], "#efe9de", 5);

  // ---- obi: knot block and two tails ----
  p.poly([[206, 560], [394, 560], [394, 600], [206, 600]], A_OBI, 7);
  p.band([[208, 572], [392, 572]], shade(A_OBI, 0.8), 3, 0);
  p.band([[208, 590], [392, 590]], shade(A_OBI, 0.8), 3, 0);
  p.poly([[330, 554], [386, 554], [386, 606], [330, 606]], shade(A_OBI, 0.86), 6);
  p.poly([[376, 596], [408, 596], [404, 676], [378, 672]], A_OBI, 6);
  p.poly([[348, 598], [374, 598], [370, 660], [346, 656]], shade(A_OBI, 0.82), 6);

  // ---- Kyoka Suigetsu at the left hip, angled back ----
  if (pose !== "draw") {
    p.poly([[196, 596], [214, 590], [288, 764], [268, 774]], "#241f2c", 7);
    p.band([[200, 608], [280, 770]], "#3b3448", 2.4, 0);
    // tsuba
    p.ell(196, 588, 20, 13, "#8b7a4e", 6);
    // wrapped tsuka with four crossing wrap diamonds
    p.poly([[160, 520], [196, 584], [176, 596], [142, 532]], "#1d1a24", 7);
    for (let k = 0; k < 4; k++) {
      const t = 0.12 + k * 0.24;
      const ax = 160 + (196 - 160) * t;
      const ay = 520 + (584 - 520) * t;
      p.stroke([[ax - 9, ay + 2], [ax + 8, ay + 12]], 2.4);
      p.stroke([[ax - 7, ay + 12], [ax + 9, ay + 2]], 2.4);
    }
    p.ell(150, 522, 9, 9, "#8b7a4e", 5);
  }

  // ---- white haori over everything, with black trim and wide sleeves ----
  const haoriL: P2[] = [[224, 344], [296, 352], [286, 606], [246, 724], [196, 716], [206, 470]];
  const haoriR: P2[] = [[376, 344], [304, 352], [314, 606], [354, 724], [404, 716], [394, 470]];
  p.gradFill(haoriL, A_HAORI, A_HAORI_SH, LIGHT, 0.3);
  p.gradFill(haoriR, shade(A_HAORI, 0.94), A_HAORI_SH, LIGHT, 0.3);
  p.inkRing(haoriL, 10, LIGHT + Math.PI, 0.45);
  p.inkRing(haoriR, 10, LIGHT + Math.PI, 0.45);
  // black trim down both lapel edges and along the hem
  p.band([[296, 352], [286, 606], [246, 724]], A_TRIM, 7, 0);
  p.band([[304, 352], [314, 606], [354, 724]], A_TRIM, 7, 0);
  p.band([[198, 712], [246, 722]], A_TRIM, 6, 0);
  p.band([[356, 722], [402, 712]], A_TRIM, 6, 0);
  // haori folds
  fold(p, [232, 430], [252, 520], 2.2);
  fold(p, [214, 560], [242, 640], 2.0);
  fold(p, [368, 430], [348, 520], 2.2);
  fold(p, [386, 560], [358, 640], 2.0);
  p.band([[226, 356], [202, 700]], A_RIM, 3.4, 0);

  // ---- wide sleeves ----
  if (pose === "folded") {
    const sl: P2[] = [[228, 380], [372, 424], [368, 494], [224, 452]];
    p.gradFill(sl, A_HAORI, A_HAORI_SH, LIGHT, 0.28);
    p.inkRing(sl, 10, LIGHT + Math.PI, 0.44);
    const sr: P2[] = [[372, 382], [228, 428], [232, 498], [376, 456]];
    p.gradFill(sr, shade(A_HAORI, 0.92), A_HAORI_SH, LIGHT, 0.28);
    p.inkRing(sr, 10, LIGHT + Math.PI, 0.44);
    p.band([[230, 386], [370, 430]], A_TRIM, 5, 0);
    fold(p, [262, 404], [268, 462], 2.0);
    fold(p, [320, 416], [324, 474], 2.0);
} else if (pose === "draw") {
  // Lunge: the sword arm extends toward screen LEFT (toward Gojo). The blade is a 3D mesh in fx.ts,
  // driven from the live blocking positions, so it can subdivide and recoil. The card ends at the tsuka.
  const sBack: P2[] = [[378, 368], [418, 486], [424, 590], [366, 598], [356, 492], [344, 390]];
  p.gradFill(sBack, shade(A_HAORI, 0.9), A_HAORI_SH, LIGHT, 0.3);
  p.inkRing(sBack, 10, LIGHT + Math.PI, 0.44);
  p.poly([[422, 566], [364, 574], [368, 610], [426, 600]], "#403930", 6);
  p.band([[422, 572], [368, 580]], A_TRIM, 5, 0);
  p.ell(396, 622, 23, 22, AIZEN_FACE.skinSh, 8);
  // sword arm: shoulder to an extended hand at the left edge of the card
  const sFwd: P2[] = [[224, 364], [150, 400], [92, 438], [110, 482], [172, 448], [254, 402]];
  p.gradFill(sFwd, A_HAORI, A_HAORI_SH, LIGHT, 0.32);
  p.inkRing(sFwd, 11, LIGHT + Math.PI, 0.45);
  // sleeve mouth pulled back along the forearm, dark inner face
  p.poly([[150, 396], [196, 418], [176, 462], [132, 438]], "#4a4238", 6);
  p.band([[152, 400], [198, 422]], A_TRIM, 5, 0);
  fold(p, [196, 424], [214, 440], 2.0);
  p.band([[226, 370], [152, 406]], A_RIM, 3, 0);
  // hand, wrapped tsuka stub and tsuba at the card edge
  p.ell(84, 468, 24, 23, AIZEN_FACE.skin, 8);
  p.poly([[40, 448], [96, 462], [88, 492], [32, 478]], "#1d1a24", 7);
  for (let k = 0; k < 3; k++) {
    const ax2 = 44 + k * 18;
    p.stroke([[ax2 - 6, 452 + k * 4], [ax2 + 8, 464 + k * 4]], 2.2);
    p.stroke([[ax2 - 5, 464 + k * 4], [ax2 + 9, 452 + k * 4]], 2.2);
  }
  p.ell(104, 472, 11, 16, "#8b7a4e", 6);
  // knuckle ticks
  p.stroke([[70, 452], [66, 444]], 2.2);
  p.stroke([[84, 450], [82, 442]], 2.2);
} else {
    const sl: P2[] = [[224, 368], [186, 492], [180, 596], [240, 602], [248, 496], [258, 390]];
    const sr: P2[] = [[378, 368], [416, 492], [422, 596], [362, 602], [354, 496], [344, 390]];
    p.gradFill(sl, A_HAORI, A_HAORI_SH, LIGHT, 0.3);
    p.gradFill(sr, shade(A_HAORI, 0.93), A_HAORI_SH, LIGHT, 0.3);
    p.inkRing(sl, 10, LIGHT + Math.PI, 0.44);
    p.inkRing(sr, 10, LIGHT + Math.PI, 0.44);
    // hanging fold at each sleeve mouth, dark inner face
    p.poly([[182, 572], [240, 580], [236, 616], [178, 606]], "#4a4238", 6);
    p.poly([[420, 572], [362, 580], [366, 616], [422, 606]], "#403930", 6);
    p.band([[184, 578], [238, 586]], A_TRIM, 5, 0);
    p.band([[420, 578], [366, 586]], A_TRIM, 5, 0);
    fold(p, [200, 440], [210, 520], 2.2);
    fold(p, [402, 440], [392, 520], 2.2);
    p.band([[226, 374], [190, 592]], A_RIM, 3, 0);
    p.ell(208, 628, 23, 22, AIZEN_FACE.skin, 8);
    p.ell(394, 628, 23, 22, AIZEN_FACE.skinSh, 8);
  }

  // ---- neck ----
  p.poly([[274, 298], [326, 298], [330, 352], [270, 352]], AIZEN_FACE.skinSh, 8);

  // ---- head ----
  aizenHairBack(p, M, s);
  const head = headPts(AIZEN_FACE).map((q) => M(q[0], q[1]));
  p.gradFill(head, AIZEN_FACE.skin, AIZEN_FACE.skinSh, LIGHT, 0.3);
  p.inkRing(head, 11, LIGHT + Math.PI, 0.48);
  drawFace(p, AIZEN_FACE, emo, M, s);
  aizenHairFront(p, M, s);
};

// ================= close-up head cards =================
// Drawn at 1080 x 1080 with head scale 150, so a close-up is native resolution rather than an upscale.
const CU_X = 540;
const CU_Y = 560;
const CU_S = 150;

export const drawGojoHead = (p: Pen, emo: Emo) => {
  p.ol = 13;
  const M = mapper(CU_X, CU_Y, CU_S);
  const s = CU_S;
  // shoulders and collar at the bottom of frame
  p.poly([M(-2.6, 1.5), M(2.6, 1.5), M(2.9, 3.4), M(-2.9, 3.4)], G_UNI, 13);
  p.poly([M(-1.0, 1.1), M(-0.3, 1.42), M(0.3, 1.42), M(1.0, 1.1), M(0.9, 1.9), M(-0.9, 1.9)], G_COLLAR, 11);
  p.poly([M(-0.42, 0.95), M(0.42, 0.95), M(0.46, 1.5), M(-0.46, 1.5)], SKIN_SH, 10);
  gojoHairBack(p, M, s);
  const head = headPts(GOJO_FACE).map((q) => M(q[0], q[1]));
  p.gradFill(head, SKIN, SKIN_SH, LIGHT, 0.3);
  p.inkRing(head, 15, LIGHT + Math.PI, 0.48);
  drawFace(p, GOJO_FACE, emo, M, s);
  if (emo.blind) drawBlindfold(p, M, s, "#15121d", "#ffbe86");
  gojoHairFront(p, M, s);
};

export const drawAizenHead = (p: Pen, emo: Emo) => {
  p.ol = 13;
  const M = mapper(CU_X, CU_Y, CU_S);
  const s = CU_S;
  p.poly([M(-2.6, 1.5), M(2.6, 1.5), M(2.9, 3.4), M(-2.9, 3.4)], A_BLACK, 13);
  p.poly([M(-1.5, 1.4), M(-0.5, 1.5), M(-0.6, 3.4), M(-2.0, 3.4)], A_HAORI, 12);
  p.poly([M(1.5, 1.4), M(0.5, 1.5), M(0.6, 3.4), M(2.0, 3.4)], shade(A_HAORI, 0.93), 12);
  p.band([M(-0.5, 1.5), M(-0.6, 3.4)], A_TRIM, 8, 0);
  p.band([M(0.5, 1.5), M(0.6, 3.4)], A_TRIM, 8, 0);
  p.poly([M(-0.42, 0.98), M(0.42, 0.98), M(0.46, 1.55), M(-0.46, 1.55)], AIZEN_FACE.skinSh, 10);
  aizenHairBack(p, M, s);
  const head = headPts(AIZEN_FACE).map((q) => M(q[0], q[1]));
  p.gradFill(head, AIZEN_FACE.skin, AIZEN_FACE.skinSh, LIGHT, 0.3);
  p.inkRing(head, 15, LIGHT + Math.PI, 0.48);
  drawFace(p, AIZEN_FACE, emo, M, s);
  aizenHairFront(p, M, s);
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
