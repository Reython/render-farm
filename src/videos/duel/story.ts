// Levi vs Giyu: 37 shots timed to ~/duel-short/voice/words.json.
// Camera grammar inherited from the bridge study: symmetric smootherstep glides 18-40 f,
// hard cuts on big reframes, every hold creeps, impacts are 7-frame sign-flipping kicks.
// Eye heights (m) — computed here, NOT imported from duelcast: story <-> duelcast
// was a circular import and duelcast reads FPS at module top level (TDZ crash).
// Values are duelcast's own: metres(SOLES-EYE_Y)*scaleFor — SU cancels exactly.
// EYE_L = 561*1.60/672, EYE_G = 583*1.76/692.
export const EYE_L = (561 * 1.6) / 672; // ~1.3357
export const EYE_G = (583 * 1.76) / 692; // ~1.4828

export const FPS = 30;
export const TOTAL = 2010;
export const D0 = 6.0;          // deck height (m), same set as the bridge template
export const SPAN = 26;         // usable deck from x = -13 .. +13
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};
const path = (xs: [number, number][], ys: [number, number][], zs: [number, number][]) =>
  (tau: number): V3 => [lin(xs, tau), lin(ys, tau), lin(zs, tau)];

// ---------------- fight kinematics (tau = story seconds = frame / FPS) ----------------
/** Levi owns vertical space: ODM arcs between the two gorge pillars. */
export const leviAt = path(
  [[0, -7], [12, -9], [14, -6.5], [16, 0], [18, 4], [19.5, 2], [26, -3], [28, -1.2], [31, 0.4],
   [34, 1.1], [38.5, 1.4], [40, 2.6], [47, 3.2], [51, 2.4], [55, 1.8], [58, 0.9], [60.5, -0.6], [67, -1.4]],
  [[0, D0], [12, D0], [14, D0 + 2.4], [16, D0 + 7.2], [18, D0 + 5.0], [19.5, D0 + 1.1], [26, D0],
   [28, D0 + 0.8], [31, D0 + 2.2], [34, D0 + 0.9], [38.5, D0 + 0.5], [40, D0], [47, D0], [51, D0],
   [55, D0 + 1.6], [58, D0 + 3.4], [60.5, D0 + 0.4], [67, D0]],
  [[0, 1.2], [12, 1.0], [16, -0.6], [19.5, 0.4], [26, 0.6], [31, -0.4], [38.5, 0.2], [47, 0.8],
   [55, -1.0], [60.5, -0.9], [67, 0.9]]
);
/** Giyu holds the deck: Water Breathing is a ground style. */
export const giyuAt = path(
  [[0, 7], [12, 8], [16, 6.2], [19.5, 5.0], [26, 3.2], [31, 2.0], [34, 1.9], [38.5, 2.1],
   [40, 2.2], [44, 1.4], [46, 2.0], [51, 2.6], [55, 2.2], [58, 1.9], [60.5, 1.6], [67, 2.4]],
  [[0, D0], [16, D0], [17, D0 + 1.9], [18.6, D0 + 2.4], [20, D0], [43, D0], [44.2, D0 + 0.7], [45, D0], [67, D0]],
  [[0, -1.0], [16, -0.6], [20, -0.2], [31, 0.3], [40, 0.1], [55, 0.4], [60.5, 0.6], [67, -0.8]]
);
/** facing: +1 means looking toward +x */
export const faceLevi = (tau: number) => (tau < 60.4 ? 1 : -1);
export const faceGiyu = -1;

// ---------------- beat state ----------------
export type Beat = "hook" | "setup" | "clash1" | "clash2" | "calm" | "clash3" | "payoff" | "end";
export const MARK_ON = 42.3, MARK_FADE = 57.6, MARK_OUT = 60.0;
/** 0..1 demon slayer mark intensity on Giyu's face and aura */
export const markAt = (tau: number) =>
  lin([[MARK_ON - 0.2, 0], [MARK_ON + 0.8, 1], [MARK_FADE, 1], [MARK_OUT, 0.08], [67, 0]], tau);
/** 0..1 Dead Calm stillness: freezes particles and drains colour */
export const calmAt = (tau: number) =>
  lin([[32.9, 0], [33.4, 1], [39.6, 1], [40.2, 0]], tau);
/** colour drain fed to grade.ts: 1 = full golden grade, 0.3 = Dead Calm */
export const DRAIN = (tau: number) => 1 - 0.7 * calmAt(tau);

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Mode = "duel" | "insert" | "split" | "macro";
export type ShotDef = { id: number; a: number; b: number; light: Light; beat: Beat; mode: Mode; tau: (t: number) => number; crowd?: "march" | "fall" | "water" | "bank" | "tourists"; towns?: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1,  a: 0,    b: 60,   light: "golden", beat: "hook",   mode: "duel",   tau: (t) => t },
  { id: 2,  a: 60,   b: 120,  light: "golden", beat: "hook",   mode: "macro",  tau: (t) => t },
  { id: 3,  a: 120,  b: 186,  light: "golden", beat: "setup",  mode: "duel",   tau: (t) => t },
  { id: 4,  a: 186,  b: 240,  light: "golden", beat: "setup",  mode: "duel",   tau: (t) => t },
  { id: 5,  a: 240,  b: 300,  light: "golden", beat: "setup",  mode: "insert", tau: (t) => t },
  { id: 6,  a: 300,  b: 360,  light: "golden", beat: "setup",  mode: "insert", tau: (t) => t },
  { id: 7,  a: 360,  b: 414,  light: "golden", beat: "clash1", mode: "duel",   tau: (t) => t },
  { id: 8,  a: 414,  b: 468,  light: "golden", beat: "clash1", mode: "duel",   tau: (t) => t },
  { id: 9,  a: 468,  b: 522,  light: "golden", beat: "clash1", mode: "duel",   tau: (t) => t },
  { id: 10, a: 522,  b: 576,  light: "golden", beat: "clash1", mode: "duel",   tau: (t) => t },
  { id: 11, a: 576,  b: 630,  light: "golden", beat: "clash1", mode: "duel",   tau: (t) => t },
  { id: 12, a: 630,  b: 678,  light: "golden", beat: "clash1", mode: "duel",   tau: (t) => t },
  { id: 13, a: 678,  b: 729,  light: "golden", beat: "clash1", mode: "insert", tau: (t) => t },
  { id: 14, a: 729,  b: 780,  light: "golden", beat: "clash1", mode: "duel",   tau: (t) => t },
  { id: 15, a: 780,  b: 834,  light: "golden", beat: "clash2", mode: "duel",   tau: (t) => t },
  { id: 16, a: 834,  b: 888,  light: "golden", beat: "clash2", mode: "duel",   tau: (t) => t },
  { id: 17, a: 888,  b: 936,  light: "golden", beat: "clash2", mode: "macro",  tau: (t) => t },
  { id: 18, a: 936,  b: 990,  light: "golden", beat: "clash2", mode: "insert", tau: (t) => t },
  { id: 19, a: 990,  b: 1044, light: "golden", beat: "calm",   mode: "duel",   tau: (t) => t },
  { id: 20, a: 1044, b: 1098, light: "golden", beat: "calm",   mode: "macro",  tau: (t) => t },
  { id: 21, a: 1098, b: 1149, light: "golden", beat: "calm",   mode: "duel",   tau: (t) => t },
  { id: 22, a: 1149, b: 1200, light: "golden", beat: "calm",   mode: "macro",  tau: (t) => t },
  { id: 23, a: 1200, b: 1254, light: "golden", beat: "clash3", mode: "duel",   tau: (t) => t },
  { id: 24, a: 1254, b: 1308, light: "golden", beat: "clash3", mode: "macro",  tau: (t) => t },
  { id: 25, a: 1308, b: 1362, light: "golden", beat: "clash3", mode: "duel",   tau: (t) => t },
  { id: 26, a: 1362, b: 1422, light: "golden", beat: "clash3", mode: "insert", tau: (t) => t },
  { id: 27, a: 1422, b: 1476, light: "golden", beat: "clash3", mode: "duel",   tau: (t) => t },
  { id: 28, a: 1476, b: 1530, light: "golden", beat: "clash3", mode: "duel",   tau: (t) => t },
  { id: 29, a: 1530, b: 1620, light: "golden", beat: "clash3", mode: "split",  tau: (t) => t },
  { id: 30, a: 1620, b: 1674, light: "golden", beat: "payoff", mode: "macro",  tau: (t) => t },
  { id: 31, a: 1674, b: 1728, light: "golden", beat: "payoff", mode: "macro",  tau: (t) => t },
  { id: 32, a: 1728, b: 1788, light: "golden", beat: "payoff", mode: "duel",   tau: (t) => t },
  { id: 33, a: 1788, b: 1860, light: "golden", beat: "payoff", mode: "duel",   tau: (t) => t },
  { id: 34, a: 1860, b: 1905, light: "golden", beat: "end",    mode: "duel",   tau: (t) => t },
  { id: 35, a: 1905, b: 1938, light: "golden", beat: "end",    mode: "duel",   tau: (t) => t },
  { id: 36, a: 1938, b: 1980, light: "golden", beat: "end",    mode: "macro",  tau: (t) => t },
  { id: 37, a: 1980, b: TOTAL, light: "golden", beat: "end",   mode: "duel",   tau: (t) => t - 66 }, // loop: replays shot 1's tau
];
/** crossfades (frames) at place/time changes */
export const XFADE: Record<number, number> = { 5: 6, 7: 8, 13: 6, 19: 10, 23: 8, 26: 6, 29: 8, 37: 8 };
/** white flash frames: after the hook, and on the finishing cut */
export const FLASH_AT = [60, 1836];
export const FLASH_LEN = 4;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2)
      return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- impact kicks (7 f, sign flips every frame, decaying) ----------------
export const KICKS: { f: number; amp: number }[] = [
  { f: 522, amp: 0.9 },   // near-miss stone chip
  { f: 630, amp: 0.7 },   // water wheel lands
  { f: 888, amp: 0.5 },   // first of four slashes
  { f: 900, amp: 0.5 },
  { f: 912, amp: 0.6 },
  { f: 924, amp: 0.8 },
  { f: 1200, amp: 1.0 },  // colour floods back
  { f: 1476, amp: 0.6 },  // ackerman aura ring
  { f: 1698, amp: 0.7 },  // blade shatters
  { f: 1836, amp: 1.2 },  // the nape cut
];
export const kickAt = (f: number) => {
  let k = 0;
  for (const s of KICKS) {
    const d = f - s.f;
    if (d >= 0 && d < 7) k += s.amp * (1 - d / 7) * (d % 2 ? -1 : 1);
  }
  return k * 0.012; // radians of roll jitter
};

// ---------------- lens blur per shot (cInf px at 1080) ----------------
const DOF: Record<number, number> = {
  1: 6, 2: 15, 3: 11, 4: 11, 5: 13, 6: 13, 7: 0, 8: 4, 9: 0, 10: 8, 11: 6, 12: 6,
  13: 14, 14: 0, 15: 5, 16: 7, 17: 16, 18: 14, 19: 12, 20: 15, 21: 10, 22: 16,
  23: 0, 24: 16, 25: 8, 26: 14, 27: 13, 28: 7, 29: 9, 30: 16, 31: 14, 32: 8,
  33: 10, 34: 11, 35: 9, 36: 16, 37: 6,
};
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  const s = shotAt(f);
  const cInf = DOF[s.id] ?? 8;
  // focus on the eyes of whoever owns the shot
  const giyuShots = new Set([4, 6, 11, 12, 13, 19, 20, 21, 22, 24, 25, 26, 30, 32, 35]);
  const who = giyuShots.has(s.id) ? giyuAt : leviAt;
  return { cInf, focus: (ff: number) => { const p = who(SHOTS[s.id - 1].tau(ff / FPS)); const h = giyuShots.has(s.id) ? EYE_G : EYE_L; return [p[0], p[1] + h, p[2]]; } };
};

// ---------------- foreground props (near framing, ~1/3 of shots) ----------------
export type Fg = "rail" | "arch" | "mistcard" | "blade" | "none";
export const FOREGROUND: Record<number, Fg> = {
  1: "rail", 3: "arch", 7: "mistcard", 9: "rail", 12: "mistcard", 15: "rail",
  19: "arch", 23: "mistcard", 25: "rail", 27: "arch", 29: "none", 32: "mistcard",
  34: "rail", 37: "rail",
};

// ---------------- procedural fx events ----------------
export type FxKind =
  | "anchor" | "cable" | "trail" | "speedlines" | "waterwheel" | "calmring"
  | "mark" | "afterimage" | "aurahaloo" | "slash" | "shatter" | "halftone" | "whiteout";
export type FxEvent = { kind: FxKind; a: number; b: number; who?: "levi" | "giyu"; arg?: number };
export const FX: FxEvent[] = [
  { kind: "halftone", a: 240, b: 300, who: "levi" },
  { kind: "halftone", a: 300, b: 360, who: "giyu" },
  { kind: "anchor",   a: 414, b: 468, who: "levi" },
  { kind: "cable",    a: 414, b: 576, who: "levi" },
  { kind: "trail",    a: 468, b: 576, who: "levi" },
  { kind: "speedlines", a: 522, b: 540, who: "levi" },
  { kind: "waterwheel", a: 576, b: 678, who: "giyu" },
  { kind: "halftone", a: 678, b: 729, who: "giyu", arg: 1 },
  { kind: "trail",    a: 834, b: 888, who: "levi" },
  { kind: "slash",    a: 888, b: 936, who: "levi", arg: 4 },
  { kind: "halftone", a: 936, b: 990, who: "levi", arg: 2 },
  { kind: "calmring", a: 990, b: 1200, who: "giyu" },
  { kind: "mark",     a: 1254, b: 1800, who: "giyu" },
  { kind: "afterimage", a: 1308, b: 1362, who: "giyu" },
  { kind: "halftone", a: 1362, b: 1422, who: "giyu", arg: 3 },
  { kind: "aurahaloo", a: 1476, b: 1530, who: "levi" },
  { kind: "shatter",  a: 1674, b: 1728, who: "levi" },
  { kind: "slash",    a: 1728, b: 1788, who: "giyu", arg: 1 },
  { kind: "slash",    a: 1800, b: 1836, who: "levi", arg: 1 },
  { kind: "whiteout", a: 1836, b: 1848 },
];
export const fxAt = (f: number) => FX.filter((e) => f >= e.a && f < e.b);

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3,
  look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++)
    s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot => ({
  pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k],
  look, ...rest,
});
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
/** eye point of a fighter at frame f */
const eyeL = (f: number): V3 => { const p = leviAt(T(f)); return [p[0], p[1] + EYE_L, p[2]]; };
const eyeG = (f: number): V3 => { const p = giyuAt(T(f)); return [p[0], p[1] + EYE_G, p[2]]; };
const mid = (f: number): V3 => { const a = leviAt(T(f)), b = giyuAt(T(f));
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1.3, (a[2] + b[2]) / 2]; };

export const CAMS: Record<number, Key[]> = {
  // 1 hook: wide back-to-back, slow push
  1: [{ f: 0, s: (f) => dolly([0, D0 + 3.6, -16], mid(f), pushK(f, 0, 0.0022), { fov: 46, roll: -0.02 }) }],
  // 2 Levi eye macro, micro zoom
  2: [{ f: 60, cut: true, s: (f) => zoom([eyeL(f)[0] - 1.1, eyeL(f)[1] + 0.12, eyeL(f)[2] - 1.6], eyeL(f), 30, pushK(f, 60, 0.004)) }],
  // 3 Levi on the rail, glide left to right
  3: [
    { f: 120, cut: true, s: (f) => dolly([eyeL(f)[0] - 5.2, D0 + 2.2, eyeL(f)[2] - 5.0], eyeL(f), pushK(f, 120, 0.002), { fov: 40 }) },
    { f: 150, dur: 28, s: (f) => dolly([eyeL(f)[0] + 3.4, D0 + 2.0, eyeL(f)[2] - 5.4], eyeL(f), pushK(f, 150, 0.002), { fov: 40, roll: 0.035 }) },
  ],
  // 4 Giyu slides in, counter-glide
  4: [
    { f: 186, cut: true, s: (f) => dolly([eyeG(f)[0] + 5.0, D0 + 2.1, eyeG(f)[2] - 5.2], eyeG(f), pushK(f, 186, 0.002), { fov: 40 }) },
    { f: 210, dur: 26, s: (f) => dolly([eyeG(f)[0] - 2.6, D0 + 2.0, eyeG(f)[2] - 5.0], eyeG(f), pushK(f, 210, 0.002), { fov: 40, roll: -0.04 }) },
  ],
  // 5 Levi halftone insert (2% shake handled by KICKS-free micro drift)
  5: [{ f: 240, cut: true, s: (f) => zoom([eyeL(f)[0] - 0.4, eyeL(f)[1] - 0.1, eyeL(f)[2] - 3.0], eyeL(f), 34, pushK(f, 240, 0.0025)) }],
  // 6 Giyu halftone insert, rack focus
  6: [{ f: 300, cut: true, s: (f) => zoom([eyeG(f)[0] + 0.4, eyeG(f)[1] - 0.1, eyeG(f)[2] - 3.0], eyeG(f), 34, pushK(f, 300, 0.0025)) }],
  // 7 crane up wide, both ends of the deck
  7: [{ f: 360, cut: true, s: (f) => dolly([0, D0 + 4.2, -19], mid(f), pushK(f, 360, 0.0015), { fov: 50, roll: 0.02 }) }],
  // 8 whip-pan on the cable
  8: [
    { f: 414, cut: true, s: (f) => dolly([-6.5, D0 + 1.9, -8], eyeL(f), pushK(f, 414, 0.002), { fov: 42 }) },
    { f: 432, dur: 18, s: (f) => dolly([2.5, D0 + 2.6, -8.5], eyeL(f), pushK(f, 432, 0.002), { fov: 42, roll: -0.05 }) },
  ],
  // 9 top-down arc
  9: [{ f: 468, cut: true, s: (f) => dolly([eyeG(f)[0] + 0.5, D0 + 12.5, eyeG(f)[2] + 0.4], [eyeG(f)[0], D0, eyeG(f)[2]], pushK(f, 468, 0.003), { fov: 46 }) }],
  // 10 near-miss, zoom punch
  10: [{ f: 522, cut: true, s: (f) => zoom([mid(f)[0] - 2.2, D0 + 1.3, mid(f)[2] - 3.6], mid(f), 40, pushK(f, 522, 0.002, 0.007, 20)) }],
  // 11 water wheel, low orbit
  11: [
    { f: 576, cut: true, s: (f) => dolly([eyeG(f)[0] - 4.0, D0 + 0.55, eyeG(f)[2] - 3.4], eyeG(f), pushK(f, 576, 0.002), { fov: 42 }) },
    { f: 600, dur: 24, s: (f) => dolly([eyeG(f)[0] - 1.4, D0 + 0.5, eyeG(f)[2] - 4.6], eyeG(f), pushK(f, 600, 0.002), { fov: 42, roll: 0.045 }) },
  ],
  // 12 tilt up with the wheel
  12: [{ f: 630, cut: true, s: (f) => dolly([eyeG(f)[0] - 2.0, D0 + 0.9, eyeG(f)[2] - 4.2], [eyeG(f)[0], eyeG(f)[1] + 2.4, eyeG(f)[2]], pushK(f, 630, 0.0035), { fov: 44 }) }],
  // 13 neck-diagram halftone insert
  13: [{ f: 678, cut: true, s: () => ({ pos: [0, D0 + 1.6, -2.4] as V3, look: [0, D0 + 1.6, 0] as V3, fov: 34 }) }],
  // 14 Levi silhouetted against the sun, pull back
  14: [{ f: 729, cut: true, s: (f) => dolly([eyeL(f)[0] - 1.0, eyeL(f)[1] + 0.6, eyeL(f)[2] - 4.0], eyeL(f), 1 / pushK(f, 729, 0.004), { fov: 44 }) }],
  // 15 both land
  15: [{ f: 780, cut: true, s: (f) => dolly([mid(f)[0], D0 + 1.6, mid(f)[2] - 7.0], mid(f), pushK(f, 780, 0.002), { fov: 42 }) }],
  // 16 the spin: 180 orbit
  16: [
    { f: 834, cut: true, s: (f) => dolly([eyeL(f)[0] - 3.4, D0 + 1.5, eyeL(f)[2] - 2.6], eyeL(f), pushK(f, 834, 0.0025), { fov: 40 }) },
    { f: 852, dur: 32, s: (f) => dolly([eyeL(f)[0] + 3.6, D0 + 1.7, eyeL(f)[2] + 2.2], eyeL(f), pushK(f, 852, 0.0025), { fov: 40, roll: -0.07 }) },
  ],
  // 17 four slashes, hard zoom per flash
  17: [{ f: 888, cut: true, s: (f) => zoom([mid(f)[0] - 1.2, D0 + 1.5, mid(f)[2] - 2.4], mid(f), 36, pushK(f, 888, 0.001, 0.009, 48)) }],
  // 18 nape halftone insert
  18: [{ f: 936, cut: true, s: () => ({ pos: [0, D0 + 1.6, -2.4] as V3, look: [0, D0 + 1.6, 0] as V3, fov: 34 }) }],
  // 19 DEAD CALM: slow dolly in, world frozen
  19: [{ f: 990, cut: true, s: (f) => dolly([eyeG(f)[0] - 2.4, D0 + 1.7, eyeG(f)[2] - 4.4], eyeG(f), pushK(f, 990, 0.0018), { fov: 38 }) }],
  // 20 Giyu eyes open
  20: [{ f: 1044, cut: true, s: (f) => zoom([eyeG(f)[0] - 0.9, eyeG(f)[1] + 0.05, eyeG(f)[2] - 1.5], eyeG(f), 30, pushK(f, 1044, 0.0022)) }],
  // 21 the ring dissolves Levi's trail, slow orbit
  21: [
    { f: 1098, cut: true, s: (f) => dolly([eyeG(f)[0] - 3.6, D0 + 2.0, eyeG(f)[2] - 3.0], eyeG(f), pushK(f, 1098, 0.0018), { fov: 40 }) },
    { f: 1116, dur: 30, s: (f) => dolly([eyeG(f)[0] - 1.2, D0 + 2.1, eyeG(f)[2] - 4.2], eyeG(f), pushK(f, 1116, 0.0018), { fov: 40, roll: 0.03 }) },
  ],
  // 22 blade tip frozen at the throat, macro
  22: [{ f: 1149, cut: true, s: (f) => zoom([eyeG(f)[0] - 0.75, eyeG(f)[1] - 0.22, eyeG(f)[2] - 1.0], [eyeG(f)[0], eyeG(f)[1] - 0.2, eyeG(f)[2]], 26, pushK(f, 1149, 0.0012)) }],
  // 23 fast pull back, colour returns
  23: [{ f: 1200, cut: true, s: (f) => dolly([mid(f)[0], D0 + 3.4, mid(f)[2] - 6.0], mid(f), 1 / pushK(f, 1200, 0.005), { fov: 46 }) }],
  // 24 MARK crawls across the face
  24: [{ f: 1254, cut: true, s: (f) => zoom([eyeG(f)[0] - 0.85, eyeG(f)[1] + 0.08, eyeG(f)[2] - 1.35], eyeG(f), 28, pushK(f, 1254, 0.003, 0.007, 24)) }],
  // 25 afterimages, whip-pan follow
  25: [
    { f: 1308, cut: true, s: (f) => dolly([eyeG(f)[0] + 4.2, D0 + 1.8, eyeG(f)[2] - 3.4], eyeG(f), pushK(f, 1308, 0.002), { fov: 44 }) },
    { f: 1326, dur: 18, s: (f) => dolly([eyeG(f)[0] - 3.0, D0 + 1.8, eyeG(f)[2] - 3.8], eyeG(f), pushK(f, 1326, 0.002), { fov: 44, roll: -0.06 }) },
  ],
  // 26 hourglass halftone insert, 1% drift
  26: [{ f: 1362, cut: true, s: (f) => ({ pos: [0.0 + 0.004 * (f - 1362), D0 + 1.6, -2.4] as V3, look: [0, D0 + 1.6, 0] as V3, fov: 34 }) }],
  // 27 Levi totally still, slow glide
  27: [
    { f: 1422, cut: true, s: (f) => dolly([eyeL(f)[0] - 3.0, D0 + 1.7, eyeL(f)[2] - 3.6], eyeL(f), pushK(f, 1422, 0.0016), { fov: 38 }) },
    { f: 1440, dur: 30, s: (f) => dolly([eyeL(f)[0] - 0.8, D0 + 1.6, eyeL(f)[2] - 4.0], eyeL(f), pushK(f, 1440, 0.0016), { fov: 38, roll: 0.025 }) },
  ],
  // 28 aura ring, low angle crane up
  28: [{ f: 1476, cut: true, s: (f) => dolly([eyeL(f)[0] - 2.2, D0 + 0.35, eyeL(f)[2] - 3.2], [eyeL(f)[0], eyeL(f)[1] + 0.8, eyeL(f)[2]], pushK(f, 1476, 0.0028), { fov: 44, roll: -0.03 }) }],
  // 29 split screen: handled in Duel.tsx, camera sits centred and drifts
  29: [{ f: 1530, cut: true, s: (f) => dolly([mid(f)[0], D0 + 2.0, mid(f)[2] - 5.6], mid(f), pushK(f, 1530, 0.0014), { fov: 42 }) }],
  // 30 Giyu's single katana, macro
  30: [{ f: 1620, cut: true, s: (f) => zoom([eyeG(f)[0] - 0.9, eyeG(f)[1] - 0.35, eyeG(f)[2] - 1.2], [eyeG(f)[0], eyeG(f)[1] - 0.3, eyeG(f)[2]], 28, pushK(f, 1620, 0.002)) }],
  // 31 broken blade falls, follow then snap up
  31: [
    { f: 1674, cut: true, s: (f) => dolly([eyeL(f)[0] - 1.4, D0 + 0.6, eyeL(f)[2] - 1.8], [eyeL(f)[0], D0 + 0.2, eyeL(f)[2]], pushK(f, 1674, 0.002), { fov: 34 }) },
    { f: 1710, dur: 18, s: (f) => dolly([eyeL(f)[0] - 1.4, D0 + 1.9, eyeL(f)[2] - 2.2], eyeL(f), pushK(f, 1710, 0.002), { fov: 34, roll: 0.04 }) },
  ],
  // 32 Giyu swings at air, whip-pan past the miss
  32: [
    { f: 1728, cut: true, s: (f) => dolly([eyeG(f)[0] + 3.2, D0 + 1.8, eyeG(f)[2] - 3.0], eyeG(f), pushK(f, 1728, 0.002), { fov: 42 }) },
    { f: 1746, dur: 20, s: (f) => dolly([eyeG(f)[0] - 2.8, D0 + 1.9, eyeG(f)[2] - 3.4], eyeG(f), pushK(f, 1746, 0.002), { fov: 42, roll: -0.05 }) },
  ],
  // 33 behind Giyu, green arc, hard zoom to white
  33: [{ f: 1788, cut: true, s: (f) => zoom([eyeG(f)[0] + 1.0, eyeG(f)[1] + 0.3, eyeG(f)[2] + 2.4], eyeG(f), 40, pushK(f, 1788, 0.002, 0.012, 40)) }],
  // 34 Levi lands, back to camera
  34: [{ f: 1860, cut: true, s: (f) => dolly([eyeL(f)[0] + 0.3, D0 + 1.9, eyeL(f)[2] + 4.4], eyeL(f), pushK(f, 1860, 0.0018), { fov: 42 }) }],
  // 35 Giyu kneeling silhouette, slow glide right
  35: [
    { f: 1905, cut: true, s: (f) => dolly([eyeG(f)[0] - 2.6, D0 + 1.4, eyeG(f)[2] - 4.0], [eyeG(f)[0], D0 + 0.8, eyeG(f)[2]], pushK(f, 1905, 0.0016), { fov: 40 }) },
    { f: 1917, dur: 20, s: (f) => dolly([eyeG(f)[0] + 1.8, D0 + 1.4, eyeG(f)[2] - 4.2], [eyeG(f)[0], D0 + 0.8, eyeG(f)[2]], pushK(f, 1917, 0.0016), { fov: 40, roll: 0.03 }) },
  ],
  // 36 Levi eye macro, push in
  36: [{ f: 1938, cut: true, s: (f) => zoom([eyeL(f)[0] - 1.1, eyeL(f)[1] + 0.12, eyeL(f)[2] - 1.6], eyeL(f), 30, pushK(f, 1938, 0.004)) }],
  // 37 LOOP: identical framing to shot 1 frame 0
  37: [{ f: 1980, cut: true, s: (f) => dolly([0, D0 + 3.6, -16], mid(f), pushK(f, 1980, 0.0022), { fov: 46, roll: -0.02 }) }],
};

export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f);
  return { ...c, roll: c.roll + kickAt(f) };
};

// ---------------------------------------------------------------------------
// BRIDGE COMPAT. cast.ts (unmodified, from templates/bridge) imports these from
// "./story". None of it runs in the duel: stage() is never called, duelStage() is.
// Kept only so the real cast.ts type-checks inside this folder.
//
// ---------------------------------------------------------------------------
export type BridgeState = { bounce: number; [k: string]: number};
export const FILES = [-1.2, -0.4, 0.4, 1.2];
export const ROW_GAP = 1.1;
export const COUNT = 0; // zero soldiers: column() loops zero times
export const PARK: V3 = [0, D0, 0];
export const SNAP = 1e9; // never reached
export const DROP0 = 1e9, DROP1 = 1e9, DROP_H = 0;
export const front = (_t: number) => 0;
export const marchPhase = (_t: number) => 0;
export const stomp = (_t: number) => 0;
export const deckY = (_z: number, _b: BridgeState) => D0;
export const dropW = (_z: number) => 0;
export const dropU = (_t: number) => 0;
export const shapeZ = (_z: number) => 0;
