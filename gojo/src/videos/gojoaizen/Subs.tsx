// Subtitles, honesty inserts and the flat 2D beats (spoiler card, comic panel slams, the sphere diagram,
// the crowd grid, the counter). All DOM and SVG, stacked above the ThreeCanvas layers.
import React from "react";
import { AbsoluteFill } from "remotion";
import { subAt, insertAt, shotAt, SUBS } from "./story";

const HL = { y: "#ffd84d", c: "#4fd8ff" } as const;

const SUB_STYLE: React.CSSProperties = {
  position: "absolute",
  left: 0,
  right: 0,
  bottom: "22%",
  textAlign: "center",
  fontFamily: "'Archivo Black', 'Anton', system-ui, sans-serif",
  fontSize: 92,
  lineHeight: 1.06,
  letterSpacing: -1,
  color: "#ffffff",
  padding: "0 72px",
  WebkitTextStroke: "8px #000000",
  paintOrder: "stroke fill",
  textShadow: "0 6px 0 rgba(0,0,0,0.55)",
};

export const Subs: React.FC<{ frame: number }> = ({ frame }) => {
  const s = subAt(frame);
  const ins = insertAt(frame);
  const shot = shotAt(frame);
  const words = s ? s.t.split(" ") : [];
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {shot.panel ? <Panel id={shot.id} rel={frame - shot.a} /> : null}
      {s ? (
        <div style={SUB_STYLE}>
          {words.map((w, i) => (
            <span key={i} style={{ color: s.hl && s.hl.indexOf(i) >= 0 ? HL[s.c ?? "y"] : "#ffffff" }}>
              {i < words.length - 1 ? w + " " : w}
            </span>
          ))}
        </div>
      ) : null}
      {ins ? (
        <div
          style={{
            position: "absolute",
            left: 56,
            top: 120,
            maxWidth: 520,
            font: "500 34px/1.25 system-ui, sans-serif",
            color: "#ffffff",
            background: "rgba(0,0,0,0.58)",
            padding: "14px 18px",
            borderRadius: 10,
          }}
        >
          {ins.t}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const Panel: React.FC<{ id: number; rel: number }> = ({ id, rel }) => {
  // shot 3: spoiler card
  if (id === 3) return <AbsoluteFill style={{ background: "#000000" }} />;

  // shots 8, 15, 22: comic panel slams
  if (id === 8 || id === 15 || id === 22) {
    const k = Math.min(1, rel / 6);
    return (
      <AbsoluteFill style={{ background: "#100a18", display: "flex" }}>
        <div style={{ flex: 1, background: "rgba(46,200,255,0.14)", transform: `translateX(${-100 + 100 * k}%)` }} />
        <div style={{ flex: 1, background: "rgba(255,183,210,0.14)", transform: `translateX(${100 - 100 * k}%)` }} />
      </AbsoluteFill>
    );
  }

  // shots 27, 28: the top-down diagram. A domain does not need to find you, only to contain you.
  if (id === 27 || id === 28) {
    const lock = id === 28;
    return (
      <AbsoluteFill style={{ background: "#0d0a16" }}>
        <svg viewBox="0 0 1080 1920" width="100%" height="100%">
          <circle cx="540" cy="920" r="330" fill="none" stroke={lock ? "#4fd8ff" : "#6a6a7a"} strokeWidth={lock ? 14 : 8} />
          <circle cx="430" cy="880" r="22" fill="#2ec8ff" />
          <circle cx="650" cy="990" r="22" fill="#ffb7d2" />
          {lock
            ? [0, 1, 2].map((i) => (
                <circle key={i} cx={590 + i * 40} cy={900 - i * 50} r="12" fill="#ffb7d2" opacity="0.5" />
              ))
            : null}
        </svg>
      </AbsoluteFill>
    );
  }

  // shots 29, 30: the Shibuya crowd grid and the counter
  if (id === 29 || id === 30) {
    const n = 1000;
    const cols = 40;
    const fallen = id === 29 ? (rel > 12 ? n : 0) : n;
    const count = id === 30 ? Math.min(1000, Math.round((rel / 14) * 1000)) : 0;
    const cells = [];
    for (let i = 0; i < n; i++) {
      const down = i < fallen;
      cells.push(
        <rect
          key={i}
          x={60 + (i % cols) * 24}
          y={620 + Math.floor(i / cols) * 24}
          width="12"
          height={down ? 6 : 18}
          fill={down ? "#6b5a7a" : "#ded3e6"}
        />,
      );
    }
    return (
      <AbsoluteFill style={{ background: "#0e0b14" }}>
        <svg viewBox="0 0 1080 1920" width="100%" height="100%">
          {cells}
        </svg>
        {id === 30 ? (
          <div
            style={{
              position: "absolute",
              top: 380,
              width: "100%",
              textAlign: "center",
              font: "900 180px system-ui, sans-serif",
              color: "#ffd84d",
              WebkitTextStroke: "10px #000000",
            }}
          >
            {count}
          </div>
        ) : null}
      </AbsoluteFill>
    );
  }
  return null;
};

/** exported for the QA script: total subtitle cards, used to check none overlaps a cut */
export const SUB_COUNT = SUBS.length;
