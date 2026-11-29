// Town style engine module.
import * as THREE from "three";
import { Person, Face } from "./base";
import { aimArm } from "./cast";
import { V3 } from "./timing";
import { lerp, gaze, Brow, blinkAt } from "./motion";

export const clampR = (x: number, m: number) => Math.max(-m, Math.min(m, x));

/** turn the head toward a world point (amt of the way) and send the eyes the rest of the way */
export const lookAt = (p: Person, wt: THREE.Vector3, face: Face = "smile", brow: Brow = "none", amt = 0.65) => {
  p.root.updateMatrixWorld(true);
  const l = p.root.worldToLocal(wt.clone()); l.y -= 1.5;
  const yaw = Math.atan2(l.x, l.z), pitch = Math.atan2(l.y, Math.hypot(l.x, l.z));
  const hy = clampR(yaw * amt, 1.0), hp = clampR(pitch * amt, 0.55);
  p.neck.rotation.y += hy; p.neck.rotation.x -= hp;
  gaze(p, face, (yaw - hy) / 0.45, (pitch - hp) / 0.35, brow);
};

/** a world point -> the shoulder's parent (body) space, for aimArm */
export const toBody = (p: Person, wt: THREE.Vector3) => { p.root.updateMatrixWorld(true); return p.body.worldToLocal(wt.clone()); };

export const handWorld = (p: Person, sh: THREE.Group) => { p.root.updateMatrixWorld(true); return sh.localToWorld(V3(0, -0.5, 0.02)); };

/** natural blink on top of whatever face a character shows */
export const live = (p: Person, t: number, face: Face, gx = 0, gy = 0, brow: Brow = "none") => gaze(p, blinkAt(t, p.root.userData.seed ?? 0) ? "blink" : face, gx, gy, brow);

export const wave = (p: Person, k: number, up = 1) => { aimArm(p.shL, V3(-0.78 - 0.25 * Math.sin(k), lerp(0.8, 2.45, up), lerp(0.15, 0.25, up))); p.neck.rotation.z += 0.1 * Math.sin(k) * up; };

export const faceDir = (p: Person, dx: number, dz: number) => { p.root.rotation.set(0, Math.atan2(dx, dz), 0); };
