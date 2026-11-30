// The duel set as one three.js scene: golden-hour sky, a gorge running east-west, the cracked stone bridge that
// crosses it, broken pillars and a collapsed arch in the mist, the river 62 m below, and the cast.
// update(id, f, camera, scene) poses everything for shot `id` at frame f (pure function of id + f).
//
// Differences from the bridge template this was forked from:
//   - no physics: the set is rigid, there is no BridgeState, no deck deformation, no chain, no bolt
//   - foreground props are owned by duelcast.ts (story.ts FOREGROUND is Record<number, Fg>), not by world.ts
//   - golden light throughout; LIGHTS.day still works if a ShotDef asks for it
//   - Dead Calm colour drain (drainAt) desaturates the whole world for shots 19-22
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, Kit, kitClone } from "./build";
import { ctex, rep, stoneHD, cobbleHD, grassHD, cloudHD, waterNear, waterFar } from "./paint";
import { Pen } from "./toon";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./cast";
import type { CamInfo } from "./cast";
import { duelStage } from "./duelcast";
import { FPS, D0, SHOTS, camAt, ShotDef } from "./story";

// ---------------- small local utilities ----------------
// defined here rather than imported so world.ts depends on exactly five names from story.ts
type C3 = [number, number, number];
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const mix3 = (a: C3, b: C3, k: number): C3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** pull a colour toward its own luminance (k = 1 is fully grey) */
const desat = (c: THREE.Color, k: number) => {
  const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  c.setRGB(c.r + (l - c.r) * k, c.g + (l - c.g) * k, c.b + (l - c.b) * k);
  return c;
};
/** deterministic hash in [0, 1) */
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- Dead Calm drain ----------------
// [ramp-in start, ramp-in end, release start, release end] in seconds of the finished short.
// Shot list shots 19-22: Giyu's Eleventh Form holds from 33.0 s, colour floods back on the shot-23 pull-back at 40.0 s.
const DRAIN: [number, number, number, number][] = [[33.0, 34.4, 40.0, 41.6]];
/** 0 = normal world, 1 = full Dead Calm drain. Exported so the grade / post layer can match it. */
export const drainAt = (t: number) => {
  let k = 0;
  for (const [a, b, c, d] of DRAIN) k = Math.max(k, Math.min(smooth((t - a) / (b - a)), 1 - smooth((t - c) / (d - c))));
  return clamp01(k);
};
const DRAIN_LIT: C3 = [0.78, 0.78, 0.84];
const DRAIN_SHADE: C3 = [0.17, 0.17, 0.21];
const DRAIN_LIFT: C3 = [0.06, 0.06, 0.08];
const DRAIN_TINT: C3 = [0.86, 0.86, 0.9];
const DRAIN_SIDE: C3 = [0.9, 0.9, 0.94];

// ---------------- assets ----------------
// clifftop dressing only; every prop is optional and the set reads correctly without the kit
const KENNEY = ["tree_cone", "tree-high-round", "tree_oak", "plant_bushLarge", "plant_bush", "grass_large", "grass"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};

// ---------------- gorge geometry constants ----------------
const GX = 440;            // the cliff line is modelled from x -440 to +440; fog eats the ends
const NXC = 149;           // samples along it (about 6 m apart)
const XS = Array.from({ length: NXC }, (_, i) => -GX + (i * 2 * GX) / (NXC - 1));
const GW = 17;             // nominal gorge half-width in z
const FLOOR = D0 - 62;     // river surface at the bottom of the gorge
const RIM = 6.5;           // width of the bare rock rim behind each lip
const FAR = 640;           // outer edge of the clifftop plateaus
const DECK_Z = 26;         // bridge deck runs z -26 .. 26, so 9 m of it sits on each clifftop
const DECK_X = 3.0;        // deck half-width
const DECK_T = 0.9;        // deck slab thickness
const PIER_Y = D0 - 1.0;   // the arches spring from here

/** the lip is flattened near x = 0 so the bridge abutments sit on level rock */
const flatK = (x: number) => clamp01((Math.abs(x) - 8) / 13);
/** gorge half-width at sample i (wavy, broken edge) */
const edgeAt = (i: number) => {
  const x = XS[i], k = flatK(x);
  return GW + k * (2.7 * Math.sin(x * 0.071) + 1.15 * Math.sin(x * 0.213 + 1.3) + 1.9 * (hh(i, 1) - 0.5));
};
/** clifftop height at sample i, relative to D0 */
const lipAt = (i: number) => {
  const x = XS[i], k = flatK(x);
  return k * (0.95 * Math.sin(x * 0.049 + 0.7) + 0.45 * Math.sin(x * 0.17) + 0.55 * (hh(i, 2) - 0.5));
};

/** quad strip between two polylines; us[i] is the u of column i, va / vb the v of each row */
const ribbon = (a: THREE.Vector3[], b: THREE.Vector3[], us: number[], va: number[], vb: number[]) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i < a.length; i++) {
    pos.push(a[i].x, a[i].y, a[i].z, b[i].x, b[i].y, b[i].z);
    uv.push(us[i], va[i], us[i], vb[i]);
  }
  for (let i = 0; i < a.length - 1; i++) { const p = i * 2; idx.push(p, p + 1, p + 3, p, p + 3, p + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
/** a square-section beam from a to b (used for the arches) */
const beamBetween = (a: THREE.Vector3, b: THREE.Vector3, th: number) => {
  const g = new THREE.BoxGeometry(th, a.distanceTo(b) * 1.02, th);
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5),
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1));
  return g.applyMatrix4(m);
};
/** horizontal quad facing up at height y covering x0..x1, z0..z1 (z0 < z1) */
const quadY = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y: number) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};

// broken pillars standing in the gorge: [x, z, top height above D0, radius, taper]
const PILLARS: [number, number, number, number, number][] = [
  [-11.4, -9.2, 5.4, 1.15, 0.86], [12.8, 7.4, 3.1, 1.0, 0.9],
  [-19.5, 4.0, -2.6, 1.45, 0.82], [23.0, -6.2, -4.4, 1.3, 0.84],
  [-30.5, -11.0, -8.5, 1.8, 0.8], [37.0, 9.5, -10.5, 1.7, 0.8],
  [-44.0, 6.5, -15.0, 2.1, 0.78], [52.5, -4.0, -17.5, 2.0, 0.78],
  [-62.0, -8.0, -21.0, 2.4, 0.76], [73.0, 5.0, -24.0, 2.3, 0.76],
  [-88.0, 2.0, -28.0, 2.8, 0.74],
];
// rubble blocks at the parapet gaps: [x, y above D0, z, size]
const RUBBLE: [number, number, number, number][] = [
  [3.25, 0.18, -8.6, 0.46], [3.55, 0.14, -7.7, 0.33], [2.95, 0.4, -9.2, 0.28],
  [-3.3, 0.2, 5.4, 0.5], [-3.6, 0.15, 6.5, 0.3], [-3.05, 0.44, 4.6, 0.26],
  [3.4, 0.17, 13.8, 0.4], [-3.35, 0.19, -16.4, 0.42], [-2.9, 0.42, -15.6, 0.25],
  [2.1, 0.13, -19.4, 0.24], [-1.7, 0.12, 11.2, 0.22], [1.2, 0.11, -2.4, 0.19],
];
// parapet runs that survive: [z0, z1] on each side; the gaps between them are where the wall is gone
const WALL_L: [number, number][] = [[-25.5, -16.8], [-14.9, 4.2], [7.1, 25.5]];
const WALL_R: [number, number][] = [[-25.5, -9.6], [-6.9, 12.9], [15.0, 25.5]];

/** per-shot sun override, az / el in degrees from the shot camera's forward axis. Empty: the duel runs on
 *  LIGHTS.golden az 6 / el 7 everywhere, which keeps light2D() on one pair of 45-degree keys for the whole film. */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {};

// ---------------- painted textures made here ----------------
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - clamp01((u - 0.8) / 0.2));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
/** soft peach gorge mist: four overlapping radial falloffs, no hard edge anywhere */
const mistTex = () => ctex("duelMist", 256, 256, (g) => {
  for (const [cx, cy, r, a] of [[104, 140, 104, 0.5], [158, 118, 92, 0.42], [128, 160, 118, 0.38], [176, 150, 76, 0.3]] as const) {
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, `rgba(255,228,201,${a})`);
    gr.addColorStop(0.45, `rgba(250,210,188,${a * 0.5})`);
    gr.addColorStop(1, "rgba(238,196,180,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }
});
/** dust haze card used along the deck, cooler and thinner than the gorge mist */
const dustTex = () => ctex("duelDust", 256, 128, (g) => {
  const p = new Pen(g);
  for (const [x, y, r, c] of [[70, 74, 44, "#e7cdb6"], [128, 62, 52, "#f0d8c2"], [182, 78, 40, "#e2c5b2"]] as const) p.ell(x, y, r, r * 0.5, c, 0);
});

type Mats = Record<string, THREE.Material>;

export class World {
  root = new THREE.Group();
  /** current Dead Calm drain, 0..1; read by the grade layer after update() */
  drain = 0;
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#efb489", 50, 380);
  private WU: Record<string, THREE.IUniform>;
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private mist: { m: THREE.Mesh; mat: THREE.MeshBasicMaterial; x: number; y: number; z: number; w: number; h: number; k: number; base: number; sp: number }[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root, M: Mats = {};

    // ---- sky ----
    // 5 colour stops by elevation, written as tone-map-inverted linear values (shade.ts untone)
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() },
      },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);

    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending,
    }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }

    this.hemi = new THREE.HemisphereLight("#d8b0b8", "#8a6a60", 0.5);
    this.sun = new THREE.DirectionalLight("#ffab5e", 5.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.0);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);

    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
        map: this.cloudMaps.golden[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false,
      }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d);
      m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- materials ----
    M.rock = lam("duelRock", () => ({ map: rep(stoneHD("duelRock", ["#b9a894", "#ad9c88", "#c2b29d", "#a2917e"], "#80705f"), 1, 1), side: THREE.DoubleSide }));
    M.cliff = lam("duelCliff", () => ({ map: rep(stoneHD("duelCliff", ["#a3927f", "#978673", "#ad9c89", "#8a7a68"], "#6e5e4e"), 1, 1), side: THREE.DoubleSide }));
    M.grass = lam("duelGrass", () => ({ map: grassHD(), side: THREE.DoubleSide }));
    M.deck = lam("duelDeck", () => ({ map: cobbleHD() }));
    M.cope = lam("duelCope", () => ({ map: stoneHD("duelCope", ["#ded2c0", "#d4c8b6", "#e6dbc9", "#cabfae"], "#a69a8a") }));
    M.iron = twoTone(new THREE.MeshPhongMaterial({ color: "#3d414c", specular: "#8a8a8a", shininess: 60 }), 0.15);
    M.ridge = lam("duelRidge", () => ({ map: rep(stoneHD("duelRidge", ["#9b8c86", "#8f8079", "#a5968f", "#857771"], "#6b5d58"), 1, 1), side: THREE.DoubleSide }));
    for (const k of ["rock", "cliff", "grass", "deck", "cope", "ridge"]) {
      const mm = M[k] as THREE.MeshLambertMaterial;
      if (mm.map) { mm.map.anisotropy = 16; mm.map.needsUpdate = true; }
    }

    const b = new Batch();

    // ---- cliffs and clifftops, both driven by one shared edge profile so they never seam ----
    for (const s of [-1, 1]) {
      const lipPts: THREE.Vector3[] = [], botPts: THREE.Vector3[] = [], rimPts: THREE.Vector3[] = [], farPts: THREE.Vector3[] = [];
      const us: number[] = [], vTop: number[] = [], vBot: number[] = [], vRim: number[] = [], vFar: number[] = [];
      for (let i = 0; i < NXC; i++) {
        const x = XS[i], ez = s * edgeAt(i), ly = D0 + lipAt(i);
        lipPts.push(V(x, ly, ez));
        botPts.push(V(x, FLOOR - 1.2, ez + s * (2.4 + 1.6 * hh(i, 5))));   // the face leans out as it goes down
        rimPts.push(V(x, ly + 0.12 + 0.3 * hh(i, 6), ez + s * RIM));
        farPts.push(V(x, D0 + 2.1 + 1.4 * Math.sin(x * 0.013), s * FAR));
        us.push(x / 9);
        vTop.push(0); vBot.push((D0 - FLOOR) / 9); vRim.push(RIM / 9); vFar.push(FAR / 14);
      }
      // the order of the two polylines decides the winding; both materials are DoubleSide so either reads correctly
      b.add(s < 0 ? ribbon(lipPts, botPts, us, vTop, vBot) : ribbon(botPts, lipPts, us, vBot, vTop), M.cliff);
      b.add(s < 0 ? ribbon(rimPts, lipPts, us, vRim, vTop) : ribbon(lipPts, rimPts, us, vTop, vRim), M.rock);
      b.add(s < 0 ? ribbon(farPts, rimPts, us, vFar, vRim) : ribbon(rimPts, farPts, us, vRim, vFar), M.grass);
      // a jagged ridge line well behind each clifftop, twice, for aerial depth
      for (const [zr, hb, seed] of [[300, 34, 11], [520, 78, 17]] as const) {
        const base: THREE.Vector3[] = [], top: THREE.Vector3[] = [], ur: number[] = [], v0: number[] = [], v1: number[] = [];
        for (let i = 0; i < NXC; i++) {
          const x = XS[i] * 1.8;
          const hgt = hb * (0.55 + 0.45 * Math.sin(x * 0.0061 + seed) + 0.3 * (hh(i, seed) - 0.5));
          base.push(V(x, D0 - 4, s * zr)); top.push(V(x, D0 + hgt, s * zr));
          ur.push(x / 40); v0.push(0); v1.push(hgt / 40);
        }
        b.add(s < 0 ? ribbon(top, base, ur, v1, v0) : ribbon(base, top, ur, v0, v1), M.ridge);
      }
    }

    // ---- the bridge: slab, abutments, arches, central pier, parapets ----
    b.add(boxGeo(V(-DECK_X, D0 - DECK_T, -DECK_Z), V(DECK_X, D0, DECK_Z), 2), M.deck);
    b.add(boxGeo(V(-DECK_X - 0.22, D0 - DECK_T - 0.32, -DECK_Z), V(DECK_X + 0.22, D0 - DECK_T, DECK_Z), 2), M.rock);
    for (const s of [-1, 1]) {
      b.add(boxGeo(V(-DECK_X - 0.9, D0 - 4.6, s * 15.2), V(DECK_X + 0.9, D0 - DECK_T - 0.3, s * (DECK_Z - 2.0)), 2), M.rock);
      b.add(boxGeo(V(-DECK_X - 1.15, D0 - 0.2, s * (DECK_Z - 1.4)), V(DECK_X + 1.15, D0 + 0.95, s * DECK_Z), 2), M.cope);
    }
    // central pier rising out of the mist, and the two arches springing onto it
    b.add(boxGeo(V(-2.3, D0 - 36, -2.6), V(2.3, PIER_Y, 2.6), 2), M.rock);
    b.add(boxGeo(V(-2.75, PIER_Y - 0.55, -3.05), V(2.75, PIER_Y, 3.05), 2), M.cope);
    for (const s of [-1, 1]) {
      const z0 = s * 2.6, z1 = s * 15.4, NA = 11;
      const pts = Array.from({ length: NA + 1 }, (_, i) => {
        const u = i / NA, zz = lerp(z0, z1, u);
        return V(0, PIER_Y - 7.4 * Math.sin(u * Math.PI) * (1 - 0.25 * u), zz);
      });
      for (let i = 0; i < NA; i++) {
        b.add(beamBetween(pts[i].clone().setX(-1.95), pts[i + 1].clone().setX(-1.95), 0.72), M.rock);
        b.add(beamBetween(pts[i].clone().setX(1.95), pts[i + 1].clone().setX(1.95), 0.72), M.rock);
        if (i % 2 === 0) b.add(beamBetween(pts[i].clone().setX(-1.6), pts[i].clone().setX(1.6), 0.5), M.rock);
      }
    }
    // parapets: short runs with gaps, plus iron stubs where the railing was torn away
    for (const [side, runs] of [[-1, WALL_L], [1, WALL_R]] as const) {
      const x = side * 2.85;
      for (const [z0, z1] of runs) {
        b.add(boxGeo(V(x - 0.17, D0, z0), V(x + 0.17, D0 + 0.5, z1), 2), M.rock);
        b.add(boxGeo(V(x - 0.24, D0 + 0.5, z0), V(x + 0.24, D0 + 0.62, z1), 2), M.cope);
      }
      for (const z of [-16.2, -9.1, 5.9, 13.6]) b.add(boxGeo(V(x - 0.05, D0, z - 0.05), V(x + 0.05, D0 + 0.34, z + 0.05), 0), M.iron);
    }
    for (const [x, y, z, sz] of RUBBLE) b.add(boxGeo(V(x - sz, D0 + y - sz, z - sz), V(x + sz, D0 + y + sz, z + sz), 2), M.rock);

    // ---- broken pillars in the gorge ----
    for (let i = 0; i < PILLARS.length; i++) {
      const [px, pz, ty, r, tp] = PILLARS[i];
      const top = D0 + ty, bot = FLOOR - 2;
      const g = new THREE.CylinderGeometry(r * tp, r, top - bot, 7, 1);
      b.add(g, M.cliff, new THREE.Matrix4().makeTranslation(px, (top + bot) / 2, pz));
      // a sheared cap so the break reads as a break, not a cut cylinder
      const cap = new THREE.BoxGeometry(r * 2.0, 0.55, r * 2.0);
      cap.applyMatrix4(new THREE.Matrix4().makeRotationZ(0.14 + 0.2 * hh(i, 3)));
      b.add(cap, M.rock, new THREE.Matrix4().makeTranslation(px, top + 0.16, pz));
    }
    // collapsed free-standing arch, off to screen left: a semicircle with the last two voussoirs gone
    {
      const ax = -27.5, NA = 12;
      for (let i = 0; i < NA - 2; i++) {
        const u0 = i / NA, u1 = (i + 1) / NA;
        const p = (u: number) => V(ax + 1.5 * Math.sin(u * 2.3), D0 - 5.5 + 11.5 * Math.sin(u * Math.PI * 0.92), -14.5 + 29 * u);
        b.add(beamBetween(p(u0), p(u1), 1.25), M.cliff);
      }
      b.add(boxGeo(V(ax - 2.2, D0 - 9.5, -17.6), V(ax + 2.2, D0 - 4.6, -13.2), 2), M.cliff);
    }

    b.build(R);

    // ---- clifftop dressing from the Kenney kit (entirely optional) ----
    for (let i = 0; i < 46; i++) {
      const names = Object.keys(kit);
      if (!names.length) break;
      const s = i % 2 ? 1 : -1, x = (hh(i, 21) - 0.5) * 340;
      const ei = Math.max(0, Math.min(NXC - 1, Math.round(((x + GX) / (2 * GX)) * (NXC - 1))));
      const z = s * (edgeAt(ei) + RIM + 4 + hh(i, 22) * 150);
      if (Math.abs(x) < 9 && Math.abs(z) < DECK_Z + 6) continue;      // keep the bridge approaches clear
      const o = kitClone(kit, names[i % names.length], 1.1 + hh(i, 23) * 1.5);
      if (!o) continue;
      o.position.set(x, D0 + 1.4 + (Math.abs(z) / FAR) * 0.7, z);
      o.rotation.y = hh(i, 24) * Math.PI * 2;
      R.add(o);
    }

    // ---- the river at the bottom of the gorge (same shader as the bridge template, moved down to the gorge floor) ----
    const wNear = waterNear(), wFar = waterFar();
    for (const tx of [wNear, wFar]) { tx.colorSpace = THREE.NoColorSpace; tx.anisotropy = 16; tx.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.42, 0.46, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
    };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    waterM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.WU);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", WATER_DECL)
        .replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "duelRiver1";
    // the water reaches under both cliff faces (they lean out to |z| ~ 22 at the bottom), so no gap shows at the foot
    const wm = new THREE.Mesh(quadY(-GX, GX, -40, 40, 1, 1, FLOOR), waterM);
    wm.receiveShadow = true;
    R.add(wm);

    // ---- gorge mist (two bands below the deck) and thin dust haze along the deck ----
    const mistT = mistTex(), dustT = dustTex();
    for (let i = 0; i < 16; i++) {
      const band = i < 9 ? 0 : 1;
      const x = (hh(i, 31) - 0.5) * (band ? 160 : 90);
      const z = (hh(i, 32) - 0.5) * (band ? 26 : 22);
      const y = band ? D0 - 46 - hh(i, 33) * 8 : D0 - 24 - hh(i, 33) * 10;
      const w = band ? 46 + hh(i, 34) * 30 : 26 + hh(i, 34) * 18, h = w * 0.42;
      const base = band ? 0.62 : 0.48;
      const mat = new THREE.MeshBasicMaterial({ map: mistT, transparent: true, depthWrite: false, opacity: base, side: THREE.DoubleSide });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      m.layers.set(NOINK); m.renderOrder = 2; m.frustumCulled = false;
      this.mist.push({ m, mat, x, y, z, w, h, k: hh(i, 36), base, sp: 0.4 + 0.5 * hh(i, 35) });
      R.add(m);
    }
    // dust sits just outside the parapets (|x| 4.5), never inside the fighting strip
    for (let i = 0; i < 4; i++) {
      const x = (i % 2 ? 1 : -1) * 4.5, z = -15 + i * 10;
      const mat = new THREE.MeshBasicMaterial({ map: dustT, transparent: true, depthWrite: false, opacity: 0.35, side: THREE.DoubleSide });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      m.layers.set(NOINK); m.renderOrder = 2; m.frustumCulled = false;
      this.mist.push({ m, mat, x, y: D0 + 0.45, z, w: 5.0, h: 1.2, k: hh(i, 41), base: 0.35, sp: 0.12 });
      R.add(m);
    }
  }

  /** camera-relative sun, frozen per shot: the shot's mean view direction turned by az toward screen right, lifted by el */
  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const ss = s as ShotDef & { sunAz?: number; sunEl?: number };
    const az = THREE.MathUtils.degToRad(ss.sunAz ?? SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(ss.sunEl ?? SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az); // screen right = (-fz, fx)
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], d = drainAt(t);
    this.drain = d;
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK); // sky, clouds, mist and sun sprites live on the no-ink layer but are still rendered

    // ---- light rig: camera-relative sun frozen per shot, two-tone uniforms pulled toward neutral by the drain ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    desat(this.hemi.color, 0.8 * d); desat(this.hemi.groundColor, 0.8 * d);
    this.sun.color.set(L.sunCol); desat(this.sun.color, 0.75 * d);
    this.sun.intensity = L.sunI * (1 - 0.45 * d);
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30); // el 7: a 1.7 m card throws a ~14 m shadow
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0; // not used by the two-tone shading
    TONE.uLitCol.value.set(...mix3(L.lit, DRAIN_LIT, d));
    TONE.uShadeCol.value.set(...mix3(L.shade, DRAIN_SHADE, d));
    TONE.uShadeLift.value.set(...mix3(L.lift, DRAIN_LIFT, d));
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...mix3(K.bounce, [0, 0, 0], d));
    TONE.uSat.value = K.sat * lerp(1, 0.28, d);
    CHAR.uCharTint.value.set(...mix3(L.charTint, DRAIN_TINT, d)); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...mix3(L.sideTint, DRAIN_SIDE, d));

    // ---- sky, fog, sun disc + halo, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => desat(untone(h, su["c" + i].value) ?? su["c" + i].value, 0.8 * d));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); desat(this.fog.color, 0.8 * d);
    this.fog.near = lerp(L.fogNear, 16, d); this.fog.far = lerp(L.fogFar, 150, d);
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = showSun;
    this.sunHalo.visible = showSun && d < 0.98;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      (this.sunDisc.material as THREE.SpriteMaterial).color.setRGB(lerp(6.0, 4.2, d), lerp(4.4, 4.2, d), lerp(2.4, 4.2, d));
      this.sunHalo.position.copy(this.sunDisc.position);
      this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3 * (1 - d));
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
      mat.opacity = 1 - 0.35 * d;
    }

    // ---- river colours (on-screen targets, tone-map-inverted, drained) ----
    const W = this.WU, wc = K.water;
    for (const [key, hex] of [["wNearC", wc.near], ["wMidC", wc.mid], ["wFarC", wc.far], ["wCrest", wc.crest], ["wTrough", wc.trough]] as const) {
      const col = W[key].value as THREE.Color;
      untone(hex, col); desat(col, 0.75 * d);
    }
    untone(wc.glint, W.wGlint.value); (W.wGlint.value as THREE.Color).multiplyScalar(1 - 0.85 * d);
    (W.wShade.value as THREE.Vector3).set(...wc.shade); W.wTime.value = t;

    // ---- mist and dust: yaw-only billboards drifting along the gorge, thicker under Dead Calm ----
    for (const ms of this.mist) {
      const ph = (t * ms.sp + ms.k * 60) % 60;            // 60 m drift loop
      const edge = Math.sin((Math.PI * ph) / 60);          // fades in and out at the loop ends, no popping
      const x = ms.x + ph - 30;
      ms.m.position.set(x, ms.y, ms.z);
      ms.m.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - ms.z), 0);
      ms.m.scale.set(ms.w, ms.h, 1);
      ms.mat.opacity = Math.min(1, ms.base * (1 + 0.85 * d)) * edge;
    }

    // ---- cast + effects (duelcast.ts owns fighters, FX and the per-shot FOREGROUND props) ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const camInfo: CamInfo = { pos: cam.position, right, sun: sunDir };
    const st = duelStage(id, t, camInfo);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);  // convention 2: uniform scale, mirror = renderer flip
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;                    // golden: real card silhouettes
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const fe = this.fx(fi++);
      fe.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      fe.use(!!p.soft);
      fe.mesh.visible = true;
      fe.mesh.position.set(p.x, p.y, p.z);
      // convention 1: flat cards lie face-up with a compass rot; everything else is a full billboard
      if (p.flat) fe.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { fe.mesh.quaternion.copy(cam.quaternion); fe.mesh.rotateZ(p.rot ?? 0); }
      fe.mesh.scale.set(p.w, p.h, 1);
      fused.push(fe);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const fe of fused) fe.bind();
    return focus;
  }
}

const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));       // depression angle of the view ray
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);         // 1 at the horizon .. 0 at 24 deg down
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.35 * wTime, 0.0);           // slow river along +x, down the gorge
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.6);
  wc = mix(wc, wCrest, mk.r * 0.7);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;
