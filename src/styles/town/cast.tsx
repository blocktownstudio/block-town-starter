// Town style engine module.
import * as THREE from "three";
import { Effect } from "postprocessing";
import { tex, plastic, box, Look, Person } from "./base";

export const sm = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };

export const cube = () => { const m = box(0.085, 0.085, 0.085, plastic(0xffffff, { roughness: 0.75 }), 0.008); return m; };

/** a gentle saturation lift (the reference sits a little more saturated than our raw render) */
export class SatEffect extends Effect {
  constructor(sat: number) { super("Sat", "uniform float sat; void mainImage(const in vec4 c, const in vec2 uv, out vec4 o) { float l = dot(c.rgb, vec3(0.299, 0.587, 0.114)); o = vec4(mix(vec3(l), c.rgb, sat), c.a); }", { uniforms: new Map([["sat", new THREE.Uniform(sat)]]) }); }
}

/** pop-up reaction props (the reference's ?, lightbulb, hearts): camera-facing sprites */
export const sprite = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, size: number) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(w, h, draw), transparent: true, depthTest: false, toneMapped: false })); m.scale.set(size * (w / h), size, 1); m.renderOrder = 20; return m; };

export const bangBubble = (txt: string) => sprite(256, 256, (g) => { g.fillStyle = "#ffffff"; g.strokeStyle = "#1c1c24"; g.lineWidth = 12; g.beginPath(); g.arc(128, 116, 92, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(96, 196); g.lineTo(70, 248); g.lineTo(140, 204); g.fill(); g.font = "900 130px 'Arial Black'"; g.textAlign = "center"; g.fillStyle = "#e8323c"; g.fillText(txt, 128, 162); }, 0.42);

export const sparkle = () => sprite(128, 128, (g) => { g.fillStyle = "#fff6a8"; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? 14 : 60; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(64, 64, 12, 0, 7); g.fill(); }, 0.12);

/** FIZZ vending machine (dresses the bench shot) */
export const vending = () => { const g = new THREE.Group(); const b = box(0.9, 1.9, 0.7, plastic(0xe8323c, { roughness: 0.35 }), 0.05); b.position.y = 0.95; g.add(b); const front = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.6), new THREE.MeshStandardMaterial({ map: tex(128, 272, (c) => { c.fillStyle = "#e8323c"; c.fillRect(0, 0, 128, 272); c.fillStyle = "#bfe6ff"; c.fillRect(10, 40, 76, 150); for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) { c.fillStyle = "#c81e2a"; c.fillRect(16 + x * 24, 48 + y * 36, 16, 28); } c.fillStyle = "#ffffff"; c.font = "900 28px 'Arial Black'"; c.fillText("FIZZ", 14, 30); c.fillStyle = "#2a2a30"; c.fillRect(96, 60, 24, 40); c.fillRect(14, 210, 70, 30); }), roughness: 0.3 })); front.position.set(0, 0.95, 0.351); g.add(front); return g; };

export const planter = () => { const g = new THREE.Group(); const pot = box(0.6, 0.45, 0.6, plastic(0xd8a070), 0.05); pot.position.y = 0.22; g.add(pot); for (const [x, y, z, r] of [[0, 0.75, 0, 0.38], [0.18, 0.62, 0.1, 0.26], [-0.16, 0.66, -0.08, 0.28]] as const) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), plastic(0x5cc83c, { roughness: 0.8 })); b.position.set(x, y, z); b.castShadow = true; g.add(b); } return g; };

// ---------------- cast ----------------
export const KID: Look = { skin: 0xf3dcc6, hair: 0x3a2a1e, top: 0x2f8f7a, topTrim: 0xffd25a, pants: 0x4a5a8a, shoes: 0xf2f2f2 };

export const WORKER: Look = { skin: 0xc98a62, hair: 0x2a1a12, top: 0x3a8ad8, topTrim: 0xffffff, pants: 0x3a3a46, shoes: 0x2a2a30, hairStyle: "flat" };

export const GRANDMA: Look = { skin: 0xf3e2cf, hair: 0xe8e8ea, top: 0xd65aa0, topTrim: 0xffffff, pants: 0x6a5a8a, shoes: 0x5a3a2a, glasses: true, hairStyle: "white" };

export const DAD: Look = { skin: 0x9a6442, hair: 0x1e1612, top: 0x5a9a5a, topTrim: 0xffffff, pants: 0x2a2f45, shoes: 0x2a2a30, hairStyle: "flat", moustache: true };

export const CROWD: Look[] = [
  { skin: 0xf3dcc6, hair: 0xc98a3a, top: 0xf2c63a, topTrim: 0x2a8a5a, pants: 0x3a6ab8, shoes: 0xf2f2f2 },
  { skin: 0x7a4c30, hair: 0x1a120e, top: 0x3fb6e0, topTrim: 0xffffff, pants: 0x4a4a52, shoes: 0xf2f2f2, hairStyle: "flat" },
  { skin: 0x9a6442, hair: 0x1e1612, top: 0xd9468a, topTrim: 0xffffff, pants: 0x2a2f45, shoes: 0xf2f2f2, hairStyle: "flat" },
  { skin: 0xf3e2cf, hair: 0x8a5a2a, top: 0x8ad06a, topTrim: 0x2a5a2a, pants: 0x5a5a66, shoes: 0xf2f2f2 },
];

/** a sip loop: the can comes up to the face every ~1.6 s */
export const sip = (p: Person, t: number, off = 0) => { const k = sm(Math.sin((t + off) * 3.9) * 2 - 0.6); p.shR.rotation.set(-0.6 - 1.6 * k, 0, 0.35 * k); p.neck.rotation.x = -0.18 * k; };

export const walkCan = (p: Person, t: number, sp: number, off: number) => {
  const ph = (t + off) * 2 * Math.PI * 1.7 * sp;
  p.hipL.rotation.x = 0.42 * Math.sin(ph); p.hipR.rotation.x = -0.42 * Math.sin(ph); p.shL.rotation.set(-0.32 * Math.sin(ph), 0, 0);
  p.body.position.y = 0.025 * Math.abs(Math.cos(ph)); sip(p, t, off);
};

/** point an arm (shoulder group) at a target given in the body's own space: the hand ends ~0.56 m from the shoulder */
const DOWN = new THREE.Vector3(0, -1, 0);

export const aimArm = (sh: THREE.Group, target: THREE.Vector3) => { sh.rotation.set(0, 0, 0); sh.quaternion.setFromUnitVectors(DOWN, target.clone().sub(sh.position).normalize()); };

export const HAND = 0.56;

export const POP = [0.74, 1.05, 1.08, 1.0];
