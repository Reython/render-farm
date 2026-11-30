// Subtitles: bold white, black stroke, drop shadow, lower third. 1-2 key words highlighted.
// Highlight colour: yellow for Levi / verdict lines, cyan for Giyu / rule lines.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

type Cue = { a: number; b: number; text: string; hi?: string[]; tint?: "y" | "c" };
export const CUES: Cue[] = [
  { a: 0,    b: 60,   text: "Levi Ackerman versus Giyu Tomioka", hi: ["versus"], tint: "y" },
  { a: 60,   b: 120,  text: "No rounds, just the fight." },
  { a: 120,  b: 186,  text: "Humanity's strongest soldier", hi: ["strongest"], tint: "y" },
  { a: 186,  b: 240,  text: "against the Water Hashira", hi: ["Hashira"], tint: "c" },
  { a: 240,  b: 300,  text: "Levi is an Ackerman: superhuman." },
  { a: 300,  b: 360,  text: "Giyu is peak human, perfected." },
  { a: 360,  b: 414,  text: "Clash one. Speed.", hi: ["Speed."], tint: "y" },
  { a: 414,  b: 468,  text: "Levi attacks in three dimensions", hi: ["three", "dimensions"], tint: "y" },
  { a: 468,  b: 522,  text: "dropping on steel cable from blind angles" },
  { a: 576,  b: 630,  text: "Giyu answers with Water Wheel" },
  { a: 630,  b: 678,  text: "a full upward rotation" },
  { a: 678,  b: 729,  text: "Water Breathing is built for necks", hi: ["necks"], tint: "c" },
  { a: 729,  b: 780,  text: "Levi is never where a neck should be" },
  { a: 780,  b: 834,  text: "Clash two." },
  { a: 834,  b: 888,  text: "Levi's spin", hi: ["spin"], tint: "y" },
  { a: 888,  b: 936,  text: "four slashes in under a second" },
  { a: 936,  b: 990,  text: "the move that opens a Titan's nape", hi: ["nape"], tint: "y" },
  { a: 990,  b: 1044, text: "Giyu counters with Dead Calm", hi: ["Dead", "Calm"], tint: "c" },
  { a: 1044, b: 1098, text: "his eleventh form" },
  { a: 1098, b: 1149, text: "stillness that nullifies anything entering his reach" },
  { a: 1149, b: 1200, text: "Steel stops dead.", hi: ["dead."], tint: "c" },
  { a: 1200, b: 1254, text: "Clash three. Ultimates.", hi: ["Ultimates."], tint: "y" },
  { a: 1254, b: 1308, text: "Giyu burns the Demon Slayer Mark", hi: ["Mark"], tint: "c" },
  { a: 1308, b: 1362, text: "speed past human limits" },
  { a: 1362, b: 1422, text: "a lifespan that ends at twenty-five", hi: ["twenty-five"], tint: "c" },
  { a: 1422, b: 1476, text: "Levi needs no trigger." },
  { a: 1476, b: 1530, text: "Ackerman power doesn't expire." },
  { a: 1530, b: 1620, text: "One of them is on a timer.", hi: ["timer."], tint: "y" },
  { a: 1620, b: 1674, text: "Giyu has one blade.", hi: ["one"], tint: "c" },
  { a: 1674, b: 1728, text: "Levi's break, and he carries spares.", hi: ["spares."], tint: "y" },
  { a: 1728, b: 1788, text: "Mark fading, Giyu swings at air." },
  { a: 1788, b: 1860, text: "Levi takes the nape.", hi: ["nape."], tint: "y" },
  { a: 1860, b: 1905, text: "Levi wins.", hi: ["wins."], tint: "y" },
  { a: 1905, b: 1938, text: "The Hashira had a limit." },
  { a: 1938, b: 1980, text: "The Ackerman is the limit.", hi: ["is"], tint: "y" },
  { a: 1980, b: 2010, text: "Titans or demons?", hi: ["Titans", "demons?"], tint: "c" },
];

const YELLOW = "#FFD426", CYAN = "#34E0F0";

export const Subs: React.FC = () => {
  const f = useCurrentFrame();
  const cue = CUES.find((c) => f >= c.a && f < c.b);
  if (!cue) return null;
  const pop = Math.min(1, (f - cue.a) / 4);            // 4-frame pop-in, no slide
  const hi = new Set(cue.hi ?? []);
  const colour = cue.tint === "c" ? CYAN : YELLOW;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 430, pointerEvents: "none" }}>
      <div style={{
        maxWidth: 880, textAlign: "center", fontFamily: "Anton, Impact, sans-serif",
        fontSize: 82, lineHeight: 1.06, letterSpacing: -1, textTransform: "uppercase",
        transform: `scale(${0.92 + 0.08 * pop})`, opacity: pop,
        WebkitTextStroke: "11px #000000", paintOrder: "stroke fill",
        filter: "drop-shadow(0 8px 0 rgba(0,0,0,0.55))",
      }}>
        {cue.text.split(" ").map((w, i) => (
          <span key={i} style={{ color: hi.has(w) ? colour : "#FFFFFF" }}>{w}{" "}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};
