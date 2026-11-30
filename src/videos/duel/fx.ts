// Procedural effect cards: beams, slashes, rings, speed lines, halftone inserts. All Canvas2D, no footage.
import { Pen } from "./toon";
import { JADE, SAPPHIRE } from "./fighters";

import { ctxOf } from "./pen";
const G = ctxOf;

/** tapered energy trail: a ribbon that thins toward the tail */
export const fxTrail = (p: Pen, u: number, colour = JADE) => {
  const g = G(p), N = 48;
  for (let i = 0; i < N; i++) {
    const t = i / N, w = 46 * (1 - t) ** 1.6, a = (1 - t) * 0.85;
    g.globalAlpha = a; g.fillStyle = colour;
    g.beginPath();
    g.ellipse(500 - t * 440, 500 + Math.sin(t * 5 + u * 6) * 110 * t, w, w * 0.55, 0, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
};

/** radial speed lines from the frame centre */
export const fxSpeedlines = (p: Pen, u: number) => {
  const g = G(p);
  g.strokeStyle = "#FFFFFF"; g.lineCap = "round";
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2 + u * 0.3, r0 = 300 + ((i * 97) % 160), r1 = 760;
    g.globalAlpha = 0.18 + 0.5 * ((i * 53) % 10) / 10;
    g.lineWidth = 4 + ((i * 31) % 9);
    g.beginPath(); g.moveTo(512 + Math.cos(a) * r0, 512 + Math.sin(a) * r0);
    g.lineTo(512 + Math.cos(a) * r1, 512 + Math.sin(a) * r1); g.stroke();
  }
  g.globalAlpha = 1;
};

/** Water Wheel: a vertical torus of water ribbons + droplets */
export const fxWaterWheel = (p: Pen, u: number) => {
  const g = G(p);
  for (let k = 0; k < 7; k++) {
    const ph = u * Math.PI * 2 + k * 0.42;
    g.globalAlpha = 0.5 - k * 0.05; g.strokeStyle = SAPPHIRE; g.lineWidth = 34 - k * 3.5;
    g.beginPath(); g.ellipse(512, 512, 330, 410, 0, ph, ph + 2.3); g.stroke();
  }
  g.globalAlpha = 0.85; g.fillStyle = "#BFE2FF";
  for (let i = 0; i < 40; i++) {
    const a = u * 6 + i * 1.7, r = 300 + ((i * 71) % 150);
    g.beginPath(); g.arc(512 + Math.cos(a) * r, 512 + Math.sin(a) * r * 1.2, 7 + (i % 5), 0, 7); g.fill();
  }
  g.globalAlpha = 1;
};

/** Dead Calm: a thin still ring; everything crossing it unravels */
export const fxCalmRing = (p: Pen, u: number) => {
  const g = G(p);
  g.strokeStyle = SAPPHIRE; g.globalAlpha = 0.5 + 0.15 * Math.sin(u * 2);
  g.lineWidth = 7; g.beginPath(); g.arc(512, 512, 420, 0, 7); g.stroke();
  g.globalAlpha = 0.22; g.lineWidth = 2;
  for (let r = 300; r < 420; r += 24) { g.beginPath(); g.arc(512, 512, r, 0, 7); g.stroke(); }
  g.globalAlpha = 1;
};

/** Ackerman aura: one expanding ring from the feet, no glow spam */
export const fxAuraRing = (p: Pen, u: number) => {
  const g = G(p), r = 90 + u * 420;
  g.globalAlpha = (1 - u) * 0.8; g.strokeStyle = JADE; g.lineWidth = 26 * (1 - u) + 4;
  g.beginPath(); g.ellipse(512, 640, r, r * 0.34, 0, 0, 7); g.stroke();
  g.globalAlpha = 1;
};

/** single slash arc; colour picks the fighter */
export const fxSlash = (p: Pen, u: number, colour = JADE) => {
  const g = G(p);
  g.save(); g.translate(512, 512); g.rotate(-0.6);
  const sweep = 0.4 + u * 2.3;
  g.strokeStyle = "#FFFFFF"; g.lineWidth = 30 * (1 - u * 0.6) + 6; g.globalAlpha = 0.95 - u * 0.5;
  g.beginPath(); g.arc(0, 0, 400, -sweep, sweep); g.stroke();
  g.strokeStyle = colour; g.lineWidth = 66 * (1 - u * 0.6) + 8; g.globalAlpha = 0.35 - u * 0.2;
  g.beginPath(); g.arc(0, 0, 400, -sweep, sweep); g.stroke();
  g.restore(); g.globalAlpha = 1;
};

/** shattering blade fragments */
export const fxShatter = (p: Pen, u: number) => {
  const g = G(p);
  g.fillStyle = "#D9E2EA"; g.strokeStyle = "#241726"; g.lineWidth = 6;
  for (let i = 0; i < 14; i++) {
    const a = i * 1.37, d = u * (160 + (i * 53) % 220);
    g.save(); g.translate(512 + Math.cos(a) * d, 512 + Math.sin(a) * d + u * u * 260);
    g.rotate(a + u * 4);
    g.beginPath(); g.moveTo(-10, -34); g.lineTo(12, -18); g.lineTo(6, 32); g.lineTo(-12, 20);
    g.closePath(); g.fill(); g.stroke(); g.restore();
  }
};

/** comic-panel halftone insert; kind 0 Levi, 1 necks, 2 nape, 3 hourglass */
export const fxHalftone = (p: Pen, kind: number, u: number) => {
  const g = G(p);
  const base = ["#1E3A2C", "#3A1E22", "#2A1E12", "#2A1A1A"][kind] ?? "#222";
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  // halftone dots
  g.fillStyle = "#FFFFFF"; g.globalAlpha = 0.14;
  for (let y = 0; y < 1024; y += 22) for (let x = 0; x < 1024; x += 22) {
    const d = Math.hypot(x - 512, y - 512) / 724;
    g.beginPath(); g.arc(x, y, Math.max(0, 7 * (1 - d)), 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  // panel border
  g.strokeStyle = "#0B0A0C"; g.lineWidth = 22; g.strokeRect(34, 34, 956, 956);
  const ink = (c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; };
  if (kind === 0) { // Levi silhouette punching through the panel
    g.fillStyle = "#0B0A0C";
    g.beginPath(); g.ellipse(512, 420, 150, 160, 0, 0, 7); g.fill();
    ink(JADE, 24); g.beginPath(); g.arc(512, 512, 260 + u * 120, 0.4, 2.6); g.stroke();
  }
  if (kind === 1) { // the kill condition: a cut line across a neck diagram
    ink("#EDE4D8", 16);
    g.beginPath(); g.ellipse(512, 360, 120, 140, 0, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(430, 500); g.lineTo(430, 640); g.lineTo(594, 640); g.lineTo(594, 500); g.stroke();
    ink("#D93A2B", 26);
    g.beginPath(); g.moveTo(330, 600 - u * 30); g.lineTo(694, 540 + u * 30); g.stroke();
  }
  if (kind === 2) { // the nape cut, steam burst
    ink("#EDE4D8", 14);
    g.beginPath(); g.moveTo(260, 700); g.quadraticCurveTo(512, 300, 764, 700); g.stroke();
    ink(JADE, 30); g.beginPath(); g.moveTo(330, 480); g.lineTo(700, 560); g.stroke();
    g.fillStyle = "#FFF4E2"; g.globalAlpha = 0.5;
    for (let i = 0; i < 18; i++) { const a = i * 1.2;
      g.beginPath(); g.arc(512 + Math.cos(a) * (60 + u * 300), 520 + Math.sin(a) * (40 + u * 200), 36, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  if (kind === 3) { // hourglass draining, the number 25
    ink("#EDE4D8", 18);
    g.beginPath(); g.moveTo(400, 300); g.lineTo(624, 300); g.lineTo(512, 512);
    g.lineTo(624, 724); g.lineTo(400, 724); g.lineTo(512, 512); g.closePath(); g.stroke();
    g.fillStyle = "#D93A2B";
    g.beginPath(); g.moveTo(512, 512); g.lineTo(624 - 60 * u, 724); g.lineTo(400 + 60 * u, 724); g.closePath(); g.fill();
    g.fillStyle = "#EDE4D8"; g.font = "bold 150px sans-serif"; g.textAlign = "center";
    g.fillText("25", 512, 900);
  }
};
