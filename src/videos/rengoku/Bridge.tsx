import React from "react";
import {
  AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame,
} from "remotion";
import { SHOTS, TOTAL_FRAMES, wordIsKey, type CamKind, type Shot } from "./shots";
import { Embers, EndFlash, GlowPulse, LightCreep, Steam, Vignette } from "./fx";

export const RENGOKU_FRAMES = TOTAL_FRAMES;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

interface Cam { scale: number; x: number; y: number; origin: string }

const camTransform = (kind: CamKind, f: number, dur: number): Cam => {
  const base: Cam = { scale: 1.05, x: 0, y: 0, origin: "50% 50%" };
  switch (kind) {
    case "pushFast": // S1: fast push-in, accelerating
      return { ...base, scale: interpolate(f, [0, dur - 1], [1.03, 1.21], { ...clamp, easing: Easing.in(Easing.quad) }) };
    case "zoomSlow": // S2: slow zoom
      return { ...base, scale: interpolate(f, [0, dur - 1], [1.03, 1.11], { ...clamp, easing: Easing.inOut(Easing.quad) }) };
    case "handheld": { // S3: near-static, layered-sine handheld drift
      const x = Math.sin(f * 0.11) * 3 + Math.sin(f * 0.043 + 1.7) * 4.5;
      const y = Math.cos(f * 0.09 + 0.6) * 3 + Math.sin(f * 0.031) * 4;
      return { ...base, scale: 1.07, x, y };
    }
    case "zoomWound": { // S4: quick zoom to the wound/hands, then creep
      const s = f < dur * 0.45
        ? interpolate(f, [0, dur * 0.45], [1.05, 1.30], { ...clamp, easing: Easing.out(Easing.cubic) })
        : interpolate(f, [dur * 0.45, dur - 1], [1.30, 1.34], clamp);
      return { ...base, scale: s, origin: "50% 58%" };
    }
    case "pushRise": // S5: slow push + upward drift (rising feel)
      return {
        ...base,
        scale: interpolate(f, [0, dur - 1], [1.05, 1.16], { ...clamp, easing: Easing.inOut(Easing.quad) }),
        y: interpolate(f, [0, dur - 1], [16, -18], clamp),
      };
    case "dolly": // S6: slow lateral dolly at fixed scale
      return {
        ...base, scale: 1.13,
        x: interpolate(f, [0, dur - 1], [-36, 36], { ...clamp, easing: Easing.inOut(Easing.quad) }),
      };
    case "staticDawn": // S7: static (light creep overlay does the moving)
      return { ...base, scale: 1.04 };
    case "pushPulse": { // S8: slow push into the face + heartbeat pulses at the start
      const pulse = (t0: number) =>
        f >= t0 ? 0.02 * Math.sin((f - t0) * 0.85) * Math.exp(-(f - t0) / 6.5) : 0;
      const s = interpolate(f, [0, dur - 1], [1.06, 1.24], { ...clamp, easing: Easing.inOut(Easing.quad) });
      return { ...base, scale: s * (1 + pulse(2) + pulse(36)) };
    }
    case "zoomOut": // S9: quick zoom-out, then hold
      return { ...base, scale: interpolate(f, [0, dur * 0.65], [1.24, 1.05], { ...clamp, easing: Easing.out(Easing.cubic) }) };
    default:
      return base;
  }
};

// Word-by-word caption chunks (package §6): bold white, black outline,
// key words flame orange, centered lower third, pop scale-in per chunk.
const Captions: React.FC<{ chunks: string[]; dur: number }> = ({ chunks, dur }) => {
  const f = useCurrentFrame();
  const n = chunks.length;
  const idx = Math.min(n - 1, Math.floor(f / (dur / n)));
  const local = f - idx * (dur / n);
  const scale = interpolate(local, [0, 5], [0.72, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const opacity = interpolate(local, [0, 3], [0, 1], clamp);
  const words = chunks[idx].split(" ");
  return (
    <div
      style={{
        position: "absolute", left: 0, right: 0, bottom: 168,
        display: "flex", justifyContent: "center",
        opacity, transform: `scale(${scale})`,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          maxWidth: 980, textAlign: "center", padding: "0 40px",
          fontFamily: "'Arial Black', Arial, sans-serif",
          fontWeight: 900, fontSize: 63, lineHeight: 1.18, letterSpacing: 0.5,
          textTransform: "uppercase",
          WebkitTextStroke: "3px rgba(0,0,0,0.9)",
          textShadow:
            "0 4px 0 rgba(0,0,0,0.9), 3px 0 0 rgba(0,0,0,0.9), -3px 0 0 rgba(0,0,0,0.9), 0 -3px 0 rgba(0,0,0,0.9), 0 10px 26px rgba(0,0,0,0.65)",
        }}
      >
        {words.map((w, i) => (
          <span key={i} style={{ color: wordIsKey(w) ? "#FF7A1A" : "#FFFFFF" }}>
            {w}{i < words.length - 1 ? " " : ""}
          </span>
        ))}
      </div>
    </div>
  );
};

export const ShotScene: React.FC<{ shot: Shot; seed: number }> = ({ shot, seed }) => {
  const f = useCurrentFrame();
  const t = camTransform(shot.cam, f, shot.dur);
  return (
    <AbsoluteFill style={{ backgroundColor: "#05030a", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `scale(${t.scale}) translate(${t.x}px, ${t.y}px)`,
          transformOrigin: t.origin,
        }}
      >
        <Img
          src={staticFile(shot.plate)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>
      {shot.steam && <Steam />}
      {shot.cam === "staticDawn" && <LightCreep dur={shot.dur} />}
      {shot.glow && <GlowPulse />}
      <Embers seed={seed} />
      <Vignette />
      <Captions chunks={shot.chunks} dur={shot.dur} />
    </AbsoluteFill>
  );
};

// Full episode: 9 shots, hard cuts on the narration-section boundaries,
// locked narration+SFX mix, final 3-frame boom flash for the loop.
export const RengokuShort: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#05030a" }}>
    {SHOTS.map((s, i) => (
      <Sequence key={s.id} from={s.from} durationInFrames={s.dur}>
        <ShotScene shot={s} seed={i + 1} />
      </Sequence>
    ))}
    <Audio src={staticFile("audio.m4a")} />
    <EndFlash />
  </AbsoluteFill>
);

// Motion test: S1 + S5 only (~7.0 s), each with its own slice of the locked mix.
export const TEST_FRAMES = SHOTS[0].dur + SHOTS[4].dur; // 85 + 125 = 210

export const RengokuTest: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#05030a" }}>
    <Sequence from={0} durationInFrames={SHOTS[0].dur}>
      <ShotScene shot={SHOTS[0]} seed={1} />
      <Audio src={staticFile("audio.m4a")} endAt={SHOTS[0].dur} />
    </Sequence>
    <Sequence from={SHOTS[0].dur} durationInFrames={SHOTS[4].dur}>
      <ShotScene shot={SHOTS[4]} seed={5} />
      <Audio src={staticFile("audio.m4a")} startFrom={SHOTS[4].from} />
    </Sequence>
  </AbsoluteFill>
);
