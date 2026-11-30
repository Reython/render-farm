// "Gojo vs Aizen": a 67 s power-scaling matchup in the flat-characters-in-a-3D-toon-world style.
// Post chain, same order as Bridge.tsx:
//   InkPass (world ink, its own pass) -> lens blur pre + main -> [bloom + NEUTRAL tone mapping + grade] -> MSAA 4.
// Place and state changes crossfade by stacking a second canvas for the fade frames; two 3-frame white flashes.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, noInkFallback, NOINK } from "../../ink";
import { LensBlur } from "../../lensblur";
import { GradeEffect } from "../../grade";
import { Arena } from "./arena";
import { Fx } from "./fx";
import { Subs } from "./Subs";
import { GRADE_SEA, GRADE_VOID, GRADE_AMOUNT } from "./look";
import {
  TOTAL, FPS, camAt, dofAt, kickAt, flashAt, shotById, layersAt,
} from "./story";

export const GOJO_AIZEN_FRAMES = TOTAL;
export const GOJO_AIZEN_FPS = FPS;

/** bloom for emissive sources only, with a MIP chain pinned to 1920 tall so the glow is the same at any output size */
const makeBloom = () => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.5,
    luminanceThreshold: 1.0,
    luminanceSmoothing: 0.2,
    mipmapBlur: true,
    levels: 6,
    radius: 0.6,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3();
const lookVec = new THREE.Vector3();

const Inner: React.FC<{ id: number }> = ({ id }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;

  const arena = useMemo(() => new Arena(), []);
  const fx = useMemo(() => new Fx(arena.root), [arena]);
  const post = useMemo(
    () => ({
      ink: new InkPass(scene, cam),
      lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
      bloom: makeBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(GRADE_SEA, 1),
    }),
    [scene, cam],
  );
  useEffect(() => () => post.ink.dispose(), [post]);

  // cards, effects and blobs live on layer NOINK, which a camera does not see by default
  useEffect(() => {
    cam.layers.enable(NOINK);
  }, [cam]);

  const chain = useMemo(
    () => (
      <EffectComposer multisampling={4}>
        <primitive object={post.ink} dispose={null} />
        <primitive object={post.lens.pre} dispose={null} />
        <primitive object={post.lens.main} dispose={null} />
        <primitive object={post.bloom} dispose={null} />
        <primitive object={post.tone} dispose={null} />
        <primitive object={post.grade} dispose={null} />
      </EffectComposer>
    ),
    [post],
  );

  // ---- camera, driven from story.ts (fix 2b: no <perspectiveCamera> element) ----
  const c = camAt(f);
  const [kx, ky] = kickAt(f);
  cam.position.set(c.pos[0], c.pos[1], c.pos[2]);
  cam.fov = c.fov;
  cam.near = 0.1;
  cam.far = 3000;
  lookVec.set(c.look[0], c.look[1], c.look[2]);
  cam.up.set(0, 1, 0);
  cam.lookAt(lookVec);
  cam.rotateZ(c.roll);
  // impact kick: shift the lens in its own screen plane, in px at 1080 x 1920 converted to film offset
  cam.setViewOffset(1080, 1920, kx, ky, 1080, 1920);
  cam.updateProjectionMatrix();

  // ---- world ----
  const shot = shotById(id);
  arena.update(shot, f, cam, scene);
  fx.update(shot, f);
  noInkFallback(arena.root);

  // ---- depth of field ----
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  post.lens.focus = Math.max(0.3, d.focus);
  post.lens.cInf = d.cInf;

  // ---- grade ----
  const params = shot.light === "void" ? GRADE_VOID : GRADE_SEA;
  post.grade.set(params);
  // shot 24 desaturates one stop in a single frame, just before the domain opens
  post.grade.amount = f >= 1332 && f < 1380 ? GRADE_AMOUNT[shot.light] * 0.55 : GRADE_AMOUNT[shot.light];

  return (
    <>
      <primitive object={arena.root} dispose={null} />
      {chain}
    </>
  );
};

const ShotView: React.FC<{ id: number; alpha: number }> = ({ id, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas
      width={1080}
      height={1920}
      shadows
      gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.1, far: 3000 }}
    >
      <Inner id={id} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const GojoAizenShort: React.FC = () => {
  const f = useCurrentFrame();
  const flash = flashAt(f);
  return (
    <AbsoluteFill style={{ background: "#0a0710" }}>
      {layersAt(f).map((l, i) => (
        <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />
      ))}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      <Subs frame={f} />
    </AbsoluteFill>
  );
};
