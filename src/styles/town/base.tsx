// Town style engine module.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

 // 4 s at 30 fps

// ---------------- helpers ----------------
export const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep?: [number, number]) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
};

export const plastic = (color: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o });

let seed = 7;

 const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** fine speckle (fabric, plastic, asphalt): multiplies the material colour, keeps it bright on average */
export const speckle = (n: number, lo: number, hi: number, size = 256) => tex(size, size, (g) => { const im = g.createImageData(size, size); for (let i = 0; i < size * size; i++) { const v = Math.round(255 * (lo + (hi - lo) * rnd())); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); if (n > 0) { g.globalAlpha = 0.25; for (let k = 0; k < n; k++) { g.fillStyle = rnd() > 0.5 ? "#ffffff" : "#b8b8b8"; g.beginPath(); g.arc(rnd() * size, rnd() * size, 1 + rnd() * 3, 0, 7); g.fill(); } } }, [2, 2]);

export const FABRIC = speckle(900, 0.86, 1.0), ASPHALT = speckle(2500, 0.75, 1.0), STONE = speckle(400, 0.9, 1.0);

/** clumpy hair: dark roots, lighter tips, strand streaks */
export const HAIRTEX = tex(256, 256, (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256); for (let k = 0; k < 1400; k++) { const x = rnd() * 256, y = rnd() * 256, l = 6 + rnd() * 14; g.strokeStyle = rnd() > 0.5 ? "rgba(255,255,255,0.7)" : "rgba(90,70,60,0.35)"; g.lineWidth = 1.5 + rnd() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 4, y + l); g.stroke(); } for (let k = 0; k < 120; k++) { g.fillStyle = "rgba(60,40,30,0.25)"; g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 4 + rnd() * 8, 0, 7); g.fill(); } }, [1, 1]);

/** leafy blobs for trees */
export const LEAFTEX = tex(256, 256, (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256); for (let k = 0; k < 700; k++) { g.fillStyle = rnd() > 0.45 ? "rgba(40,110,30,0.35)" : "rgba(220,255,160,0.45)"; g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, 3 + rnd() * 6, 2 + rnd() * 4, rnd() * 3, 0, 7); g.fill(); } }, [2, 2]);

export const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], r = 0) => {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
};

// ---------------- face decals (swappable on beats) ----------------
export type Face = "smile" | "blink" | "shock" | "sad" | "focus" | "talk";

/** Signature brows (Look.sigBrow): left brow (viewer's left) low and flat, right one raised - a cocked, knowing look that makes a main character recognisable */
export const sigBrows = (g: CanvasRenderingContext2D, f: Face, brow: string = "none") => {
  g.strokeStyle = "#3a2414"; g.lineCap = "round"; g.lineWidth = 10;
  const lift = f === "shock" || brow === "up" || brow === "grin" ? -14 : brow === "down" ? 6 : 0;
  const sad = f === "sad" || brow === "worried", cross = brow === "down";
  const ly = 72 + lift;
  g.beginPath();
  if (sad) { g.moveTo(74, ly + 6); g.lineTo(108, ly - 6); } else if (cross) { g.moveTo(74, ly - 5); g.lineTo(108, ly + 7); } else { g.moveTo(74, ly); g.lineTo(108, ly - 2); }
  g.stroke();
  const ry = 58 + lift;
  g.beginPath();
  if (cross) { g.moveTo(148, ry + 14); g.quadraticCurveTo(166, ry + 2, 184, ry + 2); } else { g.moveTo(148, ry + 9); g.quadraticCurveTo(166, ry - 9, 184, ry - 1); }
  g.stroke();
};

export const faceTex = (f: Face, glasses = false, moustache = false, sigBrow = false) => tex(256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  const eye = (x: number) => {
    if (f === "blink") { g.strokeStyle = "#2a2a35"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.arc(x, 112, 14, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); return; }
    const ry = f === "shock" ? 26 : f === "focus" ? 13 : 21;
    g.fillStyle = "#2b2b36"; g.beginPath(); g.ellipse(x, 110, 14, ry, 0, 0, 7); g.fill();
    g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x - 4, 102 - ry * 0.25, 5, 6.5, 0, 0, 7); g.fill();
  };
  eye(92); eye(164);
  if (sigBrow) sigBrows(g, f);
  if (glasses) { g.strokeStyle = "#3a3a44"; g.lineWidth = 6; g.strokeRect(62, 82, 58, 54); g.strokeRect(136, 82, 58, 54); g.beginPath(); g.moveTo(120, 106); g.lineTo(136, 106); g.stroke(); }
  if (moustache) { g.fillStyle = "#8a6a52"; g.beginPath(); g.ellipse(128, 160, 44, 10, 0, 0, 7); g.fill(); }
  g.lineCap = "round";
  if (f === "smile" || f === "blink") { g.fillStyle = "#2b2b36"; g.beginPath(); g.moveTo(98, 166); g.quadraticCurveTo(128, 200, 158, 166); g.closePath(); g.fill(); g.fillStyle = "#f07a8a"; g.beginPath(); g.ellipse(128, 182, 16, 7, 0, 0, 7); g.fill(); }
  else if (f === "talk") { g.fillStyle = "#2b2b36"; g.beginPath(); g.ellipse(128, 176, 22, 16, 0, 0, 7); g.fill(); g.fillStyle = "#f07a8a"; g.beginPath(); g.ellipse(128, 184, 13, 6, 0, 0, 7); g.fill(); }
  else if (f === "shock") { g.fillStyle = "#c0303a"; g.beginPath(); g.ellipse(128, 178, 12, 16, 0, 0, 7); g.fill(); }
  else if (f === "sad") { g.strokeStyle = "#2b2b36"; g.lineWidth = 7; g.beginPath(); g.arc(128, 196, 22, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
  else { g.strokeStyle = "#2b2b36"; g.lineWidth = 6; g.beginPath(); g.moveTo(112, 176); g.lineTo(144, 176); g.stroke(); }
});

// ---------------- a blocky person ----------------
export type Look = { skin: number; hair: number; top: number; topTrim: number; pants: number; shoes: number; glasses?: boolean; moustache?: boolean; hairStyle?: "spiky" | "flat" | "white"; sigBrow?: boolean };

export type Person = { root: THREE.Group; hipL: THREE.Group; hipR: THREE.Group; kneeL: THREE.Group; kneeR: THREE.Group; shL: THREE.Group; shR: THREE.Group; neck: THREE.Group; body: THREE.Group; face: THREE.Mesh; phone: THREE.Group };

export const jacketTex = (top: number, trim: number) => tex(256, 256, (g) => {
  const c = "#" + top.toString(16).padStart(6, "0"), t = "#" + trim.toString(16).padStart(6, "0");
  g.fillStyle = c; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#f4f2ee"; g.fillRect(104, 0, 48, 256);                       // open jacket, white tee
  g.fillStyle = "#d8d4cc"; for (let y = 6; y < 256; y += 10) { g.fillRect(100, y, 4, 5); g.fillRect(152, y, 4, 5); } // zippers
  g.fillStyle = t; g.fillRect(0, 240, 256, 6); g.fillRect(40, 0, 50, 6); g.fillRect(166, 0, 50, 6);
  g.strokeStyle = "rgba(255,255,255,0.18)"; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 120); g.quadraticCurveTo(60, 150, 50, 200); g.stroke();
});

export const person = (L: Look): Person => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = plastic(L.skin, { roughness: 0.45 }), top = plastic(L.top, { map: FABRIC, roughness: 0.7 }), pants = plastic(L.pants, { map: FABRIC, roughness: 0.75 }), shoes = plastic(L.shoes, { roughness: 0.4, map: STONE });
  const LEG = 0.66, TW = 0.62, TH = 0.62, TD = 0.31, AW = 0.29;
  const knees: THREE.Group[] = [];
  const leg = (side: number) => {
    const hip = new THREE.Group(); hip.position.set(side * TW / 4, LEG, 0); body.add(hip);
    const UP = LEG * 0.5;
    const u = box(TW / 2 - 0.01, UP, TD, pants, 0.02); u.position.y = -UP / 2; hip.add(u);
    const knee = new THREE.Group(); knee.position.y = -UP; hip.add(knee); knees.push(knee);
    const l = box(TW / 2 - 0.012, LEG - UP - 0.1, TD - 0.005, pants, 0.02); l.position.y = -(LEG - UP - 0.1) / 2; knee.add(l);
    const sh = box(TW / 2 - 0.01, 0.1, TD + 0.02, shoes, 0.02); sh.position.set(0, -(LEG - UP) + 0.05, 0.01); knee.add(sh);
    return hip;
  };
  const hipL = leg(-1), hipR = leg(1);
  const torso = box(TW, TH, TD, top, 0.03); torso.position.y = LEG + TH / 2; body.add(torso);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(TW * 0.98, TH * 0.98), new THREE.MeshStandardMaterial({ map: jacketTex(L.top, L.topTrim), roughness: 0.6 }));
  front.position.set(0, LEG + TH / 2, TD / 2 + 0.002); body.add(front);
  const arm = (side: number) => {
    const sh = new THREE.Group(); sh.position.set(side * (TW / 2 + AW / 2), LEG + TH - 0.06, 0); body.add(sh);
    const sleeve = box(AW, TH * 0.72, TD, top, 0.03); sleeve.position.y = -TH * 0.36 + 0.06; sh.add(sleeve);
    const cuff = box(AW + 0.01, 0.035, TD + 0.01, plastic(L.topTrim)); cuff.position.y = -TH * 0.62 + 0.06; sh.add(cuff);
    const hand = box(AW - 0.02, TH * 0.24, TD - 0.03, skin, 0.03); hand.position.y = -TH * 0.82 + 0.06; sh.add(hand);
    return sh;
  };
  const shL = arm(-1), shR = arm(1);
  const neck = new THREE.Group(); neck.position.set(0, LEG + TH, 0); body.add(neck);
  const head = box(0.42, 0.4, 0.4, skin, 0.09); head.position.y = 0.21; neck.add(head);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), new THREE.MeshBasicMaterial({ map: faceTex("smile", L.glasses, L.moustache, L.sigBrow), transparent: true, toneMapped: false }));
  face.position.set(0, 0.2, 0.201); face.userData = { glasses: L.glasses, moustache: L.moustache, sigBrow: L.sigBrow, cur: "smile" }; neck.add(face);
  const hairM = plastic(L.hair, L.hairStyle === "white" ? { roughness: 0.5 } : { roughness: 0.65, map: HAIRTEX });
  const cap = box(0.46, 0.14, 0.44, hairM, 0.05); cap.position.set(0, 0.42, -0.01); neck.add(cap);
  const back = box(0.46, 0.22, 0.1, hairM, 0.04); back.position.set(0, 0.32, -0.18); neck.add(back);
  for (const sx of [-1, 1]) { const tuft = box(0.08, 0.2, 0.36, hairM, 0.03); tuft.position.set(sx * 0.225, 0.33, -0.03); neck.add(tuft); }
  if (L.hairStyle !== "flat" && L.hairStyle !== "white") for (let i = 0; i < 11; i++) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.13, 5), hairM); sp.position.set(-0.19 + (i % 6) * 0.076, 0.5, -0.12 + 0.13 * Math.floor(i / 6) + 0.03 * Math.sin(i * 2.1)); sp.rotation.z = 0.25 * (i - 3) / 3; sp.castShadow = true; neck.add(sp);
  }
  // phone in the right hand
  const phone = new THREE.Group();
  const pb = box(0.13, 0.24, 0.025, plastic(0x22232a, { roughness: 0.3 }), 0.012); phone.add(pb);
  const ps = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.215), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, toneMapped: false })); ps.position.z = 0.014; phone.add(ps);
  phone.position.set(-0.16, -TH * 0.92, 0.1); phone.rotation.set(-0.35, 0, 0); shR.add(phone);
  const P = { root, hipL, hipR, kneeL: knees[0], kneeR: knees[1], shL, shR, neck, body, face, phone }; root.userData.person = P; root.userData.seed = root.id * 0.618;
  return P;
};

export const setFace = (p: Person, f: Face) => {
  if (p.face.userData.cur === f) return;
  (p.face.material as THREE.MeshBasicMaterial).map = faceTex(f, p.face.userData.glasses, p.face.userData.moustache, p.face.userData.sigBrow); (p.face.material as THREE.MeshBasicMaterial).needsUpdate = true; p.face.userData.cur = f;
};

/** walk while staring at the phone: legs swing, left arm swings, right arm holds the phone up, head tilted down */
export const walkPhone = (p: Person, t: number, speed = 1) => {
  const ph = t * 2 * Math.PI * 1.7 * speed;
  p.hipL.rotation.x = 0.42 * Math.sin(ph); p.hipR.rotation.x = -0.42 * Math.sin(ph);
  p.shR.rotation.set(-1.15, 0, 0.32); p.shL.rotation.set(-1.15, 0, -0.32);
  p.neck.rotation.x = 0.32;
  p.body.position.y = 0.025 * Math.abs(Math.cos(ph));
};

// ---------------- the town ----------------
export const PASTELS = [0xb9a8d6, 0xc9e8dc, 0xf3e6c4, 0xd6c2e6, 0xbfd8f0, 0xf2d0d8, 0xe0e8c8];

export const facade = (wall: number) => tex(256, 512, (g) => {
  g.fillStyle = "#" + wall.toString(16).padStart(6, "0"); g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) {
    const X = 30 + x * 120, Y = 30 + y * 120;
    g.fillStyle = "#ffffff"; g.fillRect(X - 8, Y - 8, 92, 98);
    const gr = g.createLinearGradient(X, Y, X + 76, Y + 82); gr.addColorStop(0, "#9fd0f2"); gr.addColorStop(1, "#5a8ec8"); g.fillStyle = gr; g.fillRect(X, Y, 76, 82);
    g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(X + 6, Y + 6, 18, 70);
    g.fillStyle = "#ffffff"; g.fillRect(X + 36, Y, 4, 82); g.fillRect(X - 10, Y + 86, 96, 10);
  }
});

export const stripes = (a: string, b: string) => tex(256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 32, 0, 32, 64); } g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 54, 256, 10); });

export const glassTower = tex(128, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, "#9fe6ff"); gr.addColorStop(0.5, "#5cc8f0"); gr.addColorStop(1, "#3a9fd8"); g.fillStyle = gr; g.fillRect(0, 0, 128, 512);
  g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 2; for (let y = 0; y < 512; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); } for (let x = 0; x < 128; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
}, [1, 1]);

export const buildTown = () => {
  const r = new THREE.Group();
  const asphalt = plastic(0x5a5d80, { roughness: 0.9, map: ASPHALT }), walk = plastic(0xdcdee5, { roughness: 0.85, map: STONE });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(9, 600), asphalt); road.rotation.x = -Math.PI / 2; road.position.z = -250; road.receiveShadow = true; r.add(road);
  for (const s of [-1, 1]) {
    const sw = box(4, 0.18, 600, walk); sw.position.set(s * 6.5, 0.09, -250); r.add(sw);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 600), plastic(0xffffff)); line.rotation.x = -Math.PI / 2; line.position.set(s * 4.1, 0.01, -250); r.add(line);
  }
  for (let z = 10; z > -500; z -= 6) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 2.6), plastic(0xf2df3d)); d.rotation.x = -Math.PI / 2; d.position.set(0, 0.012, z); r.add(d); }
  for (let z = 10; z > -500; z -= 1.6) for (const s of [-1, 1]) { const tl = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.03), plastic(0xbfc2cc)); tl.rotation.x = -Math.PI / 2; tl.position.set(s * 6.5, 0.185, z); r.add(tl); }
  // façades both sides, shopfronts + striped awnings at street level
  const AW = [["#3fd0e0", "#ffffff"], ["#ef4d5a", "#ffffff"], ["#f2df3d", "#ffffff"], ["#7fd36a", "#ffffff"]];
  let k = 0;
  for (const s of [-1, 1]) for (let z = 12; z > -330; k++) {
    const w = 7 + (k % 3) * 1.5, h = 11 + ((k * 7) % 4) * 3.5, col = PASTELS[k % PASTELS.length];
    const ft = facade(col); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(w / 6, h / 12);
    const b = box(8, h, w, [plastic(col), plastic(col), plastic(col), plastic(col), plastic(col), plastic(col)]);
    (b.material as THREE.Material[])[s > 0 ? 1 : 0] = new THREE.MeshStandardMaterial({ map: ft, roughness: 0.7 });
    b.position.set(s * 12.5, h / 2, z - w / 2); r.add(b);
    // facade detail: a white ledge every floor, a parapet, rooftop units, a few balconies
    const trim = plastic(0xffffff, { roughness: 0.6 }), fx = s * 8.45;
    for (let y = 3.6; y < h - 0.5; y += 3) { const ledge = box(0.25, 0.18, w, trim); ledge.position.set(fx, y, z - w / 2); ledge.castShadow = false; r.add(ledge); }
    const par = box(8.3, 0.5, w + 0.3, trim); par.position.set(s * 12.5, h + 0.25, z - w / 2); r.add(par);
    for (let q = 0; q < 2; q++) { const ac = box(1.4, 0.8, 1.2, plastic(0xc8ccd6)); ac.position.set(s * (11 + q * 2.5), h + 0.9, z - w / 2 + (q ? 1.5 : -1.5)); r.add(ac); }
    if (k % 2 === 0) for (let y = 6.6; y < h - 2; y += 6) { const bal = box(0.8, 0.12, w * 0.4, trim); bal.position.set(s * 8.1, y, z - w / 2); r.add(bal); const rail = box(0.06, 0.6, w * 0.4, plastic(0x3a3d4a)); rail.position.set(s * 7.72, y + 0.35, z - w / 2); r.add(rail); }
    const shop = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.6, 3), plastic(0x2f6fd6, { roughness: 0.15, metalness: 0.1 })); shop.position.set(s * 8.49, 1.7, z - w / 2); shop.rotation.y = -s * Math.PI / 2; r.add(shop);
    const [a, bb] = AW[k % AW.length];
    const awn = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, 1.6), new THREE.MeshStandardMaterial({ map: stripes(a, bb), side: THREE.DoubleSide, roughness: 0.6 }));
    awn.position.set(s * 7.9, 3.7, z - w / 2); awn.rotation.set(0, -s * Math.PI / 2, 0); awn.rotateX(-0.75); awn.castShadow = true; r.add(awn);
    z -= w + 0.2;
  }
  // distant glass towers, billboard, trees, lamps, cars
  for (let i = 0; i < 16; i++) { const h = 70 + (i * 37) % 80, gm = new THREE.MeshStandardMaterial({ map: glassTower, roughness: 0.2, metalness: 0.05, emissive: 0x7fd8ff, emissiveIntensity: 0.35 }); const t = box(16, h, 16, gm); t.position.set((i % 2 ? 1 : -1) * (14 + (i % 4) * 12), h / 2, -260 - Math.floor(i / 4) * 35); r.add(t); }
  const cloudM = new THREE.MeshBasicMaterial({ map: tex(256, 128, (g) => { g.fillStyle = "rgba(255,255,255,0.95)"; for (const [x, y, rr] of [[70, 80, 40], [120, 60, 52], [175, 78, 42], [130, 92, 46]]) { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); } }), transparent: true, depthWrite: false, fog: false });
  for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.PlaneGeometry(70, 35), cloudM); c.position.set(-160 + i * 42, 120 + (i % 3) * 25, -520); r.add(c); }
  const bill = box(8, 12, 0.6, [plastic(0x333344), plastic(0x333344), plastic(0x333344), plastic(0x333344), new THREE.MeshBasicMaterial({ map: tex(128, 192, (g) => { const gr = g.createLinearGradient(0, 0, 0, 192); gr.addColorStop(0, "#f7b6e8"); gr.addColorStop(1, "#ffd27a"); g.fillStyle = gr; g.fillRect(0, 0, 128, 192); g.font = "900 110px sans-serif"; g.fillStyle = "#f2c230"; g.textAlign = "center"; g.fillText("$", 64, 140); }), toneMapped: false }), plastic(0x333344)]);
  bill.position.set(0, 18, -320); r.add(bill);
  const leaf = plastic(0x5cc83c, { roughness: 0.8, map: LEAFTEX }), trunk = plastic(0x8a5a3a, { map: FABRIC });
  for (let z = 4; z > -320; z -= 14) for (const s of [-1, 1]) {
    if (s > 0 && z - 7 > -24 && z - 7 < 8) continue; // keep the sidewalk shot's lens clear
    const tr = new THREE.Group(); tr.position.set(s * 4.9, 0.18, z - (s > 0 ? 7 : 0));
    const tk = box(0.22, 1.8, 0.22, trunk); tk.position.y = 0.9; tr.add(tk);
    for (const [x, y, zz, rr] of [[0, 2.4, 0, 0.9], [0.5, 2.1, 0.2, 0.65], [-0.45, 2.2, -0.1, 0.7], [0.1, 2.9, 0.1, 0.6]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(rr, 2), leaf); b.position.set(x, y, zz); b.castShadow = true; tr.add(b); }
    r.add(tr);
    const lp = new THREE.Group(); lp.position.set(s * 4.7, 0.18, z - 4 - (s > 0 ? 7 : 0));
    const pole = box(0.12, 4.6, 0.12, plastic(0x2a2c36)); pole.position.y = 2.3; lp.add(pole);
    const arm = box(0.9, 0.08, 0.1, plastic(0x2a2c36)); arm.position.set(-s * 0.4, 4.6, 0); lp.add(arm);
    r.add(lp);
  }
  const CAR = [0xf2c23a, 0x5ab8e0, 0x6ac46a, 0xe86a6a, 0xa98ae0];
  const cars: { g: THREE.Group; lane: number; z0: number }[] = [];
  for (let i = 0; i < 16; i++) { const c = new THREE.Group(); const s = i % 2 ? -1 : 1; c.position.set(s * 2.2, 0, -14 - i * 19); c.rotation.y = s > 0 ? 0 : Math.PI; const bd = box(1.9, 0.8, 3.8, plastic(CAR[i % 5], { roughness: 0.35 }), 0.25); bd.position.y = 0.6; c.add(bd); const cab = box(1.6, 0.6, 2, plastic(0x2a3a55, { roughness: 0.2 }), 0.2); cab.position.set(0, 1.25, -0.2); c.add(cab);
    for (const [wx, wz] of [[-0.95, 1.2], [0.95, 1.2], [-0.95, -1.2], [0.95, -1.2]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 16), plastic(0x23232a)); wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.3, wz); c.add(wh); }
    r.add(c); cars.push({ g: c, lane: s, z0: -14 - i * 19 }); }
  // sun + sky
  const sun = new THREE.DirectionalLight(0xfff4e6, 3.0); sun.position.set(-30, 50, 20); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 200 }); r.add(sun, sun.target);
  r.add(new THREE.HemisphereLight(0xd8eeff, 0xe2dcd2, 1.85));
  return { root: r, sun, cars };
};

export const skyTex = tex(8, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#5fb6ef"); gr.addColorStop(0.55, "#9fd6f6"); gr.addColorStop(1, "#e6f4fd"); g.fillStyle = gr; g.fillRect(0, 0, 8, 512); });
