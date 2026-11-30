// Rengoku demon episode — shot table + caption chunks.
// Timing locked to the recorded narration sections (audio.m4a, 36.50 s, 30 fps).
// Boundaries are the narration-section offsets rounded to frames:
// S1 0.00 · S2 2.82 · S3 7.13 · S4 11.52 · S5 16.64 · S6 20.80 · S7 25.56 ·
// S8 30.29 · S9 34.57 · end 36.50.

export const FPS = 30;
export const TOTAL_FRAMES = 1095; // 36.50 s

export type CamKind =
  | "pushFast" // S1 fast push-in
  | "zoomSlow" // S2 slow zoom
  | "handheld" // S3 near-static + handheld shake
  | "zoomWound" // S4 quick zoom toward wound/hands
  | "pushRise" // S5 slow push + upward drift
  | "dolly" // S6 slow lateral dolly
  | "staticDawn" // S7 static + light creep
  | "pushPulse" // S8 slow push + heartbeat pulses
  | "zoomOut"; // S9 quick zoom-out

export interface Shot {
  id: string;
  plate: string;
  from: number; // first frame (inclusive)
  dur: number; // frames
  cam: CamKind;
  glow?: boolean; // pulsing warm glow overlay (S5, S9)
  steam?: boolean; // steam shimmer (S4)
  chunks: string[]; // caption chunks, shown evenly across the shot
}

const B = [0, 85, 214, 346, 499, 624, 767, 909, 1037, 1095];
const span = (i: number) => ({ from: B[i], dur: B[i + 1] - B[i] });

export const SHOTS: Shot[] = [
  {
    id: "S1", plate: "plates/s1.png", ...span(0), cam: "pushFast",
    chunks: ["What if Rengoku", "said YES", "to Akaza?"],
  },
  {
    id: "S2", plate: "plates/s2.png", ...span(1), cam: "zoomSlow",
    chunks: ["In canon, dying", "at dawn, he", "REFUSED and", "died smiling."],
  },
  {
    id: "S3", plate: "plates/s3.png", ...span(2), cam: "handheld",
    chunks: ["The offer was", "real: eternal strength,", "no death."],
  },
  {
    id: "S4", plate: "plates/s4.png", ...span(3), cam: "zoomWound", steam: true,
    chunks: ["This time, he", "takes the BLOOD.", "His wounds close", "before the sunrise."],
  },
  {
    id: "S5", plate: "plates/s5.png", ...span(4), cam: "pushRise", glow: true,
    chunks: ["Flame Breathing that", "never tires. Muzan", "gains a Hashira."],
  },
  {
    id: "S6", plate: "plates/s6.png", ...span(5), cam: "dolly",
    chunks: ["Now the Corps", "hunts its own", "heart: a demon", "who knows all", "their techniques."],
  },
  {
    id: "S7", plate: "plates/s7.png", ...span(6), cam: "staticDawn",
    chunks: ["And every dawn,", "the man who", "loved the sun", "must HIDE from it."],
  },
  {
    id: "S8", plate: "plates/s8.png", ...span(7), cam: "pushPulse",
    chunks: ["He gets ETERNITY.", "He loses the", "death that made", "life beautiful."],
  },
  {
    id: "S9", plate: "plates/s9.png", ...span(8), cam: "zoomOut", glow: true,
    chunks: ["So who stops", "him now?"],
  },
];

// Narration word forms of the package key words (YES / REFUSED / BLOOD /
// ETERNITY / HIDES / LOST) — rendered flame orange.
export const KEY_WORDS = new Set([
  "yes", "refused", "blood", "eternity", "hide", "hides", "loses", "lost", "eternal",
]);

export const wordIsKey = (w: string) =>
  KEY_WORDS.has(w.toLowerCase().replace(/[^a-z]/g, ""));
