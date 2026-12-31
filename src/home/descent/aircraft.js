import * as THREE from 'three';
import { BIRD, BIRD_ORDER, WORDMARK_PATH } from '../../brand/logoData.js';

// A narrow-body airliner built procedurally at real-world scale (metres):
// ~37 m long, ~34 m span, 4 m fuselage. The Noctra Hours livery is painted
// onto a canvas texture using the traced logo paths, so the branding sits in
// the fuselage paint rather than floating in front of it.

const LEN = 37;
const R = 2;
const CIRC = 2 * Math.PI * R;

// Fuselage radius along its length, tail (0) to nose (37).
const PROFILE = [
  [0.0, 0.05], [0.25, 0.3], [1.6, 0.7], [3.6, 1.15], [5.8, 1.55], [8.0, 1.86], [10.2, 1.99], [11.5, 2.0],
  [31.0, 2.0], [32.6, 1.94], [33.9, 1.78], [35.0, 1.5], [35.9, 1.12], [36.5, 0.72], [36.85, 0.36], [37.0, 0.02],
];

function birdPath() {
  const p = new Path2D();
  for (const k of BIRD_ORDER) {
    const pts = BIRD[k];
    p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
    p.closePath();
  }
  return p;
}

function liveryTexture(maxAniso) {
  const W = 4096, H = 1024;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const kx = W / LEN;           // px per metre along the fuselage
  const ky = H / CIRC;          // px per metre around it
  // Row 0 = starboard (+Z) side at the horizontal, rows grow going over the top.
  c.fillStyle = '#f4f5f7';
  c.fillRect(0, 0, W, H);
  // Graphite belly with a thin accent line on each side.
  const rowOf = deg => (deg / 360) * H;
  c.fillStyle = '#1c1f25';
  c.fillRect(0, rowOf(214), W, rowOf(326) - rowOf(214));
  c.fillStyle = '#8bb8ff';
  c.fillRect(0, rowOf(209), W, rowOf(2.2));
  c.fillRect(0, rowOf(328.8), W, rowOf(2.2));

  const wordmark = new Path2D(WORDMARK_PATH);
  const bird = birdPath();

  // side +1: starboard (row = h·ky, mirrored vertically); side -1: port.
  // dir: +1 when local x runs toward the nose (starboard), -1 on the port side.
  const sides = [
    { dir: 1, set: (m0, h0) => c.setTransform(kx, 0, 0, -ky, m0 * kx, h0 * ky) },
    { dir: -1, set: (m0, h0) => c.setTransform(-kx, 0, 0, ky, m0 * kx, H / 2 - h0 * ky) },
  ];
  for (const s of sides) {
    // Cabin windows.
    c.fillStyle = '#20242c';
    for (let m = 9.2; m < 31.6; m += 0.53) {
      if ((m > 12.7 && m < 13.4) || (m > 24.6 && m < 25.3)) continue; // over-wing exits
      s.set(m, 0.95);
      c.beginPath();
      c.roundRect(-0.12, 0, 0.24, 0.36, 0.1);
      c.fill();
    }
    // Doors.
    c.strokeStyle = 'rgba(30,34,42,.5)';
    c.lineWidth = 0.035;
    for (const m of [31.9, 8.0]) { s.set(m, 1.25); c.beginPath(); c.roundRect(-0.42, 0, 0.84, 1.9, 0.18); c.stroke(); }
    // Cockpit glazing.
    c.fillStyle = '#15181d';
    s.set(34.55, 1.05);
    c.beginPath(); c.moveTo(-0.35, 0); c.lineTo(0.75, 0.05); c.lineTo(0.95, -0.42); c.lineTo(-0.2, -0.5); c.closePath(); c.fill();
    // NOCTRA HOURS wordmark along the crown of the cabin (path units: 670 × 54).
    const wmH = 0.92, wmScale = wmH / 54, wmLen = 670 * wmScale;
    const wmCentre = 19.4;
    s.set(wmCentre - (s.dir * wmLen) / 2, 2.12);
    c.fillStyle = '#16191f';
    c.save(); c.scale(wmScale, wmScale); c.fill(wordmark, 'evenodd'); c.restore();
    // The bird ahead of the title, always flying toward the nose.
    // The bird occupies m ∈ [A, A + bw] on both sides; starboard draws it mirrored.
    const bs = 0.0046, bw = 278 * bs, A = wmCentre + wmLen / 2 + 0.55;
    s.set(s.dir > 0 ? A : A + bw, 2.18);
    c.save();
    if (s.dir > 0) { c.scale(-bs, bs); c.translate(-278, 0); } else c.scale(bs, bs);
    c.fill(bird);
    c.restore();
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function finTexture(maxAniso) {
  const S = 1024;
  const cv = document.createElement('canvas');
  cv.width = S; cv.height = S;
  const c = cv.getContext('2d');
  c.clearRect(0, 0, S, S);
  c.fillStyle = '#ffffff';
  const sc = S / 300;
  c.setTransform(sc, 0, 0, sc, (S - 278 * sc) / 2, (S - 262 * sc) / 2);
  c.fill(birdPath());
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function fuselageGeometry() {
  const pts = PROFILE.map(([x, r]) => new THREE.Vector2(r, x));
  const g = new THREE.LatheGeometry(pts, 72);
  g.rotateZ(-Math.PI / 2); // axis Y → X, nose toward +X
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    // Upswept tail cone and a slight nose droop.
    if (x < 10) pos.setY(i, pos.getY(i) + 0.95 * Math.pow(1 - x / 10, 1.6));
    if (x > 34) pos.setY(i, pos.getY(i) - 0.18 * ((x - 34) / 3));
    // Map texture by true length so the livery is not stretched.
    uv.setXY(i, x / LEN, uv.getX(i));
  }
  g.translate(-LEN / 2, 0, 0);
  g.computeVertexNormals();
  return g;
}

// A swept surface (wing / stabiliser / fin) extruded from its planform.
function surface({ root, tip, span, sweep, thick, vertical = false }) {
  const s = new THREE.Shape();
  const off = Math.tan(sweep) * span;
  s.moveTo(0, 0);
  s.lineTo(-root, 0);
  s.lineTo(-off - tip, span);
  s.lineTo(-off, span);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.35, bevelSize: thick * 0.4, bevelSegments: 2, steps: 1 });
  g.translate(0, 0, -thick / 2);
  if (!vertical) g.rotateX(Math.PI / 2); // span along +Z
  return g;
}

function nacelle(mat, darkMat) {
  const g = new THREE.Group();
  const prof = [[0, 0.78], [0.3, 0.98], [1.2, 1.08], [3.0, 1.02], [4.2, 0.78], [4.7, 0.5]].map(([x, r]) => new THREE.Vector2(r, x));
  const shell = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), mat);
  shell.rotation.z = Math.PI / 2; // lathe axis (intake → exhaust) now runs toward -X
  g.add(shell);
  const fan = new THREE.Mesh(new THREE.CircleGeometry(0.8, 32), darkMat);
  fan.rotation.y = Math.PI / 2;
  fan.position.x = -0.15;
  g.add(fan);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 20), mat);
  spinner.rotation.z = -Math.PI / 2;
  spinner.position.x = 0.05;
  g.add(spinner);
  return g;
}

// Panel seams, rivet lines and door outlines as a bump map in the livery's
// layout (u along the fuselage, v around it), plus baked ambient occlusion
// where the wings and tailplane meet the fuselage.
function fuselageDetail() {
  const W = 2048, H = 512;
  const kx = W / LEN, rowOf = deg => (deg / 360) * H;
  const bump = document.createElement('canvas'); bump.width = W; bump.height = H;
  const b = bump.getContext('2d');
  b.fillStyle = '#808080'; b.fillRect(0, 0, W, H);
  b.strokeStyle = '#5a5a5a'; b.lineWidth = 1.4;
  for (let m = 3.2; m < 35; m += 2.05) { b.beginPath(); b.moveTo(m * kx, 0); b.lineTo(m * kx, H); b.stroke(); }
  for (const deg of [12, 58, 122, 168, 205, 335]) { b.beginPath(); b.moveTo(0, rowOf(deg)); b.lineTo(W, rowOf(deg)); b.stroke(); }
  b.fillStyle = '#6c6c6c';
  for (let m = 3.2; m < 35; m += 0.26) for (const deg of [12, 58, 122, 168]) b.fillRect(m * kx - 0.6, rowOf(deg) - 3.5, 1.2, 1.2);
  // doors and cargo hatches, both sides
  b.strokeStyle = '#4a4a4a'; b.lineWidth = 2;
  for (const [deg, flip] of [[18, 1], [162, -1]]) {
    for (const m of [31.9, 8.0]) { b.strokeRect((m - 0.42) * kx, rowOf(deg) - (flip > 0 ? 0 : 1.9 * H / (2 * Math.PI * 2)), 0.84 * kx, 1.9 * H / (2 * Math.PI * 2)); }
  }
  for (const m of [26.5, 11.5]) b.strokeRect((m - 0.9) * kx, rowOf(232), 1.8 * kx, rowOf(22));
  const ao = document.createElement('canvas'); ao.width = 512; ao.height = 128;
  const a = ao.getContext('2d');
  a.fillStyle = '#fff'; a.fillRect(0, 0, 512, 128);
  const blob = (m0, m1, deg, spreadDeg, k) => {
    const x0 = (m0 / LEN) * 512, x1 = (m1 / LEN) * 512, y = (deg / 360) * 128, r = (spreadDeg / 360) * 128;
    const g = a.createLinearGradient(0, y - r, 0, y + r);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, `rgba(0,0,0,${k})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    a.fillStyle = g; a.fillRect(x0, y - r, x1 - x0, 2 * r);
  };
  blob(14.6, 21.8, 328, 34, 0.55); blob(14.6, 21.8, 212, 34, 0.55); // wing roots
  blob(15.0, 21.4, 270, 46, 0.35); // belly between the wings
  blob(0.6, 4.6, 14, 24, 0.4); blob(0.6, 4.6, 166, 24, 0.4); // tailplane roots
  blob(5.2, 12.0, 90, 18, 0.3); // fin root
  const bt = new THREE.CanvasTexture(bump); bt.anisotropy = 8;
  const at = new THREE.CanvasTexture(ao);
  return { bump: bt, ao: at };
}

// Generic panel grid for the flying surfaces (their UVs are in metres).
function surfaceBump() {
  const S = 256;
  const cv = document.createElement('canvas'); cv.width = S; cv.height = S;
  const c = cv.getContext('2d');
  c.fillStyle = '#808080'; c.fillRect(0, 0, S, S);
  c.strokeStyle = '#5c5c5c'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, 1); c.lineTo(S, 1); c.moveTo(1, 0); c.lineTo(1, S); c.moveTo(0, S * 0.55); c.lineTo(S, S * 0.55); c.stroke();
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 2.4, 1 / 1.6);
  t.anisotropy = 8;
  return t;
}

// Navigation lights and anti-collision strobes (HDR emissive so they bloom).
function navLights(plane) {
  const mk = (rgb, r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...rgb), toneMapped: false })); return m; };
  const red = mk([40, 1.2, 0.6], 0.16), green = mk([1, 34, 6], 0.16);
  red.position.set(-4.7, 0.3, -16.75); green.position.set(-4.7, 0.3, 16.75);
  const strobes = [mk([60, 60, 66], 0.14), mk([60, 60, 66], 0.14), mk([60, 60, 66], 0.12)];
  strobes[0].position.set(-5.1, 0.3, -16.8); strobes[1].position.set(-5.1, 0.3, 16.8); strobes[2].position.set(-18.6, 1.1, 0);
  const beacon = mk([50, 1.5, 0.8], 0.18); beacon.position.set(1.5, 2.05, 0);
  [red, green, ...strobes, beacon].forEach(m => plane.add(m));
  return { strobes, beacon };
}

export function buildAircraft(renderer) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const det = fuselageDetail();
  const sb = surfaceBump();
  const paint = new THREE.MeshPhysicalMaterial({
    map: liveryTexture(aniso), roughness: 0.42, metalness: 0.04, clearcoat: 1, clearcoatRoughness: 0.07,
    bumpMap: det.bump, bumpScale: 0.6, aoMap: det.ao, aoMapIntensity: 1, envMapIntensity: 1,
  });
  const wingMat = new THREE.MeshPhysicalMaterial({ color: 0xbfc4cc, roughness: 0.36, metalness: 0.55, clearcoat: 0.4, clearcoatRoughness: 0.18, bumpMap: sb, bumpScale: 0.5, envMapIntensity: 1 });
  const graphite = new THREE.MeshPhysicalMaterial({ color: 0x1b1e24, roughness: 0.34, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, bumpMap: sb, bumpScale: 0.35 });
  const engineMat = new THREE.MeshPhysicalMaterial({ color: 0xeceef2, roughness: 0.3, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.06 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0b0c0f, roughness: 0.55, metalness: 0.6 });
  const decal = new THREE.MeshStandardMaterial({ map: finTexture(aniso), transparent: true, roughness: 0.3, metalness: 0.05, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });

  const plane = new THREE.Group();
  plane.add(new THREE.Mesh(fuselageGeometry(), paint));

  // Wings: low-mounted, 25° sweep, 5° dihedral, with sharklets.
  for (const side of [1, -1]) {
    const wing = new THREE.Mesh(surface({ root: 6.4, tip: 1.6, span: 15.4, sweep: 0.44, thick: 0.38 }), wingMat);
    wing.position.set(2.9, -1.05, side * 1.3);
    wing.scale.z = side;
    wing.rotation.x = side * -0.085;
    plane.add(wing);
    const winglet = new THREE.Mesh(surface({ root: 1.5, tip: 0.6, span: 2.2, sweep: 0.62, thick: 0.12, vertical: true }), graphite);
    winglet.position.set(2.9 - Math.tan(0.44) * 15.4 - 0.05, -1.05 + 1.3, side * (1.3 + 15.4 * Math.cos(0.085)));
    winglet.rotation.x = side * 0.2;
    plane.add(winglet);
    const eng = nacelle(engineMat, dark);
    eng.position.set(4.6, -2.3, side * 5.8);
    plane.add(eng);
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 0.32), wingMat);
    pylon.position.set(2.2, -1.55, side * 5.8);
    plane.add(pylon);
    const stab = new THREE.Mesh(surface({ root: 3.4, tip: 1.2, span: 6.0, sweep: 0.58, thick: 0.18 }), wingMat);
    stab.position.set(-14.3, 0.55, side * 0.6);
    stab.scale.z = side;
    stab.rotation.x = side * -0.1;
    plane.add(stab);
  }
  // Fin with the bird on both sides.
  const fin = new THREE.Mesh(surface({ root: 6.2, tip: 2.6, span: 6.6, sweep: 0.66, thick: 0.28, vertical: true }), graphite);
  fin.position.set(-11.4, 1.35, 0);
  plane.add(fin);
  for (const side of [1, -1]) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1), decal);
    d.position.set(-16.0, 4.6, side * 0.29);
    if (side < 0) d.rotation.y = Math.PI;
    else d.scale.x = -1; // beak toward the nose on the starboard side too
    plane.add(d);
  }
  plane.userData.lights = navLights(plane);
  plane.traverse(o => { if (o.isMesh && !(o.material && o.material.isMeshBasicMaterial)) { o.castShadow = true; o.receiveShadow = !o.material.transparent; } });
  return plane;
}
