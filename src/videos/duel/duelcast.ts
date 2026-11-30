// Levi vs Giyu: every drawn thing in the shot, as Pool placements.
// Written against templates/bridge/cast.ts: Place/FxPlace/CamInfo/Stage field-for-field,
// BODY's 600 x 1000 design space (SU, soles at y = 975), tier() canvas sizes, light2D()'s
// 45-degree sun snap, and the "|blob|" key that routes a card to the multiply material.
// Characters: fighters.ts. Attacks: fx.ts. Anchors, cables and foreground props are drawn
// here, because they are placement furniture rather than reusable effects.
import * as THREE from "three";
import { Pen, fxContact, fxShadow } from "./toon";
import type { Place, FxPlace, CamInfo, Stage } from "./cast";
import { SU } from "./cast";
import {
  FPS, D0, SHOTS, clamp01, leviAt, giyuAt, faceLevi, faceGiyu,
  markAt, calmAt, fxAt, FOREGROUND, camAt, EYE_L, EYE_G,
} from "./story";
import type { V3, FxEvent, Fg } from "./story";
import { drawLevi, drawGiyu, JADE, SAPPHIRE } from "./fighters";
import type { FighterOpts } from "./fighters";
import {
  fxTrail, fxSpeedlines, fxWaterWheel, fxCalmRing, fxAuraRing, fxSlash, fxShatter, fxHalftone,
} from "./fx";
import { ctxOf, flipped } from "./pen";

// ---------------- design-space constants, measured off fighters.ts ----------------
const SOLES = 975;
const TOP_L = 303;   // Levi: head ellipse centre 404, radius 101
const TOP_G = 283;   // Giyu: head ellipse centre 382, radius 99
const EYE_Y_L = 414; // Levi pupil row
const EYE_Y_G = 392; // Giyu pupil row
const metres = (units: number) => units * SU;
const scaleFor = (h: number, top: number) => h / metres(SOLES - top);
/** canon heights: Levi 160 cm, Giyu 176 cm (he is the TALL one) */
export const LEVI_S = scaleFor(1.60, TOP_L); // ~1.1023
export const GIYU_S = scaleFor(1.76, TOP_G); // ~1.1775
/** eye heights live in story.ts (EYE_L ~1.336, EYE_G ~1.483) — defined there to
 *  keep story.ts free of any duelcast import (circular-import TDZ on FPS). */

// ---------------- small helpers (same shapes as cast.ts's private ones) ----------------
const TMP = new THREE.Vector3();
const SUN = new THREE.Vector3();
const q = (v: number, n = 120) => Math.round(v * n) / n;
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** cast.ts tier(), verbatim: canvas sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- sun ----------------
/** cast.ts initialises its own SUN with this; used only when Duel.tsx passes no cam.sun */
const GOLDEN_SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const sunOf = (cam: CamInfo) => (cam.sun ? SUN.copy(cam.sun).normalize() : SUN.copy(GOLDEN_SUN));
/** cast.ts light2D(), verbatim: the canvas angle the sun comes FROM, in 45-degree steps */
const light2D = (sun: THREE.Vector3, cam: CamInfo, mirror: boolean) => {
  const sx = sun.dot(cam.right) * (mirror ? -1 : 1), sy = -sun.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

// ---------------- camera basis (from story.ts, the one place that knows the look point) ----------------
type Basis = { pos: THREE.Vector3; fwd: THREE.Vector3; right: THREE.Vector3; up: THREE.Vector3; fov: number };
const basisAt = (id: number, f: number, cam: CamInfo): Basis => {
  const c = camAt(id, f);
  const pos = new THREE.Vector3(c.pos[0], c.pos[1], c.pos[2]);
  const fwd = new THREE.Vector3(c.look[0], c.look[1], c.look[2]).sub(pos).normalize();
  const right = cam.right.clone().normalize();
  const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
  return { pos, fwd, right, up, fov: c.fov };
};
/** a card that exactly fills the 1080 x 1920 frame at `dist` metres in front of the lens */
const fullFrame = (b: Basis, dist: number, pad = 1.08) => {
  const h = 2 * dist * Math.tan((b.fov * Math.PI) / 360) * pad;
  const c = b.pos.clone().addScaledVector(b.fwd, dist);
  return { x: c.x, y: c.y, z: c.z, w: h * (1080 / 1920), h };
};
/** screen-space horizontal travel: >0 means moving to frame-right */
const screenDx = (cam: CamInfo, a: V3, b: V3) => (b[0] - a[0]) * cam.right.x + (b[2] - a[2]) * cam.right.z;

// ---------------- contact shadows (cast.ts recipe, golden only) ----------------
const CONTACT_G: [number, number, number] = [0.24, 0.2, 0.33];
const CONTACT_D: [number, number, number] = [0.2, 0.21, 0.33];
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) =>
  "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
/** tight multiply pool under the feet, plus (day only) a soft tail away from the sun */
const blob = (out: Stage, sun: THREE.Vector3, day: boolean, x: number, y: number, z: number, sc = 1, k = 1) => {
  if (k <= 0.02) return;
  const hl = Math.hypot(sun.x, sun.z) || 1, ox = -sun.x / hl, oz = -sun.z / hl, rot = Math.atan2(-ox, -oz);
  if (day) {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, sun.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc),
      x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(day ? CONTACT_D : CONTACT_G, k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc),
    x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- blinks (cast.ts LID / lidAt, with duel beats) ----------------
const LID = [0.5, 1, 1, 0.5];
const LEAD = 2 / FPS;
/** forced blinks on expression beats, in story seconds */
const SWAP_L: number[] = [2.0, 17.6, 29.7, 49.3, 64.8];
const SWAP_G: number[] = [6.4, 23.7, 33.5, 42.4, 57.8];
const lidAt = (t: number, seed: number, swaps: number[]) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(seed, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(seed * 31 + n, 13));
  }
  return 0;
};

// ---------------- who is on screen, and in what pose ----------------
type Pose = FighterOpts["pose"];
/** [levi, giyu] per shot. Insert shots (5, 6, 13, 18, 26) are comic panels: no fighters. */
const IN: Record<number, [boolean, boolean]> = {
  1: [true, true],   2: [true, false],  3: [true, false],  4: [false, true],  5: [false, false],
  6: [false, false], 7: [true, true],   8: [true, true],   9: [true, true],  10: [true, true],
  11: [true, true], 12: [false, true], 13: [false, false], 14: [true, false], 15: [true, true],
  16: [true, true], 17: [true, true],  18: [false, false], 19: [true, true], 20: [false, true],
  21: [true, true], 22: [true, true],  23: [true, true],  24: [false, true], 25: [true, true],
  26: [false, false], 27: [true, false], 28: [true, false], 29: [true, true], 30: [false, true],
  31: [true, false], 32: [true, true], 33: [true, true],  34: [true, true],  35: [false, true],
  36: [true, false], 37: [true, true],
};
const POSE_L: Record<number, Pose> = {
  8: "arc", 9: "arc", 10: "arc", 14: "arc", 16: "spin", 17: "spin",
  19: "arc", 20: "arc", 21: "arc", 22: "arc",
  27: "still", 28: "still", 29: "still", 32: "arc", 33: "spin",
};
const POSE_G: Record<number, Pose> = {
  11: "swing", 12: "swing", 19: "calm", 20: "calm", 21: "calm", 22: "calm",
  24: "calm", 25: "swing", 32: "swing", 34: "kneel", 35: "kneel",
};
/** Levi's blade is in pieces between the shatter and the reload (shot 31) */
const bladeUp = (f: number) => !(f >= 1674 && f < 1710);

// ---------------- one fighter placement ----------------
const fighterPlace = (
  who: "levi" | "giyu", cam: CamInfo, sun: THREE.Vector3,
  p: V3, face: number, o: Omit<FighterOpts, "light">, scale: number,
): Place => {
  const [x, y, z] = p;
  const d = cam.pos.distanceTo(TMP.set(x, y + (who === "levi" ? EYE_L : EYE_G) * 0.7, z)) / scale;
  const [cw, ch, k] = tier(d);
  const mirror = face * cam.right.x < 0;
  const light = light2D(sun, cam, mirror);
  const opts: FighterOpts = { ...o, light };
  const key = who === "levi"
    ? `L|${opts.pose}|${q(light)}|${q(opts.lid ?? 0, 4)}|${opts.blade === false ? 0 : 1}`
    : `G|${opts.pose}|${q(light)}|${q(opts.lid ?? 0, 4)}|${q(opts.mark ?? 0, 16)}|${opts.afterimage ? 1 : 0}`;
  return {
    key, x, y, z, scale, mirror, geo: "body",
    draw: (pen: Pen) => (who === "levi" ? drawLevi(pen, opts) : drawGiyu(pen, opts)),
    size: [cw, ch, k],
  };
};

// ---------------- furniture drawn here: anchors, cables, foreground props ----------------
const drawAnchor = (p: Pen) => {
  const g = ctxOf(p);
  g.lineJoin = "round"; g.lineCap = "round";
  g.fillStyle = "#C9CED6"; g.strokeStyle = "#241726"; g.lineWidth = 16;
  g.beginPath(); g.moveTo(128, 40); g.lineTo(168, 150); g.lineTo(128, 128); g.lineTo(88, 150);
  g.closePath(); g.fill(); g.stroke();
  g.globalAlpha = 0.7; g.strokeStyle = "#FFF6DC"; g.lineWidth = 10;
  g.beginPath(); g.moveTo(108, 70); g.lineTo(150, 120); g.stroke();
  g.globalAlpha = 1;
};
/** one link of the ODM cable; the stage lays ~16 of them between Levi and the anchor */
const drawCableDot = (p: Pen) => {
  const g = ctxOf(p);
  g.fillStyle = "#E7ECF2"; g.strokeStyle = "#241726"; g.lineWidth = 10;
  g.beginPath(); g.arc(32, 32, 17, 0, 7); g.fill(); g.stroke();
};
const drawRail = (p: Pen) => {
  const g = ctxOf(p);
  g.fillStyle = "#2A2430";
  g.fillRect(0, 300, 1024, 120);
  g.fillRect(60, 300, 90, 724); g.fillRect(500, 300, 90, 724); g.fillRect(900, 300, 90, 724);
  g.fillStyle = "#3A3240"; g.fillRect(0, 300, 1024, 22);
};
const drawArch = (p: Pen) => {
  const g = ctxOf(p);
  g.fillStyle = "#241F2B";
  g.beginPath(); g.moveTo(0, 0); g.lineTo(1024, 0); g.lineTo(1024, 190);
  g.quadraticCurveTo(512, 620, 0, 190); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(0, 0); g.lineTo(300, 0); g.lineTo(230, 1024); g.lineTo(0, 1024); g.closePath(); g.fill();
};
const drawMist = (p: Pen) => {
  const g = ctxOf(p);
  for (let i = 0; i < 9; i++) {
    const y = 300 + i * 70, a = 0.1 + 0.07 * ((i * 37) % 5) / 5;
    g.globalAlpha = a; g.fillStyle = "#FFE2C2";
    g.beginPath(); g.ellipse(300 + ((i * 211) % 520), y, 420 - i * 18, 90, 0, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
};
const drawBladeFg = (p: Pen) => {
  const g = ctxOf(p);
  g.fillStyle = "#C9D4DE"; g.strokeStyle = "#241726"; g.lineWidth = 14;
  g.beginPath(); g.moveTo(120, 1024); g.lineTo(300, 1024); g.lineTo(360, 80); g.lineTo(240, 0); g.lineTo(140, 90);
  g.closePath(); g.fill(); g.stroke();
};
const FG_DRAW: Record<Exclude<Fg, "none">, { draw: (p: Pen) => void; cw: number; ch: number; soft: boolean; d: number; side: number; up: number; w: number }> = {
  rail:     { draw: drawRail,     cw: 1024, ch: 1024, soft: false, d: 0.95, side: 0.0,  up: -0.42, w: 2.4 },
  arch:     { draw: drawArch,     cw: 1024, ch: 1024, soft: false, d: 0.85, side: -0.3, up: 0.3,  w: 2.2 },
  mistcard: { draw: drawMist,     cw: 1024, ch: 1024, soft: true,  d: 1.25, side: 0.1,  up: -0.3, w: 3.0 },
  blade:    { draw: drawBladeFg,  cw: 1024, ch: 1024, soft: false, d: 0.7,  side: 0.34, up: 0.0,  w: 1.4 },
};

// ---------------- anchor targets (the two gorge pillars) ----------------
const PILLAR_L: V3 = [-11.5, D0 + 8.2, 1.6];
const PILLAR_R: V3 = [11.5, D0 + 8.2, 1.6];
const anchorAt = (tau: number): V3 => (tau < 16.0 ? PILLAR_L : PILLAR_R);

// ---------------- the stage ----------------
/** everything drawn in shot `id` at story time `t` (seconds). Call instead of cast.ts's stage(). */
export const duelStage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  if (!s) return out;
  const f = Math.round(t * FPS);
  const tau = s.tau(t);
  const sun = sunOf(cam);
  const day = s.light === "day";
  const b = basisAt(id, f, cam);

  // Dead Calm freezes the world: poses, particles and effect phases all stop at 33.4 s
  const calm = calmAt(tau);
  const tf = tau - calm * (tau - 33.4);
  const ff = Math.round(tf * FPS);

  // ---------------- fighters ----------------
  const [hasL, hasG] = IN[id] ?? [true, true];
  const pL = leviAt(tf), pG = giyuAt(tf);
  const mark = markAt(tau);
  const events = fxAt(f);

  if (hasL) {
    const pose = POSE_L[id] ?? "guard";
    const lid = calm > 0.5 ? 0 : lidAt(t, 1, SWAP_L);
    out.places.push(fighterPlace("levi", cam, sun, pL, faceLevi(tf), { pose, lid, blade: bladeUp(f) }, LEVI_S));
    // on cable he is airborne: the contact pool widens and fades instead of following him up
    const air = pL[1] - D0;
    if (air < 0.12) blob(out, sun, day, pL[0], D0, pL[2], LEVI_S, 1);
    else if (air < 1.9) blob(out, sun, day, pL[0], D0, pL[2], LEVI_S * (1 + air * 0.45), 1 - air / 1.9);
  }
  if (hasG) {
    const pose = POSE_G[id] ?? "guard";
    // shot 20 is the eye-open beat: lids drive open over 14 frames instead of blinking
    const lid = id === 20 ? Math.max(0, 1 - (t - 34.8) * 2.4) : calm > 0.5 ? 0 : lidAt(t, 2, SWAP_G);
    const afterimage = events.some((e) => e.kind === "afterimage") ? 1 : 0;
    out.places.push(fighterPlace("giyu", cam, sun, pG, faceGiyu, { pose, lid, mark, afterimage }, GIYU_S));
    const airG = pG[1] - D0;
    blob(out, sun, day, pG[0], D0, pG[2], GIYU_S, airG < 0.12 ? 1 : Math.max(0, 1 - airG / 2.4));
  }

  // ---------------- attacks, inserts, furniture ----------------
  const u01 = (e: FxEvent) => clamp01((f - e.a) / Math.max(1, e.b - e.a));
  const card = (key: string, cw: number, ch: number, draw: (p: Pen) => void, at: V3, w: number, h: number, soft = false, rot = 0) => {
    out.fx.push({ key, cw, ch, draw, x: at[0], y: at[1], z: at[2], w, h, soft, rot });
  };
  const flat = (key: string, cw: number, ch: number, draw: (p: Pen) => void, at: V3, w: number, h: number, rot = 0) => {
    out.fx.push({ key, cw, ch, draw, x: at[0], y: at[1], z: at[2], w, h, flat: true, rot });
  };
  /** screen-travel direction of a fighter over the last 4 frames: +1 = moving frame-right */
  const dirOf = (who: (tt: number) => V3) => (screenDx(cam, who(tf - 4 / FPS), who(tf)) >= 0 ? 1 : -1);

  for (const e of events) {
    const u = u01(e);
    const who = e.who === "giyu" ? pG : pL;
    const colour = e.who === "giyu" ? SAPPHIRE : JADE;

    switch (e.kind) {
      case "anchor": {
        // the hook buried in the pillar, plus the launcher flash at Levi's hip
        const a = anchorAt(tf);
        card(`anchor`, 256, 256, drawAnchor, a, 0.42, 0.42, false, 0.5 - u * 0.2);
        if (u < 0.3) {
          const hip: V3 = [pL[0] + cam.right.x * 0.22, pL[1] + 0.95, pL[2] + cam.right.z * 0.22];
          card(`anchor`, 256, 256, drawAnchor, hip, 0.26, 0.26, false, -0.9);
        }
        break;
      }
      case "cable": {
        // 16 dots along the line Levi -> anchor; one shared 64 x 64 canvas for all of them
        const a = anchorAt(tf);
        const sh: V3 = [pL[0], pL[1] + 1.05 * LEVI_S, pL[2]];
        for (let i = 1; i < 17; i++) {
          const k = i / 17;
          const sag = Math.sin(k * Math.PI) * 0.18;
          card(`cable`, 64, 64, drawCableDot,
            [sh[0] + (a[0] - sh[0]) * k, sh[1] + (a[1] - sh[1]) * k - sag, sh[2] + (a[2] - sh[2]) * k],
            0.075, 0.075);
        }
        break;
      }
      case "trail": {
        const flip = dirOf(e.who === "giyu" ? giyuAt : leviAt) < 0;
        const uq = q(u, 30);
        card(`trail|${uq}|${colour}|${flip ? 1 : 0}`, 1024, 1024,
          (p) => flipped(p, 1024, flip, () => fxTrail(p, uq, colour)),
          [who[0], who[1] + 1.0, who[2]], 5.2, 5.2, true);
        break;
      }
      case "speedlines": {
        const uq = q(u, 20);
        const ffr = fullFrame(b, 1.15);
        card(`speedlines|${uq}`, 1024, 1024, (p) => fxSpeedlines(p, uq), [ffr.x, ffr.y, ffr.z], ffr.w, ffr.h, true);
        break;
      }
      case "waterwheel": {
        const uq = q(u, 36);
        card(`wheel|${uq}`, 1024, 1024, (p) => fxWaterWheel(p, uq),
          [pG[0], D0 + 1.45, pG[2]], 4.4, 4.4, true);
        break;
      }
      case "calmring": {
        // the ring holds still: its phase is frozen with the world, so it never shimmers during Dead Calm
        const uq = q(calm, 8);
        card(`calm|${uq}`, 1024, 1024, (p) => fxCalmRing(p, uq),
          [pG[0], D0 + 1.4, pG[2]], 5.6, 5.6, true);
        break;
      }
      case "aurahaloo": {
        const uq = q(u, 30);
        flat(`aura|${uq}`, 1024, 1024, (p) => fxAuraRing(p, uq), [pL[0], D0 + 0.03, pL[2]], 6.4, 6.4);
        break;
      }
      case "slash": {
        // arg = how many slashes this event fires; each one is a fresh 12-frame arc
        const n = Math.max(1, e.arg ?? 1);
        const span = (e.b - e.a) / n;
        const k = Math.min(n - 1, Math.floor((f - e.a) / span));
        const us = q(clamp01((f - e.a - k * span) / span), 24);
        const mid: V3 = [(pL[0] + pG[0]) / 2, (pL[1] + pG[1]) / 2 + 1.15, (pL[2] + pG[2]) / 2];
        card(`slash|${us}|${colour}`, 1024, 1024, (p) => fxSlash(p, us, colour), mid, 4.6, 4.6, true,
          (k % 2 ? 0.5 : -0.5) + k * 0.22);
        break;
      }
      case "shatter": {
        const uq = q(u, 30);
        const hand: V3 = [pL[0] + cam.right.x * 0.4, pL[1] + 1.15, pL[2] + cam.right.z * 0.4];
        card(`shatter|${uq}`, 1024, 1024, (p) => fxShatter(p, uq), hand, 2.1, 2.1);
        break;
      }
      case "halftone": {
        // a comic panel that fills the lens: hard cut-out, nothing else in the shot
        const kind = e.arg ?? 0, uq = q(u, 24);
        const ffr = fullFrame(b, 0.9, 1.02);
        card(`halftone|${kind}|${uq}`, 1024, 1024, (p) => fxHalftone(p, kind, uq), [ffr.x, ffr.y, ffr.z], ffr.w, ffr.h);
        break;
      }
      case "mark":
      case "afterimage":
        break; // both are character flags, already applied in fighterPlace above
      case "whiteout":
        break; // FLASH_AT in Duel.tsx owns the white frames, so it survives the grade
    }
  }

  // ---------------- foreground prop (near framing, ~1/3 of shots) ----------------
  const fg = FOREGROUND[id];
  if (fg && fg !== "none") {
    const g = FG_DRAW[fg];
    const c = b.pos.clone()
      .addScaledVector(b.fwd, g.d)
      .addScaledVector(b.right, g.side)
      .addScaledVector(b.up, g.up);
    card(`fg|${fg}`, g.cw, g.ch, g.draw, [c.x, c.y, c.z], g.w, g.w, g.soft);
  }

  return out;
};

// ---------------- loop guard ----------------
/** frame 1980 must reproduce frame 0 exactly: shot 37's tau is t - 66, so both resolve to tau 0.
 *  Call from a test, not from the render loop. */
export const loopMatches = (cam: CamInfo) => {
  const a = duelStage(1, 0, cam), z = duelStage(37, 1980 / FPS, cam);
  const sig = (s: Stage) => s.places.map((p) => `${p.key}|${q(p.x)}|${q(p.y)}|${q(p.z)}`).sort().join("\n");
  return sig(a) === sig(z);
};
