// Town style engine module.
import React, { useMemo } from "react";
import * as THREE from "three";
import { EffectComposer, N8AO } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { person, buildTown, Person } from "./base";
import { CROWD, walkCan, SatEffect, POP } from "./cast";
import { nightify, holdCoffee, setTired } from "./night";

export const FPS = 30;

export type Word = readonly [string, number, number];

export const makeNightTown = () => {
  const town = buildTown(); nightify(town);
  const walkers: { p: Person; x: number; z0: number; dir: number; sp: number; off: number }[] = [];
  for (let i = 0; i < 26; i++) {
    const p = person(CROWD[i % CROWD.length]); holdCoffee(p); setTired(p, i % 3 ? "wired" : "droopy");
    const side = i % 2 ? -1 : 1, dir = i % 3 ? 1 : -1;
    p.root.rotation.y = dir > 0 ? Math.PI : 0; town.root.add(p.root);
    walkers.push({ p, x: side * (6.0 + (i % 3) * 0.5), z0: -6 - i * 7, dir: -dir, sp: 1.1 + (i % 4) * 0.15, off: i * 0.37 });
  }
  return { ...town, walkers };
};

/** move cars and walkers; `hide(x, z)` lets a shot clear walkers out of its framing */
export const animateTown = (W: ReturnType<typeof makeNightTown>, t: number, hide: (x: number, z: number) => boolean = () => false) => {
  W.cars.forEach((c) => { c.g.position.z = c.z0 - c.lane * 9 * t; });
  W.walkers.forEach((w) => { w.p.root.position.set(w.x, 0.18, w.z0 + w.dir * w.sp * t); walkCan(w.p, t, w.sp / 1.3, w.off); w.p.root.visible = !hide(w.x, w.p.root.position.z); });
};

/** is the narrator speaking on this frame (mouth open for 4 frames from each word start)? */
export const talkingAt = (words: readonly Word[], f: number, from = 0, to = 1e9) => words.some(([, at]) => f >= at && f < at + 4 && at >= from && at < to);

export const NightPost: React.FC = () => {
  const fx = useMemo(() => ({ bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.7, luminanceThreshold: 0.7, mipmapBlur: true, radius: 0.75 }), tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), sat: new SatEffect(1.12) }), []);
  return (
    <EffectComposer multisampling={4}>
      <N8AO aoRadius={0.6} intensity={1.4} distanceFalloff={0.8} quality="high" halfRes={false} />
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.sat} dispose={null} />
    </EffectComposer>
  );
};

/** one word at a time, the measured pop, key words bigger */
export const Caption: React.FC<{ f: number; words: readonly Word[] }> = ({ f, words }) => {
  let cur = words[0]; for (const w of words) if (f >= w[1]) cur = w;
  const k = Math.floor(((f - cur[1]) / FPS) * 60), sc = (k < POP.length ? POP[Math.max(0, k)] : 1) * cur[2];
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <g transform={`translate(540 ${1920 * 0.726}) scale(${sc})`} fontFamily="'Arial Black', 'Segoe UI Black', sans-serif" fontWeight={900} fontSize={104} textAnchor="middle" dominantBaseline="middle">
        <text y={7} fill="rgba(0,0,0,0.5)" stroke="rgba(0,0,0,0.5)" strokeWidth={20} strokeLinejoin="round">{cur[0]}</text>
        <text fill="#e9f53c" stroke="#16161e" strokeWidth={20} strokeLinejoin="round" paintOrder="stroke fill">{cur[0]}</text>
      </g>
    </svg>
  );
};

/** frame of the first caption word matching `w` (after frame `after`) */
export const at = (words: readonly Word[], w: string, after = -1) => { const x = words.find(([s, fr]) => s.replace(/[^A-Za-z0-9]/g, "").toLowerCase() === w.toLowerCase() && fr > after); if (!x) throw new Error("word " + w); return x[1]; };

export const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
