// The objects that drop into the footer (components/footer/scene.ts): a mini ṣẹ̀kẹ̀rẹ̀, a gift in
// adire cloth, two cowries and three beads. Real 3D geometry built in code (no model files),
// lit and a little glossy. No fur and no faces: cowries and the ṣẹ̀kẹ̀rẹ̀ are cultural objects.
// Imported only by the footer's scene module, which is loaded on demand, so three.js never
// reaches another route's bundle.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { COLORS } from "./brand";

/** The brand colours (lib/brand.ts), plus the objects' own natural tones (gourd, ivory, the slit). */
const C = {
  gourd: "#B9763A",
  persimmon: COLORS.persimmon,
  cloud: COLORS.cloud,
  gold: COLORS.gold,
  indigo: COLORS.indigo,
  ivory: "#F3EAD7",
  slit: "#2A1A12",
};

export type ObjectId = "shekere" | "gift" | "cowrie" | "bead" | "barrel" | "gold" | "cowrie-small";

export type FooterObject = {
  id: ObjectId;
  /** Relative size (the reference's critter size) */
  k: number;
  /** Landing sound: a "clack" for beads and cowries, a soft thud for the gift and the gourd */
  land: "clack" | "thud";
  /** Built at about one unit across; the scene scales it to the stage */
  build: (lite: boolean) => THREE.Group;
  /** Resting turn, so the two cowries don't look identical */
  yaw: number;
};

/** Glossy where the device can afford it (MeshPhysicalMaterial), plain standard where not. */
function mat(lite: boolean, color: string, opts: { rough?: number; metal?: number; coat?: number; flat?: boolean; map?: THREE.Texture } = {}) {
  const base = { color: new THREE.Color(color), roughness: opts.rough ?? 0.45, metalness: opts.metal ?? 0, flatShading: opts.flat ?? false, map: opts.map ?? null };
  return lite ? new THREE.MeshStandardMaterial(base) : new THREE.MeshPhysicalMaterial({ ...base, clearcoat: opts.coat ?? 0.3, clearcoatRoughness: 0.25 });
}

/** Centre a group on the origin and scale it so its larger side is one unit. */
function normalise(g: THREE.Group) {
  const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  const wrap = new THREE.Group();
  g.position.sub(mid);
  wrap.add(g);
  wrap.scale.setScalar(1 / Math.max(size.x, size.y));
  return wrap;
}

// ---- 1. the mini ṣẹ̀kẹ̀rẹ̀: a lathed gourd netted with beads ----
function shekere(lite: boolean) {
  // gourd profile (radius, height): a round body narrowing to a short neck
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, a = -Math.PI / 2 + t * Math.PI * 0.86; // round body
    pts.push(new THREE.Vector2(Math.max(0.001, Math.cos(a) * 0.46), Math.sin(a) * 0.46));
  }
  pts.push(new THREE.Vector2(0.2, 0.42), new THREE.Vector2(0.15, 0.56), new THREE.Vector2(0.14, 0.7), new THREE.Vector2(0.16, 0.74), new THREE.Vector2(0.001, 0.75));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), mat(lite, C.gourd, { rough: 0.5, coat: 0.5 }));
  const g = new THREE.Group();
  g.add(body);
  // ~140 beads over the body (not the neck), one InstancedMesh, in persimmon, cloud and gold
  const colours = [C.persimmon, C.cloud, C.gold].map((c) => new THREE.Color(c));
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.034, 10, 8), mat(lite, "#ffffff", { rough: 0.25, coat: 1 }), 154);
  const sampler = new MeshSurfaceSampler(body).build(), p = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Matrix4();
  let placed = 0, guard = 0;
  while (placed < 140 && guard++ < 5000) {
    sampler.sample(p, n);
    if (p.y > 0.3) continue;
    m.makeTranslation(p.x + n.x * 0.02, p.y + n.y * 0.02, p.z + n.z * 0.02);
    beads.setMatrixAt(placed, m);
    beads.setColorAt(placed, colours[placed % 3]);
    placed++;
  }
  // a collar of 14 beads where the neck meets the body
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    m.makeTranslation(Math.cos(a) * 0.235, 0.36, Math.sin(a) * 0.235);
    beads.setMatrixAt(placed, m);
    beads.setColorAt(placed, colours[i % 2 ? 2 : 0]);
    placed++;
  }
  beads.count = placed;
  g.add(beads);
  g.rotation.z = -0.18; // leaning, as the hero's does
  return normalise(g);
}

// ---- 2. the gift, wrapped in adire ----
let adire: THREE.CanvasTexture | null = null;
function adireTexture() {
  if (adire) return adire;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  if (x) {
    x.fillStyle = C.indigo;
    x.fillRect(0, 0, 256, 256);
    x.strokeStyle = "rgba(244,241,234,.85)";
    x.fillStyle = "rgba(244,241,234,.9)";
    x.lineWidth = 5;
    for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) {
      const cx = 32 + q * 64, cy = 32 + r * 64;
      x.beginPath(); x.arc(cx, cy, 20, 0, Math.PI * 2); x.stroke();
      x.beginPath(); x.arc(cx, cy, 6, 0, Math.PI * 2); x.fill();
      for (const [dx, dy] of [[32, 0], [0, 32]]) { x.beginPath(); x.arc(cx + dx, cy + dy, 3, 0, Math.PI * 2); x.fill(); }
    }
  }
  adire = new THREE.CanvasTexture(c);
  adire.colorSpace = THREE.SRGBColorSpace;
  adire.wrapS = adire.wrapT = THREE.RepeatWrapping;
  return adire;
}
function gift(lite: boolean) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(1, 0.85, 0.85, 6, 0.08), mat(lite, "#ffffff", { rough: 0.6, coat: 0.15, map: adireTexture() })));
  const ribbon = mat(lite, C.persimmon, { rough: 0.35, coat: 0.6 });
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.87, 0.14), ribbon));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.87, 0.87), ribbon));
  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 10, 24), ribbon);
    loop.position.set(side * 0.14, 0.5, 0);
    loop.rotation.set(0, 0, side * 0.5);
    loop.scale.set(1, 1, 0.55);
    g.add(loop);
  }
  g.rotation.set(0.12, -0.35, 0);
  return normalise(g);
}

// ---- 3 and 7. cowries, the aperture (the toothed slit) facing the viewer ----
function cowrie(lite: boolean) {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 28), mat(lite, C.ivory, { rough: 0.25, coat: 0.8 }));
  shell.scale.set(1, 0.62, 0.45);
  g.add(shell);
  const slit = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.66, 6, 12), mat(lite, C.slit, { rough: 0.6, coat: 0 }));
  slit.rotation.z = Math.PI / 2;
  slit.scale.set(1, 1, 0.6);
  slit.position.z = 0.205;
  g.add(slit);
  const tooth = new THREE.SphereGeometry(0.03, 8, 6), teethMat = mat(lite, C.cloud, { rough: 0.3, coat: 0.6 });
  for (const side of [-1, 1]) for (let i = 0; i < 11; i++) {
    const x = -0.32 + (i / 10) * 0.64, t = new THREE.Mesh(tooth, teethMat);
    t.position.set(x, side * 0.05, 0.2 - Math.abs(x) * 0.08);
    t.scale.set(0.7, 1.2, 0.8);
    g.add(t);
  }
  return normalise(g);
}

// ---- 4. a round persimmon bead, its hole facing out ----
function bead(lite: boolean) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 36, 24), mat(lite, C.persimmon, { rough: 0.15, coat: 1 })));
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 20), mat(lite, C.slit, { rough: 0.8, coat: 0 }));
  hole.rotation.x = Math.PI / 2;
  hole.position.z = 0.47;
  g.add(hole);
  g.rotation.set(0.25, 0.3, 0);
  return normalise(g);
}

// ---- 5. an indigo barrel bead with two gold bands ----
function barrel(lite: boolean) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.5, 8, 24), mat(lite, C.indigo, { rough: 0.3, coat: 0.8 }));
  body.rotation.z = Math.PI / 2;
  g.add(body);
  for (const x of [-0.2, 0.2]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.302, 0.026, 8, 36), mat(lite, C.gold, { rough: 0.3, metal: 0.7, coat: 0.4 }));
    band.rotation.y = Math.PI / 2;
    band.position.x = x;
    g.add(band);
  }
  g.rotation.set(0.2, 0.25, 0);
  return normalise(g);
}

// ---- 6. a faceted gold bead ----
function gold(lite: boolean) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), mat(lite, C.gold, { rough: 0.3, metal: 0.8, coat: 0.5, flat: true })));
  return normalise(g);
}

/** Left to right. Phones (a stage under 640 px) leave out the small cowrie. */
export const FOOTER_OBJECTS: FooterObject[] = [
  { id: "shekere", k: 1.35, land: "thud", build: shekere, yaw: 0 },
  { id: "gift", k: 1.15, land: "thud", build: gift, yaw: 0 },
  { id: "cowrie", k: 0.85, land: "clack", build: cowrie, yaw: -0.12 },
  { id: "bead", k: 0.75, land: "clack", build: bead, yaw: 0 },
  { id: "barrel", k: 0.8, land: "clack", build: barrel, yaw: 0 },
  { id: "gold", k: 0.7, land: "clack", build: gold, yaw: 0.2 },
  { id: "cowrie-small", k: 0.7, land: "clack", build: cowrie, yaw: 0.32 },
];

export const objectsFor = (stageWidth: number) => (stageWidth < 640 ? FOOTER_OBJECTS.filter((o) => o.id !== "cowrie-small") : FOOTER_OBJECTS);

/** Half the on-screen width and height of a built object at its resting turn (the reference's halfWidth). */
export function halfExtents(g: THREE.Object3D) {
  g.updateMatrixWorld(true);
  const size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
  return { w: size.x / 2, h: size.y / 2 };
}
