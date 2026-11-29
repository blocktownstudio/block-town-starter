// Town style engine module.
import * as THREE from "three";
import { tex, plastic, box, Person, Face, FABRIC, STONE, LEAFTEX, sigBrows } from "./base";

// ---------------- acting helpers ----------------
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export const ease = (x: number) => { const c = clamp01(x); return c * c * (3 - 2 * c); };

export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);

export const easeIn = (x: number) => Math.pow(clamp01(x), 3);

/** anticipation -> overshoot -> settle: dips to -a before 0..1, overshoots, settles (classic pose change) */
export const antic = (x: number, a = 0.12) => { if (x <= 0) return 0; if (x >= 1) return 1; if (x < 0.25) return -a * Math.sin((x / 0.25) * Math.PI); const u = (x - 0.25) / 0.75; return 1 + Math.sin(u * Math.PI) * 0.1 * (1 - u) - Math.pow(1 - u, 3); };

/** spring settle for follow-through: 0 -> 1 with a damped wobble */
export const settle = (x: number, k = 9, d = 5) => (x <= 0 ? 0 : 1 - Math.exp(-d * x) * Math.cos(k * x));

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export const LV = (a: THREE.Vector3, b: THREE.Vector3, k: number) => a.clone().lerp(b, k);

// ---------------- gaze faces ----------------
export type Brow = "none" | "up" | "worried" | "down" | "grin";

const drawFace = (g: CanvasRenderingContext2D, f: Face, glasses: boolean, moustache: boolean, gx: number, gy: number, brow: Brow, sig = false) => {
  g.clearRect(0, 0, 256, 256);
  const ox = gx * 11, oy = -gy * 8;
  const eye = (x: number, side: number) => {
    if (f === "blink") { g.strokeStyle = "#2a2a35"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.arc(x, 112, 14, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); return; }
    const ry = f === "shock" ? 26 : f === "focus" ? 13 : 21, rx = f === "shock" ? 16 : 14;
    if (f === "shock") { g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x, 110, 22, 30, 0, 0, 7); g.fill(); g.strokeStyle = "#2b2b36"; g.lineWidth = 4; g.stroke(); }
    const px = x + (f === "shock" ? ox * 0.6 : ox), py = 110 + (f === "shock" ? oy * 0.6 : oy);
    g.fillStyle = "#2b2b36"; g.beginPath(); g.ellipse(px, py, f === "shock" ? 9 : rx, f === "shock" ? 11 : ry, 0, 0, 7); g.fill();
    g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(px - 4, py - 8 - (f === "shock" ? -4 : ry * 0.25 - 6), f === "shock" ? 3 : 5, f === "shock" ? 3.5 : 6.5, 0, 0, 7); g.fill();
    if (brow !== "none" && !sig) {
      g.strokeStyle = "#3a2a22"; g.lineWidth = 8; g.lineCap = "round"; g.beginPath();
      const by = brow === "up" || brow === "grin" ? 64 : brow === "down" ? 84 : 74, tilt = brow === "worried" ? -10 : brow === "down" ? 9 : 0;   // worried: inner ends up; down: inner ends down (cross)
      g.moveTo(x - 17, by + side * tilt); g.lineTo(x + 17, by - side * tilt); g.stroke();
    }
  };
  eye(92, -1); eye(164, 1);
  if (sig) sigBrows(g, f, brow);
  if (glasses) { g.strokeStyle = "#3a3a44"; g.lineWidth = 6; g.strokeRect(62, 82, 58, 54); g.strokeRect(136, 82, 58, 54); g.beginPath(); g.moveTo(120, 106); g.lineTo(136, 106); g.stroke(); }
  if (moustache) { g.fillStyle = "#8a6a52"; g.beginPath(); g.ellipse(128, 160, 44, 10, 0, 0, 7); g.fill(); }
  g.lineCap = "round";
  if (brow === "grin") { g.fillStyle = "#2b2b36"; g.beginPath(); g.moveTo(70, 156); g.quadraticCurveTo(128, 222, 186, 156); g.closePath(); g.fill(); g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(80, 160); g.quadraticCurveTo(128, 178, 176, 160); g.lineTo(172, 170); g.quadraticCurveTo(128, 186, 84, 170); g.closePath(); g.fill(); }
  else if (f === "smile" || f === "blink") { g.fillStyle = "#2b2b36"; g.beginPath(); g.moveTo(98, 166); g.quadraticCurveTo(128, 200, 158, 166); g.closePath(); g.fill(); g.fillStyle = "#f07a8a"; g.beginPath(); g.ellipse(128, 182, 16, 7, 0, 0, 7); g.fill(); }
  else if (f === "talk") { g.fillStyle = "#2b2b36"; g.beginPath(); g.ellipse(128, 176, 22, 16, 0, 0, 7); g.fill(); g.fillStyle = "#f07a8a"; g.beginPath(); g.ellipse(128, 184, 13, 6, 0, 0, 7); g.fill(); }
  else if (f === "shock") { g.fillStyle = "#c0303a"; g.beginPath(); g.ellipse(128, 180, 13, 18, 0, 0, 7); g.fill(); }
  else if (f === "sad") { g.strokeStyle = "#2b2b36"; g.lineWidth = 7; g.beginPath(); g.arc(128, 196, 22, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
  else { g.strokeStyle = "#2b2b36"; g.lineWidth = 6; g.beginPath(); g.moveTo(112, 176); g.quadraticCurveTo(128, 172, 144, 178); g.stroke(); }
};

const FACE_CACHE = new Map<string, THREE.Texture>();

/** face with eye direction (gx, gy in -1..1, quantised to 1/4) and brows; textures are cached per combination */
export const gaze = (p: Person, f: Face, gx = 0, gy = 0, brow: Brow = "none") => {
  const q = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 4) / 4;
  const gl = !!p.face.userData.glasses, mo = !!p.face.userData.moustache, sg = !!p.face.userData.sigBrow, key = `${f}|${gl}|${mo}|${q(gx)}|${q(gy)}|${brow}|${sg}`;
  if (p.face.userData.cur === key) return;
  let t = FACE_CACHE.get(key);
  if (!t) { t = tex(256, 256, (g) => drawFace(g, f, gl, mo, q(gx), q(gy), brow, sg)); FACE_CACHE.set(key, t); }
  (p.face.material as THREE.MeshBasicMaterial).map = t; (p.face.material as THREE.MeshBasicMaterial).needsUpdate = true; p.face.userData.cur = key;
};

/** a blink overlay for natural life: returns true during a 3-frame blink every few seconds (deterministic per seed) */
export const blinkAt = (t: number, seed: number) => { const per = 3.1 + (seed % 1.7); const ph = (t + seed * 1.3) % per; return ph < 0.1; };

// ---------------- the sun bulb ----------------
export const sunBulb = () => {
  const g = new THREE.Group();
  const glass = new THREE.MeshBasicMaterial({ color: 0xfff3b0, toneMapped: true });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(3.2, 40, 28), glass); g.add(bulb);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(4.4, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.18, depthWrite: false })); g.add(halo);
  const filament = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 6, 24, Math.PI), new THREE.MeshBasicMaterial({ color: 0x8a6a3a })); filament.position.y = 0.6; filament.visible = false; g.add(filament);
  const base = new THREE.Group(); base.position.y = 3.3; g.add(base);
  const metal = plastic(0xb9bcc6, { metalness: 0.65, roughness: 0.3 });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.6, 1.6, 24), metal); base.add(neck);
  for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.16, 8, 24), metal); r.rotation.x = Math.PI / 2; r.position.y = 0.9 + i * 0.42; base.add(r); }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.1, 0.8, 16), plastic(0x2a2a30, { roughness: 0.5 })); cap.position.y = 2.7; base.add(cap);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 120, 8), plastic(0x1c1c22, { roughness: 0.6 })); cord.position.y = 63; g.add(cord);
  /** on = 1 lit, 0 dead (the filament shows) */
  const set = (on: number) => { glass.color.setRGB(lerp(0.52, 2.6, on), lerp(0.5, 2.3, on), lerp(0.43, 1.3, on)); halo.visible = on > 0.5; (halo.material as THREE.MeshBasicMaterial).opacity = 0.18 * on; filament.visible = on < 0.5; };
  set(1);
  return { g, bulb, base, glass, halo, set };
};

/** flicker pattern for a dying bulb: 1 lit / 0 dark, between t0 and t1, deterministic */
export const flicker = (t: number, t0: number, t1: number) => { if (t < t0 || t > t1) return 1; const u = (t - t0) * 30; const pat = [1, 0, 0, 1, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0]; return pat[Math.min(pat.length - 1, Math.floor(u / 2))]; };

// ---------------- the loop bird ----------------
export const blueBird = () => {
  const g = new THREE.Group(), blue = plastic(0x2f7fe0, { roughness: 0.55 }), belly = plastic(0x9fd0ff, { roughness: 0.6 }), dark = plastic(0x1c1c24), beakM = plastic(0xf2a83a, { roughness: 0.4 });
  const body = box(0.42, 0.3, 0.3, blue, 0.05); g.add(body);
  const bel = box(0.3, 0.12, 0.26, belly, 0.04); bel.position.set(0.02, -0.1, 0); g.add(bel);
  const head = box(0.24, 0.24, 0.24, blue, 0.05); head.position.set(0.27, 0.12, 0); g.add(head);
  const beak = box(0.12, 0.06, 0.08, beakM, 0.01); beak.position.set(0.44, 0.1, 0); g.add(beak);
  for (const s of [-1, 1]) { const eye = box(0.045, 0.055, 0.02, dark); eye.position.set(0.34, 0.17, s * 0.125); g.add(eye); }
  const tail = box(0.22, 0.06, 0.16, blue, 0.01); tail.position.set(-0.28, 0.05, 0); tail.rotation.z = 0.35; g.add(tail);
  const wings = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(0, 0.1, s * 0.15); const w = box(0.3, 0.04, 0.5, blue, 0.01); w.position.z = s * 0.25; p.add(w); g.add(p); return p; });
  g.traverse((x) => { (x as THREE.Mesh).castShadow = true; });
  return { g, flap: (k: number) => wings.forEach((p, i) => (p.rotation.x = (i ? -1 : 1) * 0.9 * Math.sin(k))) };
};

// ---------------- a row of houses (doors swing, porch, window) ----------------
const HOUSE_COLS = [0xf2b8c6, 0xb8dcf2, 0xf6e2a0, 0xc6ecc0, 0xd8c8f0];

export const house = (col: number, opts: { porch?: boolean; window?: boolean } = {}) => {
  const g = new THREE.Group();
  const siding = new THREE.MeshStandardMaterial({ roughness: 0.75, color: col, map: tex(64, 128, (c) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 64, 128); c.fillStyle = "rgba(0,0,0,0.09)"; for (let y = 0; y < 128; y += 10) c.fillRect(0, y, 64, 2); c.fillStyle = "rgba(90,70,50,0.10)"; c.fillRect(0, 112, 64, 16); }) });
  siding.map!.wrapS = siding.map!.wrapT = THREE.RepeatWrapping; siding.map!.repeat.set(3, 3);
  const trim = plastic(0xffffff, { roughness: 0.55 });
  const walls = box(6, 4.2, 5, siding, 0.05); walls.position.set(0, 2.1, -2.5); g.add(walls);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 4.2, 2.4, 4, 1), plastic(0x8a4a3a, { roughness: 0.7, map: STONE })); roof.scale.set(1.05, 1, 0.86); roof.rotation.y = Math.PI / 4; roof.position.set(0, 5.4, -2.5); g.add(roof);
  const step = box(2, 0.3, 1, plastic(0xbfb8ae, { roughness: 0.9, map: STONE }), 0.03); step.position.set(-1.2, 0.15, 0.5); g.add(step);
  const frame = box(1.4, 2.4, 0.12, trim, 0.03); frame.position.set(-1.2, 1.5, 0.02); g.add(frame);
  const doorP = new THREE.Group(); doorP.position.set(-1.8, 0.32, 0.12); g.add(doorP);   // hinge on the left edge
  const door = box(1.18, 2.22, 0.1, plastic(0x3a5a8a, { roughness: 0.5 }), 0.03); door.position.set(0.59, 1.11, 0); doorP.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), plastic(0xd8b23a, { metalness: 0.7, roughness: 0.25 })); knob.position.set(1.0, 1.1, 0.08); doorP.add(knob);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 2.2), plastic(0x2a2430, { roughness: 1 })); dark.position.set(-1.2, 1.43, 0.0); g.add(dark);
  // window (+x side of the front): frame, sill, a dark room behind so a person inside reads
  const win = new THREE.Group(); win.position.set(1.4, 2.3, 0.0); g.add(win);
  const sill = box(2.0, 0.14, 0.3, trim, 0.03); sill.position.set(0, -0.82, 0.1); win.add(sill);
  for (const [w, h, x, y] of [[1.9, 0.12, 0, 0.78], [0.12, 1.6, -0.9, 0], [0.12, 1.6, 0.9, 0], [0.08, 1.6, 0, 0]] as const) { const b = box(w, h, 0.12, trim, 0.02); b.position.set(x, y, 0.06); win.add(b); }
  const glassBack = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.5), plastic(0x4a5a7a, { roughness: 0.3 })); glassBack.position.z = -0.01; win.add(glassBack);
  if (opts.porch) {
    const deck = box(6.4, 0.25, 2.4, plastic(0xc8a070, { roughness: 0.7, map: FABRIC }), 0.03); deck.position.set(0, 0.12, 1.2); g.add(deck);
    for (const x of [-3, 3]) { const post = box(0.2, 3.2, 0.2, trim, 0.03); post.position.set(x, 1.85, 2.25); g.add(post); }
    const awn = box(6.6, 0.18, 2.6, plastic(0x8a4a3a, { roughness: 0.7 }), 0.03); awn.position.set(0, 3.5, 1.2); g.add(awn);
  }
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), plastic(0x7cc85a, { roughness: 0.95, map: LEAFTEX })); lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, 0.005, 3); lawn.receiveShadow = true; g.add(lawn);
  const shrub = (x: number) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 10), plastic(0x4fae3a, { roughness: 0.8, map: LEAFTEX })); s.scale.set(1, 0.75, 1); s.position.set(x, 0.42, 0.55); g.add(s); };
  shrub(2.6); shrub(0.3);
  g.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return { g, doorP, win };
};

export const houseRow = (n = 5) => {
  const g = new THREE.Group();
  const street = new THREE.Mesh(new THREE.PlaneGeometry(80, 7), plastic(0x5a5d80, { roughness: 0.9 })); street.rotation.x = -Math.PI / 2; street.position.set(0, 0, 10.5); street.receiveShadow = true; g.add(street);
  const walkM = plastic(0xdcdee5, { roughness: 0.85, map: STONE });
  const sw = box(80, 0.16, 2.2, walkM, 0.02); sw.position.set(0, 0.08, 6.9); sw.receiveShadow = true; g.add(sw);
  for (let x = -40; x < 40; x += 1.6) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 2.2), plastic(0xbfc2cc)); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.165, 6.9); g.add(l); }
  const houses = Array.from({ length: n }, (_, i) => { const h = house(HOUSE_COLS[i % HOUSE_COLS.length], { porch: i === 1 }); h.g.position.set((i - (n - 1) / 2) * 8, 0, 0); g.add(h.g); return h; });
  // picket fences between lawns, mailboxes at the curb
  for (let i = 0; i <= n; i++) { const x = (i - n / 2) * 8; for (let k = 0; k < 7; k++) { const p = box(0.12, 0.8, 0.06, plastic(0xffffff, { roughness: 0.6 }), 0.02); p.position.set(x, 0.4, 0.4 + k * 0.75); p.castShadow = true; g.add(p); } }
  houses.forEach((h, i) => { const mb = new THREE.Group(); const post = box(0.12, 1.0, 0.12, plastic(0x6a4a2a)); post.position.y = 0.5; mb.add(post); const b = box(0.36, 0.34, 0.6, plastic(i % 2 ? 0x3a6ad8 : 0xe8323c, { roughness: 0.4, metalness: 0.2 }), 0.06); b.position.y = 1.15; mb.add(b); mb.position.set(h.g.position.x + 2.6, 0, 5.6); mb.traverse((x) => ((x as THREE.Mesh).castShadow = true)); g.add(mb); });
  // trees behind for depth
  for (let i = 0; i < 9; i++) { const tr = new THREE.Group(); const t = box(0.4, 3, 0.4, plastic(0x8a5a3a, { map: FABRIC })); t.position.y = 1.5; tr.add(t); const c = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), plastic(0x5cc83c, { roughness: 0.8, map: LEAFTEX })); c.position.y = 4.2; tr.add(c); tr.position.set(-36 + i * 9, 0, -9 - (i % 2) * 3); tr.traverse((x) => ((x as THREE.Mesh).castShadow = true)); g.add(tr); }
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.9); sun.position.set(-18, 26, 22); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 22, bottom: -22, near: 1, far: 90 }); g.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xdfeeff, 0x7a8a5a, 1.1); g.add(hemi);
  return { g, houses, sun, hemi };
};

// ---------------- classroom ----------------
export const classroom = () => {
  const g = new THREE.Group();
  const wall = plastic(0xf2e8d0, { roughness: 0.85 }), floorM = new THREE.MeshStandardMaterial({ roughness: 0.6, map: tex(128, 128, (c) => { for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 16) { c.fillStyle = (x + y) % 32 ? "#d8d2c4" : "#c8c0ae"; c.fillRect(x, y, 16, 16); } }) });
  floorM.map!.wrapS = floorM.map!.wrapT = THREE.RepeatWrapping; floorM.map!.repeat.set(4, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), floorM); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const back = box(10, 3.6, 0.2, wall); back.position.set(0, 1.8, -3); back.receiveShadow = true; g.add(back);
  for (const s of [-1, 1]) { const sw = box(0.2, 3.6, 10, wall); sw.position.set(s * 5, 1.8, 2); sw.receiveShadow = true; g.add(sw); }
  const board = box(4.4, 1.6, 0.06, plastic(0x2f4a3a, { roughness: 0.95 }), 0.01); board.position.set(0, 1.75, -2.86); g.add(board);
  const bframe = box(4.6, 1.8, 0.04, plastic(0xb88a5a, { roughness: 0.6 }), 0.01); bframe.position.set(0, 1.75, -2.89); g.add(bframe);
  const ledge = box(4.4, 0.06, 0.14, plastic(0xb88a5a)); ledge.position.set(0, 0.93, -2.8); g.add(ledge);
  // chalk writing appears with k (0..1): a long equation scrolled on
  const chalkC = document.createElement("canvas"); chalkC.width = 1024; chalkC.height = 360; const chalkT = new THREE.CanvasTexture(chalkC); chalkT.colorSpace = THREE.SRGBColorSpace;
  const chalk = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 1.5), new THREE.MeshBasicMaterial({ map: chalkT, transparent: true, toneMapped: false })); chalk.position.set(0, 1.75, -2.82); g.add(chalk);
  const LINES = ["7 x 8 = 56   π = 3.14159265358979", "√144 = 12   E = mc²   12² = 144", "Capital of Peru: Lima   a²+b²=c²"];
  let lastK = -1;
  const write = (k: number) => {
    const kk = Math.round(k * 120) / 120; if (kk === lastK) return; lastK = kk;
    const c = chalkC.getContext("2d")!; c.clearRect(0, 0, 1024, 360); c.font = "700 50px 'Comic Sans MS', 'Segoe Print', sans-serif"; c.fillStyle = "rgba(245,245,235,0.92)";
    const total = LINES.join("").length; let n = Math.floor(kk * total);
    LINES.forEach((L, i) => { const s = L.slice(0, Math.max(0, n)); n -= L.length; c.fillText(s, 30, 90 + i * 105); });
    chalkT.needsUpdate = true;
  };
  write(0);
  const deskM = plastic(0xd8b888, { roughness: 0.55 }), legM = plastic(0x5a5d6a, { metalness: 0.4, roughness: 0.4 });
  const desks: THREE.Group[] = [];
  for (const [x, z] of [[-2.6, 0.6], [0, 0.6], [2.6, 0.6], [-2.6, 2.6], [0, 2.6], [2.6, 2.6]]) { const d = new THREE.Group(); const top = box(1.3, 0.06, 0.7, deskM, 0.02); top.position.y = 0.74; d.add(top); for (const [lx, lz] of [[-0.58, -0.3], [0.58, -0.3], [-0.58, 0.3], [0.58, 0.3]]) { const l = box(0.05, 0.72, 0.05, legM); l.position.set(lx, 0.36, lz); d.add(l); } d.position.set(x, 0, z); d.traverse((o) => { (o as THREE.Mesh).castShadow = true; (o as THREE.Mesh).receiveShadow = true; }); g.add(d); desks.push(d); }
  // trophy shelf on the right wall
  const shelf = box(0.4, 0.06, 2.4, plastic(0xb88a5a)); shelf.position.set(4.75, 1.5, 0); g.add(shelf);
  for (let i = 0; i < 5; i++) { const tr = trophy(0.7 + (i % 2) * 0.2); tr.position.set(4.72, 1.53, -0.9 + i * 0.45); g.add(tr); }
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, toneMapped: false })); win.position.set(-4.88, 1.9, 1.5); win.rotation.y = Math.PI / 2; g.add(win);
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.4); sun.position.set(-8, 5, 3); sun.target.position.set(0, 0.5, 0.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 30 }); g.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xf2f0ff, 0x8a7a5a, 1.15); g.add(hemi);
  return { g, write, desks };
};

export const trophy = (s = 1) => {
  const g = new THREE.Group(), gold = plastic(0xe8b830, { metalness: 0.8, roughness: 0.25 });
  const base = box(0.16 * s, 0.08 * s, 0.16 * s, plastic(0x3a2a22, { roughness: 0.5 }), 0.01); base.position.y = 0.04 * s; g.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02 * s, 0.03 * s, 0.12 * s, 10), gold); stem.position.y = 0.14 * s; g.add(stem);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * s, 0.04 * s, 0.14 * s, 16, 1, true), gold); cup.position.y = 0.27 * s; g.add(cup);
  for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.04 * s, 0.01 * s, 6, 12, Math.PI), gold); h.position.set(sx * 0.1 * s, 0.28 * s, 0); h.rotation.z = sx * -Math.PI / 2; g.add(h); }
  g.traverse((x) => ((x as THREE.Mesh).castShadow = true));
  return g;
};

// ---------------- small props ----------------
export const mailBag = () => { const g = new THREE.Group(); const b = box(0.36, 0.3, 0.14, plastic(0x6a4a2a, { roughness: 0.75, map: FABRIC }), 0.04); b.position.set(0, 0, 0); g.add(b); const flap = box(0.37, 0.12, 0.15, plastic(0x5a3e22, { roughness: 0.7 }), 0.03); flap.position.set(0, 0.1, 0.005); g.add(flap); const env = box(0.22, 0.14, 0.01, plastic(0xffffff, { roughness: 0.8 })); env.position.set(0.04, 0.18, 0.02); env.rotation.z = 0.2; g.add(env); g.traverse((x) => ((x as THREE.Mesh).castShadow = true)); return g; };

export const capHat = (color = 0x2a3a6a) => { const g = new THREE.Group(); const c = box(0.48, 0.14, 0.46, plastic(color, { roughness: 0.6 }), 0.05); c.position.y = 0.5; g.add(c); const brim = box(0.44, 0.03, 0.22, plastic(color, { roughness: 0.6 }), 0.01); brim.position.set(0, 0.45, 0.3); g.add(brim); const badge = box(0.1, 0.07, 0.01, plastic(0xd8b23a, { metalness: 0.6, roughness: 0.3 })); badge.position.set(0, 0.52, 0.235); g.add(badge); g.traverse((x) => ((x as THREE.Mesh).castShadow = true)); return g; };

export const iceCream = () => { const g = new THREE.Group(); const cone = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 12), plastic(0xd8a050, { roughness: 0.8, map: FABRIC })); cone.rotation.x = Math.PI; cone.position.y = -0.04; g.add(cone); const sc = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), plastic(0xf6b8d0, { roughness: 0.45 })); sc.position.y = 0.09; sc.name = "scoop"; g.add(sc); g.traverse((x) => ((x as THREE.Mesh).castShadow = true)); return { g, scoop: sc }; };

export const rockingChair = () => { const g = new THREE.Group(), w = plastic(0x8a5a32, { roughness: 0.55 }); const seat = box(0.7, 0.08, 0.6, w, 0.02); seat.position.y = 0.5; g.add(seat); const back = box(0.7, 0.9, 0.08, w, 0.02); back.position.set(0, 0.95, -0.28); back.rotation.x = -0.12; g.add(back); for (const s of [-1, 1]) { const rk = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.04, 6, 24, 0.9), w); rk.rotation.set(0, Math.PI / 2, Math.PI + 1.12); rk.position.set(s * 0.3, 1.24, 0); g.add(rk); for (const z of [-0.24, 0.24]) { const l = box(0.06, 0.44, 0.06, w); l.position.set(s * 0.3, 0.27, z); g.add(l); } const arm = box(0.07, 0.06, 0.6, w); arm.position.set(s * 0.36, 0.78, 0); g.add(arm); } g.traverse((x) => ((x as THREE.Mesh).castShadow = true)); return g; };

export const knitting = () => { const g = new THREE.Group(); const yarn = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), plastic(0xe86a6a, { roughness: 0.95, map: FABRIC })); g.add(yarn); const sc = box(0.26, 0.14, 0.02, plastic(0x7a6ad8, { roughness: 0.95, map: FABRIC }), 0.01); sc.position.set(0, 0.16, 0.06); g.add(sc); for (const s of [-1, 1]) { const nd = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 6), plastic(0xd8d8e0, { metalness: 0.6, roughness: 0.3 })); nd.position.set(s * 0.05, 0.22, 0.07); nd.rotation.z = s * 0.7; g.add(nd); } return g; };

export const backpack = () => { const g = new THREE.Group(); const b = box(0.46, 0.5, 0.2, plastic(0xe8323c, { roughness: 0.6, map: FABRIC }), 0.06); g.add(b); const pk = box(0.34, 0.2, 0.06, plastic(0xc8222c, { roughness: 0.6, map: FABRIC }), 0.03); pk.position.set(0, -0.1, 0.12); g.add(pk); g.traverse((x) => ((x as THREE.Mesh).castShadow = true)); return g; };

// ---------------- mid-section props ----------------
const tubeBetween = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => { const d = b.clone().sub(a); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), m); c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); c.castShadow = true; return c; };

/** a kid's bike, forward = +z; wheels spin with roll(dist); crank with pedal(angle); handlebar + seat world points for the rider */
export const bike = () => {
  const g = new THREE.Group(), red = plastic(0xe8323c, { roughness: 0.3, metalness: 0.35 }), blk = plastic(0x1c1c22, { roughness: 0.7 }), chrome = plastic(0xd8dce4, { metalness: 0.85, roughness: 0.2 });
  const wheel = (z: number) => { const w = new THREE.Group(); w.position.set(0, 0.36, z); const tire = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.05, 10, 28), blk); tire.rotation.y = Math.PI / 2; w.add(tire); for (let i = 0; i < 4; i++) { const sp = box(0.012, 0.6, 0.012, chrome); sp.rotation.x = (i * Math.PI) / 4; w.add(sp); } const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 12), chrome); hub.rotation.z = Math.PI / 2; w.add(hub); w.traverse((x) => ((x as THREE.Mesh).castShadow = true)); g.add(w); return w; };
  const wf = wheel(0.52), wr = wheel(-0.52);
  const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  [[P(0, 0.4, 0), P(0, 0.98, 0.36)], [P(0, 0.4, 0), P(0, 0.9, -0.14)], [P(0, 0.9, -0.14), P(0, 0.95, 0.34)], [P(0, 0.4, 0), P(0, 0.36, -0.52)], [P(0, 0.9, -0.14), P(0, 0.36, -0.52)], [P(0, 0.98, 0.36), P(0, 0.36, 0.52)]].forEach(([a, b]) => g.add(tubeBetween(a, b, 0.028, red)));
  const bar = box(0.6, 0.04, 0.04, chrome, 0.01); bar.position.set(0, 1.06, 0.34); g.add(bar);
  for (const s of [-1, 1]) { const gr = box(0.1, 0.06, 0.06, blk, 0.02); gr.position.set(s * 0.3, 1.06, 0.34); g.add(gr); }
  const stem = tubeBetween(P(0, 0.98, 0.36), P(0, 1.06, 0.34), 0.025, chrome); g.add(stem);
  const seat = box(0.16, 0.06, 0.28, blk, 0.03); seat.position.set(0, 0.97, -0.16); g.add(seat);
  const crank = new THREE.Group(); crank.position.set(0, 0.4, 0); g.add(crank);
  for (const s of [-1, 1]) { const arm = box(0.02, 0.17, 0.03, chrome); arm.position.set(s * 0.07, s * 0.085, 0); crank.add(arm); const ped = box(0.1, 0.03, 0.06, blk); ped.position.set(s * 0.12, s * 0.17, 0); crank.add(ped); }
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), chrome); bell.position.set(-0.2, 1.1, 0.34); g.add(bell);
  g.traverse((x) => ((x as THREE.Mesh).castShadow = true));
  return { g, roll: (d: number) => { wf.rotation.x = wr.rotation.x = d / 0.36; }, pedal: (a: number) => (crank.rotation.x = a), barL: P(-0.27, 1.06, 0.34), barR: P(0.27, 1.06, 0.34) };
};

/** riding pose for a person parented to a bike at the bike origin; c = crank angle */
export const ride = (p: Person, c: number) => {
  p.root.position.set(0, 0.32, -0.12); p.body.rotation.x = 0.22;
  p.hipL.rotation.x = -1.15 + 0.38 * Math.sin(c); p.kneeL.rotation.x = 1.25 - 0.3 * Math.sin(c + 0.8);
  p.hipR.rotation.x = -1.15 - 0.38 * Math.sin(c); p.kneeR.rotation.x = 1.25 + 0.3 * Math.sin(c + 0.8);
};

// ---------------- part 2 props ----------------
/** a wooden ladder, rungs along +y from y=0; length L */
export const ladder = (L = 4) => {
  const g = new THREE.Group(), wood = plastic(0xa8784a, { roughness: 0.7, map: FABRIC }), worn = plastic(0x8a5e38, { roughness: 0.8, map: FABRIC });
  for (const s of [-1, 1]) { const rail = box(0.08, L, 0.06, wood, 0.015); rail.position.set(s * 0.24, L / 2, 0); g.add(rail); }
  for (let y = 0.3; y < L; y += 0.35) { const r = box(0.48, 0.05, 0.05, y < 1.6 ? worn : wood, 0.01); r.position.set(0, y, 0); g.add(r); }   // low rungs scuffed darker: wear where feet go
  g.traverse((x) => ((x as THREE.Mesh).castShadow = true));
  return g;
};

/** the tallest tree: a huge trunk with branch platforms, top near y=H */
export const giantTree = (H = 40) => {
  const g = new THREE.Group(), bark = plastic(0x7a4e2e, { roughness: 0.9, map: FABRIC }), leaf = plastic(0x4fae3a, { roughness: 0.8, map: LEAFTEX });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.8, H, 14), bark); trunk.position.y = H / 2; g.add(trunk);
  for (let i = 0; i < 9; i++) { const y = 8 + i * (H - 10) / 9, a = i * 2.4; const br = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 6, 8), bark); br.position.set(Math.cos(a) * 2.6, y, Math.sin(a) * 2.6); br.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); g.add(br); const c = new THREE.Mesh(new THREE.SphereGeometry(3.4 - i * 0.18, 14, 10), leaf); c.position.set(Math.cos(a) * 5, y + 1.4, Math.sin(a) * 5); g.add(c); }
  const crown = new THREE.Mesh(new THREE.SphereGeometry(3.2, 14, 10), leaf); crown.position.y = H - 1.5; crown.scale.set(1, 0.6, 1); g.add(crown);
  g.traverse((x) => { (x as THREE.Mesh).castShadow = true; (x as THREE.Mesh).receiveShadow = true; });
  return g;
};

export const headset = () => { const g = new THREE.Group(), blk = plastic(0x1c1c22, { roughness: 0.4 }); const band = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 8, 24, Math.PI), blk); band.position.y = 0.42; g.add(band); for (const s of [-1, 1]) { const cup = box(0.06, 0.16, 0.14, blk, 0.03); cup.position.set(s * 0.24, 0.24, 0); g.add(cup); } const boom = box(0.02, 0.02, 0.22, blk); boom.position.set(-0.2, 0.12, 0.12); boom.rotation.y = 0.5; g.add(boom); const mic = box(0.05, 0.04, 0.04, plastic(0xe8323c, { emissive: 0x801010 }), 0.01); mic.position.set(-0.13, 0.12, 0.22); g.add(mic); return g; };

export const swivelChair = () => { const g = new THREE.Group(), blk = plastic(0x2a2c34, { roughness: 0.5 }); const seat = box(0.6, 0.12, 0.6, blk, 0.05); seat.position.y = 0.5; g.add(seat); const back = box(0.6, 0.8, 0.1, blk, 0.05); back.position.set(0, 1.0, -0.3); g.add(back); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 8), plastic(0x8a8e96, { metalness: 0.7 })); post.position.y = 0.25; g.add(post); for (let i = 0; i < 5; i++) { const leg = box(0.05, 0.04, 0.34, blk); leg.position.set(Math.sin(i * 1.256) * 0.17, 0.05, Math.cos(i * 1.256) * 0.17); leg.rotation.y = i * 1.256; g.add(leg); } g.traverse((x) => ((x as THREE.Mesh).castShadow = true)); return g; };

export const photoFrame = () => {
  const g = new THREE.Group(); const fr = box(0.36, 0.28, 0.03, plastic(0xc8945a, { roughness: 0.5 }), 0.01); g.add(fr);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.22), new THREE.MeshBasicMaterial({ map: tex(240, 176, (c) => {
    c.fillStyle = "#e8d8b0"; c.fillRect(0, 0, 240, 176);
    c.fillStyle = "#f3dcc6"; c.fillRect(40, 40, 60, 56); c.fillStyle = "#e8e8ea"; c.fillRect(37, 30, 66, 16); c.fillStyle = "#2b2b36"; c.fillRect(52, 60, 8, 8); c.fillRect(80, 60, 8, 8); c.fillStyle = "#8a6a52"; c.fillRect(55, 76, 30, 6); c.fillStyle = "#3a3c48"; c.fillRect(34, 96, 72, 80);
    c.fillStyle = "#f3dcc6"; c.fillRect(140, 84, 40, 38); c.fillStyle = "#6a3f22"; c.fillRect(137, 76, 46, 12); c.fillStyle = "#2b2b36"; c.fillRect(150, 98, 6, 6); c.fillRect(165, 98, 6, 6); c.fillStyle = "#2c3a6a"; c.fillRect(136, 122, 48, 54);
    c.fillStyle = "rgba(120,80,30,0.25)"; c.fillRect(0, 0, 240, 176);
  }) })); pic.position.z = 0.017; g.add(pic);
  const leg = box(0.04, 0.2, 0.02, plastic(0xc8945a)); leg.position.set(0, -0.06, -0.08); leg.rotation.x = -0.4; g.add(leg);
  return g;
};
