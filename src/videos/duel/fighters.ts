// Levi and Giyu as original stylized cards in the 600 x 1000 toon design space (soles at y = 975).
// Built only from canon descriptions: silhouette, outfit, hair, signature colour. No reference art is used.
import { Pen } from "./toon";

import { ctxOf } from "./pen";
const G = ctxOf;

export const INK = "#241726";          // template plum
export const JADE = "#3FB97A";         // Levi's signature energy
export const SAPPHIRE = "#2E6BE6";     // Giyu's signature energy
const SKIN = "#F2D9C2", STEEL = "#D9E2EA";

type Pose = "guard" | "arc" | "spin" | "still" | "kneel" | "swing" | "calm";
export type FighterOpts = {
  pose: Pose; light: number; mark?: number; afterimage?: number; lid?: number; blade?: boolean;
};

const path2 = (g: CanvasRenderingContext2D, pts: [number, number][], close = false) => {
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  if (close) g.closePath();
};
const inked = (g: CanvasRenderingContext2D, w: number, fill: string, draw: () => void) => {
  g.lineJoin = "round"; g.lineCap = "round";
  draw(); g.fillStyle = fill; g.fill();
  g.lineWidth = w; g.strokeStyle = INK; g.stroke();
};
/** 14 px plum ink at the design scale, thicker on the shadow side (STYLE_BIBLE: bottom/shadow side heavier) */
const W = 14, WS = 19;

// ---------------- Levi ----------------
// Canon silhouette: short (160 cm -> 3.3 head-heights here, shorter than the 3.5 adult default),
// undercut black hair with a straight fringe, cravat, short jacket, ODM harness straps, twin blades.
export const drawLevi = (p: Pen, o: FighterOpts) => {
  const g = G(p);
  const lean = o.pose === "arc" ? -0.22 : o.pose === "spin" ? 0.1 : o.pose === "still" ? 0 : -0.05;
  g.save(); g.translate(300, 975); g.rotate(lean); g.translate(-300, -975);

  // cloak / jacket tail (dark olive, reads against amber sky)
  inked(g, WS, "#3B4238", () => path2(g, [[232, 560], [368, 560], [402, 806], [300, 836], [198, 806]], true));
  // legs: stick limbs, white trousers, dark straps
  inked(g, W, "#E8E3D6", () => path2(g, [[258, 790], [292, 790], [288, 964], [252, 964]], true));
  inked(g, W, "#E8E3D6", () => path2(g, [[308, 790], [342, 790], [348, 964], [312, 964]], true));
  // boots
  inked(g, WS, "#4A3A2E", () => { g.rect(244, 918, 54, 57); });
  inked(g, WS, "#4A3A2E", () => { g.rect(304, 918, 54, 57); });
  // harness straps
  g.strokeStyle = "#5A4A3C"; g.lineWidth = 9;
  path2(g, [[252, 586], [300, 648], [348, 586]]); g.stroke();
  path2(g, [[240, 690], [360, 690]]); g.stroke();
  // torso: short jacket over a white shirt
  inked(g, WS, "#2F3A33", () => path2(g, [[246, 500], [354, 500], [374, 700], [226, 700]], true));
  inked(g, W, "#F4F1E8", () => path2(g, [[278, 500], [322, 500], [330, 606], [270, 606]], true));
  // cravat
  inked(g, W, "#FBFAF6", () => path2(g, [[272, 470], [328, 470], [340, 528], [300, 548], [260, 528]], true));
  // arms + blades
  const bladeAngle = o.pose === "spin" ? -0.9 : o.pose === "arc" ? -0.5 : -0.15;
  for (const side of [-1, 1]) {
    g.save(); g.translate(300 + side * 70, 560); g.rotate(side * bladeAngle);
    inked(g, W, "#2F3A33", () => { g.rect(-16, 0, 32, 150); });
    g.fillStyle = INK; g.beginPath(); g.arc(0, 158, 20, 0, 7); g.fill();  // ink-dot hand
    if (o.blade !== false) {
      inked(g, 10, STEEL, () => path2(g, [[-9, 150], [9, 150], [14, 352], [0, 384], [-14, 352]], true));
      g.globalAlpha = 0.55; g.strokeStyle = JADE; g.lineWidth = 7;
      path2(g, [[0, 160], [0, 372]]); g.stroke(); g.globalAlpha = 1;
    }
    g.restore();
  }
  // head: bean, h/w .94, narrow chin, pointier crown
  inked(g, WS, SKIN, () => { g.ellipse(300, 404, 96, 101, 0, 0, 7); });
  // undercut: heavy black mass with a straight fringe
  inked(g, WS, "#15161B", () => path2(g, [
    [204, 392], [210, 318], [262, 288], [344, 290], [392, 324], [396, 398],
    [372, 372], [344, 392], [312, 366], [276, 392], [238, 368],
  ], true));
  // eyes: .26 W apart, narrow, no highlights, no blush
  const lid = o.lid ?? 0;
  g.fillStyle = INK;
  for (const ex of [275, 325]) {
    g.beginPath(); g.ellipse(ex, 414, 13, 15 * (1 - lid), 0, 0, 7); g.fill();
    g.lineWidth = 8; g.strokeStyle = INK;
    path2(g, [[ex - 20, 388], [ex + 20, 394]]); g.stroke();  // flat hard brow
  }
  g.lineWidth = 8; path2(g, [[286, 456], [314, 456]]); g.stroke(); // flat mouth
  g.restore();
};

// ---------------- Giyu ----------------
// Canon silhouette: tall (176 cm -> 3.7 head-heights), long dark hair tied low, half-and-half haori
// (one side plain, one side geometric), single nichirin katana, flat affect.
export const drawGiyu = (p: Pen, o: FighterOpts) => {
  const g = G(p);
  const lean = o.pose === "swing" ? 0.26 : o.pose === "kneel" ? 0.3 : o.pose === "calm" ? 0 : 0.06;
  g.save(); g.translate(300, 975); g.rotate(lean); g.translate(-300, -975);

  if (o.afterimage) { g.globalAlpha = 0.28; for (const dx of [-54, -28]) { g.save(); g.translate(dx, 0); drawGiyuBody(g, o); g.restore(); } g.globalAlpha = 1; }
  drawGiyuBody(g, o);
  g.restore();
};

const drawGiyuBody = (g: CanvasRenderingContext2D, o: FighterOpts) => {
  // hakama
  inked(g, WS, "#1E2430", () => path2(g, [[238, 690], [362, 690], [392, 964], [208, 964]], true));
  inked(g, W, "#2A3242", () => { g.rect(246, 920, 52, 55); });
  inked(g, W, "#2A3242", () => { g.rect(302, 920, 52, 55); });
  // uniform torso
  inked(g, WS, "#161A22", () => path2(g, [[248, 470], [352, 470], [376, 700], [224, 700]], true));
  // haori: left half plain maroon, right half geometric mustard/teal blocks
  inked(g, WS, "#6E2B2F", () => path2(g, [[224, 468], [300, 468], [300, 790], [196, 790]], true));
  inked(g, WS, "#C9A227", () => path2(g, [[300, 468], [376, 468], [404, 790], [300, 790]], true));
  g.fillStyle = "#2E6F6B";
  for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++)
    if ((r + c) % 2 === 0) g.fillRect(308 + c * 46, 500 + r * 58, 44, 56);
  g.lineWidth = W; g.strokeStyle = INK;
  path2(g, [[300, 468], [300, 790]]); g.stroke();
  // katana: ONE blade, ever
  g.save(); g.translate(392, 600); g.rotate(o.pose === "swing" ? -1.25 : -0.32);
  inked(g, W, "#1B1B22", () => { g.rect(-14, -8, 28, 126); });
  inked(g, 10, STEEL, () => path2(g, [[-9, -8], [9, -8], [13, -300], [0, -336], [-13, -300]], true));
  g.globalAlpha = 0.6; g.strokeStyle = SAPPHIRE; g.lineWidth = 7;
  path2(g, [[0, -20], [0, -322]]); g.stroke(); g.globalAlpha = 1;
  g.restore();
  // head
  inked(g, WS, SKIN, () => { g.ellipse(300, 382, 94, 99, 0, 0, 7); });
  // long dark hair, low tail on the right
  inked(g, WS, "#1A1A22", () => path2(g, [
    [206, 374], [214, 292], [268, 262], [342, 264], [388, 300], [394, 386],
    [420, 470], [398, 560], [372, 470], [376, 396], [344, 372], [300, 352], [252, 372], [224, 400],
  ], true));
  // eyes: level, flat, slightly tired
  const lid = o.lid ?? 0;
  g.fillStyle = INK;
  for (const ex of [276, 324]) {
    g.beginPath(); g.ellipse(ex, 392, 12, 16 * (1 - lid), 0, 0, 7); g.fill();
    g.lineWidth = 7; g.strokeStyle = INK;
    path2(g, [[ex - 19, 364], [ex + 19, 366]]); g.stroke();
  }
  g.lineWidth = 7; path2(g, [[288, 436], [312, 436]]); g.stroke();
  // demon slayer mark: crawls across cheek and brow, scaled by o.mark 0..1
  const m = o.mark ?? 0;
  if (m > 0) {
    g.save(); g.globalAlpha = Math.min(1, m);
    g.strokeStyle = "#D93A2B"; g.lineWidth = 11; g.lineCap = "round";
    const pts: [number, number][] = [[226, 360], [252, 392], [238, 424], [268, 446], [256, 478], [286, 492]];
    const n = Math.max(2, Math.round(pts.length * Math.min(1, m * 1.3)));
    path2(g, pts.slice(0, n)); g.stroke();
    g.globalAlpha = 0.5 * m; g.strokeStyle = "#FF7A5A"; g.lineWidth = 20;
    path2(g, pts.slice(0, n)); g.stroke();
    g.restore();
  }
};
