// Rengoku-episode cast — GATE 4 strict-fidelity rebuild. Construction follows the skill's proven system
// (templates/bridge): the head is toon.ts's bean (headBlob/blobPts, h/w 0.94) with shadedFill two-tone
// and the thick-thin inkRing, and EVERY face is drawn by toon.ts's own faceFront() — the bridge face
// library (eyes 26u apart where u = head width/100, taper brows, the 14-expression mouth set). No
// hand-rolled face geometry anywhere: character identity rides on top via hair mass, costume, demon
// marks and Akaza's face bands only.
// Proportions are on ONE measured grid for all three characters: head semi-width a = 200 (W = 400),
// head b pinned to 190, centre (300, 262+dy), chin at 452+dy, soles at 975. Head+hair (back-mass top
// ~49 to chin 452) = ~43.5% of the figure height — the Halfway chibi band (42-48%).
// Hair is always ONE simplified mass: Rengoku = a sampled ellipse arc with 5-6 BIG lobes on top, chunky
// fringe points, signature front locks ending at jaw/neck; the back layer is a separate DARKER mass,
// mostly occluded. Akaza = one short flat pink cap, chunky fringe, zero inner lines.
import { Pen, INK, blobPts, headBlob, thickAngle, mul, faceFront, type Blob, type Expr } from "./toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;

/** the bridge card light (toon.ts DEF_LIGHT) and its measured two-tone ratios (characters.md) */
const LIGHT = rad(-120);
const THICK = thickAngle(LIGHT);
const SH_SKIN: [number, number, number] = [0.96, 0.86, 0.84];
const SH_CLOTH: [number, number, number] = [0.64, 0.66, 0.74];

// ---------------- palettes ----------------
const REN = {
  skin: "#f9cfa3", hairBase: "#f7c948", hairTip: "#e85d1f",
  backBase: "#d6541c", backRim: "#b23c10",
  uniform: "#38302c", collar: "#2a2320", pants: "#2b2731", shoe: "#1d1a20",
  gold: "#e3a81c", belt: "#edeae2", cape: "#f4efe6", blood: "#b3202a",
};
const DEM = { hairBase: "#f6e7c3", hairTip: "#e8641f", backBase: "#d8bd8a", backRim: "#b98d54", mark: "#d8541e" };
const AKA = {
  skin: "#efe9e4", hair: "#e77ca5", navy: "#26305a", vest: "#b02a5e", sash: "#2e7d4f", hakama: "#efeae0",
  pleat: "#b9b2a4", red: "#c1271b",
};

// ---------------- shared geometry: ONE grid for all three ----------------
const HEAD_A = 200, HEAD_B = 190, HEAD_W = 2 * HEAD_A, OW = 5 * (HEAD_W / 100); // ink ring w0 = 5u, as bodyFront
const headBlobFor = (seed: number): Blob => ({ ...headBlob(seed, HEAD_A, 0), b: HEAD_B });
const SEEDS = { rengoku: 11, demon: 23, akaza: 7 };

export type Joints = {
  headTilt?: number;
  kneel?: boolean;              // wounded kneel: upper body drops 80 units, legs fold (Rengoku S1)
  handL?: P2; handR?: P2;       // absolute canvas targets for the hands
  elbowL?: P2; elbowR?: P2;     // absolute elbow points (default: mid + outward bow)
};
type Req = Required<Joints>;
const DEF: Req = {
  headTilt: 0, kneel: false,
  handL: [150, 650], handR: [450, 650], elbowL: [0, 0], elbowR: [0, 0],
};

/** one flame tongue silhouette (demon face marks, haori hem): base at cy + h/2, tip at cy - h/2 */
const flamePts = (cx: number, cy: number, w: number, h: number): P2[] => [
  [cx - w * 0.5, cy + h * 0.5], [cx - w * 0.54, cy + h * 0.08], [cx - w * 0.3, cy - h * 0.1],
  [cx - w * 0.36, cy - h * 0.3], [cx - w * 0.06, cy - h * 0.52], [cx + w * 0.26, cy - h * 0.3],
  [cx + w * 0.18, cy - h * 0.06], [cx + w * 0.5, cy + h * 0.1], [cx + w * 0.44, cy + h * 0.5],
  [cx + w * 0.12, cy + h * 0.36], [cx - w * 0.14, cy + h * 0.42],
];

/** two-layer mass: outer polygon in the tip/rim colour with the plum outline, inner copy scaled toward
 *  the anchor in the base colour (the rim colour survives as the band along the outer edge — Rengoku's
 *  red tips, deepest at the lock ends). */
const drawMass = (p: Pen, pts: P2[], base: string, rim: string, anchor: P2, inset: number, ow: number) => {
  p.poly(pts, rim, ow);
  const inner = pts.map(([x, y]) => [anchor[0] + (x - anchor[0]) * inset, anchor[1] + (y - anchor[1]) * inset] as P2);
  p.shadedFill(inner, base, mul(base, [0.92, 0.85, 0.82]), LIGHT, 190);
};

// ---------------- Rengoku hair: ONE mass, 5-6 big lobes, darker back layer ----------------
/** back mass: sampled ellipse (rx 230, ry 213) over the top, sides down to chunky points at
 *  shoulder-blade level. Colours are deep orange-red — much darker than the front fill, and the torso /
 *  haori occlude its centre, so no pale halo ring can form. */
const backHairPts = (dy: number): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i <= 20; i++) {
    const th = rad(175 - (170 * i) / 20), m = 1 + 0.03 * Math.sin(5 * th + 0.5);
    pts.push([300 + 230 * m * Math.cos(th), 262 + dy - 213 * m * Math.sin(th)]);
  }
  pts.push([534, 340 + dy], [526, 480 + dy], [536, 606 + dy],
    [468, 664 + dy], [406, 620 + dy], [350, 678 + dy], [298, 634 + dy], [246, 678 + dy], [194, 620 + dy], [132, 664 + dy], [64, 606 + dy],
    [74, 480 + dy], [66, 340 + dy]);
  return pts;
};
/** front mass: sampled ellipse (rx 216, ry 203) with a 6-lobe modulation over the top; the sides run
 *  into the two signature front locks (tips at y 502, jaw/neck level); the inner return is a fringe of
 *  5 chunky points (valleys ~150, tips ~200). */
const frontHairPts = (dy: number): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i <= 26; i++) {
    const th = rad(175 - (170 * i) / 26), m = 1 + 0.088 * Math.sin(6 * th + 0.7) + 0.02 * Math.sin(11 * th + 2.1);
    pts.push([300 + 216 * m * Math.cos(th), 262 + dy - 203 * m * Math.sin(th)]);
  }
  pts.push([510, 320 + dy], [496, 415 + dy], [480, 502 + dy],
    [455, 428 + dy], [449, 338 + dy], [452, 262 + dy], [458, 214 + dy],
    [426, 152 + dy], [404, 212 + dy], [368, 144 + dy], [342, 208 + dy], [303, 140 + dy],
    [264, 208 + dy], [238, 144 + dy], [202, 212 + dy], [180, 152 + dy], [148, 214 + dy],
    [148, 262 + dy], [151, 338 + dy], [145, 428 + dy], [120, 502 + dy],
    [104, 415 + dy], [90, 320 + dy]);
  return pts;
};
const rengokuHairBack = (p: Pen, dem: boolean, dy: number) => {
  const pal = dem ? { b: DEM.backBase, t: DEM.backRim } : { b: REN.backBase, t: REN.backRim };
  drawMass(p, backHairPts(dy), pal.b, pal.t, [300, 300 + dy], 0.9, 15);
};
const rengokuHairFront = (p: Pen, dem: boolean, dy: number) => {
  const pal = dem ? { b: DEM.hairBase, t: DEM.hairTip } : { b: REN.hairBase, t: REN.hairTip };
  drawMass(p, frontHairPts(dy), pal.b, pal.t, [300, 250 + dy], 0.9, 15);
};
/** Akaza's hair: one short flat pink cap — smooth sampled top, sides ending at y ~235, fringe of chunky
 *  points (valleys ~195, tips ~245). Flat fill, no band, no inner lines. */
const akazaHairPts = (): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i <= 22; i++) {
    const th = rad(172 - (164 * i) / 22), m = 1 + 0.035 * Math.sin(7 * th + 1.3);
    pts.push([300 + 214 * m * Math.cos(th), 262 - 201 * m * Math.sin(th)]);
  }
  pts.push([470, 200], [438, 250], [398, 194], [362, 244], [322, 190],
    [284, 242], [246, 192], [208, 246], [172, 198], [140, 238]);
  return pts;
};

// ---------------- faces: toon.ts faceFront ONLY; identity overlays around it ----------------
/** demon flame markings, clipped to the head path, drawn on the skin BEFORE faceFront */
const demonMarks = (p: Pen, hp: P2[], dy: number) => {
  p.clip(hp, () => {
    p.poly(flamePts(300, 262 + dy - 95, 96, 104), DEM.mark, 0);   // forehead flame (tips peek between fringe points)
    p.poly(flamePts(222, 262 + dy + 82, 58, 86), DEM.mark, 0);    // left cheek
    p.poly(flamePts(384, 262 + dy + 66, 46, 64), DEM.mark, 0);    // right cheek
    p.poly(flamePts(352, 262 + dy - 70, 30, 42), DEM.mark, 0);    // brow flick
    p.poly(flamePts(300, 262 + dy + 158, 26, 32), DEM.mark, 0);   // chin tip
  });
};
/** two small fangs over the demon's frown (identity overlay; the mouth itself is faceFront's) */
const demonFangs = (p: Pen, dy: number) => {
  for (const s of [-1, 1]) {
    const x = 300 + s * 16, my = 262 + dy + 80; // faceFront mouth centre line (cy + 20u, u = 4)
    p.poly([[x - 6, my - 2], [x + 6, my - 2], [x, my + 15]], "#ffffff", 2.5);
  }
};
/** Akaza's navy face bands, clipped to the head path, drawn BEFORE faceFront */
const akazaFaceBands = (p: Pen, hp: P2[], dy: number) => {
  const cy = 262 + dy;
  p.clip(hp, () => {
    p.stroke([[168, cy - 140], [150, cy + 30]], 17, AKA.navy);
    p.stroke([[212, cy - 148], [222, cy - 10]], 12, AKA.navy);
    p.stroke([[438, cy - 105], [402, cy + 55]], 12, AKA.navy);
    p.stroke([[318, cy + 128], [428, cy + 88]], 11, AKA.navy);
  });
};
/** the head group, exactly the bodyFront order: shaded bean -> ink ring -> identity overlays ->
 *  hair front -> faceFront -> fangs/blood. Rotated by headTilt about the chin, as bodyFront does. */
const headGroup = (p: Pen, who: CharId, j: Req, expr: Expr, wounded: boolean) => {
  const dy = j.kneel ? 80 : 0, dem = who === "demon";
  const H = headBlobFor(SEEDS[who]), hp = blobPts(300, 262 + dy, H);
  const skin = who === "akaza" ? AKA.skin : REN.skin;
  p.rot = [rad(j.headTilt), 300, 452 + dy];
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), LIGHT, HEAD_A);
  p.inkRing(hp, OW, THICK);
  if (dem) demonMarks(p, hp, dy);
  if (who === "akaza") akazaFaceBands(p, hp, dy);
  if (who === "akaza") p.poly(akazaHairPts(), AKA.hair, 15);
  else rengokuHairFront(p, dem, dy);
  // the proven face: eyes 26u apart, taper brows, expression mouth — untouched geometry
  faceFront(p, 300, 262 + dy, HEAD_W, expr, 0, 0, 0, false, skin);
  if (dem) demonFangs(p, dy);
  if (wounded) { // blood from the forehead wound, down the left side of the face
    p.stroke([[240, 96 + dy], [232, 176 + dy], [238, 256 + dy], [230, 336 + dy]], 11, REN.blood);
    p.stroke([[236, 252 + dy], [252, 298 + dy]], 6, REN.blood);
  }
  p.rot = null;
};

// ---------------- bodies ----------------
const arm = (p: Pen, sh: P2, el: P2 | null, hand: P2, col: string) => {
  const e = el ?? [(sh[0] + hand[0]) / 2 + (sh[0] < 300 ? -16 : 16), (sh[1] + hand[1]) / 2 + 8];
  p.line([sh, e, hand], col, 27, true);
  p.dot(hand[0], hand[1], 13, INK); // ink-dot hand, as the bridge cast
  return e;
};
/** arm with navy bands painted across it at arc fractions (Akaza's tattoos) */
const armBands = (p: Pen, sh: P2, el: P2, hand: P2, col: string, bandCol: string) => {
  p.line([sh, el, hand], col, 26, true);
  const seg = (a: P2, b: P2, ts: number[]) => {
    for (const t of ts) {
      const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      const dx = b[0] - a[0], dyv = b[1] - a[1], l = Math.hypot(dx, dyv) || 1, px = -dyv / l, py = dx / l, hw = 20;
      p.stroke([[x - px * hw, y - py * hw], [x + px * hw, y + py * hw]], 12, bandCol);
    }
  };
  seg(sh, el, [0.35, 0.72]); seg(el, hand, [0.3, 0.65]);
  p.dot(hand[0], hand[1], 12, INK); // ink-dot hand, as the bridge cast
};

const haori = (p: Pen, dy: number) => {
  const cape: Blob = { a: 192, b: 272, nTop: 2.2, nBot: 2.6, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: 31 };
  const pts = blobPts(300, 660 + dy, cape);
  p.gradFill(pts, REN.cape, mul(REN.cape, SH_CLOTH), LIGHT);
  p.clip(pts, () => { // flame hem along the bottom edge
    for (let x = 168; x <= 432; x += 44) {
      p.poly(flamePts(x, 856 + dy, 54, 108), "#d8342c", 0);
      p.poly(flamePts(x, 872 + dy, 30, 64), "#f08a2c", 0);
    }
  });
  p.inkRing(pts, 17, THICK);
};

const rengokuBody = (p: Pen, j: Req, o: FigOpts) => {
  const dy = j.kneel ? 80 : 0;
  // legs (pants): standing = two planted strokes; kneel = one planted leg + one folded under
  if (j.kneel) {
    p.line([[268, 700], [200, 848], [212, 956]], REN.pants, 36, true);
    p.line([[332, 700], [392, 902], [318, 958]], REN.pants, 36, true);
    p.ell(214, 960, 25, 12, REN.shoe, 6); p.ell(316, 962, 25, 12, REN.shoe, 6);
  } else {
    p.line([[268, 688], [256, 822], [248, 956]], REN.pants, 36, true);
    p.line([[332, 688], [344, 822], [352, 956]], REN.pants, 36, true);
    p.ell(248, 960, 25, 12, REN.shoe, 6); p.ell(352, 960, 25, 12, REN.shoe, 6);
  }
  // torso: bean blob like bodyFront's T, two-tone gradFill + ink ring
  const T: Blob = { a: 146, b: 122, nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0, rot: 0, noise: 0.006, seed: 17 };
  const tp = blobPts(300, 582 + dy, T);
  p.gradFill(tp, REN.uniform, mul(REN.uniform, SH_CLOTH), LIGHT);
  p.clip(tp, () => {
    p.poly([[196, 462 + dy], [404, 462 + dy], [392, 508 + dy], [208, 508 + dy]], REN.collar, 0); // standing collar
    p.poly([[160, 656 + dy], [440, 656 + dy], [440, 702 + dy], [160, 702 + dy]], REN.belt, 0);     // white belt
  });
  p.inkRing(tp, 17, THICK);
  p.poly([[282, 664 + dy], [318, 664 + dy], [318, 694 + dy], [282, 694 + dy]], "#9aa0a8", 4); // belt buckle
  for (const yy of [528, 582, 636]) { p.dot(300, yy + dy, 12, INK); p.dot(300, yy + dy, 9, REN.gold); } // buttons
  if (o.wounded) { // the slash Akaza put through him
    p.stroke([[250, 554 + dy], [332, 644 + dy]], 10, REN.blood);
    p.stroke([[250, 554 + dy], [332, 644 + dy]], 4, "#7d1420");
  }
  // haori front edges over the uniform's sides
  for (const s of [-1, 1]) {
    p.poly([[300 + s * 58, 466 + dy], [300 + s * 88, 470 + dy], [300 + s * 92, 700 + dy], [300 + s * 62, 700 + dy]], REN.cape, 9);
  }
  // katana
  if (o.gear === "katanaHip") {
    p.band([[206, 668 + dy], [132, 806 + dy]], "#17141a", 15, 3);      // scabbard
    p.band([[214, 660 + dy], [184, 590 + dy]], REN.belt, 13, 3);      // white-wrapped hilt
    p.ell(210, 664 + dy, 17, 10, REN.gold, 4);                          // guard
  } else if (o.gear === "katanaPlant") {
    p.band([[258, 752], [258, 964]], "#c9ccd2", 8, 2.5);              // blade into the ground
    p.ell(258, 748, 20, 9, REN.gold, 4);
    p.band([[258, 744], [258, 672]], REN.belt, 14, 3);                // hilt, gripped by handR
  }
  // arms (sleeves = jacket mixed toward ink, as bodyFront) + ink-dot hands
  const sleeve = mul(REN.uniform, [0.5, 0.5, 0.55]);
  arm(p, [176, 478 + dy], j.elbowL[0] ? j.elbowL : null, j.handL, sleeve);
  arm(p, [424, 478 + dy], j.elbowR[0] ? j.elbowR : null, j.handR, sleeve);
};

const akazaBody = (p: Pen, j: Req) => {
  const shL: P2 = [190, 478], shR: P2 = [410, 478];
  const elL = j.elbowL[0] ? j.elbowL : [(shL[0] + j.handL[0]) / 2 - 14, (shL[1] + j.handL[1]) / 2] as P2;
  const elR = j.elbowR[0] ? j.elbowR : [(shR[0] + j.handR[0]) / 2 + 14, (shR[1] + j.handR[1]) / 2] as P2;
  // bare arms with navy bands (behind the torso)
  armBands(p, shL, elL, j.handL, AKA.skin, AKA.navy);
  armBands(p, shR, elR, j.handR, AKA.skin, AKA.navy);
  // hakama: one wide white mass, pleats, bare feet + red beaded anklets below the hem
  const hak: P2[] = [[222, 650], [378, 650], [428, 928], [172, 928]];
  p.gradFill(hak, AKA.hakama, mul(AKA.hakama, SH_CLOTH), LIGHT);
  p.poly(hak, null, 13);
  p.stroke([[300, 800], [300, 920]], 6, AKA.pleat);
  p.stroke([[252, 690], [238, 914]], 4, AKA.pleat);
  p.stroke([[348, 690], [362, 914]], 4, AKA.pleat);
  for (const s of [-1, 1]) {
    for (let d = -2; d <= 2; d++) p.dot(300 + s * 48 + d * 11, 938, 6, AKA.red); // beaded anklet
    p.ell(300 + s * 48, 952, 27, 11, AKA.skin, 6);
  }
  // bare chest: bean blob, two-tone skin, navy bands clipped inside, ink ring on top
  const C: Blob = { a: 132, b: 110, nTop: 2.2, nBot: 2.6, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: 41 };
  const cp = blobPts(300, 555, C);
  p.shadedFill(cp, AKA.skin, mul(AKA.skin, SH_SKIN), LIGHT, 132);
  p.clip(cp, () => {
    for (const yy of [505, 548, 591]) p.stroke([[205, yy], [395, yy - 14]], 15, AKA.navy);
    p.stroke([[300, 452], [300, 652]], 11, AKA.navy);
  });
  p.inkRing(cp, 15, THICK);
  // open magenta vest: two panels hugging the chest's sides
  p.poly([[228, 470], [268, 462], [278, 660], [224, 664]], AKA.vest, 10);
  p.poly([[372, 470], [332, 462], [322, 660], [376, 664]], AKA.vest, 10);
  // green sash + red tassels
  p.poly([[212, 640], [388, 640], [388, 684], [212, 684]], AKA.sash, 9);
  for (const s of [-1, 1]) {
    const x = 300 + s * 38;
    p.poly([[x - 7, 684], [x + 7, 684], [x + 4, 712], [x - 4, 712]], AKA.red, 3);
    for (const d of [-4, 0, 4]) p.stroke([[x + d, 712], [x + d, 730]], 3.5, AKA.red);
  }
};

// ---------------- figure ----------------
export type CharId = "rengoku" | "demon" | "akaza";
export type FigOpts = {
  j?: Joints;
  expr?: Expr;
  wounded?: boolean;
  gear?: "katanaHip" | "katanaPlant" | "none";
};

export const figure = (p: Pen, who: CharId, o: FigOpts = {}) => {
  const j: Req = { ...DEF, ...(o.j ?? {}) };
  const expr = o.expr ?? "neutral";
  if (who === "akaza") {
    akazaBody(p, j);
  } else {
    const dy = j.kneel ? 80 : 0;
    rengokuHairBack(p, who === "demon", dy);
    haori(p, dy);
    // neck (behind the torso top, under the chin)
    p.poly([[284, 428 + dy], [316, 428 + dy], [316, 474 + dy], [284, 474 + dy]], REN.skin, 0);
    rengokuBody(p, j, o);
  }
  headGroup(p, who, j, expr, !!o.wounded);
};

/** named poses for this episode (hand/elbow targets are absolute canvas points) */
export const POSES: Record<string, Joints> = {
  stand: {},
  demonStand: { headTilt: -3 },
  akazaStand: { handL: [128, 640], handR: [472, 640] },
  akazaOffer: { handL: [100, 565], handR: [465, 645], elbowL: [138, 500], headTilt: 3 },
  kneelWounded: { kneel: true, headTilt: 10, handR: [258, 700], handL: [215, 800], elbowR: [350, 622], elbowL: [168, 648] },
};
