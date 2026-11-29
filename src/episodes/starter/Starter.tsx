// STARTER SCENE: the smallest complete episode file. Copy this folder to start a new episode.
// Two shots keyed to narration words, the bright look, eased cameras, living characters and pop captions.
//   shot "street": the camera glides down Main Street toward the hero
//   shot "wave":   a reverse angle, the whole street turns and waves at the camera
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { buildTown, person, Look } from "../../styles/town/base";
import { CROWD, DAD, GRANDMA } from "../../styles/town/cast";
import { Word, at, V3, FPS } from "../../styles/town/timing";
import { aliveAll, restAll } from "../../styles/town/poses";
import { walk } from "../../styles/town/actions";
import { ease, lerp, LV } from "../../styles/town/motion";
import { live, faceDir, wave } from "../../styles/town/rig";
import { BrightPost, haze, daylight, brighten, fixStretch, Caption2, camCurve, HERO } from "../../styles/town/look";
import { upgradeTown } from "../../styles/town/facades";
import { STARTER } from "./starterWords";

const WORDS = STARTER.hook.words as unknown as readonly Word[];
export const STARTER_FRAMES = STARTER.hook.frames;

// Shots start on narration words, so picture and voice can never drift apart.
const w = (word: string, after = -1) => at(WORDS, word, after);
const S = { street: 0, wave: w("waves"), end: STARTER_FRAMES };
type Shot = Exclude<keyof typeof S, "end">;
const ORDER: Shot[] = ["street", "wave"];
ORDER.forEach((k, i) => { if (i && S[k] <= S[ORDER[i - 1]]) throw new Error(`shot ${k} out of order`); });
const shotAt = (f: number): Shot => { let s: Shot = "street"; for (const k of ORDER) if (f >= S[k]) s = k; return s; };
const nextOf = (s: Shot) => { const i = ORDER.indexOf(s); return i + 1 < ORDER.length ? S[ORDER[i + 1]] : S.end; };

const NEIGHBOURS: Look[] = [CROWD[0], DAD, CROWD[1], GRANDMA, CROWD[2], CROWD[3]];

const Inner: React.FC<{ f: number }> = ({ f }) => {
  const { camera, scene } = useThree();
  const X = useMemo(() => {
    const town = buildTown(); scene.add(town.root); upgradeTown(town.root); fixStretch(town.root); daylight(town.root, town.sun);
    town.sun.position.set(-26, 46, 30); town.sun.target.position.set(0, 0, -10);
    const mk = (L: Look) => { const p = person(L); p.phone.visible = false; town.root.add(p.root); return p; };
    const hero = mk(HERO);
    const crowd = NEIGHBOURS.map((L, i) => { const p = mk(L); p.root.userData.seed = i * 1.7; return p; });
    haze(scene); brighten(scene);
    scene.background = new THREE.Color(0xcfe9fb);
    return { town, hero, crowd };
  }, [scene]);

  const t = f / FPS, s = shotAt(f), cam = camera as THREE.PerspectiveCamera;
  const u = (f - S[s]) / Math.max(1, nextOf(s) - S[s]), cu = camCurve(u);
  restAll(scene);
  X.town.cars.forEach((c) => { c.g.position.z = c.z0 - c.lane * 9 * t; });

  // Stage first, then camera. Main Street: road |x| < 4, sidewalks 4.5..8 on both sides (people stand at y = 0.18).
  if (s === "street") {
    // enters already moving (camCurve), glides in low along the right sidewalk toward the hero
    cam.position.copy(LV(V3(5.0, 1.8, -3), V3(5.0, 1.6, -8.5), cu)); cam.fov = 50;
  } else {
    // stands in the middle of the road: the neighbours line both road edges, turn to look at YOU and wave.
    // A 9:16 frame is only ~35 degrees wide, so anyone more than ~0.3 x distance off-centre is out of shot.
    cam.position.copy(LV(V3(0.3, 1.5, -1.5), V3(0.1, 1.45, -3.0), cu)); cam.fov = 50;
  }
  X.town.cars.forEach((c) => { c.g.visible = s === "street"; });     // clear the road for the wave shot
  // the hero walks toward camera down the right sidewalk
  const heroZ = lerp(-16, -10, ease(f / STARTER_FRAMES));
  X.hero.root.position.set(5.8, 0.18, heroZ); faceDir(X.hero, 0, 1); walk(X.hero, -heroZ);
  live(X.hero, t, "smile");
  X.crowd.forEach((p, i) => {
    const side = i % 2 ? -1 : 1, z = -9 - i * 2.6;
    // street shot: everyone stands BEHIND the hero, so nobody sits between the gliding camera and its subject
    if (s === "street") p.root.position.set(side * (5.2 + (i % 3) * 0.7), 0.18, z - 10);
    else p.root.position.set(side * (1.7 + (i % 3) * 0.35), 0.02, -8 - i * 2.2);   // on the road edges, staggered in depth
    const turn = ease((f - S.wave - i * 3) / 10);                  // a ripple: each neighbour turns a few frames after the last
    const toCam = cam.position.clone().sub(p.root.position);       // turn from facing across the street to facing the camera
    faceDir(p, lerp(-side, toCam.x, turn), lerp(0, toCam.z, turn));
    if (turn > 0.2) wave(p, t * 9 + i, ease((f - S.wave - i * 3 - 4) / 8));
    live(p, t, turn > 0.5 ? "smile" : "focus");
  });
  if (s === "street") cam.lookAt(V3(5.8, 1.25, heroZ));
  else cam.lookAt(V3(0.6, 1.35, -16));

  aliveAll(scene, t);
  cam.far = 2000; cam.updateProjectionMatrix();
  return <BrightPost />;
};

export const Starter: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#cfe9fb" }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, preserveDrawingBuffer: true }} camera={{ fov: 50 }}>
        <Inner f={f} />
      </ThreeCanvas>
      <Caption2 f={f} words={WORDS} />
    </AbsoluteFill>
  );
};
