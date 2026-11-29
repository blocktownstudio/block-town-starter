// Town style engine module.
import * as THREE from "three";
import { tex, plastic, box, Person } from "./base";

// ---------------- night sky ----------------
export const nightSky = tex(512, 1024, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, "#0b1238"); gr.addColorStop(0.45, "#1d2a72"); gr.addColorStop(0.8, "#4a3f96"); gr.addColorStop(1, "#8a62b0");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) { const y = r() * 700, a = 0.35 + 0.65 * r() * (1 - y / 760); g.fillStyle = `rgba(255,255,240,${a})`; g.beginPath(); g.arc(r() * 512, y, 0.6 + r() * 1.6, 0, 7); g.fill(); }
});

// window-glow maps that line up with TownTest's facade() layout (2 x 4 windows on a 256 x 512 tile)
const windowGlow = (seed: number) => tex(256, 512, (g) => {
  g.fillStyle = "#000000"; g.fillRect(0, 0, 256, 512);
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) {
    const X = 30 + x * 120, Y = 30 + y * 120, tv = r() < 0.22;
    const gr = g.createLinearGradient(X, Y, X, Y + 82);
    if (tv) { gr.addColorStop(0, "#9fd8ff"); gr.addColorStop(1, "#4a8cff"); } else { gr.addColorStop(0, "#fff2b0"); gr.addColorStop(1, "#ffb84a"); }
    g.fillStyle = gr; g.fillRect(X, Y, 76, 82);
    g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(X + 36, Y, 4, 82);                      // mullion
    if (r() < 0.5) { g.fillStyle = "rgba(40,20,10,0.55)"; g.fillRect(X + 8 + r() * 30, Y + 40, 16, 42); } // a silhouette, awake
  }
});

const GLOWS = [windowGlow(11), windowGlow(29), windowGlow(53)];

const towerGlow = tex(128, 512, (g) => {
  g.fillStyle = "#000000"; g.fillRect(0, 0, 128, 512);
  let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 2; y < 512; y += 16) for (let x = 2; x < 128; x += 32) if (r() < 0.8) { g.fillStyle = r() < 0.75 ? "#ffd98a" : "#9fd8ff"; g.fillRect(x, y, 28, 12); }
}, [1, 1]);

/** relight a buildTown() result for 3 AM: lit windows and shops, glowing lamps, headlights, moonlight */
export const nightify = (town: { root: THREE.Group; sun: THREE.DirectionalLight; cars: { g: THREE.Group }[] }) => {
  let gi = 0;
  town.root.traverse((o) => {
    const m = (o as THREE.Mesh).material; if (!m) return;
    for (const mat of Array.isArray(m) ? m : [m]) {
      if (mat instanceof THREE.MeshStandardMaterial) {
        const img = mat.map?.image as HTMLCanvasElement | undefined;
        if (img && img.width === 256 && img.height === 512) {            // façade
          const e = GLOWS[gi++ % GLOWS.length].clone(); e.wrapS = e.wrapT = THREE.RepeatWrapping; e.repeat.copy(mat.map!.repeat); e.needsUpdate = true;
          mat.emissive.set(0xffffff); mat.emissiveMap = e; mat.emissiveIntensity = 1.6; mat.needsUpdate = true;
        } else if (img && img.width === 128 && img.height === 512) {     // distant glass tower
          mat.color.set(0x2a3a6a); mat.emissive.set(0xffffff); mat.emissiveMap = towerGlow; mat.emissiveIntensity = 1.3; mat.needsUpdate = true;
        } else if (mat.color.getHex() === 0x2f6fd6) {                    // shop windows: open all night
          mat.emissive.set(0xffd9a0); mat.emissiveIntensity = 1.5;
        }
      } else if (mat instanceof THREE.MeshBasicMaterial && mat.transparent && !mat.fog) {   // clouds
        mat.color.set(0x5a5f9a); mat.opacity = 0.55;
      }
    }
  });
  // lamp heads + light pools (same placement loop as buildTown's lamps)
  const head = new THREE.MeshBasicMaterial({ color: 0xfff0c0, toneMapped: false });
  const pool = new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending });
  for (let z = 4; z > -320; z -= 14) for (const s of [-1, 1]) {
    const lz = z - 4 - (s > 0 ? 7 : 0), hx = s * 4.7 - s * 0.8;
    const h = box(0.3, 0.12, 0.2, head); h.position.set(hx, 4.7, lz); town.root.add(h);
    const d = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), pool); d.rotation.x = -Math.PI / 2; d.position.set(hx, 0.2, lz); town.root.add(d);
    if (lz > -110) { const pl = new THREE.PointLight(0xffd59a, 26, 14, 2); pl.position.set(hx, 4.4, lz); town.root.add(pl); }
  }
  // headlights at the front (local -z), tail lights at the back
  const hl = new THREE.MeshBasicMaterial({ color: 0xfff6d8, toneMapped: false }), tl = new THREE.MeshBasicMaterial({ color: 0xff2a2a, toneMapped: false });
  for (const c of town.cars) for (const sx of [-0.62, 0.62]) {
    const a = box(0.36, 0.18, 0.05, hl); a.position.set(sx, 0.7, -1.92); c.g.add(a);
    const b = box(0.32, 0.14, 0.05, tl); b.position.set(sx, 0.72, 1.92); c.g.add(b);
  }
  // moonlight replaces the sun; a cool sky fill keeps the pastels readable
  town.sun.color.set(0xa8b8ff); town.sun.intensity = 1.5;
  town.root.traverse((o) => { if (o instanceof THREE.HemisphereLight) { o.color.set(0x7a86d8); o.groundColor.set(0x3a3060); o.intensity = 1.25; } });
};

export const NIGHT_FOG = 0x2b2f6a;

// ---------------- props ----------------
/** a paper coffee cup with a lid and sleeve, ~0.2 tall (person scale) */
export const coffeeCup = (s = 1) => {
  const g = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.17, 24), plastic(0xf6f2ea, { roughness: 0.6 })); g.add(cup);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.0525, 0.047, 0.07, 24), plastic(0xb07a48, { roughness: 0.8 })); sleeve.position.y = -0.01; g.add(sleeve);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.058, 0.025, 24), plastic(0xffffff, { roughness: 0.4 })); lid.position.y = 0.097; g.add(lid);
  g.traverse((x) => { (x as THREE.Mesh).castShadow = true; }); g.scale.setScalar(s); return g;
};

/** keep a hand-held cup upright whatever the arm angle (the shoulder is the only rotated joint above it) */
export const uprightIn = (cup: THREE.Object3D, sh: THREE.Object3D) => { cup.quaternion.copy(sh.quaternion).invert(); };

export const holdCoffee = (p: Person) => { p.phone.visible = false; const c = coffeeCup(); c.position.set(0, -0.56, 0.08); p.shR.add(c); return c; };

/** wired / exhausted face: eyes open (wide or droopy) with dark bags under them */
export type TiredFace = "wired" | "droopy" | "baby" | "talk" | "shock" | "asleep";

export const tiredFaceTex = (f: TiredFace, glasses = false) => tex(256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  for (const x of [92, 164]) {
    // eye bags: two purple crescents
    g.strokeStyle = "rgba(110,70,140,0.85)"; g.lineWidth = 7; g.lineCap = "round";
    g.beginPath(); g.arc(x, 118, 22, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    g.beginPath(); g.arc(x, 126, 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
    if (f === "droopy") { g.fillStyle = "#2b2b36"; g.beginPath(); g.ellipse(x, 112, 14, 9, 0, 0, Math.PI); g.fill(); g.fillStyle = "#2b2b36"; g.fillRect(x - 17, 104, 34, 5); }
    else if (f === "asleep") { g.strokeStyle = "#2b2b36"; g.lineWidth = 7; g.beginPath(); g.arc(x, 106, 14, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    else { const ry = f === "wired" ? 25 : 19; g.fillStyle = "#2b2b36"; g.beginPath(); g.ellipse(x, 104, 14, ry, 0, 0, 7); g.fill(); g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x - 4, 96 - ry * 0.25, 5, 6.5, 0, 0, 7); g.fill(); }
  }
  if (glasses) { g.strokeStyle = "#3a3a44"; g.lineWidth = 6; g.strokeRect(62, 76, 58, 54); g.strokeRect(136, 76, 58, 54); }
  g.lineCap = "round";
  if (f === "talk") { g.fillStyle = "#2b2b36"; g.beginPath(); g.ellipse(128, 176, 22, 16, 0, 0, 7); g.fill(); g.fillStyle = "#f07a8a"; g.beginPath(); g.ellipse(128, 184, 13, 6, 0, 0, 7); g.fill(); }
  else if (f === "shock") { g.fillStyle = "#c0303a"; g.beginPath(); g.ellipse(128, 178, 12, 16, 0, 0, 7); g.fill(); }
  else if (f === "asleep") { g.fillStyle = "#2b2b36"; g.beginPath(); g.ellipse(128, 178, 10, 8, 0, 0, 7); g.fill(); }
  else if (f === "wired") { g.fillStyle = "#2b2b36"; g.beginPath(); g.moveTo(96, 168); g.quadraticCurveTo(128, 204, 160, 168); g.closePath(); g.fill(); g.fillStyle = "#ffffff"; g.fillRect(104, 168, 48, 8); }
  else if (f === "droopy") { g.strokeStyle = "#2b2b36"; g.lineWidth = 6; g.beginPath(); g.moveTo(110, 180); g.quadraticCurveTo(128, 172, 146, 182); g.stroke(); }
  else { g.fillStyle = "#c0303a"; g.beginPath(); g.ellipse(128, 176, 9, 7, 0, 0, 7); g.fill(); }
});

export const setTired = (p: Person, f: TiredFace) => { if (p.face.userData.cur === f) return; (p.face.material as THREE.MeshBasicMaterial).map = tiredFaceTex(f, p.face.userData.glasses); (p.face.material as THREE.MeshBasicMaterial).needsUpdate = true; p.face.userData.cur = f; };
