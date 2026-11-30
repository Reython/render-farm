// The whole place as one three.js group: sky dome, sea, sea stacks, cliff shelf, haze, lights and the two
// fighters as cast.ts Actors fed by a cast.ts Pool. update(shot, f, cam) poses everything for one frame.
// Mirrors world.ts's responsibilities without its bridge geometry or its Kenney GLB kit.
import * as THREE from "three";
import { Pool, Actor, Fx, SU } from "../../cast";
import { NOINK } from "../../ink";
import { TONE, CHAR, twoTone, untone } from "../../shade";
import { ctex, rng } from "../../paint";
import { Pen } from "../../toon";
import { drawGojo, drawAizen, drawEye } from "./fighters";
import { PRESETS, SKY, SEA } from "./look";
import {
  ShotDef, GX, AX, SEA_Y, HORIZON, SUN_WORLD,
  gojoPose, aizenPose, visible, eyeAt, clamp01,
} from "./story";

/** drawing resolution: 600 x 1000 design units at scale k. Close shots get the big canvas. */
const TIER_NEAR: [number, number, number] = [1080, 1800, 1.8];
const TIER_FAR: [number, number, number] = [480, 800, 0.8];

const skyTexture = (light: "golden" | "void") => {
  const stops = SKY[light];
  return ctex(`ga-sky-${light}`, 4, 512, (g) => {
    const grad = g.createLinearGradient(0, 512, 0, 0); // v = 0 at the bottom of the dome
    for (let i = 0; i < stops.c.length; i++) {
      // elevation in degrees mapped onto the lower-to-upper half of the dome
      const t = clamp01((stops.e[i] + 10) / 100);
      grad.addColorStop(t, stops.c[i]);
    }
    grad.addColorStop(0, stops.c[0]);
    grad.addColorStop(1, stops.c[stops.c.length - 1]);
    g.fillStyle = grad;
    g.fillRect(0, 0, 4, 512);
  });
};

const rockTexture = () =>
  ctex("ga-rock", 512, 512, (g, r) => {
    g.fillStyle = "#6b5565";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 180; i++) {
      const x = r() * 512;
      const y = r() * 512;
      g.fillStyle = r() > 0.5 ? "rgba(58,42,63,0.5)" : "rgba(146,122,150,0.35)";
      g.beginPath();
      g.ellipse(x, y, 8 + r() * 26, 5 + r() * 15, r() * 3, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 26; i++) {
      const y = r() * 512;
      g.strokeStyle = "rgba(40,30,44,0.4)";
      g.lineWidth = 2 + r() * 3;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(170, y + 14, 330, y - 14, 512, y + (r() - 0.5) * 18);
      g.stroke();
    }
  });

const stackTexture = () =>
  ctex("ga-stack", 256, 512, (g, r) => {
    g.fillStyle = "#56415c";
    g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(47,34,56,0.55)" : "rgba(122,96,128,0.3)";
      g.beginPath();
      g.ellipse(r() * 256, r() * 512, 6 + r() * 18, 4 + r() * 10, 0, 0, 7);
      g.fill();
    }
  });

export class Arena {
  readonly root = new THREE.Group();
  private pool = new Pool();
  private gojo: Actor;
  private aizen: Actor;
  private eye: Fx;
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh;
  private seaMat: THREE.MeshLambertMaterial;
  private band: THREE.Mesh;
  private haze: THREE.Mesh[] = [];
  private fog = new THREE.Fog("#ffc47c", 60, 620);
  private rseed = rng(91);

  constructor() {
    const rockMat = twoTone(new THREE.MeshLambertMaterial({ map: rockTexture() }));
    const stackMat = twoTone(new THREE.MeshLambertMaterial({ map: stackTexture() }));

    // cliff shelf: the fighters stand on top, y = 0
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(26, 1.6, 14), rockMat);
    shelf.position.set(0, -0.8, -1.5);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    this.root.add(shelf);

    // broken front lip, so the edge is not a straight box line against the sea
    for (let i = 0; i < 7; i++) {
      const w = 1.2 + this.rseed() * 2.4;
      const lip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9 + this.rseed() * 0.7, 1.4), rockMat);
      lip.position.set(-9 + i * 3 + this.rseed(), -0.5 - this.rseed() * 0.4, 5.2 + this.rseed() * 0.6);
      lip.rotation.z = (this.rseed() - 0.5) * 0.14;
      lip.castShadow = true;
      lip.receiveShadow = true;
      this.root.add(lip);
    }

    // three sea stacks for depth
    const stacks: [number, number, number][] = [[-18, 44, 7], [21, 180, 16], [-34, 420, 30]];
    stacks.forEach(([x, z, h], i) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(h * 0.28, h, 5, 1), stackMat);
      m.position.set(x, SEA_Y + h / 2, -z);
      m.rotation.y = i * 0.7;
      m.castShadow = false;
      m.receiveShadow = true;
      this.root.add(m);
    });

    // sea: one plane, one warm specular band, no reflections
    this.seaMat = twoTone(new THREE.MeshLambertMaterial({ color: "#1e3a6e" }));
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), this.seaMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, SEA_Y, -400);
    sea.receiveShadow = false;
    this.root.add(sea);

    this.band = new THREE.Mesh(
      new THREE.PlaneGeometry(1100, 70),
      new THREE.MeshBasicMaterial({ color: "#ffd9a0", transparent: true, opacity: 0.5, depthWrite: false, fog: false, toneMapped: false }),
    );
    this.band.rotation.x = -Math.PI / 2;
    this.band.position.set(0, SEA_Y + 0.1, -HORIZON * 0.55);
    this.band.layers.set(NOINK);
    this.root.add(this.band);

    // sky dome. toneMapped false so the painted stops land on screen exactly as written: that is what
    // shade.ts untone() is for in world.ts, and skipping the tone map is the simpler equivalent here.
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(1400, 32, 24),
      new THREE.MeshBasicMaterial({ map: skyTexture("golden"), side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false }),
    );
    this.sky.layers.set(NOINK);
    this.root.add(this.sky);

    // haze cards, parallax only
    for (let i = 0; i < 4; i++) {
      const h = new THREE.Mesh(
        new THREE.PlaneGeometry(340, 46),
        new THREE.MeshBasicMaterial({ color: "#ffd2a8", transparent: true, opacity: 0.16, depthWrite: false, fog: false, toneMapped: false }),
      );
      h.position.set(-120 + i * 95, -12 + i * 5, -120 - i * 110);
      h.layers.set(NOINK);
      this.haze.push(h);
      this.root.add(h);
    }

    // lights. Directional light 0 is the sun and the only shadow caster: shade.ts LFB and cardshade.ts both
    // read directionalLights[0], so it must be added first and must have castShadow true.
    this.sun = new THREE.DirectionalLight("#ffab5e", 5.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 80;
    this.sun.shadow.camera.left = -18;
    this.sun.shadow.camera.right = 18;
    this.sun.shadow.camera.top = 14;
    this.sun.shadow.camera.bottom = -6;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.03;
    this.root.add(this.sun);
    this.root.add(this.sun.target);

    this.hemi = new THREE.HemisphereLight("#d8b0b8", "#8a6a60", 0.5);
    this.root.add(this.hemi);

    // the cast
    this.gojo = new Actor(this.root);
    this.aizen = new Actor(this.root);
    this.eye = new Fx(this.root);
    this.gojo.mesh.position.set(GX, 0, 0);
    this.aizen.mesh.position.set(AX, 0, 0);
  }

  /** copy a preset into the shared TONE and CHAR uniform objects, the way world.ts does every frame */
  private applyPreset(light: "golden" | "void") {
    const L = PRESETS[light];
    TONE.uLitCol.value.set(L.lit[0], L.lit[1], L.lit[2]);
    TONE.uShadeCol.value.set(L.shade[0], L.shade[1], L.shade[2]);
    TONE.uShadeLift.value.set(L.lift[0], L.lift[1], L.lift[2]);
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uTerm.value = L.term;
    TONE.uSat.value = light === "golden" ? 1.1 : 0.95;
    TONE.uBounce.value.set(0.04, 0.02, 0.0);

    CHAR.uCharTint.value.set(L.charTint[0], L.charTint[1], L.charTint[2]);
    CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(L.sideTint[0], L.sideTint[1], L.sideTint[2]);

    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;
    this.sun.shadow.bias = L.bias;
    this.sun.shadow.normalBias = L.normalBias;

    this.fog.color.copy(untone(L.fog));
    this.fog.near = L.fogNear;
    this.fog.far = L.fogFar;

    (this.sky.material as THREE.MeshBasicMaterial).map = skyTexture(light);
    (this.sky.material as THREE.MeshBasicMaterial).needsUpdate = true;
    this.seaMat.color.set(SEA[light].near);
    (this.band.material as THREE.MeshBasicMaterial).color.set(SEA[light].band);
    (this.band.material as THREE.MeshBasicMaterial).opacity = light === "golden" ? 0.5 : 0.08;
    for (const h of this.haze) {
      (h.material as THREE.MeshBasicMaterial).opacity = light === "golden" ? 0.16 : 0.0;
    }
  }

  /** pose everything for shot `shot` at frame f. Returns the camera's look target, like World.update does. */
  update(shot: ShotDef, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    this.applyPreset(shot.light);
    scene.fog = this.fog;
    scene.background = null;

    // sun fixed in WORLD space, so the backlight never swings when the camera orbits
    const dir = new THREE.Vector3(SUN_WORLD[0], SUN_WORLD[1], SUN_WORLD[2]).normalize();
    this.sun.target.position.set(0, 1.2, 0);
    this.sun.position.copy(this.sun.target.position).addScaledVector(dir, 42);
    this.sun.target.updateMatrixWorld();

    this.sky.position.copy(cam.position);

    // drifting haze
    this.haze.forEach((h, i) => {
      h.position.x = -120 + i * 95 + ((f * 0.012 * (i + 1)) % 60);
      h.lookAt(cam.position.x, h.position.y, cam.position.z);
    });

    // characters
    const vis = visible(f);
    const eye = eyeAt(f);
    const near = cam.position.distanceTo(new THREE.Vector3(0, 1.2, 0)) < 6.5;
    const tier = near ? TIER_NEAR : TIER_FAR;

    this.gojo.mesh.visible = vis.gojo && !eye;
    this.aizen.mesh.visible = vis.aizen && !eye;
    this.eye.mesh.visible = eye !== null;

    if (this.gojo.mesh.visible) {
      const pose = gojoPose(f);
      this.gojo.r = this.pool.req(`gojo|${pose}`, tier[0], tier[1], tier[2], (p: Pen) => drawGojo(p, pose));
    }
    if (this.aizen.mesh.visible) {
      const pose = aizenPose(f);
      this.aizen.r = this.pool.req(`aizen|${pose}`, tier[0], tier[1], tier[2], (p: Pen) => drawAizen(p, pose));
    }
    if (eye) {
      const iris = eye === "gojo" ? "#9fe8ff" : "#ffe3f2";
      const ring = eye === "gojo" ? "#2ec8ff" : "#ffb7d2";
      this.eye.r = this.pool.req(`eye|${eye}`, 1200, 1200, 2.0, (p: Pen) => drawEye(p, iris, ring));
      this.eye.use(false);
      // the eye card fills the frame: park it on the view axis 1.4 m from the lens
      const fwd = new THREE.Vector3();
      cam.getWorldDirection(fwd);
      this.eye.mesh.position.copy(cam.position).addScaledVector(fwd, 1.4);
      this.eye.mesh.quaternion.copy(cam.quaternion);
      const hgt = 2 * 1.4 * Math.tan((cam.fov * Math.PI) / 360);
      this.eye.mesh.scale.set(hgt * (1080 / 1920), hgt, 1);
    }

    this.pool.flush();
    this.gojo.bind();
    this.aizen.bind();
    if (eye) this.eye.bind();

    // yaw-only billboards, clamped so a gliding camera never flattens the cards
    for (const a of [this.gojo, this.aizen]) {
      if (!a.mesh.visible) continue;
      const dx = cam.position.x - a.mesh.position.x;
      const dz = cam.position.z - a.mesh.position.z;
      a.mesh.rotation.y = Math.max(-0.5, Math.min(0.5, Math.atan2(dx, dz)));
      a.mesh.castShadow = PRESETS[shot.light].actorShadow;
    }
    // scale: cast.ts SU is metres per design unit, so a 1000-unit card is 2.16 m tall.
    // These two are adults at about 1.86 m, which is 1.86 / 2.16 of the design card.
    const k = 1.86 / (1000 * SU);
    this.gojo.mesh.scale.setScalar(k);
    this.aizen.mesh.scale.setScalar(k * 1.02);

    return new THREE.Vector3(0, 1.75, 0);
  }
}
