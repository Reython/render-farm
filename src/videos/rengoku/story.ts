// GATE timeline for "What If Rengoku Became a Demon?" — Stage 1 only: two shots whose stills Rey approves
// before any full build. Shot 1 = the character sheet (three cards on a plain studio background).
// Shot 2 = the episode's S1 framing (wounded Rengoku kneeling with his sword, Akaza standing opposite,
// night train silhouette + moon behind). Later stages replace this table with the real episode beats.
import type { LightName } from "./lights";

export const FPS = 30;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

export type Light = LightName;
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: string };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 30, light: "sheet", crowd: "none" },   // character sheet
  { id: 2, a: 30, b: 105, light: "night", crowd: "none" }, // S1 test shot
];
export const TOTAL = 105;
export const FLASH_AT = TOTAL + 10000; // no flash in the gate build
export const XFADE: Record<number, number> = {};

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- camera (bridge helpers: hard framings + a creeping push-in, no static holds) ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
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
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

const CAMS: Record<number, Key[]> = {
  // sheet: straight-on, the three cards centred; gentle punch so the still is not a frozen hold in motion checks
  1: [{ f: 0, s: (f) => dolly([0, 1.02, 5.5], [0, 0.94, 0], pushK(f, 0, 0.0004, 0.008, 12), { fov: 40 }) }],
  // S1: two-shot across the tracks — Rengoku kneeling camera-left foreground, Akaza standing right,
  // the train massed behind them under the moon; slow push-in
  2: [{ f: 30, s: (f) => dolly([0.05, 1.5, 6.9], [-0.05, 0.92, -0.5], pushK(f, 30, 0.0005, 0.01, 12), { fov: 42 }) }],
};
export const camAt = (id: number, f: number): Cam => run(CAMS[id], f);
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};
