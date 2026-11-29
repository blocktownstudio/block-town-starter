// Town style engine module.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { tex, plastic } from "./base";

const bx = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/** plain wall with fine siding lines and a little grime near the ground (tinted by the building colour) */
const siding = tex(256, 512, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 512);
  g.fillStyle = "rgba(0,0,0,0.045)"; for (let y = 0; y < 512; y += 12) g.fillRect(0, y, 256, 2);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${0.015 + (i % 4) * 0.01})`; g.fillRect((i * 53) % 256, (i * 97) % 512, 2, 2); }
  const gr = g.createLinearGradient(0, 430, 0, 512); gr.addColorStop(0, "rgba(80,70,60,0)"); gr.addColorStop(1, "rgba(80,70,60,0.12)"); g.fillStyle = gr; g.fillRect(0, 430, 256, 82);
});

const glassTex = tex(64, 96, (g) => {
  const gr = g.createLinearGradient(0, 0, 64, 96); gr.addColorStop(0, "#8fb0dc"); gr.addColorStop(0.5, "#4f72a8"); gr.addColorStop(1, "#2f4c80"); g.fillStyle = gr; g.fillRect(0, 0, 64, 96);
  g.fillStyle = "rgba(220,238,255,0.5)"; g.beginPath(); g.moveTo(8, 96); g.lineTo(22, 96); g.lineTo(58, 0); g.lineTo(44, 0); g.fill();   // the sky streak
  g.fillStyle = "rgba(255,255,255,0.25)"; g.beginPath(); g.moveTo(28, 96); g.lineTo(33, 96); g.lineTo(64, 18); g.lineTo(64, 6); g.fill();
});

const shopTex = (hue: number) => tex(256, 128, (g) => {
  g.fillStyle = "#fff4dc"; g.fillRect(0, 0, 256, 128);                                    // warm lit interior
  g.fillStyle = `hsla(${hue},55%,62%,0.55)`; for (let i = 0; i < 6; i++) g.fillRect(14 + i * 40, 70, 26, 40);   // shelves / goods
  g.fillStyle = "rgba(120,90,60,0.35)"; g.fillRect(0, 108, 256, 20);
  g.fillStyle = "#ffffff"; for (let x = 0; x <= 256; x += 64) g.fillRect(x - 3, 0, 6, 128);   // mullions
});

type Building = { s: number; z: number; w: number; h: number; mesh: THREE.Mesh };

export const upgradeTown = (root: THREE.Object3D, seed = 7) => {
  const B: Building[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh; const p = (m.geometry as THREE.BoxGeometry)?.parameters as { width: number; height: number; depth: number } | undefined;
    if (m.isMesh && p && p.width === 8 && Math.abs(Math.abs(m.position.x) - 12.5) < 0.01) B.push({ s: Math.sign(m.position.x), z: m.position.z, w: p.depth, h: p.height, mesh: m });
  });
  // plain sided walls instead of the painted window grid
  const sideMat = new Map<number, THREE.MeshStandardMaterial>();
  B.forEach((b) => {
    const mats = b.mesh.material as THREE.MeshStandardMaterial[]; const fi = b.s > 0 ? 1 : 0; const col = (mats[2] as THREE.MeshStandardMaterial).color.getHex();
    if (!sideMat.has(col)) { const t = siding.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); t.needsUpdate = true; sideMat.set(col, new THREE.MeshStandardMaterial({ color: col, map: t, roughness: 0.8 })); }
    mats[fi] = sideMat.get(col)!;
  });
  // lit shopfronts replace the flat blue panels
  const shops: THREE.Mesh[] = [];
  root.traverse((o) => { const m = o as THREE.Mesh; const p = (m.geometry as THREE.PlaneGeometry)?.parameters as { height: number } | undefined; if (m.isMesh && p && p.height === 3 && Math.abs(Math.abs(m.position.x) - 8.49) < 0.01) shops.push(m); });
  shops.forEach((m, i) => { m.material = new THREE.MeshStandardMaterial({ map: shopTex((i * 47) % 360), emissive: 0xffe8c0, emissiveMap: shopTex((i * 47) % 360), emissiveIntensity: 0.55, roughness: 0.25 }); });
  // instanced window units
  const frameG = mergeGeometries([bx(1.34, 0.1, 0.14, 0, 0.82), bx(1.34, 0.1, 0.14, 0, -0.82), bx(0.1, 1.74, 0.14, -0.62), bx(0.1, 1.74, 0.14, 0.62), bx(1.2, 0.06, 0.08, 0, 0.05), bx(0.06, 1.6, 0.08, 0, 0)]);
  const sillG = bx(1.5, 0.1, 0.28, 0, -0.9, 0.07);
  const glassG = new THREE.PlaneGeometry(1.16, 1.56);
  const acG = mergeGeometries([bx(0.7, 0.48, 0.5), bx(0.5, 0.36, 0.02, 0, 0, 0.26)]);
  const slots: { m: THREE.Matrix4; lit: boolean; ac: boolean; floor: number; b: Building }[] = [];
  let rnd = seed; const R = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  const q = new THREE.Quaternion();
  B.forEach((b) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.s > 0 ? -Math.PI / 2 : Math.PI / 2);
    const n = Math.max(2, Math.floor((b.w - 0.8) / 1.9)), step = (b.w - 0.8) / n;
    for (let y = 5.1, fl = 1; y < b.h - 1.2; y += 3, fl++) for (let c = 0; c < n; c++) {
      const z = b.z - b.w / 2 + 0.4 + step * (c + 0.5);
      const pos = new THREE.Vector3(b.s * 8.43, y, z);
      slots.push({ m: new THREE.Matrix4().compose(pos, q, new THREE.Vector3(1, 1, 1)), lit: R() < 0.12, ac: R() < 0.14, floor: fl, b });
    }
  });
  const frameIM = new THREE.InstancedMesh(frameG, plastic(0xffffff, { roughness: 0.45 }), slots.length);
  const sillIM = new THREE.InstancedMesh(sillG, plastic(0xf4f2ee, { roughness: 0.5 }), slots.length);
  const glassIM = new THREE.InstancedMesh(glassG, new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.12, metalness: 0.15, emissive: 0xfff0c8, emissiveIntensity: 0 }), slots.length);
  const acSlots = slots.filter((s) => s.ac);
  const acIM = new THREE.InstancedMesh(acG, plastic(0xd8dce4, { roughness: 0.5 }), acSlots.length);
  const back = new THREE.Matrix4().makeTranslation(0, 0, -0.06), acOff = new THREE.Matrix4().makeTranslation(0, -1.35, 0.3);
  const cLit = new THREE.Color(0xfff1c8).multiplyScalar(1.25), cGlass = new THREE.Color(0xffffff);
  slots.forEach((s, i) => { frameIM.setMatrixAt(i, s.m); sillIM.setMatrixAt(i, s.m); glassIM.setMatrixAt(i, s.m.clone().multiply(back)); glassIM.setColorAt(i, s.lit ? cLit : cGlass); });
  acSlots.forEach((s, i) => acIM.setMatrixAt(i, s.m.clone().multiply(acOff)));
  [frameIM, sillIM, glassIM, acIM].forEach((im) => { im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; root.add(im); });
  if (glassIM.instanceColor) glassIM.instanceColor.needsUpdate = true;
  // balconies (every third building, floors 2+) and fire escapes (every fourth building, offset)
  const railM = plastic(0x2e3240, { roughness: 0.45, metalness: 0.4 }), slabM = plastic(0xf2f0ea, { roughness: 0.55 });
  const balG = mergeGeometries([bx(2.6, 0.12, 0.95, 0, 0, 0.48), ...[...Array(11)].map((_, k) => bx(0.04, 0.8, 0.04, -1.25 + k * 0.25, 0.44, 0.93)), bx(2.6, 0.05, 0.05, 0, 0.85, 0.93), bx(0.05, 0.05, 0.95, -1.28, 0.85, 0.48), bx(0.05, 0.05, 0.95, 1.28, 0.85, 0.48)]);
  const feG = mergeGeometries([bx(3.0, 0.07, 1.0, 0, 0, 0.5), bx(3.0, 0.05, 0.05, 0, 0.9, 1.0), ...[...Array(13)].map((_, k) => bx(0.03, 0.9, 0.03, -1.48 + k * 0.245, 0.45, 1.0)),
    new THREE.BoxGeometry(0.7, 0.06, 3.4).rotateX(0).rotateY(Math.PI / 2).rotateZ(0.78).translate(0.15, 1.45, 0.55)]);
  const bals: THREE.Matrix4[] = [], fes: THREE.Matrix4[] = [];
  B.forEach((b, bi) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.s > 0 ? -Math.PI / 2 : Math.PI / 2);
    if (bi % 3 === 1) for (let y = 6.62; y < b.h - 2; y += 3) bals.push(new THREE.Matrix4().compose(new THREE.Vector3(b.s * 8.5, y, b.z), q, new THREE.Vector3(1, 1, 1)));
    if (bi % 4 === 2 && b.h > 12) for (let y = 6.55; y < b.h - 2.5; y += 3) fes.push(new THREE.Matrix4().compose(new THREE.Vector3(b.s * 8.5, y, b.z - b.w * 0.2), q, new THREE.Vector3(1, 1, 1)));
  });
  const balIM = new THREE.InstancedMesh(balG, slabM, bals.length), feIM = new THREE.InstancedMesh(feG, railM, fes.length);
  bals.forEach((m, i) => balIM.setMatrixAt(i, m)); fes.forEach((m, i) => feIM.setMatrixAt(i, m));
  [balIM, feIM].forEach((im) => { im.castShadow = true; im.receiveShadow = true; root.add(im); });
  // a sign band over every shop (colour per building) and a few rooftop water towers
  const signG = bx(0.18, 0.55, 1, 0, 0, 0);
  const signIM = new THREE.InstancedMesh(signG, plastic(0xffffff, { roughness: 0.4 }), B.length);
  const SIGN = [0xef4d5a, 0x3fb6e0, 0xf2c23a, 0x6ac46a, 0xb07ae0, 0xff8a4a];
  B.forEach((b, i) => { signIM.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(b.s * 8.45, 4.75, b.z), new THREE.Quaternion(), new THREE.Vector3(1, 1, b.w - 1.0))); signIM.setColorAt(i, new THREE.Color(SIGN[i % SIGN.length])); });
  signIM.castShadow = true; root.add(signIM); if (signIM.instanceColor) signIM.instanceColor.needsUpdate = true;
  const wood = plastic(0x9a6a44, { roughness: 0.8 }), legM = plastic(0x3a3c48, { roughness: 0.5 });
  B.forEach((b, i) => {
    if (i % 5 !== 3) return;
    const t = new THREE.Group(); const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.8, 18), wood); tank.position.y = 2.2; t.add(tank);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.12, 0.8, 18), legM); cap.position.y = 3.5; t.add(cap);
    for (const [lx, lz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.3, 0.1), legM); l.position.set(lx, 0.65, lz); t.add(l); }
    t.position.set(b.s * 13.5, b.h + 0.5, b.z + 1); t.traverse((x) => ((x as THREE.Mesh).castShadow = true)); root.add(t);
  });
  return { windows: slots.length, balconies: bals.length, fireEscapes: fes.length };
};
