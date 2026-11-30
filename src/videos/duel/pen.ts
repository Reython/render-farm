// Reaching the 2D context inside Pen without assuming a property name.
// cast.ts proves the constructor shape: Pool.flush() does `r.draw(new Pen(g))` with a
// raw CanvasRenderingContext2D, so we build a probe Pen over a context we own and find
// the own-property that IS that context. Name-agnostic and obfuscation-proof.
import { Pen } from "./toon";

const PEN_KEY: string | null = (() => {
  try {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 2;
    const g = cv.getContext("2d");
    if (!g) return null;
    const probe = new (Pen as unknown as new (c: CanvasRenderingContext2D) => object)(g);
    for (const k of Object.getOwnPropertyNames(probe)) if ((probe as Record<string, unknown>)[k] === g) return k;
  } catch { /* fall through */ }
  return null;
})();

/** the raw canvas context behind a Pen */
export const ctxOf = (p: Pen): CanvasRenderingContext2D => {
  const o = p as unknown as Record<string, unknown>;
  if (PEN_KEY && o[PEN_KEY]) return o[PEN_KEY] as CanvasRenderingContext2D;
  for (const k of Object.getOwnPropertyNames(o)) {
    const v = o[k] as CanvasRenderingContext2D | undefined;
    if (v && typeof v.beginPath === "function" && typeof v.drawImage === "function" && typeof v.save === "function") return v;
  }
  throw new Error("duel: Pen keeps its 2D context private - send toon.ts's Pen class header so fighters.ts/fx.ts can use Pen's own API instead.");
};

/** draw mirrored inside a `cw` wide canvas (used for direction-dependent effect cards) */
export const flipped = (p: Pen, cw: number, flip: boolean, body: () => void) => {
  if (!flip) return body();
  const g = ctxOf(p);
  g.save(); g.translate(cw, 0); g.scale(-1, 1); body(); g.restore();
};
