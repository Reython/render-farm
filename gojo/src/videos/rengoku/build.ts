// Static scenery for the gate build: a plain studio floor for the character sheet, and a minimal
// Mugen-Train night set for the S1 test shot (ground, gravel platform, the train as a dark massed
// silhouette with a few lit windows, hills, rocks, a signal post). Painterly depth comes from the
// sky gradient, fog and the moon halo in world.ts; the set itself stays simple and readable.
// Gate 4: the big surfaces carry paint.ts-style canvas textures (speckled gravel, a paneled train
// side with a lit-window row) instead of flat colour, and the set palette is lifted so the two
// figures read against it at phone size.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone } from "./shade";
import { ctex } from "./paint";

// ---------------- canvas textures (paint.ts ctex pattern, as the Egypt set's stone/sand) ----------------
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r);
  g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r);
  g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r);
  g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.closePath();
};
const gravelTex = (key: string, base: string, speck: string[], repeat: number) => {
  const t = ctex(key, 512, 512, (g, r) => {
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = speck[Math.floor(r() * speck.length)];
      const s = 1 + r() * 3.2;
      g.fillRect(r() * 512, r() * 512, s, s * (0.6 + r() * 0.7));
    }
    for (let i = 0; i < 130; i++) {
      g.fillStyle = speck[Math.floor(r() * speck.length)];
      g.beginPath(); g.ellipse(r() * 512, r() * 512, 3 + r() * 5, 2 + r() * 3.5, r() * 3, 0, Math.PI * 2); g.fill();
    }
  });
  t.repeat.set(repeat, repeat);
  return t;
};
/** one train-car side: paneled steel, rivets, grime, and a window row (mostly dark, a couple lit warm) */
const trainSideTex = () => ctex("trainSide", 1024, 256, (g, r) => {
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#27334e"); grad.addColorStop(0.55, "#1f2a42"); grad.addColorStop(1, "#182238");
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = "rgba(6,9,16,0.55)";
  for (let x = 0; x <= 1024; x += 128) g.fillRect(x - 2, 0, 4, 256);
  g.fillStyle = "rgba(160,180,220,0.16)";
  for (let x = 64; x < 1024; x += 128) for (let y = 18; y < 250; y += 34) {
    g.beginPath(); g.arc(x + (y % 68 ? 52 : -52), y, 2.2, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 46; i++) {
    g.fillStyle = `rgba(8,10,18,${0.05 + r() * 0.1})`;
    g.fillRect(r() * 1024, 120 + r() * 60, 3 + r() * 9, 60 + r() * 70);
  }
  const win = (x: number, lit: boolean) => {
    g.fillStyle = "#0a0e18"; rr(g, x, 58, 86, 62, 9); g.fill();
    if (lit) {
      const wg = g.createRadialGradient(x + 43, 89, 6, x + 43, 89, 62);
      wg.addColorStop(0, "#ffe3ae"); wg.addColorStop(0.55, "#ffc978"); wg.addColorStop(1, "#c07f2e");
      g.fillStyle = wg; rr(g, x + 5, 63, 76, 52, 7); g.fill();
      g.fillStyle = "rgba(90,50,10,0.65)"; g.fillRect(x + 40, 63, 5, 52);
    } else {
      g.fillStyle = "rgba(140,170,230,0.13)"; rr(g, x + 6, 64, 74, 24, 6); g.fill();
      g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(x + 40, 63, 5, 52);
    }
    g.strokeStyle = "rgba(190,205,240,0.28)"; g.lineWidth = 2.5; rr(g, x, 58, 86, 62, 9); g.stroke();
  };
  for (let i = 0; i < 8; i++) win(36 + i * 122, i === 1 || i === 5);
  g.fillStyle = "rgba(4,6,10,0.5)"; g.fillRect(0, 216, 1024, 40);
});

export type Kit = Record<string, THREE.Object3D>;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------- materials (shared, cached; two-tone patched like the rest of the world) ----------------
const mats = new Map<string, THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(make())); mats.set(key, m); }
  return m;
};

// ---------------- geometry helpers ----------------
const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};
export const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u1 = 1, v1 = 1, u0 = 0, v0 = 0) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
};
/** axis box from min to max */
export const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z], [x1, y1, z1] = [max.x, max.y, max.z];
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0)),
  ];
  if (bottom) faces.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1)));
  return mergeGeometries(faces, false);
};
/** collects pieces by material and merges them into one static mesh per material */
export class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal)); else x.computeVertexNormals();
    x.setAttribute("uv", src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x); else this.g.set(mat, [x]);
  }
  build(parent: THREE.Object3D) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.receiveShadow = true;
      parent.add(mesh);
    }
  }
}
const M4 = (x = 0, y = 0, z = 0, ry = 0, rz = 0, s = 1) => {
  const m = new THREE.Matrix4();
  m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), new THREE.Vector3(s, s, s));
  return m;
};

// ---------------- the sheet set: one plain floor ----------------
export const buildSheetSet = (): THREE.Group => {
  const g = new THREE.Group();
  const b = new Batch();
  b.add(boxGeo(V(-400, -0.05, -400), V(400, 0, 400)), lam("sheetFloor", () => ({ color: "#b4bac3" })));
  b.build(g);
  return g;
};

// ---------------- the night set ----------------
export const buildNightSet = (): THREE.Group => {
  const g = new THREE.Group();
  const ground = lam("nightGround", () => ({ map: gravelTex("nightGroundTex", "#252c3e", ["#313a52", "#1d2434", "#3a4560", "#171d2b"], 30) }));
  const gravel = lam("nightGravel", () => ({ map: gravelTex("nightGravelTex", "#283044", ["#35405a", "#202839", "#414d6b", "#1a2130"], 6) }));
  const trainBody = lam("trainBody", () => ({ map: trainSideTex() }));
  const trainPlain = lam("trainPlain", () => ({ color: "#232f47" }));
  const trainRoof = lam("trainRoof", () => ({ color: "#141a29" }));
  const steel = lam("railSteel", () => ({ color: "#55617c" }));
  const rockM = lam("nightRock", () => ({ color: "#2a3450" }));
  const hillM = lam("nightHill", () => ({ color: "#16223c" }));
  const woodM = lam("nightWood", () => ({ color: "#4a3a2a" }));
  const winDark = lam("winDark", () => ({ color: "#0b0f16" }));
  const winLit = lam("winLit", () => ({ color: "#6b551f", emissive: "#ffc978", emissiveIntensity: 0.55 }));
  const lampRed = lam("lampRed", () => ({ color: "#571f16", emissive: "#e0402a", emissiveIntensity: 0.8 }));

  const b = new Batch();
  // ground + the gravel bed the fight stands on + the raised track platform
  b.add(boxGeo(V(-160, -0.06, -160), V(160, 0, 160)), ground);
  b.add(new THREE.CircleGeometry(15, 36).rotateX(-Math.PI / 2), gravel, M4(0, 0.012, 0));
  b.add(boxGeo(V(-34, 0, -13.6), V(30, 0.55, -8.4)), gravel);
  // rails + sleepers
  for (const rz of [-10.15, -11.55]) b.add(boxGeo(V(-34, 0.55, rz - 0.07), V(30, 0.66, rz + 0.07)), steel);
  for (let x = -33; x <= 29; x += 1.7) b.add(boxGeo(V(x, 0.55, -12.35), V(x + 0.5, 0.62, -9.35)), woodM);
  // ---- the train: locomotive + three cars, one car slightly derailed ----
  const car = (x0: number, x1: number, tilt = 0, dy = 0) => {
    const m = M4((x0 + x1) / 2, dy, -11, 0, tilt);
    const w = x1 - x0;
    b.add(boxGeo(V(-w / 2, 0.66, -1.3), V(w / 2, 3.9, 1.3)), trainBody, m);
    b.add(boxGeo(V(-w / 2 - 0.18, 3.9, -1.45), V(w / 2 + 0.18, 4.14, 1.45)), trainRoof, m);
    for (const wx of [-w / 2 + 1.2, 0, w / 2 - 1.2]) // wheels
      b.add(new THREE.CylinderGeometry(0.55, 0.55, 0.24, 14).rotateX(Math.PI / 2), trainRoof, M4((x0 + x1) / 2 + wx, 0.62 + dy, -12.15));
    // (the window row lives in the trainSide texture now — no separate flat window boxes)
  };
  car(-8.5, 0.5); car(1.5, 10.5, 0.035, 0.1); car(11.5, 20.5);
  // locomotive: body + boiler + chimney + cab (plain steel; the cab window stays a lit box)
  b.add(boxGeo(V(-21, 0.66, -12.3), V(-9.5, 3.3, -9.7)), trainPlain);
  b.add(new THREE.CylinderGeometry(1.02, 1.02, 7.2, 18).rotateZ(Math.PI / 2), trainPlain, M4(-16.8, 3.35, -11));
  b.add(new THREE.CylinderGeometry(0.3, 0.46, 1.15, 10), trainRoof, M4(-19.6, 4.85, -11));
  b.add(new THREE.SphereGeometry(0.62, 12, 8), trainRoof, M4(-15.2, 4.42, -11));
  b.add(boxGeo(V(-11.8, 0.66, -12.45), V(-8.8, 4.7, -9.55)), trainPlain);
  b.add(boxGeo(V(-11.5, 3.3, -9.52), V(-9.1, 4.1, -9.48)), winLit);
  for (const wx of [-19.5, -12.5]) b.add(new THREE.CylinderGeometry(0.62, 0.62, 0.26, 14).rotateX(Math.PI / 2), trainRoof, M4(wx, 0.66, -12.15));
  // hills on the horizon
  b.add(new THREE.SphereGeometry(34, 20, 12), hillM, M4(-46, -13, -78, 0, 0, 1));
  b.add(new THREE.SphereGeometry(48, 20, 12), hillM, M4(30, -20, -98, 0, 0, 1));
  b.add(new THREE.SphereGeometry(26, 18, 10), hillM, M4(76, -9, -64, 0, 0, 1));
  // rocks scattered at the clearing's edge
  const rocks: [number, number, number, number][] = [[-4.4, 1.2, 0.55, 0.7], [4.3, 0.8, 0.4, 1.9], [-2.7, -3.6, 0.8, 2.8], [4.5, -3.0, 0.65, 0.4], [-4.8, -1.4, 0.45, 1.2], [4.6, 2.6, 0.35, 2.2]];
  for (const [x, z, s, r] of rocks) b.add(new THREE.DodecahedronGeometry(1, 0), rockM, M4(x, s * 0.32, z, r, 0, s));
  // a signal post with a dim red lamp, and fallen planks near the fight
  b.add(new THREE.CylinderGeometry(0.09, 0.11, 4.4, 8), woodM, M4(3.6, 2.2, -4.6));
  b.add(boxGeo(V(2.9, 4.05, -4.72), V(4.3, 4.22, -4.48)), woodM);
  b.add(boxGeo(V(3.42, 3.6, -4.74), V(3.78, 3.96, -4.46)), lampRed);
  b.build(g);
  return g;
};
