import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

// Deterministic PRNG so every render frame is reproducible.
const mulberry32 = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

interface Ember {
  x0: number; y0: number; size: number; speed: number; sway: number; phase: number; warm: boolean;
}

// Drifting ember/spark particles: rise with sway, flicker, wrap around.
// Present on EVERY shot (the living-scene layer).
export const Embers: React.FC<{ seed: number; count?: number }> = ({ seed, count = 26 }) => {
  const frame = useCurrentFrame();
  const embers = useMemo<Ember[]>(() => {
    const rnd = mulberry32(seed * 7919 + 13);
    return Array.from({ length: count }, () => ({
      x0: rnd() * 1080,
      y0: rnd() * 2000,
      size: 2 + rnd() * 4.5,
      speed: 0.9 + rnd() * 1.9,
      sway: 8 + rnd() * 26,
      phase: rnd() * Math.PI * 2,
      warm: rnd() > 0.35,
    }));
  }, [seed, count]);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {embers.map((e, i) => {
        const y = (((e.y0 - frame * e.speed) % 2000) + 2000) % 2000 - 40;
        const x = e.x0 + Math.sin(frame * 0.021 + e.phase) * e.sway;
        const flicker = 0.3 + 0.7 * Math.abs(Math.sin(frame * 0.11 + e.phase * 3));
        const c = e.warm ? "255,150,50" : "255,110,26";
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x, top: y,
              width: e.size, height: e.size,
              borderRadius: "50%",
              background: `radial-gradient(circle, rgba(255,220,160,${0.95 * flicker}) 0%, rgba(${c},${0.75 * flicker}) 45%, rgba(${c},0) 75%)`,
              opacity: flicker,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// Breathing vignette (all shots).
export const Vignette: React.FC = () => {
  const frame = useCurrentFrame();
  const o = 0.34 + 0.05 * Math.sin((frame / 30) * (Math.PI * 2 / 4));
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        background:
          "radial-gradient(ellipse 78% 68% at 50% 46%, rgba(0,0,0,0) 58%, rgba(2,0,8,0.85) 100%)",
        opacity: o,
      }}
    />
  );
};

// Pulsing warm glow (S5 fire pillar, S9 standoff).
export const GlowPulse: React.FC = () => {
  const frame = useCurrentFrame();
  const o = 0.10 + 0.08 * (0.5 + 0.5 * Math.sin((frame / 30) * (Math.PI * 2 / 3.2)));
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        mixBlendMode: "screen",
        background:
          "radial-gradient(ellipse 90% 62% at 50% 72%, rgba(255,122,26,0.85) 0%, rgba(255,80,10,0.35) 45%, rgba(255,60,0,0) 75%)",
        opacity: o,
      }}
    />
  );
};

// S7 dawn light creep: a warm blade of light sliding in from the right edge.
export const LightCreep: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const tx = interpolate(frame, [0, dur - 1], [58, 6], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const o = interpolate(frame, [0, dur - 1], [0.3, 0.85], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute", top: 0, bottom: 0, right: 0, width: "150%",
          transform: `translateX(${tx}%)`,
          mixBlendMode: "screen",
          background:
            "linear-gradient(to left, rgba(255,224,168,0.60) 0%, rgba(255,205,130,0.28) 30%, rgba(255,190,110,0.08) 55%, rgba(255,190,110,0) 72%)",
          opacity: o,
        }}
      />
    </AbsoluteFill>
  );
};

// S4 steam shimmer above the wound: soft white blur blobs, low opacity, rising.
export const Steam: React.FC = () => {
  const frame = useCurrentFrame();
  const blobs = [0, 1, 2].map((i) => {
    const cycle = 66;
    const t = ((frame + i * 22) % cycle) / cycle;
    return {
      left: 47 + i * 3.5 + Math.sin(frame * 0.05 + i * 2.1) * 1.2,
      top: 56 - t * 13,
      scale: 0.8 + t * 0.9,
      opacity: 0.14 * Math.sin(t * Math.PI),
    };
  });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {blobs.map((b, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: `${b.left}%`, top: `${b.top}%`,
            width: 150, height: 210,
            borderRadius: "50%",
            background: "radial-gradient(ellipse, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0) 70%)",
            filter: "blur(26px)",
            transform: `scale(${b.scale})`,
            opacity: b.opacity,
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

// Final 3-frame white-orange flash (loop boom) at the very end of the episode.
export const EndFlash: React.FC = () => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [1091, 1094], [0, 0.92], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  if (o <= 0) return null;
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        background:
          "radial-gradient(circle at 50% 55%, rgba(255,255,255,1) 0%, rgba(255,190,90,0.95) 55%, rgba(255,110,20,0.9) 100%)",
        opacity: o,
      }}
    />
  );
};
