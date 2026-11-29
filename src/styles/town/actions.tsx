// Town style engine module.
import { Person } from "./base";
import { aimArm, sprite } from "./cast";
import { V3 } from "./timing";

/** a white speech bubble sprite with a tail */
export const speech = (txt: string) => sprite(640, 240, (g) => {
  g.fillStyle = "#ffffff"; g.strokeStyle = "#1c1c24"; g.lineWidth = 10;
  g.beginPath(); g.roundRect(14, 14, 612, 160, 60); g.moveTo(250, 170); g.lineTo(300, 230); g.lineTo(330, 170); g.fill(); g.stroke();
  g.fillStyle = "#ffffff"; g.fillRect(255, 160, 70, 14);
  g.font = "900 50px 'Arial Black'"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1c1c24"; g.fillText(txt, 320, 96);
}, 0.6);

export const dance = (p: Person, k: number) => {
  aimArm(p.shL, V3(-0.6, 1.25 + 0.75 * Math.max(0, Math.sin(k)), 0.2)); aimArm(p.shR, V3(0.6, 1.25 + 0.75 * Math.max(0, Math.sin(k + Math.PI)), 0.2));
  p.body.position.y = 0.05 * Math.abs(Math.sin(k)); p.hipL.rotation.x = 0.3 * Math.sin(k); p.hipR.rotation.x = -0.3 * Math.sin(k); p.neck.rotation.z = 0.15 * Math.sin(k);
};

export const walk = (p: Person, dist: number, stride = 1.15) => { const ph = (dist / stride) * Math.PI * 2, sp = Math.sin(ph); p.hipL.rotation.x = 0.42 * sp; p.hipR.rotation.x = -0.42 * sp; p.kneeL.rotation.x = 0.55 * Math.max(0, -Math.sin(ph - 0.6)); p.kneeR.rotation.x = 0.55 * Math.max(0, Math.sin(ph - 0.6)); p.shL.rotation.x = -0.32 * sp; p.shR.rotation.x = 0.32 * sp; p.body.position.y = 0.03 * Math.abs(Math.cos(ph)) - 0.015; p.body.rotation.y = 0.06 * sp; p.neck.rotation.y = -0.05 * sp; };

export const sit = (p: Person) => { p.hipL.rotation.x = p.hipR.rotation.x = -1.55; p.kneeL.rotation.x = p.kneeR.rotation.x = 1.55; };

export const cheer = (p: Person, k: number) => { aimArm(p.shL, V3(-0.45, 2.1 + 0.15 * Math.sin(k), 0.15)); aimArm(p.shR, V3(0.45, 2.1 + 0.15 * Math.sin(k + 1.3), 0.15)); p.body.position.y = 0.05 * Math.max(0, Math.sin(k * 1.4)); };
