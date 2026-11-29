// Town style engine module.
import * as THREE from "three";
import { plastic, person, Person } from "./base";

const JOINTS = ["body", "neck", "shL", "shR", "hipL", "hipR", "kneeL", "kneeR"] as const;

/** zero every joint (call at the top of each frame for every person a shot uses) */
export const resetPose = (p: Person) => { for (const k of JOINTS) { p[k].rotation.set(0, 0, 0); } p.body.position.set(0, 0, 0); p.shL.visible = p.shR.visible = true; };

// ---------------- set dressing (detail pass, 2026-11-19) ----------------
const P = (c: number, o: THREE.MeshStandardMaterialParameters = {}) => plastic(c, { roughness: 0.6, ...o });

// ---------------- the life layer (animation pass 2026-11-19) ----------------
/** small continuous motion on top of whatever pose a shot set: breathing, a slow head drift, weight shift, arm sway.
 *  Deterministic from (time, per-person seed). Skip with userData.still. */
const _q = new THREE.Quaternion(), _ax = new THREE.Vector3();

export const alive = (p: Person, t: number, amt = 1) => {
  const s = p.root.userData.seed ?? 0, k = amt;
  p.body.position.y += k * 0.007 * Math.sin(t * 2.1 + s);                                       // breathing
  p.body.rotation.z += k * 0.018 * Math.sin(t * 0.9 + s * 1.7);                                 // weight shift
  p.neck.rotation.y += k * 0.07 * Math.sin(t * 0.55 + s * 2.3) + k * 0.025 * Math.sin(t * 1.7 + s);
  p.neck.rotation.x += k * 0.03 * Math.sin(t * 0.8 + s * 0.9);
  for (const [sh, ph] of [[p.shL, 0], [p.shR, 1.9]] as const) {                                 // arms hang and sway a little
    _q.setFromAxisAngle(_ax.set(0, 0, 1), k * 0.035 * Math.sin(t * 1.1 + s + ph)); sh.quaternion.multiply(_q);
    _q.setFromAxisAngle(_ax.set(1, 0, 0), k * 0.03 * Math.sin(t * 0.7 + s * 1.3 + ph)); sh.quaternion.multiply(_q);
  }
};

/** apply the life layer to every visible person in the scene (call once at the end of a frame) */
export const aliveAll = (scene: THREE.Object3D, t: number) => {
  const visit = (o: THREE.Object3D) => {
    if (!o.visible) return;
    const P = o.userData.person as Person | undefined;
    if (P && !o.userData.still) alive(P, t, o.userData.lifeAmt ?? 1);
    o.children.forEach(visit);
  };
  visit(scene);
};

const JN = ["body", "neck", "shL", "shR", "hipL", "hipR", "kneeL", "kneeR"] as const;

/** call at the TOP of every frame: snapshots each person's built pose the first time, restores it every frame after,
 *  so the life layer (and anything a shot forgets) can never accumulate across frames or differ between render tabs */
export const restAll = (scene: THREE.Object3D) => scene.traverse((o) => {
  const P = o.userData.person as Person | undefined; if (!P) return;
  if (!o.userData.rest) o.userData.rest = JN.map((k) => [P[k].position.clone(), P[k].quaternion.clone()]);
  else (o.userData.rest as [THREE.Vector3, THREE.Quaternion][]).forEach(([pos, q], i) => { P[JN[i]].position.copy(pos); P[JN[i]].quaternion.copy(q); });
});
