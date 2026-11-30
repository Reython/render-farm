// Light presets and colour grades for this short. LIGHTS is typed Record<"day" | "golden", LightPreset> and
// GRADES is Record<"day" | "golden", GradeParams>, so we never add keys to them: we spread the golden preset
// into our own record and hand the grade params straight to GradeEffect.set().
import { LIGHTS, LOOK, LightPreset } from "../../lights";
import { GradeParams } from "../../grade";
import type { Light } from "./story";

/** sunset cliff over the open sea: the golden preset with the fog opened up for a 900 m horizon */
const GOLDEN_SEA: LightPreset = {
  ...LIGHTS.golden,
  fogNear: 60,
  fogFar: 620,
};

/** inside Unlimited Void: no sky, no sun, cyan key, violet rim */
const VOID: LightPreset = {
  ...LIGHTS.golden,
  az: 0,
  el: 20,
  lit: [0.42, 0.52, 0.78],
  shade: [0.06, 0.07, 0.14],
  lift: [0.02, 0.03, 0.08],
  lambert: 0.5,
  sideK: 0.7,
  term: 0.25,
  charTint: [0.72, 0.86, 1.0],
  charShade: 0.7,
  charGrad: 0.16,
  bodyGrad: 0.3,
  sideTint: [0.62, 0.66, 0.95],
  blob: [0.3, 0.32, 0.5],
  actorShadow: false,
  top: "#06040f",
  hor: "#0b0920",
  fog: "#06040f",
  fogNear: 8,
  fogFar: 95,
  sunCol: "#6fd4ff",
  sunI: 1.2,
  sky: "#1a1430",
  ground: "#05040c",
  hemiI: 0.35,
};

export const PRESETS: Record<Light, LightPreset> = { golden: GOLDEN_SEA, void: VOID };

/** sky gradient stops per preset: colour c at elevation e in degrees (same shape as LOOK.sky) */
export const SKY: Record<Light, { c: string[]; e: number[] }> = {
  golden: LOOK.golden.sky,
  void: { c: ["#0b0920", "#08061a", "#070514", "#06040f", "#05030c"], e: [0, 6, 14, 26, 50] },
};

/** sea colours per preset */
export const SEA: Record<Light, { near: string; far: string; band: string }> = {
  golden: { near: "#1e3a6e", far: "#d4a48e", band: "#ffd9a0" },
  void: { near: "#070512", far: "#0a0818", band: "#0d0a1c" },
};

// Grades. The golden one is the template's GRADE_GOLDEN2 numbers; the void one presses the darks, keeps the
// cyan from going grey and adds a heavier vignette so the domain reads as an enclosed space.
export const GRADE_SEA: GradeParams = {
  ky: [0, 0.09, 0.245, 0.54, 0.8, 0.93, 1],
  sat: [1.0, 1.12, 1.15],
  tintS: [0.02, 0.002],
  tintM: [0, 0],
  tintH: [-0.012, 0.006],
  vig: [0.2, 0.4],
};
export const GRADE_VOID: GradeParams = {
  ky: [0, 0.07, 0.2, 0.47, 0.74, 0.9, 1],
  sat: [0.85, 1.05, 1.25],
  tintS: [0.035, -0.004],
  tintM: [0.018, -0.002],
  tintH: [0.01, 0],
  vig: [0.34, 0.34],
};
export const GRADE_AMOUNT: Record<Light, number> = { golden: 1, void: 1 };
