# TASK: Character detail pass, file 2 of 2 — rewrite fighters.ts ONLY

You are the character-code author for a Remotion anime versus short. Two fighters — Gojo Satoru (Jujutsu Kaisen) and Sosuke Aizen (Bleach) — are drawn entirely in code on a 2D canvas via a `Pen` helper. The producer REJECTED the current look: too little detail, cheap-looking bodies and hair.

This job is ONLY `fighters.ts` (bodies, hair, clothing, weapons). `faces.ts` has ALREADY been rewritten in the previous job — the NEW faces.ts is included below and is FIXED: do not change it, and build the heads/bodies on its API (`drawFace`, `drawBlindfold`, `headPts`, `mapper`, the `Face` type).

SIZE DISCIPLINE (a previous combined attempt was truncated by the output limit): output the COMPLETE file, start to finish, economically — rich detail, compact code, small shared helpers instead of repeated near-identical point tables, one-line comments per section. Target roughly 20–26 KB. No prose: exactly ONE fenced TypeScript block, preceded only by the line `fighters.ts`.

## HARD CONSTRAINTS — breaking any of these is failure

1. Keep every exported name and signature EXACTLY as in the current fighters.ts: types `GojoPose`, `AizenPose`; functions `drawGojo(p, pose, emo)`, `drawAizen(p, pose, emo)`, `drawGojoHead(p, emo)`, `drawAizenHead(p, emo)` — same names, same signatures, same pose unions.
2. Keep every import line exactly as it is in the current fighters.ts. No new imports or dependencies. Use faces.ts ONLY through its exported API.
3. TypeScript strict: must pass `npx tsc --noEmit` with 0 errors. No unused variables, no implicit `any`.
4. Geometry compatibility: `arena.ts` places the fighters using the same anchors, overall height and proportions as the current code, and `drawGojoHead`/`drawAizenHead` are drawn on separate head cards at their established scale. Do NOT change overall proportions, head size, or anchor geometry — enrich WITHIN the existing silhouettes.
5. Performance: these functions draw every frame. Keep each fighter under roughly 400 path points.

## Pen API (from toon.ts — `INK` is the ink colour; `shade(col, k)` darkens/lightens; `mix(a, b, k)` blends)

`P(x, y)`, `path(pts, close)`, `poly(pts, fill, ol?)`, `ell(cx, cy, rx, ry, fill, ol?, a0=0, a1=360, rot=0)`, `line(pts, fill, w, ink=true)`, `stroke(pts, w, fill=INK)`, `arc(cx, cy, rx, ry, a0, a1, w, fill=INK)`, `dot(cx, cy, r, fill=INK)`, `clip(pts, fn)`, `shadedFill(pts, base, shadow, light, R, shift=0.45, r0=1.05, r1=1.25)`, `gradFill(pts, base, shadow, light, flat=0.22)`, `inkRing(pts, w0, thick, k=0.45, col=INK)`, `band(pts, fill, w, rim, cap="butt")`.

## ART DIRECTION (the producer's block — follow it exactly)

True anime layered-card characters, 6–7 heads tall, cel shading, hair and cloth as separate trailing layers. NO bean-heads, NO stick limbs, NO photoreal faces. Cloth and hair shading = hard-edged cel shadow shapes, not soft gradients.

## DETAIL MINIMUMS

GOJO — layered spiky white hair: 9+ back spikes and 4+ front fringe clumps, each a tapered polygon with its own shaded underside sliver, one strand separation line per clump, deliberate overlap order (hair must read as layered anime hair, NOT faceted rocks); high dark collar rising behind the jaw, inner face a stop darker; jacket seams (shoulder yoke, centre closure, two chest darts, sleeve seam shoulder→cuff); two slash pockets at hip height with stitch line and shadow lip; belt with rectangular buckle and tail; trousers with thigh and shin fold strokes (4+ each) and a cuff break; shoes with sole line and lit toe edge. Poses: neutral / charge / seal / point must differ clearly in arm and hand placement.

AIZEN — layered swept-back brown hair: 7+ clumps brushed up and out, shaded undersides, one strand line per clump; ONE single strand falling from the crown down the centre of the face, drawn last so it crosses the brow (in the head functions); white haori — open front, collar lapels, flaring hem — with black trim following both lapel edges and the hem, and hard cel shadow shapes on the cloth; wide flared sleeves with a hanging fold and a dark inner mouth; dark obi with knot block and two tails; hakama with 5+ vertical pleats, each with a shaded trough beside it; Kyoka Suigetsu — wrapped tsuka with 4 crossing wrap diamonds, oval tsuba, saya angled back behind the left hip. Poses: neutral / blur / folded (arms crossed) / draw must differ clearly.

## WHAT MUST IMPROVE (the producer's actual complaints)

1. Hair currently reads as low-poly faceted rocks — fix with clump count, overlap, shadow slivers and strand lines (above).
2. Cloth is flat colour — add cel shadow SHAPES, fold strokes and seams everywhere the minimums list them.
3. Silhouettes must stay unmistakable at thumbnail size: Gojo = narrow dark vertical with a white spiked crown; Aizen = broad pale haori triangle with a brown crown.
4. `drawGojoHead` / `drawAizenHead` must use the NEW faces.ts construction so the close-up heads match the full-body heads exactly (same face, same hair language, bigger scale).

## OUTPUT FORMAT

Exactly one fenced TypeScript code block with the COMPLETE fighters.ts, preceded by the single line `fighters.ts`. Nothing else.

---

## NEW faces.ts (FIXED — build on this API, do not change it)

```ts
// Facial rig shared by both fighters. Channels: eyes, brows, mouth, blindfold.
// Canonical head space: origin at head centre, 1.0 = half head width (body card s=94, close-up s=150).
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
const st = (p: Pen, M: M, pts: P2[], w: number, col: string = INK) => p.stroke(path(M, pts), w, col);

/** upper-lid lift / lower-lid drop as fractions of eye height — pushed hard so poses read at 540 px */
const LID: Record<Eyes, [number, number]> = {
  open: [0.66, 0.46],
  half: [0.24, 0.44],
  narrow: [0.12, 0.18],
  wide: [0.94, 0.76],
};
/** brow inner-end y / outer-end y in head units: angled slams the inner end down, raised lifts both */
const BROW: Record<Brows, [number, number]> = {
  neutral: [-0.31, -0.34],
  raised: [-0.47, -0.41],
  angled: [-0.18, -0.46],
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

/** one eye in a local frame: +x runs toward the temple, so the same points mirror per side */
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
      // Six Eyes: bleed glow, ocean iris, built rim, radial spokes, inner glow ring, pupil — NO catchlight
      p.ell(ic[0], ic[1], irx * s * 1.14, ir * s * 1.14, mix(F.sclera, F.iris, 0.45), 0);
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
      // human iris: upper shadow mass, rim, lit lower arc, pupil, camera-left catchlights
      p.ell(ic[0], ic[1], irx * s, ir * s, F.iris, 0);
      p.arc(ic[0], ic[1], irx * s * 0.96, ir * s * 0.96, 190, 350, Math.max(3, s * 0.07), shade(F.iris, 0.7));
      p.arc(ic[0], ic[1], irx * s, ir * s, 0, 360, Math.max(1.6, s * 0.026), F.irisRim);
      p.arc(ic[0], ic[1], irx * s * 0.62, ir * s * 0.62, 15, 150, Math.max(2, s * 0.036), F.irisCore);
      p.ell(ic[0], ic[1], irx * s * 0.38, ir * s * 0.42, F.pupil, 0);
      p.dot(ic[0] - irx * s * 0.36, ic[1] - ir * s * 0.34, Math.max(1.6, s * 0.032), "#ffffff");
      p.dot(ic[0] + irx * s * 0.3, ic[1] + ir * s * 0.42, Math.max(1.1, s * 0.02), "#ffffff");
    }
    // hard lid shadow across the top of the eyeball
    p.band([L(-hw * 0.55, uy * 0.72), L(hw * 0.62, uy * 0.5)], shade(F.sclera, 0.8), Math.max(2.5, s * 0.055), 0);
  });
  // tapered upper lash, winged past the outer corner — the weightiest line on the face
  const t0 = F.eyeH * 0.14;
  const t1 = F.eyeH * (0.3 + F.lash * 1.6);
  p.poly(
    [
      L(hw + 0.055, 0.015),
      L(hw * 0.55, uy * 0.84),
      L(-hw * 0.02, uy),
      L(-hw * 0.52, uy * 0.48),
      L(-hw * 0.86, 0.05),
      L(-hw * 0.5, uy * 0.48 - t0),
      L(-hw * 0.02, uy - t0 * 1.25),
      L(hw * 0.55, uy * 0.84 - t1 * 0.75),
      L(hw + 0.02, -t1),
    ],
    INK,
    0,
  );
  // eyelid crease riding above the lash
  p.stroke(
    [L(-hw * 0.35, uy - t0 * 1.25 - F.eyeH * 0.16), L(hw * 0.4, uy * 0.9 - t1 * 0.55 - F.eyeH * 0.08)],
    Math.max(1.4, s * 0.026),
    mix(F.skin, INK, 0.42),
  );
  // lower lid line plus one under-lash tick
  p.stroke([L(hw * 0.9, ly * 0.25), L(hw * 0.45, ly * 0.9), L(-hw * 0.15, ly)], Math.max(1.4, s * 0.024), mix(F.skin, INK, 0.32));
  p.stroke([L(hw * 0.68, ly * 0.5), L(hw * 0.6, ly * 1.05)], Math.max(1.2, s * 0.022), mix(F.skin, INK, 0.35));
  // tear-line glint on the screen-lit half of the lower lid
  const gl = L(-hw * 0.42 * side, ly * 0.85);
  p.dot(gl[0], gl[1], Math.max(1.2, s * 0.02), "#ffffff");
  // outer canthus tick
  const oc = L(hw + 0.02, -0.01);
  p.dot(oc[0], oc[1], Math.max(1.5, s * 0.02), INK);
};

/** tapered brow blade: blunt at the nose end, pointed at the temple, ridge shadow beneath */
const drawBrow = (p: Pen, F: Face, e: Emo, M: M, s: number, side: 1 | -1) => {
  const [yi, yo] = BROW[e.brows];
  const th = 0.07 + F.lash * 0.55;
  const xi = 0.17 * side;
  const xm = 0.5 * side;
  const xo = 0.85 * side;
  const ym = (yi + yo) * 0.5 + (e.brows === "raised" ? -0.07 : -0.015);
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
  st(p, M, [[xi + 0.04 * side, yi + th * 0.6], [xm, ym + th * 0.45]], Math.max(1.6, s * 0.03), shade(F.skin, 0.86));
};

/** brow tension above the blindfold band (band top ≈ -0.74, hair hangs to ≈ -0.98): Gojo acting blind */
export const drawBrowCreases = (p: Pen, e: Emo, M: M, s: number) => {
  if (e.brows === "neutral") return;
  if (e.brows === "raised") {
    for (const d of [1, -1] as const) {
      st(p, M, [[0.2 * d, -0.82], [0.46 * d, -0.94], [0.72 * d, -0.86]], Math.max(2, s * 0.032));
    }
    return;
  }
  for (const d of [1, -1] as const) {
    st(p, M, [[0.54 * d, -0.92], [0.16 * d, -0.76]], Math.max(2.2, s * 0.036));
    st(p, M, [[0.7 * d, -0.82], [0.44 * d, -0.74]], Math.max(1.6, s * 0.026));
  }
  st(p, M, [[0, -0.9], [0, -0.78]], Math.max(1.8, s * 0.03));
};

/** straight bridge, hard shadow sliver on the dark side, base tick, nostril, tip glint */
const drawNose = (p: Pen, F: Face, M: M, s: number) => {
  const y = F.noseY;
  st(p, M, [[0.09, y - 0.2], [0.13, y - 0.04], [0.1, y]], Math.max(1.8, s * 0.028));
  p.poly(path(M, [[0.11, y - 0.18], [0.17, y - 0.02], [0.06, y + 0.02]]), mix(F.skin, F.skinSh, 0.5), 0);
  st(p, M, [[0.11, y], [0.02, y + 0.035]], Math.max(1.8, s * 0.03));
  const n = M(-0.03, y + 0.05);
  p.dot(n[0], n[1], Math.max(1.2, s * 0.018), shade(F.skin, 0.72));
  const t = M(0.02, y - 0.11);
  p.dot(t[0], t[1], Math.max(1.2, s * 0.02), "#ffffff");
};

/** five mouth shapes, each with support shadows so none reads as a floating line */
const drawMouth = (p: Pen, F: Face, e: Emo, M: M, s: number) => {
  const y = F.mouthY;
  const w = F.mouthW;
  const lw = Math.max(2.4, s * 0.05);
  const dark = mix(INK, "#5a2630", 0.35);
  const teeth = "#f6f1ea";
  if (e.mouth === "calm") {
    st(p, M, [[-w * 0.5, y], [0, y + 0.02], [w * 0.5, y - 0.01]], lw * 0.9);
    p.band([M(-w * 0.3, y + 0.09), M(w * 0.3, y + 0.07)], shade(F.skin, 0.88), Math.max(2, s * 0.05), 0);
    return;
  }
  if (e.mouth === "smirk") {
    st(p, M, [[-w * 0.42, y + 0.055], [w * 0.04, y + 0.035], [w * 0.6, y - 0.1]], lw);
    st(p, M, [[w * 0.55, y - 0.09], [w * 0.66, y - 0.19]], Math.max(1.6, s * 0.028));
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
    st(p, M, [[-w * 0.08, y + 0.005], [-w * 0.06, y + 0.045]], Math.max(1.2, s * 0.018));
    st(p, M, [[w * 0.16, y], [w * 0.18, y + 0.04]], Math.max(1.2, s * 0.018));
    st(p, M, [lip[0], lip[1], lip[2], lip[3]], lw);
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
    p.poly(
      path(M, [[-w * 0.22, y + 0.17], [w * 0.22, y + 0.16], [w * 0.12, y + 0.3], [-w * 0.12, y + 0.3]]),
      mix(dark, "#9c4452", 0.5),
      0,
    );
    p.poly(path(M, [[-w * 0.36, y - 0.04], [w * 0.36, y - 0.035], [w * 0.3, y + 0.03], [-w * 0.3, y + 0.03]]), teeth, 0);
    st(p, M, [[-w * 0.56, y - 0.02], [-w * 0.68, y + 0.08]], Math.max(1.5, s * 0.026));
    st(p, M, [[w * 0.56, y - 0.02], [w * 0.68, y + 0.08]], Math.max(1.5, s * 0.026));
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
  p.poly(path(M, [[-w * 0.46, y + 0.01], [w * 0.46, y + 0.01], [w * 0.4, y + 0.1], [-w * 0.4, y + 0.1]]), "#f2ece3", 0);
  for (let k = -1; k <= 2; k++) {
    st(p, M, [[w * 0.18 * k, y + 0.015], [w * 0.18 * k, y + 0.095]], Math.max(1.2, s * 0.018));
  }
  st(p, M, [g[0], g[1], g[2]], Math.max(2.2, s * 0.045));
};

/** cel shading: lit cheek plane, shadow cheek plane, chin/neck shadow, rim light, cheekbone creases */
const drawShaping = (p: Pen, F: Face, M: M, s: number) => {
  const w = F.jawW;
  const c = F.chin;
  p.poly(path(M, [[-0.55 * w, -0.5], [-0.2, -0.62], [-0.14, -0.2], [-0.5 * w, 0.05]]), shade(F.skin, 1.06), 0);
  p.poly(
    path(M, [[0.3, -0.7], [0.92 * w, -0.5], [0.9 * w, 0.22], [0.58 * w, 0.76], [0.22, c - 0.14], [0.26, 0.1]]),
    mix(F.skin, F.skinSh, 0.55),
    0,
  );
  p.poly(
    path(M, [[-0.34 * w, c - 0.2], [0, c - 0.02], [0.34 * w, c - 0.2], [0.26 * w, c - 0.34], [0, c - 0.18], [-0.26 * w, c - 0.34]]),
    shade(F.skin, 0.84),
    0,
  );
  st(p, M, [[-0.88 * w, -0.62], [-0.98 * w, -0.1], [-0.84 * w, 0.42], [-0.52 * w, 0.82]], Math.max(2, s * 0.042));
  st(p, M, [[-0.84 * w, -0.58], [-0.95 * w, -0.08], [-0.8 * w, 0.44], [-0.5 * w, 0.8]], Math.max(2, s * 0.04), F.skinRim);
  st(p, M, [[-0.62 * w, 0.12], [-0.46 * w, 0.4]], Math.max(1.3, s * 0.022), mix(F.skin, INK, 0.25));
  st(p, M, [[0.62 * w, 0.1], [0.48 * w, 0.38]], Math.max(1.3, s * 0.022), mix(F.skin, INK, 0.25));
};

/** ear on the shadow side only: the lit side is covered by hair in both designs */
const drawEar = (p: Pen, F: Face, M: M, s: number) => {
  const w = F.jawW;
  p.poly(
    path(M, [[0.97 * w, -0.34], [1.18 * w, -0.3], [1.22 * w, -0.02], [1.02 * w, 0.14]]),
    shade(F.skin, 0.94),
    Math.max(2, s * 0.034),
  );
  st(p, M, [[1.06 * w, -0.26], [1.13 * w, -0.06], [1.05 * w, 0.06]], Math.max(1.2, s * 0.02), mix(F.skin, INK, 0.4));
  const d = M(1.12 * w, -0.18);
  p.dot(d[0], d[1], Math.max(1.4, s * 0.022), shade(F.skin, 0.8));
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

/** Gojo's blindfold: shaded band, wrap panel, folds, knot with two tails, top sheen */
export const drawBlindfold = (p: Pen, M: M, s: number, cloth: string, rim: string) => {
  const dark = shade(cloth, 0.72);
  const bp = path(M, [
    [-1.06, -0.74],
    [1.06, -0.7],
    [1.08, -0.3],
    [0.34, -0.22],
    [-0.3, -0.3],
    [-1.04, -0.36],
  ]);
  p.gradFill(bp, cloth, dark, -2.25, 0.3);
  p.inkRing(bp, Math.max(3, s * 0.07), 1.0, 0.45);
  // bottom-edge shadow so the band seats on the face
  st(p, M, [[-1.02, -0.38], [-0.3, -0.32], [0.34, -0.24], [1.06, -0.32]], Math.max(2, s * 0.036), shade(cloth, 0.55));
  // heavier wrap panel over the left eye, the dipped shape from the reference
  p.poly(
    path(M, [[-1.02, -0.56], [-0.18, -0.46], [-0.12, -0.08], [-0.56, 0.04], [-0.98, -0.16]]),
    dark,
    Math.max(2.2, s * 0.045),
  );
  // fold strokes following the wrap, plus stitch ticks on the panel
  st(p, M, [[-0.86, -0.64], [0.1, -0.54], [0.84, -0.56]], Math.max(1.8, s * 0.032), shade(cloth, 0.6));
  st(p, M, [[-0.7, -0.44], [0.22, -0.36], [0.92, -0.4]], Math.max(1.5, s * 0.028), shade(cloth, 0.62));
  st(p, M, [[-0.4, -0.28], [0.46, -0.26]], Math.max(1.3, s * 0.024), shade(cloth, 0.62));
  st(p, M, [[-0.82, -0.5], [-0.78, -0.42]], Math.max(1.2, s * 0.02), shade(cloth, 0.5));
  st(p, M, [[-0.32, -0.4], [-0.28, -0.32]], Math.max(1.2, s * 0.02), shade(cloth, 0.5));
  // knot at the right temple plus two tails
  p.poly(path(M, [[0.98, -0.62], [1.26, -0.7], [1.34, -0.4], [1.04, -0.32]]), shade(cloth, 0.86), Math.max(2.2, s * 0.045));
  p.poly(path(M, [[1.22, -0.58], [1.62, -0.52], [1.54, -0.38], [1.2, -0.44]]), dark, Math.max(2, s * 0.038));
  p.poly(path(M, [[1.2, -0.44], [1.52, -0.26], [1.4, -0.14], [1.14, -0.34]]), dark, Math.max(2, s * 0.038));
  // sunset sheen along the top edge
  p.band([M(-0.92, -0.7), M(0.92, -0.66)], rim, Math.max(2, s * 0.034), 0);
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
