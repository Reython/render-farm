// Gojo vs Aizen: 67 s matchup short. Camera, poses, FX triggers, DOF and subtitle cues as data keyed by frame.
// Camera grammar copied from the bridge study: cuts on big reframes, smootherstep glides of 18-40 frames,
// every hold creeps 0.15-0.35 % per frame (about 0.6 % on punch words), rolls of 4-5 degrees,
// 7-frame sign-flipping kicks on impacts.
export const FPS = 30;
export const TOTAL = 2010; // 67.0 s

export type V3 = [number, number, number];
export type Light = "golden" | "void";
export type Side = "gojo" | "aizen";

// ---------------- set constants ----------------
export const GX = -3.2;   // Gojo's x on the cliff shelf
export const AX = 3.2;    // Aizen's x
export const SEA_Y = -42; // sea surface below the shelf
export const HORIZON = 900;
/** fixed WORLD direction toward the sun: low, over the sea, behind both fighters, so the backlight never swings */
export const SUN_WORLD: V3 = [0.10, 0.12, -0.99];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- shots ----------------
export type FxKind =
  | "titleAura" | "infRings" | "pebbleStop" | "reiatsu" | "eyeG" | "eyeA"
  | "afterimage" | "bladeHold" | "subdivide" | "repulse" | "ghostDissolve"
  | "charge" | "collide" | "beam" | "trench" | "coffin" | "coffinMiss"
  | "seal" | "domainOpen" | "domainHold" | "frozen" | "hogyokuOut" | "domainCollapse";

export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: Light;
  /** flat 2D beat: the DOM panel in Subs.tsx covers the canvas completely */
  panel?: boolean;
  fx: FxKind[];
  kick?: { f: number; amp: number };
};

export const SHOTS: ShotDef[] = [
  { id:  1, a:    0, b:   60, light: "golden", fx: ["titleAura"] },
  { id:  2, a:   60, b:  120, light: "golden", fx: ["titleAura"], kick: { f: 62, amp: 5 } },
  { id:  3, a:  120, b:  150, light: "golden", panel: true, fx: [] },
  { id:  4, a:  150, b:  210, light: "golden", fx: ["infRings"] },
  { id:  5, a:  210, b:  270, light: "golden", fx: ["infRings", "pebbleStop"] },
  { id:  6, a:  270, b:  330, light: "golden", fx: ["reiatsu"] },
  { id:  7, a:  330, b:  360, light: "golden", fx: ["eyeA"] },
  { id:  8, a:  360, b:  420, light: "golden", panel: true, fx: [], kick: { f: 362, amp: 7 } },
  { id:  9, a:  420, b:  480, light: "golden", fx: ["afterimage"] },
  { id: 10, a:  480, b:  540, light: "golden", fx: ["bladeHold"] },
  { id: 11, a:  540, b:  600, light: "golden", fx: ["bladeHold", "subdivide"] },
  { id: 12, a:  600, b:  660, light: "golden", fx: ["repulse", "infRings"], kick: { f: 606, amp: 4 } },
  { id: 13, a:  660, b:  720, light: "golden", fx: ["ghostDissolve"] },
  { id: 14, a:  720, b:  780, light: "golden", fx: [] },
  { id: 15, a:  780, b:  840, light: "golden", panel: true, fx: [], kick: { f: 782, amp: 7 } },
  { id: 16, a:  840, b:  900, light: "golden", fx: ["charge"] },
  { id: 17, a:  900, b:  960, light: "golden", fx: ["collide"], kick: { f: 918, amp: 6 } },
  { id: 18, a:  960, b: 1020, light: "golden", fx: ["beam"], kick: { f: 962, amp: 8 } },
  { id: 19, a: 1020, b: 1080, light: "golden", fx: ["coffin"], kick: { f: 1046, amp: 6 } },
  { id: 20, a: 1080, b: 1140, light: "golden", fx: ["coffinMiss"] },
  { id: 21, a: 1140, b: 1200, light: "golden", fx: ["trench"] },
  { id: 22, a: 1200, b: 1260, light: "golden", panel: true, fx: [], kick: { f: 1202, amp: 7 } },
  { id: 23, a: 1260, b: 1320, light: "golden", fx: ["eyeA"] },
  { id: 24, a: 1320, b: 1380, light: "golden", fx: ["seal"] },
  { id: 25, a: 1380, b: 1440, light: "void",   fx: ["domainOpen"], kick: { f: 1386, amp: 9 } },
  { id: 26, a: 1440, b: 1500, light: "void",   fx: ["domainHold"] },
  { id: 27, a: 1500, b: 1560, light: "void",   panel: true, fx: [] },
  { id: 28, a: 1560, b: 1620, light: "void",   panel: true, fx: [] },
  { id: 29, a: 1620, b: 1680, light: "void",   panel: true, fx: [] },
  { id: 30, a: 1680, b: 1740, light: "void",   panel: true, fx: [] },
  { id: 31, a: 1740, b: 1800, light: "void",   fx: ["domainHold", "frozen"] },
  { id: 32, a: 1800, b: 1860, light: "void",   fx: ["domainHold", "hogyokuOut"] },
  { id: 33, a: 1860, b: 1950, light: "golden", fx: ["domainCollapse"], kick: { f: 1862, amp: 6 } },
  { id: 34, a: 1950, b: TOTAL, light: "golden", fx: ["titleAura"] },
];

/** crossfade length in frames at a place or state change; everything else is a hard cut */
export const XFADE: Record<number, number> = { 25: 8, 33: 8 };
/** 3-frame white flash: Hollow Purple fires, and the domain opens */
export const FLASH_AT = [962, 1384];

export const shotAt = (f: number): ShotDef => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const shotById = (id: number): ShotDef => SHOTS[id - 1];

/** layers to draw at frame f: the base shot, plus the next shot fading in during a crossfade */
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) {
      return [
        { id: s.id - 1, alpha: 1 },
        { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) },
      ];
    }
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };

const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const blend = (a: Cam, b: Cam, k: number): Cam => ({
  pos: [
    a.pos[0] + (b.pos[0] - a.pos[0]) * k,
    a.pos[1] + (b.pos[1] - a.pos[1]) * k,
    a.pos[2] + (b.pos[2] - a.pos[2]) * k,
  ],
  look: [
    a.look[0] + (b.look[0] - a.look[0]) * k,
    a.look[1] + (b.look[1] - a.look[1]) * k,
    a.look[2] + (b.look[2] - a.look[2]) * k,
  ],
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
const run = (keys: Key[], f: number): Cam => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : blend(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};

/** push-in factor: the subject grows about `rate` per frame since f0; `punch` raises it for n frames, 8-frame edges */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 30) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) {
    for (let i = 0; i < Math.min(x, n); i++) {
      s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
    }
  }
  return Math.exp(-s);
};
/** dolly: the camera slides toward the look point by factor k */
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot => ({
  pos: [
    look[0] + (pos[0] - look[0]) * k,
    look[1] + (pos[1] - look[1]) * k,
    look[2] + (pos[2] - look[2]) * k,
  ],
  look,
  ...rest,
});
/** zoom: the camera stays put, tan(fov / 2) shrinks by k */
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot => ({
  pos,
  look,
  fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k),
  ...rest,
});
/** orbit the look point at radius r, angle a in radians (0 = plus z), height y */
const orb = (a: number, r: number, y: number, look: V3, fov = 40, roll = 0): Shot => ({
  pos: [Math.sin(a) * r, y, Math.cos(a) * r],
  look,
  fov,
  roll,
});

const MID: V3 = [0, 1.75, 0];
const G_HEAD: V3 = [GX, 1.95, 0];
const A_HEAD: V3 = [AX, 1.95, 0];
const FLAT: Shot = { pos: [0, 2.0, 8.0], look: MID, fov: 40 };

export const CAMS: Record<number, Key[]> = {
  // z 12.0 -> 15.5 (fix): at 12.0 the portrait half-width at the fighters' plane is ~2.78 m, so both
  // fighters (bodies spanning |x| 3.03-3.37) fell entirely outside the title/loop framing; 15.5 puts
  // the half-width at ~3.6 m and both fully in frame, as Doc 3's frame-15 QA expects.
  1: [{ f: 0, s: (f) => dolly([0, 2.35, 15.5], MID, pushK(f, 0, 0.002), { fov: 46 }) }],
  2: [{ f: 60, cut: true, s: (f) => dolly([0, 2.1, 9.4], MID, pushK(f, 60, 0.0018, 0.006, 26), { fov: 42, roll: -0.03 }) }],
  3: [{ f: 120, cut: true, s: () => FLAT }],
  4: [{ f: 150, cut: true, s: (f) => dolly([GX - 1.6, 2.1, 6.2], G_HEAD, pushK(f, 150, 0.0028), { fov: 38 }) }],
  5: [{ f: 210, cut: true, s: (f) => orb(-0.26 + 0.26 * glide((f - 210) / 55), 5.6, 2.2, G_HEAD, 36, 0.03) }],
  6: [{ f: 270, cut: true, s: (f) => {
        const u = glide((f - 270) / 50);
        return { pos: [AX + 1.9, 8.6 - 6.4 * u, 6.4 - 0.8 * u], look: A_HEAD, fov: 40 };
      } }],
  7: [{ f: 330, cut: true, s: (f) => dolly([AX + 0.30, 2.02, 1.55], A_HEAD, pushK(f, 330, 0.004), { fov: 26 }) }],
  8: [{ f: 360, cut: true, s: () => FLAT }],
  9: [{ f: 420, cut: true, s: (f) => {
        const u = glide((f - 420) / 34);
        return { pos: [-5.4 + 10.2 * u, 2.0, 7.4], look: [-3.0 + 7.0 * u, 1.9, 0], fov: 44, roll: -0.05 };
      } }],
  10: [{ f: 480, cut: true, s: (f) => dolly([0.2, 2.05, 4.3], [0, 1.95, 0], pushK(f, 480, 0.0022), { fov: 32 }) }],
  11: [{ f: 540, cut: true, s: (f) => dolly([-0.6, 2.02, 3.3], [GX + 0.55, 1.96, 0], pushK(f, 540, 0.0032), { fov: 28, roll: 0.035 }) }],
  12: [{ f: 600, cut: true, s: (f) => dolly([-0.4, 1.95, 4.6], [GX + 0.3, 1.90, 0], pushK(f, 600, 0.002), { fov: 34, roll: -0.04 }) }],
  13: [{ f: 660, cut: true, s: (f) => dolly([1.0, 1.85, 6.4], [AX - 1.2, 1.75, 0], pushK(f, 660, 0.0018), { fov: 40 }) }],
  14: [{ f: 720, cut: true, s: (f) => dolly([0, 2.6, 13.4], MID, 1 / pushK(f, 720, 0.0016), { fov: 46 }) }],
  15: [{ f: 780, cut: true, s: () => FLAT }],
  16: [{ f: 840, cut: true, s: (f) => dolly([GX - 0.9, 1.55, 3.4], [GX + 0.5, 1.45, 0], pushK(f, 840, 0.003), { fov: 30 }) }],
  17: [{ f: 900, cut: true, s: (f) => dolly([GX - 0.3, 1.60, 4.1], [GX + 0.8, 1.50, 0], pushK(f, 900, 0.0015, 0.006, 24), { fov: 34 }) }],
  18: [{ f: 960, cut: true, s: (f) => {
        const u = glide((f - 960) / 54);
        return { pos: [-1.0 + 5.0 * u, 1.9, 5.0], look: [1.0 + 5.4 * u, 1.7, -1.0], fov: 46, roll: 0.04 };
      } }],
  19: [{ f: 1020, cut: true, s: (f) => {
        const u = glide((f - 1020) / 40);
        return { pos: [AX - 2.4, 0.5 + 0.2 * u, 5.2], look: [AX, 1.1 + 1.3 * u, 0], fov: 42, roll: -0.045 };
      } }],
  20: [{ f: 1080, cut: true, s: (f) => orb(0.10 + 0.52 * glide((f - 1080) / 30), 9.0, 2.1, [AX + 3.0, 1.7, 0], 44) }],
  21: [{ f: 1140, cut: true, s: (f) => dolly([-2.0, 4.6, 14.5], [2.0, 1.9, -14.0], pushK(f, 1140, 0.0014), { fov: 50, roll: 0.02 }) }],
  22: [{ f: 1200, cut: true, s: () => FLAT }],
  23: [{ f: 1260, cut: true, s: (f) => {
        const t = (f - 1260) / 30;
        const dx = Math.sin(t * 2.1) * 0.016;
        const dy = Math.cos(t * 1.7) * 0.012;
        return { pos: [AX + 0.30 + dx, 2.02 + dy, 1.52], look: A_HEAD, fov: 26, roll: 0.02 + dx * 0.4 };
      } }],
  24: [{ f: 1320, cut: true, s: (f) => zoom([GX + 0.2, 1.6, 3.0], [GX + 0.1, 1.5, 0], 38, pushK(f, 1320, 0, 0.020, 14)) }],
  25: [{ f: 1380, cut: true, s: (f) => {
        const u = glide((f - 1380) / 46);
        const back = 3.4 + 9.0 * easeOut(Math.min(1, (f - 1380) / 16));
        return { pos: [GX * 0.4, 2.3 + 1.2 * u, back - 7.4 * u], look: [0, 1.8, 0], fov: 44 + 8 * u, roll: -0.05 * u };
      } }],
  26: [{ f: 1440, cut: true, s: (f) => orb(0.55 + 0.30 * glide((f - 1440) / 58), 7.2, 2.4, [0.8, 1.8, 0], 42, 0.03) }],
  27: [{ f: 1500, cut: true, s: () => FLAT }],
  28: [{ f: 1560, cut: true, s: () => FLAT }],
  29: [{ f: 1620, cut: true, s: () => FLAT }],
  30: [{ f: 1680, cut: true, s: () => FLAT }],
  // shot 31: the pose is frozen on purpose, so the camera creeps 0.2 % per frame to stay off the QA freeze flag
  31: [{ f: 1740, cut: true, s: (f) => dolly([1.4, 2.0, 4.0], [0.9, 1.85, 0], pushK(f, 1740, 0.002), { fov: 34, roll: -0.03 }) }],
  32: [{ f: 1800, cut: true, s: (f) => dolly([1.2, 1.9, 3.4], [0.9, 1.80, 0], pushK(f, 1800, 0.0016), { fov: 32 }) }],
  33: [{ f: 1860, cut: true, s: (f) => {
        const u = glide((f - 1860) / 76);
        return { pos: [0.6 - 0.6 * u, 2.2 + 2.0 * u, 5.6 + 6.0 * u], look: [0, 1.85 - 0.1 * u, 0], fov: 38 + 8 * u, roll: 0.03 - 0.03 * u };
      } }],
  // shot 34 is shot 1's push run backwards, so frame 2009 lands on shot 1's frame-0 framing
  34: [{ f: 1950, cut: true, s: (f) => dolly([0, 2.35, 15.5], MID, Math.exp(-0.002 * (59 - (f - 1950))), { fov: 46 }) }],
};

export const camAt = (f: number): Cam => run(CAMS[shotAt(f).id], f);

// ---------------- impacts and flash ----------------
/** 7-frame sign-flipping kick, in px at 1080 wide, decaying */
export const kickAt = (f: number): [number, number] => {
  const s = shotAt(f);
  if (!s.kick) return [0, 0];
  const d = f - s.kick.f;
  if (d < 0 || d > 7) return [0, 0];
  const g = s.kick.amp * (1 - d / 7) ** 1.6;
  const sgn = d % 2 === 0 ? 1 : -1;
  return [sgn * g, sgn * g * 0.55];
};
export const flashAt = (f: number): number => {
  for (const t of FLASH_AT) if (f >= t && f < t + 3) return 1 - (f - t) / 3;
  return 0;
};

// ---------------- depth of field ----------------
// focus = distance in metres along the view axis; cInf = blur-disc radius in px at 1080 x 1920 for things at
// infinity (LensBlurEffect skips the whole gather below 0.25, so this must be set or there is no DOF at all).
type Dof = { focus: number; cInf: number };
const DOF: Record<number, Dof> = {
  1: { focus: 12.0, cInf: 6 },   2: { focus: 9.4, cInf: 7 },   3: { focus: 8.0, cInf: 0 },
  4: { focus: 6.2, cInf: 11 },   5: { focus: 5.6, cInf: 11 },  6: { focus: 6.4, cInf: 10 },
  7: { focus: 1.55, cInf: 20 },  8: { focus: 8.0, cInf: 0 },   9: { focus: 7.4, cInf: 9 },
  10: { focus: 4.3, cInf: 14 },  11: { focus: 3.3, cInf: 16 }, 12: { focus: 4.6, cInf: 13 },
  13: { focus: 6.4, cInf: 12 },  14: { focus: 13.4, cInf: 5 }, 15: { focus: 8.0, cInf: 0 },
  16: { focus: 3.4, cInf: 17 },  17: { focus: 4.1, cInf: 15 }, 18: { focus: 5.0, cInf: 11 },
  19: { focus: 5.2, cInf: 12 },  20: { focus: 9.0, cInf: 8 },  21: { focus: 14.5, cInf: 5 },
  22: { focus: 8.0, cInf: 0 },   23: { focus: 1.52, cInf: 20 }, 24: { focus: 3.0, cInf: 16 },
  25: { focus: 7.0, cInf: 9 },   26: { focus: 7.2, cInf: 9 },  27: { focus: 8.0, cInf: 0 },
  28: { focus: 8.0, cInf: 0 },   29: { focus: 8.0, cInf: 0 },  30: { focus: 8.0, cInf: 0 },
  31: { focus: 4.0, cInf: 15 },  32: { focus: 3.4, cInf: 16 }, 33: { focus: 6.0, cInf: 10 },
  34: { focus: 12.0, cInf: 6 },
};
export const dofAt = (f: number): Dof => {
  const base = DOF[shotAt(f).id] ?? { focus: 8, cInf: 8 };
  // shot 13 racks from the false Aizen to the real one; shot 32 racks from the chest to the eyes
  if (f >= 672 && f < 700) return { focus: 4.0 + (6.4 - 4.0) * smooth((f - 676) / 14), cInf: base.cInf };
  if (f >= 1812 && f < 1840) return { focus: 3.9 + (3.4 - 3.9) * smooth((f - 1816) / 12), cInf: base.cInf };
  return base;
};

// ---------------- poses ----------------
export type GojoPose = "neutral" | "charge" | "seal" | "victor";
export type AizenPose = "neutral" | "blur" | "folded" | "kneel" | "frozen";

const POSE_G: { f: number; p: GojoPose }[] = [
  { f: 0, p: "neutral" }, { f: 840, p: "charge" }, { f: 1020, p: "neutral" },
  { f: 1320, p: "seal" }, { f: 1860, p: "victor" }, { f: 1950, p: "neutral" },
];
const POSE_A: { f: number; p: AizenPose }[] = [
  { f: 0, p: "neutral" }, { f: 420, p: "blur" }, { f: 480, p: "neutral" },
  { f: 660, p: "blur" }, { f: 690, p: "folded" }, { f: 720, p: "neutral" },
  { f: 1080, p: "folded" }, { f: 1320, p: "neutral" }, { f: 1740, p: "frozen" },
  { f: 1860, p: "kneel" }, { f: 1950, p: "neutral" },
];
const poseAt = <T,>(list: { f: number; p: T }[], f: number): T => {
  let p = list[0].p;
  for (const k of list) { if (f < k.f) break; p = k.p; }
  return p;
};
export const gojoPose = (f: number) => poseAt(POSE_G, f);
export const aizenPose = (f: number) => poseAt(POSE_A, f);

/** who is on screen: saves draws and keeps the macro shots clean */
export const visible = (f: number): Record<Side, boolean> => {
  const s = shotAt(f);
  if (s.panel) return { gojo: false, aizen: false };
  const id = s.id;
  if (id === 4 || id === 5 || id === 11 || id === 16 || id === 17 || id === 24) return { gojo: true, aizen: false };
  if (id === 6 || id === 7 || id === 19 || id === 20 || id === 23 || id === 31 || id === 32) return { gojo: false, aizen: true };
  return { gojo: true, aizen: true };
};
/** the eye close-up card replaces the body card on these shots */
export const eyeAt = (f: number): Side | null => {
  const id = shotAt(f).id;
  if (id === 7 || id === 23) return "aizen";
  return null;
};

// ---------------- subtitles ----------------
export type Sub = { a: number; b: number; t: string; hl?: number[]; c?: "y" | "c" };
export const SUBS: Sub[] = [
  { a:    4, b:   58, t: "GOJO vs AIZEN", hl: [0], c: "y" },
  { a:   62, b:  118, t: "No rounds. JUST THE FIGHT", hl: [2, 3, 4], c: "y" },
  { a:  122, b:  148, t: "SPOILERS: JJK Shibuya / Bleach Deicide", hl: [0], c: "y" },
  { a:  152, b:  208, t: "INFINITE space", hl: [0], c: "y" },
  { a:  212, b:  268, t: "between him and EVERYTHING", hl: [3], c: "y" },
  { a:  272, b:  328, t: "FIVE SENSES", hl: [0, 1], c: "c" },
  { a:  332, b:  358, t: "anyone who SEES the release", hl: [2], c: "c" },
  { a:  362, b:  418, t: "CLASH ONE: SPEED", hl: [0, 1], c: "y" },
  { a:  422, b:  478, t: "flash-step" },
  { a:  482, b:  538, t: "blade at the THROAT", hl: [3], c: "c" },
  { a:  542, b:  598, t: "Infinity HALVES the gap", hl: [1], c: "y" },
  { a:  602, b:  658, t: "steel NEVER lands", hl: [1], c: "y" },
  { a:  662, b:  718, t: "he hits an AFTERIMAGE", hl: [3], c: "c" },
  { a:  722, b:  778, t: "TWO WALLS. Zero damage", hl: [0, 1], c: "y" },
  { a:  782, b:  838, t: "CLASH TWO: RANGE", hl: [0, 1], c: "y" },
  { a:  842, b:  898, t: "not a blast" },
  { a:  902, b:  958, t: "IMAGINARY MASS", hl: [0, 1], c: "y" },
  { a:  962, b: 1018, t: "erases what it TOUCHES", hl: [3], c: "y" },
  { a: 1022, b: 1078, t: "KUROHITSUGI. Hado 90", hl: [0], c: "c" },
  { a: 1082, b: 1138, t: "he doesn't BLOCK", hl: [2], c: "c" },
  { a: 1142, b: 1198, t: "fired at EMPTY AIR", hl: [2, 3], c: "y" },
  { a: 1202, b: 1258, t: "CLASH THREE: THE MIND", hl: [0, 1], c: "y" },
  { a: 1262, b: 1318, t: "hypnosis needs you to PERCEIVE", hl: [4], c: "c" },
  { a: 1322, b: 1378, t: "a DOMAIN doesn't", hl: [1], c: "y" },
  { a: 1382, b: 1438, t: "UNLIMITED VOID", hl: [0, 1], c: "y" },
  { a: 1442, b: 1498, t: "infinite INFORMATION", hl: [1], c: "y" },
  { a: 1502, b: 1558, t: "it never has to FIND you", hl: [4], c: "y" },
  { a: 1562, b: 1618, t: "it only has to CONTAIN you", hl: [4], c: "y" },
  { a: 1622, b: 1678, t: "SHIBUYA: 0.2 seconds", hl: [0], c: "y" },
  { a: 1682, b: 1738, t: "a THOUSAND hospitalised", hl: [1], c: "y" },
  { a: 1742, b: 1798, t: "Aizen gets a FULL SECOND", hl: [3, 4], c: "c" },
  { a: 1802, b: 1858, t: "heals wounds, NOT BRAINS", hl: [2, 3], c: "y" },
  { a: 1862, b: 1948, t: "GOJO WINS", hl: [0, 1], c: "y" },
  { a: 1952, b: 2008, t: "Jujutsu over Soul Society. FIGHT ME", hl: [4, 5], c: "c" },
];
export const subAt = (f: number): Sub | undefined => SUBS.find((s) => f >= s.a && f < s.b);

/** honesty inserts: small, top-left, never inside the subtitle band */
export const INSERTS: { a: number; b: number; t: string }[] = [
  { a: 726, b: 778, t: "Six Eyes vs illusion: untested in canon" },
  { a: 1806, b: 1858, t: "inference - no feat shows otherwise" },
];
export const insertAt = (f: number) => INSERTS.find((s) => f >= s.a && f < s.b);
