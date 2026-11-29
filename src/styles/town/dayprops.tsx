// Town style engine module.
import React, { useMemo } from "react";
import * as THREE from "three";
import { EffectComposer, N8AO } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { plastic, box, Person } from "./base";
import { sprite, SatEffect } from "./cast";

// ---------------- sprites ----------------
export const bonkStar = () => sprite(256, 256, (g) => { g.fillStyle = "#ffe23a"; g.strokeStyle = "#1c1c24"; g.lineWidth = 10; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 54 : 118; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#1c1c24"; g.font = "900 44px 'Arial Black'"; g.textAlign = "center"; g.fillText("BONK", 128, 144); }, 0.6);

export const rainCloud = () => sprite(256, 256, (g) => { g.fillStyle = "#8a90a0"; for (const [x, y, r] of [[80, 100, 46], [128, 80, 58], [178, 100, 46], [128, 112, 50]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.strokeStyle = "#4a8ad8"; g.lineWidth = 8; g.lineCap = "round"; for (const x of [90, 128, 166]) { g.beginPath(); g.moveTo(x, 170); g.lineTo(x - 10, 210); g.stroke(); } }, 0.6);

export const flashBurst = () => sprite(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 4, 128, 128, 120); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,230,0.8)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }, 0.8);

// ---------------- the dog that walks itself ----------------
export const blockDog = () => {
  const g = new THREE.Group(), fur = plastic(0xd8a060, { roughness: 0.7 }), dark = plastic(0x6a4024, { roughness: 0.7 });
  const body = box(0.32, 0.3, 0.7, fur, 0.08); body.position.y = 0.42; g.add(body);
  const head = new THREE.Group(); head.position.set(0, 0.66, -0.4); g.add(head);
  const hb = box(0.3, 0.28, 0.3, fur, 0.08); head.add(hb);
  const snout = box(0.18, 0.13, 0.16, plastic(0xf0d0a0), 0.05); snout.position.set(0, -0.06, -0.2); head.add(snout);
  const nose = box(0.07, 0.05, 0.04, plastic(0x2a2a30), 0.02); nose.position.set(0, -0.02, -0.29); head.add(nose);
  for (const sx of [-1, 1]) { const ear = box(0.08, 0.18, 0.12, dark, 0.03); ear.position.set(sx * 0.16, 0.06, 0.02); ear.rotation.z = sx * 0.2; head.add(ear); const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), plastic(0x1c1c24)); eye.position.set(sx * 0.08, 0.05, -0.155); head.add(eye); }
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[-0.1, -0.25], [0.1, -0.25], [-0.1, 0.25], [0.1, 0.25]]) { const h = new THREE.Group(); h.position.set(x, 0.3, z); g.add(h); const l = box(0.09, 0.3, 0.09, fur, 0.03); l.position.y = -0.15; h.add(l); legs.push(h); }
  const tail = box(0.06, 0.06, 0.25, fur, 0.02); tail.position.set(0, 0.55, 0.42); tail.rotation.x = -0.7; g.add(tail);
  g.traverse((x) => { (x as THREE.Mesh).castShadow = true; });
  return { root: g, head, legs, tail, mouth: new THREE.Vector3(0, 0.6, -0.68) };
};

export const walkDog = (d: ReturnType<typeof blockDog>, t: number) => { const ph = t * 2 * Math.PI * 2.4; d.legs.forEach((l, i) => { l.rotation.x = 0.5 * Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)); }); d.tail.rotation.y = 0.4 * Math.sin(ph * 1.5); d.root.position.y = 0.02 * Math.abs(Math.sin(ph)); };

/** a leash between two world points (a thin cylinder with a little sag) */
export const leash = () => new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), plastic(0xe8323c));

export const setBetween = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => { const d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };

export const schoolBus = () => {
  const g = new THREE.Group(), yel = plastic(0xf2c23a, { roughness: 0.4 });
  const body = box(2.4, 2.2, 9, yel, 0.25); body.position.y = 1.55; g.add(body);
  const hood = box(2.3, 1.2, 1.6, yel, 0.2); hood.position.set(0, 1.0, -5.1); g.add(hood);
  const stripe = box(2.44, 0.12, 9.02, plastic(0x2a2a30)); stripe.position.y = 1.05; g.add(stripe);
  const glow = new THREE.MeshBasicMaterial({ color: 0x7fd8ff, toneMapped: false });
  for (const sx of [-1, 1]) for (let i = 0; i < 7; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), glow); w.position.set(sx * 1.21, 2.0, -3.6 + i * 1.15); w.rotation.y = sx * Math.PI / 2; g.add(w); }
  for (const [x, z] of [[-1.1, -3.5], [1.1, -3.5], [-1.1, 3], [1.1, 3]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 18), plastic(0x23232a)); wh.rotation.z = Math.PI / 2; wh.position.set(x, 0.45, z); g.add(wh); }
  g.traverse((x) => { (x as THREE.Mesh).castShadow = true; });
  return g;
};

// ---------------- post stack (the sunny day look) ----------------
export const DayPost: React.FC = () => {
  const fx = useMemo(() => ({ bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.35, luminanceThreshold: 0.86, mipmapBlur: true, radius: 0.7 }), tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), sat: new SatEffect(1.12) }), []);
  return (
    <EffectComposer multisampling={4}>
      <N8AO aoRadius={0.6} intensity={1.4} distanceFalloff={0.8} quality="high" halfRes={false} />
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.sat} dispose={null} />
    </EffectComposer>
  );
};

/** seat a person (hips/knees bent 90 degrees); root y must put the hips on the seat */
export const sitDown = (p: Person) => { p.hipL.rotation.x = p.hipR.rotation.x = -1.55; p.kneeL.rotation.x = p.kneeR.rotation.x = 1.55; };
