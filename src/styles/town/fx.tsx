// Town style engine module.
import * as THREE from "three";
import { tex } from "./base";
import { sprite } from "./cast";

/** soft dark ellipse on the ground under a falling object */
export const dropShadow = () => {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ map: tex(128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, "rgba(10,10,25,1)"); gr.addColorStop(0.7, "rgba(10,10,25,0.75)"); gr.addColorStop(1, "rgba(10,10,25,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; return m;
};

/** shadow grows/darkens with fall progress u, gone once landed (the object's own shadow takes over) */
export const poseShadow = (m: THREE.Mesh, x: number, y: number, z: number, u: number, size: number, show: boolean) => {
  m.visible = show; m.position.set(x, y + 0.02, z); const s = size * (0.45 + 0.7 * u); m.scale.set(s, s, 1); (m.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.55 * u;
};

export const dust = () => sprite(256, 256, (g) => { for (const [x, y, r] of [[80, 150, 60], [128, 120, 74], [180, 150, 60], [128, 170, 56]]) { const gr = g.createRadialGradient(x, y, 4, x, y, r); gr.addColorStop(0, "rgba(236,226,206,0.95)"); gr.addColorStop(1, "rgba(236,226,206,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }, 2);

/** a landing puff: grows and fades for 0.6 s after impact */
export const poseDust = (d: THREE.Sprite, x: number, y: number, z: number, since: number, size: number) => {
  d.visible = since >= 0 && since < 0.6; if (!d.visible) return; const k = since / 0.6;
  d.position.set(x, y + size * 0.25 * (0.6 + k), z); d.scale.set(size * (0.6 + 1.2 * k), size * (0.5 + 0.8 * k), 1); (d.material as THREE.SpriteMaterial).opacity = 1 - k;
};

/** camera shake for 0.35 s after an impact */
export const shakeOf = (since: number, amt = 0.12) => (since >= 0 && since < 0.35 ? amt * (1 - since / 0.35) : 0);

export const boomBubble = (txt: string) => sprite(512, 256, (g) => {
  g.fillStyle = "#ffe14a"; g.strokeStyle = "#1c1c24"; g.lineWidth = 12; g.beginPath();
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = i % 2 ? 0.72 : 1; g.lineTo(256 + Math.cos(a) * 230 * r, 128 + Math.sin(a) * 118 * r); } g.closePath(); g.fill(); g.stroke();
  g.font = "900 104px 'Arial Black'"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#e8323c"; g.lineWidth = 10; g.strokeText(txt, 256, 134); g.fillText(txt, 256, 134);
}, 1.0);
