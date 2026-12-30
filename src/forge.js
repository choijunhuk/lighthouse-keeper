// 빚기: 작은 덩어리에 색과 빛을 입혀 한 덩어리로 합친다. 그래야 배 한 척, 마을 하나를 한 번에 그린다
import { THREE, stone } from "./stage3d.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export { mergeGeometries };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Color();
export const dice = (seed) => { let a = (seed * 7919 + 13) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const step = (a, b, v) => { const q = Math.max(0, Math.min(1, (v - a) / (b - a))); return q * q * (3 - 2 * q); };

export function forge() {
  const list = [];
  const self = {
    /** color는 색 하나이거나 (x, y, z, 위를 보는 정도)로 색을 고르는 함수. glow는 스스로 내는 빛 */
    add(geo, color, x = 0, y = 0, z = 0, { turn = [0, 0, 0], size = 1, glow = 0 } = {}) {
      const src = geo.index ? geo.toNonIndexed() : geo, g = new THREE.BufferGeometry(); for (const n of ["position", "normal"]) g.setAttribute(n, src.attributes[n].clone());
      const s = Array.isArray(size) ? size : [size, size, size]; g.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(...turn)), Z.set(...s)));
      const p = g.attributes.position, nn = g.attributes.normal, n = p.count, col = new Float32Array(n * 3), fn = typeof color === "function"; C.set(fn ? 0 : color);
      for (let i = 0; i < n; i++) { if (fn) C.set(color(p.getX(i), p.getY(i), p.getZ(i), nn.getY(i))); col.set([C.r, C.g, C.b], i * 3); }
      g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("glow", new THREE.BufferAttribute(new Float32Array(n).fill(glow), 1)); list.push(g); return self;
    },
    box: (w, h, d, color, x, y, z, o) => self.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, o),
    rod: (r0, r1, h, color, x, y, z, o = {}) => self.add(new THREE.CylinderGeometry(r0, r1, h, o.sides ?? 8), color, x, y, z, o),
    ball: (r, color, x, y, z, o) => self.add(new THREE.SphereGeometry(r, 12, 9), color, x, y, z, o),
    /** 깎아 낸 바위. 공을 여러 평면으로 잘라 큰 면이 살아 있게 한다. r은 물에 닿는 둘레의 반지름 */
    crag(x, z, r, h, seed, { cuts = 15, detail = 5, y = 0, grass = 0 } = {}) {
      const rnd = dice(seed), g = new THREE.IcosahedronGeometry(1, detail), a = g.attributes.position, planes = Array.from({ length: cuts }, (_, i) => { const t = (i + rnd() * .8) / cuts * Math.PI * 4, up = i % 3 === 2 ? .35 + rnd() * .5 : rnd() * .34 - .04, c = Math.sqrt(1 - up * up); return [Math.cos(t) * c, up, Math.sin(t) * c, .5 + rnd() * .34]; }), lean = [(rnd() - .5) * .26, (rnd() - .5) * .26];
      for (let i = 0; i < a.count; i++) {
        let X = a.getX(i), Y = a.getY(i), W = a.getZ(i); for (const [p, q, s, o] of planes) { const d = X * p + Y * q + W * s - o; if (d > 0) { X -= p * d; Y -= q * d; W -= s * d; } }
        const flare = 1 + .2 * (1 - step(-.05, .3, Y)); a.setXYZ(i, X * flare, Y, W * flare);
      }
      let foot = 0, top = 0, n = 0; for (let i = 0; i < a.count; i++) { const Y = a.getY(i); top = Math.max(top, Y); if (Math.abs(Y) < .16) { foot += Math.hypot(a.getX(i), a.getZ(i)); n++; } } foot = r * n / foot; // 둘레와 높이를 청한 값에 맞춘다
      for (let i = 0; i < a.count; i++) { const Y = a.getY(i), q = Math.max(0, Y / top); a.setXYZ(i, (a.getX(i) + lean[0] * q * q) * foot, Y > 0 ? q * h : Y * .5, (a.getZ(i) + lean[1] * q * q) * foot); }
      g.computeVertexNormals(); const dark = new THREE.Color(0x1d242c), mid = new THREE.Color(0x59646f), pale = new THREE.Color(0x93a0aa), moss = new THREE.Color(0x4f6a45), out = new THREE.Color();
      return self.add(g, (X, Y, W, up) => { const q = (Y - y) / h; out.lerpColors(dark, mid, step(.02, .34, q)).lerp(pale, step(.35, .85, up) * step(.2, .7, q) * .8); return grass ? out.lerp(moss, step(.6, .9, up) * step(.25, .6, q) * grass) : out; }, x, y, z);
    },
    done() { const g = mergeGeometries(list); list.length = 0; return g; },
  };
  return self;
}
/** 빚은 것에 입히는 재질 */
export const clay = (opt = {}, more = {}) => stone(new THREE.MeshStandardMaterial({ vertexColors: true, ...more }), { scale: 5, bump: .2, stain: .4, wet: .2, moss: 0, rim: .3, glow: true, ...opt });
/** 네 꼭짓점 사이를 바람으로 부풀린 천 */
export function cloth([a, b, c, d], bulge, N = 10) {
  const pos = [], uv = [], idx = [], L = (p, q, w) => p + (q - p) * w;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const u = i / N, v = j / N; pos.push(L(L(a[0], b[0], u), L(d[0], c[0], u), v), L(L(a[1], b[1], u), L(d[1], c[1], u), v), Math.sin(u * Math.PI) * Math.sin(v * Math.PI * .92 + .08) * bulge); uv.push(u, v); }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = i * (N + 1) + j, e = q + N + 1; idx.push(q, e, q + 1, e, e + 1, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const paint = (fn) => { const c = document.createElement("canvas"); c.width = c.height = 256; fn(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const seams = (g, base = "#fff") => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); const r = dice(5); for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(60,40,30,${r() * .05})`; g.fillRect(r() * 256, r() * 256, r() * 26, 1 + r() * 2); } g.strokeStyle = "#0003"; g.lineWidth = 3; for (let y = 42; y < 256; y += 43) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } };
/** 돛과 깃발의 무늬. 색을 가리기 어려운 사람도 알아보게, 붉은 쪽은 해, 푸른 쪽은 물결을 그린다 */
export const emblem = [
  (base) => paint((g) => { seams(g, base); g.fillStyle = "#ffe9c4"; g.beginPath(); g.arc(134, 140, 46, 0, 7); g.fill(); }),
  (base) => paint((g) => { seams(g, base); g.strokeStyle = "#e6f4ff"; g.lineWidth = 20; g.lineCap = "round"; for (const y of [112, 164]) { g.beginPath(); for (let x = 66; x <= 202; x += 4) g.lineTo(x, y + Math.sin((x - 66) / 136 * Math.PI * 4) * 13); g.stroke(); } }),
];
export const torn = () => paint((g) => { seams(g); g.globalCompositeOperation = "destination-out"; const r = dice(31); for (let i = 0; i < 15; i++) { g.beginPath(); g.ellipse(r() * 256, r() * 256, 5 + r() * 17, 4 + r() * 10, r() * 3, 0, 7); g.fill(); } for (let i = 0; i < 8; i++) { const x = i * 34; g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 17, 256 - 26 - r() * 60); g.lineTo(x + 34, 256); g.fill(); } });
