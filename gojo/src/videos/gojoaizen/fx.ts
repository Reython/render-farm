// Procedural battle effects: Infinity rings, blade ghosts, Blue / Red / Purple, the Hollow Purple beam,
// Kurohitsugi and the Unlimited Void glyph field. Geometry, shaders and additive points only: no footage,
// no sprite files. Everything sits on the NOINK layer so ink.ts never draws a rectangle around a beam.
//
// v3.1: field types pin the Mesh and Points generic parameters, so `material` is a single Material rather
// than `Material | Material[]`. That removes 18 TS2345 errors at their source and needs no casts.
import * as THREE from "three";
import { NOINK } from "../../ink";
import { ShotDef, FxKind, GX, AX, clamp01, smooth, easeOut } from "./story";

/** a mesh whose material is exactly one MeshBasicMaterial */
type Card = THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
/** a point cloud whose material is exactly one PointsMaterial */
type Cloud = THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;

const hdr = (hex: string, mult: number): THREE.Color =>
  new THREE.Color(hex).multiplyScalar(mult);

const additive = (c: THREE.Color, opacity = 0): THREE.MeshBasicMaterial =>
  new THREE.MeshBasicMaterial({
    color: c,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });

/** set opacity on a card or a point cloud. Takes the object, not the material. */
const op = (o: Card | Cloud, v: number): void => {
  o.material.opacity = clamp01(v);
};

const COFFIN_AXES: [number, number, number][] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

export class Fx {
  readonly root = new THREE.Group();

  private rings: Card[] = [];
  private ghosts: Card[] = [];
  private coffin: Card[] = [];
  private blade: Card;
  private pebble: Card;
  private blue: Card;
  private red: Card;
  private purple: Card;
  private beam: Card;
  private trench: Card;
  private barrier: Card;
  private hogyoku: Card;
  private ghostCard: Card;
  private reiatsu: Cloud;
  private glyphs: Cloud;
  private threads: Cloud;

  constructor(parent: THREE.Object3D) {
    this.root.layers.set(NOINK);
    parent.add(this.root);

    // ---- Infinity: three concentric rings around Gojo ----
    for (let i = 0; i < 3; i++) {
      const r: Card = new THREE.Mesh(
        new THREE.TorusGeometry(0.75 + i * 0.42, 0.022, 8, 72),
        additive(hdr("#2ec8ff", 1.8)),
      );
      r.rotation.x = Math.PI / 2.4;
      r.position.set(GX, 1.5, 0);
      r.layers.set(NOINK);
      this.rings.push(r);
      this.root.add(r);
    }

    // ---- the blade held at the throat, and its eight halving ghosts ----
    this.blade = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.035, 0.012),
      additive(hdr("#dfe8f2", 1.3)),
    );
    this.blade.position.set(GX + 1.0, 1.95, 0.02);
    this.blade.layers.set(NOINK);
    this.root.add(this.blade);

    for (let i = 0; i < 8; i++) {
      const b: Card = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.03, 0.01),
        additive(hdr("#dfe8f2", 1.1)),
      );
      b.position.set(GX + 1.4 / 2 ** i, 1.95, 0.02 + 0.015 * i);
      b.layers.set(NOINK);
      this.ghosts.push(b);
      this.root.add(b);
    }

    // ---- the pebble frozen 30 cm from the cheek ----
    this.pebble = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.055, 0),
      new THREE.MeshBasicMaterial({
        color: "#ffd9a0",
        transparent: true,
        opacity: 0,
        fog: false,
      }),
    );
    this.pebble.layers.set(NOINK);
    this.root.add(this.pebble);

    // ---- Aizen's reiatsu: a slow upward drift of pale points ----
    const rp = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) {
      rp[i * 3] = AX + (Math.random() - 0.5) * 1.5;
      rp[i * 3 + 1] = Math.random() * 3.2;
      rp[i * 3 + 2] = (Math.random() - 0.5) * 1.0;
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute("position", new THREE.BufferAttribute(rp, 3));
    this.reiatsu = new THREE.Points(
      rg,
      new THREE.PointsMaterial({
        color: hdr("#f6e8ff", 1.4),
        size: 0.045,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
        fog: false,
      }),
    );
    this.reiatsu.layers.set(NOINK);
    this.root.add(this.reiatsu);

    // ---- Blue, Red, Purple ----
    this.blue = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), additive(hdr("#2ec8ff", 2.2)));
    this.red = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), additive(hdr("#ff5a4c", 2.2)));
    this.purple = new THREE.Mesh(new THREE.SphereGeometry(0.32, 28, 20), additive(hdr("#8a4cff", 4.2)));
    this.blue.position.set(GX - 0.5, 1.5, 0.3);
    this.red.position.set(GX + 0.5, 1.5, 0.3);
    this.purple.position.set(GX, 1.5, 0.3);
    for (const m of [this.blue, this.red, this.purple]) {
      m.layers.set(NOINK);
      this.root.add(m);
    }

    // ---- the Hollow Purple beam: an open cylinder, dark core, glowing rim ----
    this.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.46, 140, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: hdr("#8a4cff", 3.0),
        transparent: true,
        opacity: 0,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    this.beam.rotation.z = Math.PI / 2;
    this.beam.position.set(GX + 70, 1.5, 0.3);
    this.beam.layers.set(NOINK);
    this.root.add(this.beam);

    // ---- the trench the beam cuts into the sea ----
    this.trench = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 820),
      new THREE.MeshBasicMaterial({
        color: hdr("#b06cff", 1.6),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    this.trench.rotation.x = -Math.PI / 2;
    this.trench.position.set(6, -41.8, -400);
    this.trench.layers.set(NOINK);
    this.root.add(this.trench);

    // ---- Kurohitsugi: six planes closing into a box ----
    for (let i = 0; i < 6; i++) {
      const pl: Card = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 4.4),
        new THREE.MeshBasicMaterial({
          color: "#1a0a2e",
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
          fog: false,
          toneMapped: false,
        }),
      );
      pl.layers.set(NOINK);
      this.coffin.push(pl);
      this.root.add(pl);
    }

    // ---- the domain barrier ----
    this.barrier = new THREE.Mesh(
      new THREE.SphereGeometry(30, 32, 24),
      new THREE.MeshBasicMaterial({
        color: "#06040f",
        side: THREE.BackSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    );
    this.barrier.position.set(0, 2, 0);
    this.barrier.layers.set(NOINK);
    this.root.add(this.barrier);

    // ---- the glyph starfield inside the void ----
    const gp = new Float32Array(2400 * 3);
    for (let i = 0; i < 2400; i++) {
      const rad = 6 + Math.random() * 24;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      gp[i * 3] = rad * Math.sin(ph) * Math.cos(th);
      gp[i * 3 + 1] = rad * Math.cos(ph) + 2;
      gp[i * 3 + 2] = rad * Math.sin(ph) * Math.sin(th);
    }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute("position", new THREE.BufferAttribute(gp, 3));
    this.glyphs = new THREE.Points(
      gg,
      new THREE.PointsMaterial({
        color: hdr("#4fd8ff", 2.4),
        size: 0.075,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
        fog: false,
      }),
    );
    this.glyphs.layers.set(NOINK);
    this.root.add(this.glyphs);

    // ---- information threads streaming into Aizen's head ----
    const tp = new Float32Array(300 * 3);
    for (let i = 0; i < 300; i++) {
      const u = i / 300;
      tp[i * 3] = AX * 0.3 + Math.sin(u * 31) * (1 - u) * 5;
      tp[i * 3 + 1] = 2 + Math.cos(u * 17) * (1 - u) * 5;
      tp[i * 3 + 2] = Math.sin(u * 23) * (1 - u) * 5;
    }
    const tg = new THREE.BufferGeometry();
    tg.setAttribute("position", new THREE.BufferAttribute(tp, 3));
    this.threads = new THREE.Points(
      tg,
      new THREE.PointsMaterial({
        color: hdr("#4fd8ff", 2.0),
        size: 0.05,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    this.threads.layers.set(NOINK);
    this.root.add(this.threads);

    // ---- the Hogyoku glow at Aizen's chest ----
    this.hogyoku = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 12),
      additive(hdr("#ff9ad6", 1.6)),
    );
    this.hogyoku.position.set(AX * 0.28, 1.45, 0.18);
    this.hogyoku.layers.set(NOINK);
    this.root.add(this.hogyoku);

    // ---- the dissolving false Aizen ----
    this.ghostCard = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 1.9),
      new THREE.MeshBasicMaterial({
        color: hdr("#ffb7d2", 1.2),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    this.ghostCard.position.set(AX - 1.4, 0.95, 0.2);
    this.ghostCard.layers.set(NOINK);
    this.root.add(this.ghostCard);
  }

  update(shot: ShotDef, f: number): void {
    const has = (k: FxKind) => shot.fx.includes(k);
    const r = f - shot.a;

    // 1. Infinity rings
    const ringOn = has("infRings") ? 1 : 0;
    this.rings.forEach((c, i) => {
      const flare = has("repulse") && r < 10 ? easeOut(r / 10) * 0.5 : 0;
      op(c, ringOn * (0.55 - i * 0.12) * (0.75 + 0.25 * Math.sin(f * 0.12 + i)));
      c.scale.setScalar(1 + 0.04 * Math.sin(f * 0.09 + i * 1.3) + flare);
    });

    // 2, 3. the pebble decelerating asymptotically
    if (has("pebbleStop")) {
      const u = easeOut(clamp01(r / 34));
      op(this.pebble, 1);
      this.pebble.position.set(GX + 2.6 - 2.3 * u, 1.9 + 0.16 * Math.sin(u * 3.1), 0.25);
      this.pebble.rotation.set(f * 0.08, f * 0.05, 0);
    } else {
      op(this.pebble, 0);
    }

    // 4. reiatsu drift
    op(this.reiatsu, has("reiatsu") ? 0.75 : 0);
    this.reiatsu.rotation.y = f * 0.004;

    // 5, 6. the blade at the throat, and the subdivision
    op(this.blade, has("bladeHold") ? 0.95 : 0);
    this.ghosts.forEach((c, i) => {
      op(c, has("subdivide") ? clamp01((r - i * 4) / 6) * (0.9 - i * 0.1) : 0);
    });

    // 7. the blade kicks back off Infinity
    if (has("repulse")) {
      this.blade.position.x = GX + 1.0 + 0.5 * easeOut(clamp01(r / 8));
      op(this.blade, 0.95 * (1 - smooth(r / 24)));
    } else {
      this.blade.position.x = GX + 1.0;
    }

    // 8. the false Aizen dissolving
    op(this.ghostCard, has("ghostDissolve") ? 0.8 * (1 - smooth(r / 26)) : 0);
    this.ghostCard.scale.set(1 + 0.1 * smooth(r / 26), 1, 1);

    // 9, 10, 11. Blue, Red, Purple
    const charging = has("charge");
    const colliding = has("collide");
    op(this.blue, charging ? smooth(r / 40) : colliding ? 1 - smooth(r / 18) : 0);
    op(this.red, charging ? smooth(r / 40) : colliding ? 1 - smooth(r / 18) : 0);
    if (colliding) {
      const k = 1 - smooth(r / 18);
      this.blue.position.x = GX - 0.5 * k;
      this.red.position.x = GX + 0.5 * k;
    } else {
      this.blue.position.x = GX - 0.5;
      this.red.position.x = GX + 0.5;
    }
    op(this.purple, colliding ? smooth((r - 10) / 20) : has("beam") ? 1 - smooth(r / 10) : 0);
    this.purple.scale.setScalar(1 + (colliding ? smooth(r / 40) * 0.5 : 0));

    // 12, 13. the beam and its trench
    op(this.beam, has("beam") ? easeOut(r / 6) * 0.95 : has("trench") ? 0.45 * (1 - smooth(r / 50)) : 0);
    op(
      this.trench,
      has("trench") ? 0.7 * (1 - smooth(r / 54)) : has("beam") ? easeOut((r - 10) / 14) * 0.7 : 0,
    );

    // 14. Kurohitsugi
    this.coffin.forEach((c, i) => {
      const closing = has("coffin");
      const missing = has("coffinMiss");
      op(c, closing ? smooth(r / 24) * 0.95 : missing ? 0.95 * (1 - smooth(r / 20)) : 0);
      const k = closing ? smooth(r / 30) : missing ? 1 : 0;
      const d = 2.2 * (1 - k) + 0.6;
      const ax = COFFIN_AXES[i];
      c.position.set(AX + ax[0] * d, 2.2 + ax[1] * d, ax[2] * d);
      c.lookAt(AX, 2.2, 0);
    });

    // 15, 16. the domain
    const inVoid = has("domainOpen") || has("domainHold");
    op(
      this.barrier,
      has("domainOpen") ? easeOut(r / 10) : inVoid ? 1 : has("domainCollapse") ? 1 - easeOut(r / 8) : 0,
    );
    op(
      this.glyphs,
      has("domainOpen")
        ? easeOut(r / 14) * 0.9
        : inVoid
          ? 0.9
          : has("domainCollapse")
            ? 0.9 * (1 - easeOut(r / 6))
            : 0,
    );
    this.glyphs.rotation.y = f * 0.0016;
    this.glyphs.rotation.x = Math.sin(f * 0.0009) * 0.1;
    this.barrier.scale.setScalar(has("domainOpen") ? 0.2 + 0.8 * easeOut(r / 12) : 1);

    // 17. information threads
    op(this.threads, has("domainHold") && !has("frozen") && !has("hogyokuOut") ? 0.8 : 0);
    this.threads.rotation.y = -f * 0.006;

    // 18. the Hogyoku failing
    const hog = has("hogyokuOut")
      ? 0.9 * (1 - smooth(r / 38)) * (0.6 + 0.4 * Math.sin(f * 0.9))
      : has("frozen")
        ? 0.5 * (0.6 + 0.4 * Math.sin(f * 0.4))
        : 0;
    op(this.hogyoku, hog);
    this.hogyoku.scale.setScalar(0.8 + 0.3 * hog);
  }
}
