// Town style engine module.
import * as THREE from "three";

/** switch a buildTown() root between day and slate-blue night (never black) */
export const townNight = (root: THREE.Object3D, sun: THREE.DirectionalLight) => {
  const hemis: [THREE.HemisphereLight, number, number, number][] = [], ambs: [THREE.AmbientLight, number][] = [];
  root.traverse((o) => { const h = o as THREE.HemisphereLight; if (h.isHemisphereLight) hemis.push([h, h.intensity, h.color.getHex(), h.groundColor.getHex()]); const a = o as THREE.AmbientLight; if (a.isAmbientLight) ambs.push([a, a.intensity]); });
  const sunI = sun.intensity;
  const moon = new THREE.DirectionalLight(0x9aaeff, 0); moon.position.set(20, 40, 25); moon.target.position.set(0, 0, -20); root.add(moon, moon.target);
  /** k: 0 day .. 1 night; dark: extra 0..1 "lights out" dimming */
  const set = (k: number, dark = 0) => {
    sun.intensity = sunI * (1 - k);
    hemis.forEach(([h, i, c, g]) => { h.intensity = i * (1 - k) + k * (0.55 - 0.3 * dark); h.color.set(c).lerp(new THREE.Color(0x5a68b8), k); h.groundColor.set(g).lerp(new THREE.Color(0x2a2c48), k); });
    ambs.forEach(([a, i]) => (a.intensity = i * (1 - k) + 0.05 * k));
    moon.intensity = k * (1.1 - 0.6 * dark);
  };
  return { set };
};

/** emissive lit windows + lamp bulbs along Main Street; off(zFront) turns everything beyond zFront off (a wave toward the lens) */
export const townLights = () => {
  const g = new THREE.Group(), winM = new THREE.MeshBasicMaterial({ color: 0xffe2a8, toneMapped: false }), bulbM = new THREE.MeshBasicMaterial({ color: 0xfff0c8, toneMapped: false });
  const wins: THREE.Mesh[] = [], bulbs: THREE.Mesh[] = [];
  for (let i = 0; i < 150; i++) { const s = i % 2 ? 1 : -1, z = 8 - (i * 2.37) % 150, y = 4.2 + ((i * 7) % 5) * 3; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.15), winM); m.position.set(s * 8.4, y, z); m.rotation.y = -s * Math.PI / 2; g.add(m); wins.push(m); }
  for (let z = 4; z > -150; z -= 14) for (const s of [-1, 1]) { const x = s * 4.7 - s * 0.8, zz = z - 4 - (s > 0 ? 7 : 0); const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), bulbM); b.position.set(x, 4.55, zz); g.add(b); bulbs.push(b); }
  const pools = [0, 1, 2].map((i) => { const l = new THREE.PointLight(0xffd8a0, 0, 12, 2); g.add(l); return l; });
  const set = (on: boolean, front = 1e9) => { wins.forEach((m) => (m.visible = on && m.position.z > front)); bulbs.forEach((b) => (b.visible = on && b.position.z > front)); };
  return { g, set, pools, bulbs };
};
