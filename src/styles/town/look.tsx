// Town style engine module.
import React, { useMemo } from "react";
import * as THREE from "three";
import { EffectComposer, N8AO } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, Effect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { tex, Look } from "./base";
import { Word, FPS } from "./timing";
import { KID } from "./cast";

/** grade: saturation, a lifted + blue-tinted black point, gentle gamma */
export class GradeEffect extends Effect {
  constructor(sat = 1.12, lift = 0.03, gamma = 1.2) {
    super("Grade", `uniform float sat; uniform float lift; uniform float gam;
      void mainImage(const in vec4 c, const in vec2 uv, out vec4 o) {
        float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
        vec3 x = mix(vec3(l), c.rgb, sat);
        x = pow(max(x, 0.0), vec3(gam));
        vec3 floorC = vec3(0.075, 0.095, 0.17) * (lift / 0.07);        // blacks lift toward slate blue, never pure black
        o = vec4(floorC + (1.0 - floorC) * x, c.a);
      }`, { uniforms: new Map<string, THREE.Uniform>([["sat", new THREE.Uniform(sat)], ["lift", new THREE.Uniform(lift)], ["gam", new THREE.Uniform(gamma)]]) });
  }
}

/** the post stack for the new look */
export const BrightPost: React.FC<{ sat?: number; lift?: number; bloom?: number }> = ({ sat = 1.12, lift = 0.03, bloom = 0.45 }) => {
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: bloom, luminanceThreshold: 0.8, luminanceSmoothing: 0.12, mipmapBlur: true, radius: 0.85 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(sat, lift),
  }), [sat, lift, bloom]);
  return (
    <EffectComposer multisampling={4}>
      <N8AO aoRadius={0.7} intensity={1.15} distanceFalloff={0.9} quality="high" halfRes={false} color={new THREE.Color(0x2a3a6a)} />
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.grade} dispose={null} />
    </EffectComposer>
  );
};

/** pale sky: cyan at the zenith fading to near-white at the horizon, a few soft clouds (screen-space background) */
export const paleSky = tex(512, 1024, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, "#7cc0f5"); gr.addColorStop(0.45, "#a9dbfa"); gr.addColorStop(0.78, "#dff2fd"); gr.addColorStop(1, "#f4fbff");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
  for (const [x, y, s] of [[110, 170, 1.0], [380, 300, 0.8], [250, 470, 0.6], [60, 560, 0.5], [440, 620, 0.45]]) {
    g.fillStyle = "rgba(255,255,255,0.85)";
    for (const [dx, dy, r] of [[0, 0, 46], [44, -12, 56], [96, 2, 44], [48, 16, 50], [-36, 12, 32], [130, 14, 28]]) { g.beginPath(); g.ellipse(x + dx * s, y + dy * s, r * s * 1.2, r * s * 0.8, 0, 0, 7); g.fill(); }
    g.fillStyle = "rgba(170,195,225,0.25)"; g.beginPath(); g.ellipse(x + 50 * s, y + 30 * s, 110 * s, 14 * s, 0, 0, 7); g.fill();
  }
});

export const HAZE = 0xdcedfb;

/** sky-coloured distance haze */
export const haze = (scene: THREE.Scene, near = 70, far = 480) => { scene.fog = new THREE.Fog(HAZE, near, far); };

/** daylight rig: warm high sun + strong blue-lilac sky fill (shadows stay blue, never black) */
export const daylight = (root: THREE.Object3D, sun: THREE.DirectionalLight) => {
  sun.color.set(0xfff0dc); sun.intensity = 3.8; sun.shadow.radius = 3; sun.shadow.bias = -0.0003;
  const hemi = new THREE.HemisphereLight(0xbccdff, 0xa9b38c, 0.95); root.add(hemi);
  const amb = new THREE.AmbientLight(0xd8e2ff, 0.08); root.add(amb);
  return { hemi, amb };
};

/** palette pass on a built set: no albedo darker than about #262a3a, large areas 15% less saturated, the navy road becomes light asphalt */
const REMAP: Record<number, number> = { 0x5a5d80: 0x9aa3b6, 0x2c3a6a: 0x3c4d7d, 0x1e1e24: 0x34343e, 0x2a2a30: 0x3a3a44, 0x22232a: 0x34363e };

export const brighten = (root: THREE.Object3D, floorL = 0.14, satK = 0.92) => {
  const seen = new Set<THREE.Material>(); const hsl = { h: 0, s: 0, l: 0 };
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material; if (!m) return;
    for (const mat of Array.isArray(m) ? m : [m]) {
      const sm = mat as THREE.MeshStandardMaterial; if (seen.has(mat) || !sm.color || (mat as THREE.MeshBasicMaterial).isMeshBasicMaterial) continue; seen.add(mat);
      const hex = sm.color.getHex(); if (REMAP[hex] !== undefined) sm.color.setHex(REMAP[hex]);
      sm.color.getHSL(hsl); sm.color.setHSL(hsl.h, hsl.s * satK, Math.max(hsl.l, floorL));
    }
  });
};

/** the long road/sidewalk planes stretch their noise map into streaks: tile it properly */
export const fixStretch = (root: THREE.Object3D) => root.traverse((o) => {
  const me = o as THREE.Mesh; const g = me.geometry as THREE.PlaneGeometry & THREE.BoxGeometry; if (!me.isMesh || !g?.parameters) return;
  const pr = g.parameters as { width?: number; height?: number; depth?: number }; const long = Math.max(pr.height ?? 0, pr.depth ?? 0), w = pr.width ?? 1;
  if (long < 100) return; const mat = me.material as THREE.MeshStandardMaterial; if (!mat?.map) return;
  const mp = mat.map.clone(); mp.wrapS = mp.wrapT = THREE.RepeatWrapping; mp.repeat.set(Math.max(1, w / 4), long / 4); mp.needsUpdate = true; mat.map = mp;
});

/** the default hero preset for the bright look. Recolour it (or build your own Look) for your channel's main character. */
export const HERO: Look = { ...KID, top: 0xd8573c, topTrim: 0xffe08a, pants: 0x5a78b8 };

/** HERO with the asymmetric "signature" brow: a one-line way to give a main character a recognisable expression. */
export const HERO_BROW: Look = { ...HERO, sigBrow: true };

/** caption v2: the reference pop (about 40% -> 138% -> 110% -> 97% -> 100% in 0.13 s), hard word swaps, never on frame 0.
 *  Keyed by time, so it is the same at 30 or 60 fps; it is composited outside the 3D render, so nothing ever blurs or ghosts it. */
const POP2: [number, number][] = [[0, 0.4], [0.033, 1.38], [0.067, 1.1], [0.1, 0.97], [0.133, 1.0]];

const popAt = (s: number) => { if (s >= POP2[POP2.length - 1][0]) return 1; for (let i = 1; i < POP2.length; i++) if (s < POP2[i][0]) { const [a, va] = POP2[i - 1], [b, vb] = POP2[i]; return va + (vb - va) * (s - a) / (b - a); } return 1; };

export const Caption2: React.FC<{ f: number; words: readonly Word[] }> = ({ f, words }) => {
  if (f < 1) return null;
  let cur = words[0]; for (const w of words) if (f >= Math.max(1, w[1])) cur = w;
  const st = Math.max(1, cur[1]), sc = popAt((f - st) / FPS) * cur[2];
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <g transform={`translate(540 ${1920 * 0.726}) scale(${sc})`} fontFamily="'Arial Black', 'Segoe UI Black', sans-serif" fontWeight={900} fontSize={104} textAnchor="middle" dominantBaseline="middle">
        <text y={7} fill="rgba(0,0,0,0.5)" stroke="rgba(0,0,0,0.5)" strokeWidth={20} strokeLinejoin="round">{cur[0]}</text>
        <text fill="#e9f53c" stroke="#16161e" strokeWidth={20} strokeLinejoin="round" paintOrder="stroke fill">{cur[0]}</text>
      </g>
    </svg>
  );
};

/** camera move curve: enters already moving (60% speed), peaks mid-shot at about 2x, leaves at 60% - never a dead start or a dead stop */
export const camCurve = (u: number) => { const x = Math.min(1, Math.max(0, u)); return 0.6 * x + 0.4 * (3 * x * x - 2 * x * x * x); };
