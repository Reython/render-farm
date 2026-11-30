// Light presets per time of day. The sun/moon is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = light straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// This episode adds two presets to the bridge pair: "night" (Mugen Train moonlight) and "sheet"
// (neutral studio light for the character-sheet gate shot).
type C3 = [number, number, number];
export type LightName = "day" | "golden" | "night" | "sheet";
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
export const LIGHTS: Record<LightName, LightPreset> = {
  day: {
    az: 75, el: 48,
    lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 6, el: 7,
    lit: [1.52, 0.85, 0.45], shade: [0.34, 0.22, 0.15], lift: [0.10, 0.07, 0.05], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.92, 0.84, 0.88],
    blob: [0.8, 0.7, 0.62], actorShadow: true,
    top: "#74566e", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 4.6, sky: "#eac49c", ground: "#96755c", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
  night: {
    // moonlight: cool blue key from a low near-axis moon (portrait frames are narrow: az 6 / el 14
    // keeps the disc inside the S1 frame's top), deep blue shade, cards tinted cold but readable.
    // Gate 4: raised across the board (lit/shade floor, card floor, hemi, sun) — gate3's S1 crushed
    // both figures into the set at phone size; the grade's night S-curve is lifted to match.
    az: 6, el: 14,
    lit: [0.85, 0.95, 1.3], shade: [0.2, 0.24, 0.42], lift: [0.04, 0.055, 0.12], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [0.86, 0.91, 1.07], charShade: 0.86, charGrad: 0.09, bodyGrad: 0.24, sideTint: [0.9, 0.93, 1.06],
    blob: [0.3, 0.33, 0.48], actorShadow: true,
    top: "#0d1730", hor: "#3d5c8c", skyCurve: [0.0, 0.5, 0.6], fog: "#2a3f68", fogNear: 20, fogFar: 260, sunDisc: "#e9f1ff",
    sunCol: "#cfe0ff", sunI: 2.3, sky: "#5d76a6", ground: "#23202f", hemiI: 0.55,
    bias: -0.0004, normalBias: 0.02,
  },
  sheet: {
    // flat neutral studio: the gate sheet must show the card colours honestly
    az: 55, el: 52,
    lit: [1.3, 1.3, 1.3], shade: [0.44, 0.44, 0.48], lift: [0.06, 0.06, 0.07], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 1.0, 1.0], charShade: 0.9, charGrad: 0.05, bodyGrad: 0.16, sideTint: [0.96, 0.96, 0.98],
    blob: [0.55, 0.55, 0.58], actorShadow: false,
    top: "#c9ced6", hor: "#dfe3e9", skyCurve: [0.0, 0.5, 0.6], fog: "#ccd1d9", fogNear: 80, fogFar: 500, sunDisc: "#000000",
    sunCol: "#ffffff", sunI: 2.4, sky: "#eef0f3", ground: "#8b9096", hemiI: 0.75,
    bias: -0.00025, normalBias: 0.015,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
const NOWATER = { near: "#223", mid: "#223", far: "#223", crest: "#223", trough: "#223", glint: "#223", shade: [0.5, 0.56, 0.72] as C3 };
export const LOOK: Record<LightName, WorldLook> = {
  day: {
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#1f9e8f", mid: "#14707e", far: "#175a78", crest: "#8fe3d0", trough: "#0c4453", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
  night: {
    // deep blue night: a lighter band at the horizon for the train silhouette to read against, near-black zenith
    sky: { c: ["#3d5c8c", "#2e4a75", "#1c2f52", "#121f3a", "#080f22"], e: [0, 3, 8, 16, 40] },
    water: NOWATER,
    cloud: { lit: "#5a6f9d", mid: "#3d4f78", shade: "#232f52" },
    bounce: [0.01, 0.015, 0.03],
    sat: 1.05,
  },
  sheet: {
    sky: { c: ["#dfe3e9", "#d3d8df", "#c6ccd5", "#b9bfc9", "#acb3bf"], e: [0, 3, 8, 16, 40] },
    water: NOWATER,
    cloud: { lit: "#e8eaee", mid: "#d5d9df", shade: "#c2c7cf" },
    bounce: [0, 0, 0],
    sat: 1.0,
  },
};
