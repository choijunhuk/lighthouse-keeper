// 배: 돛단배, 화물선, 쾌속정, 유령선. 돌아온 배는 버리지 않고 다음에 다시 쓴다
import { THREE } from "./stage3d.js";
import { swell } from "./sea.js";
import { forge, clay, cloth, emblem, torn, mergeGeometries } from "./forge.js";
export const TINT = [0xff3b57, 0x3fa9ff], GHOST = 0x5dffb0;
export const SAIL = [0xe0263c, 0x1f7be8], DEEP = [0x8e1a26, 0x174a8c];
/** 물에 닿는 폭은 규칙의 r에 맞춘다. 길이와 돛만 마음껏 키운다 */
const FORM = {
  sail: { long: 1.46, beam: .33, free: .27, mast: [.1], high: 2.15, lamp: [-.66, .72] },
  cargo: { long: 1.98, beam: .44, free: .34, mast: [.42, -.2], high: 2.3, lamp: [-.95, 1.12] },
  fast: { long: 1.62, beam: .25, free: .2, mast: [.16], high: 2.3, lamp: [-.7, .6] },
  ghost: { long: 1.56, beam: .33, free: .33, mast: [.34, -.26], high: 2.1, lamp: [-.72, .92] },
};

/** 배 껍질. 고물은 반듯하게 자르고 이물은 치켜든다 */
function hull(F, { long, beam, free }, tones) {
  const U = 22, V = 14, keel = -.2, at = (u) => ({ w: beam * Math.pow(Math.sin(Math.PI * Math.min(1, .24 + u * .76)), .55) * (u > .99 ? .06 : 1), top: free * (1 + (u > .45 ? 1.5 : .8) * (u - .45) ** 2 * 3) }), X = (u, k) => -long / 2 + long * .93 * u + k * long * .07 * u * u;
  const pos = [], idx = [], rim = [], deck = [], di = [];
  for (let i = 0; i <= U; i++) { const u = i / U, { w, top } = at(u); for (let j = 0; j <= V; j++) { const a = (j / V * 2 - 1) * Math.PI / 2, y = keel + (top - keel) * Math.pow(1 - Math.cos(a), .8); pos.push(X(u, (y - keel) / (top - keel)), y, w * Math.sign(a) * Math.pow(Math.abs(Math.sin(a)), .62)); } for (const e of [-1, 1]) deck.push(X(u, .8), top * .72, e * w * .95); if (i < U) di.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = i * (V + 1) + j, b = a + V + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } for (let j = 1; j < V; j++) idx.push(0, j + 1, j);
  const mesh = (p, q) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(q); g.computeVertexNormals(); return g; }, [wood, band, line, boot, plank, trim] = tones.map((c) => new THREE.Color(c));
  F.add(mesh(pos, idx), (x, y) => { const q = (y - keel) / (at(Math.max(0, Math.min(1, x / long + .5))).top - keel); return q > .82 ? band : q > .75 ? line : q > .36 ? wood : boot; }); F.add(mesh(deck, di), plank);
  for (const e of [-1, 1]) for (let i = 0; i <= 12; i++) { const u = i / 12, { w, top } = at(u); rim.push(new THREE.Vector3(X(u, 1), top + .012, e * w)); }
  const side = (l) => F.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), 24, .026, 5), trim); side(rim.slice(0, 13)); side(rim.slice(13)); F.box(.05, .05, at(0).w * 2, trim, X(0, 1), at(0).top + .012, 0);
}
function sailor(F, x, y, z, coat) { F.rod(.035, .07, .17, coat, x, y + .085, z).ball(.048, 0xe6b48c, x, y + .2, z).rod(.02, .075, .05, coat, x, y + .245, z); }

function build(type, color) {
  const f = FORM[type], F = forge(), S = [], ghost = type === "ghost", band = ghost ? 0x2f6a5a : DEEP[color], oak = 0x5a3d28, pole = ghost ? 0x33524a : 0x8a6540;
  hull(F, f, ghost ? [0x1f3a36, band, 0x6fd8ae, 0x0c1c1a, 0x28463f, 0x3f7a68] : type === "fast" ? [0xe9e2d2, SAIL[color], 0x2a1d16, 0x3a2a20, 0xb98a58, 0xf0c46a] : type === "cargo" ? [0x4b3426, band, 0xf0dcb0, 0x231812, 0x9b7148, 0xd9a955] : [0x83583a, SAIL[color], 0xf6e6c4, 0x33231a, 0xb98a58, 0xe9c078]);
  /** 돛 한 장. 돛대를 축으로 돌아가므로 축과 도는 정도를 꼭짓점에 적어 둔다 */
  const sheet = (geo, x, turn = () => 1) => { const n = geo.attributes.position.count, w = new Float32Array(n * 2), p = geo.attributes.position; for (let i = 0; i < n; i++) { w[i * 2] = x; w[i * 2 + 1] = turn(p.getX(i) - x, p.getY(i)); } geo.setAttribute("pivot", new THREE.BufferAttribute(w, 2)); S.push(geo); };
  const plain = (g) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .16, .02 + u.getY(i) * .9); return g; }; // 앞돛과 깃발에는 무늬를 넣지 않는다
  const mast = (x, h, r = .032) => { F.rod(r * .55, r, h - .05, pole, x, h / 2, 0); F.ball(.035, 0xf0c46a, x, h, 0); };
  if (type === "sail") {
    const x = .1; mast(x, 2.2); sheet(cloth([[x - .82, .52], [x - .02, .5], [x - .02, 1.72], [x - .5, 2.06]], .24), x); sheet(plain(cloth([[x + .1, .56], [.94, .44], [x + .03, 1.9], [x + .03, 1.9]], .16, 8)), x, (d) => Math.max(0, .55 - d * .7)); sheet(plain(cloth([[x - .36, 2.2], [x, 2.2], [x, 2.36], [x - .36, 2.29]], .05, 4)), x);
    F.rod(.016, .024, .5, pole, .84, .43, 0, { turn: [0, 0, -1.28] }); F.box(.34, .2, .3, 0xe8d6b0, -.4, .34, 0).box(.42, .045, .38, band, -.4, .46, 0).box(.012, .08, .1, 0xffc766, -.225, .36, 0, { glow: 3 }); for (const e of [-1, 1]) F.box(.11, .08, .012, 0xffc766, -.4, .36, e * .152, { glow: 3 }); sailor(F, -.08, .2, .1, 0xf2b83a);
  } else if (type === "cargo") {
    for (const [x, h, w] of [[.42, 1.86, .8], [-.2, 2.3, 1]]) { mast(x, h, .04); const lo = .62, hi = h - .22, g = cloth([[-.6 * w, lo], [.6 * w, lo], [.48 * w, hi], [-.48 * w, hi]], .3).rotateY(Math.PI / 2).translate(x, 0, 0); sheet(g, x); F.rod(.02, .02, 1.02 * w, pole, x, hi, 0, { turn: [Math.PI / 2, 0, 0] }); }
    sheet(plain(cloth([[-.62, 2.3], [-.2, 2.3], [-.2, 2.48], [-.62, 2.41]], .06, 4)), -.2);
    F.box(.46, .34, .62, 0x6a4a32, -.72, .5, 0).box(.52, .05, .7, 0xd9a955, -.72, .69, 0).box(.3, .2, .42, 0xe8d6b0, -.78, .8, 0).box(.4, .05, .54, band, -.78, .92, 0); for (const e of [-1, 1]) for (const x of [-.86, -.66]) F.box(.09, .11, .012, 0xffc766, x, .52, e * .314, { glow: 3 }); F.box(.012, .1, .13, 0xffc766, -.488, .52, .15, { glow: 3 }).box(.012, .1, .13, 0xffc766, -.488, .52, -.15, { glow: 3 });
    for (const [x, y, z, s, c] of [[.12, .39, .14, .22, 0xc08a4c], [.14, .38, -.14, .2, 0xa9743c], [.13, .58, .02, .18, 0xd19c5a], [.66, .42, 0, .18, 0xb98048]]) F.box(s, s, s, c, x, y, z, { turn: [0, x * 9, 0] }).box(s * 1.04, s * .16, s * 1.04, 0x6a4527, x, y, z, { turn: [0, x * 9, 0] }); for (const z of [-.12, .1]) F.rod(.075, .075, .17, 0x7a4c2c, -.04, .37, z * 1.9, { sides: 10 }); sailor(F, -.72, .72, .24, 0xf2b83a);
  } else if (type === "fast") {
    const x = .16; mast(x, 2.12); sheet(cloth([[x - .96, .42], [x + .04, .42], [x + .02, 2.3], [x - .16, 2.36]], .26), x); sheet(plain(cloth([[x + .1, .4], [1.16, .36], [x + .04, 1.5], [x + .04, 1.5]], .15, 8)), x, (d) => Math.max(0, .5 - d * .6)); sheet(plain(cloth([[x - .62, 2.36], [x, 2.34], [x, 2.5], [x - .62, 2.4]], .1, 6)), x);
    F.rod(.012, .022, .62, pole, .98, .34, 0, { turn: [0, 0, -1.4] }); F.box(.26, .1, .24, 0x2a1d16, -.2, .24, 0); sailor(F, -.48, .16, 0, 0xf2b83a);
  } else {
    for (const [x, h] of [[.34, 1.72], [-.26, 2.1]]) { mast(x, h, .036); sheet(cloth([[x - .5, .6], [x + .08, .54], [x + .04, h - .16], [x - .34, h - .04]], .2), x); F.rod(.014, .014, .6, pole, x - .14, h - .1, 0, { turn: [0, 0, 1.75] }); }
    F.box(.36, .3, .46, 0x28463f, -.56, .48, 0, { turn: [0, 0, .06] }); for (const e of [-1, 1]) F.box(.12, .12, .012, GHOST, -.56, .5, e * .236, { glow: 2.4 }); F.box(.012, .1, .2, GHOST, -.375, .5, 0, { glow: 2.4 }); for (const x of [.1, .5]) F.rod(.012, .02, .5, 0x3f7a68, x, .42, x * .5, { turn: [.5, 0, .6] });
  }
  const [lx, ly] = f.lamp; F.rod(.014, .018, ly - .25, 0x20242c, lx, (ly + .25) / 2, 0).add(new THREE.SphereGeometry(.062, 12, 9), ghost ? GHOST : 0xffd9a0, lx, ly + .04, 0, { glow: 4 }).rod(.02, .07, .05, 0x20242c, lx, ly + .12, 0);
  for (const g of S) g.deleteAttribute("glow"); return { body: F.done(), sails: mergeGeometries(S) };
}

export function makeShips({ scene, uni }) {
  const wood = clay({ scale: 6, stain: .35, rim: .5 }, { side: THREE.DoubleSide }), bone = clay({ scale: 6, stain: .7, rim: 1.4 }, { side: THREE.DoubleSide, emissive: 0x0b3024 }), maps = [...emblem.map((f, i) => f(new THREE.Color(SAIL[i]).getStyle())), torn()], shape = {}, free = {}, live = new Set(), arrow = new THREE.PlaneGeometry(1, .13).rotateX(-Math.PI / 2).translate(.5, 0, 0);
  /** 돛 재질. 돛대를 축으로 돌고 바람에 떨린다 */
  function canvas(ghost, color) {
    const u = { trim: { value: 0 }, puff: { value: 1 }, t: uni.t }, hex = ghost ? 0x9dffd6 : 0xffffff, map = maps[ghost ? 2 : color], m = new THREE.MeshStandardMaterial({ color: hex, map, side: THREE.DoubleSide, roughness: .85, emissive: hex, emissiveMap: map, emissiveIntensity: .3, alphaTest: ghost ? .4 : 0 });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 pivot; uniform float trim, puff, t; vec3 swing(vec3 v, float a){ float c = cos(a), n = sin(a); return vec3(c * v.x + n * v.z, v.y, c * v.z - n * v.x); }")
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = swing(normal, trim * pivot.y);").replace("#include <begin_vertex>", "vec3 transformed = position; transformed.z *= puff; transformed.z += sin(t * 5. + position.x * 5. + position.y * 3.) * .018 * (1. - uv.x) ; transformed.x -= pivot.x; transformed = swing(transformed, trim * pivot.y); transformed.x += pivot.x;"); };
    m.customProgramCacheKey = () => "sail"; m.userData.u = u; return m;
  }
  function make(type, color) {
    const ghost = type === "ghost", g = new THREE.Group(), body = new THREE.Group(), geo = shape[type + color] ??= build(type, color), cm = canvas(ghost, color); g.add(body); body.scale.set(1.08, 1.2, 1.08); for (const [q, m] of [[geo.body, ghost ? bone : wood], [geo.sails, cm]]) { const o = new THREE.Mesh(q, m); o.receiveShadow = true; body.add(o); }
    const line = new THREE.Mesh(arrow, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: uni.t, c: { value: new THREE.Color(1, 1, 1) }, a: { value: .3 }, n: { value: 3 } }, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 v; uniform float t, a, n; uniform vec3 c; void main(){ float x = fract(v.x * n * 2.2 - t * 1.4), y = abs(v.y - .5) * 2.; float k = smoothstep(.5, .62, x - y * .32 + .16) * smoothstep(1., .9, x - y * .32 + .16); gl_FragColor = vec4(c, a * k * (1. - v.x) * smoothstep(1., .7, y)); }" })); line.position.y = .2; line.renderOrder = 4; g.add(line);
    Object.assign(g.userData, { key: type + color, type, tint: new THREE.Color(ghost ? GHOST : TINT[color]), body, cm, line, form: FORM[type] }); return g;
  }
  const lamp = new THREE.Vector3();
  return {
    live,
    take(type, color) { if (type === "ghost") color = 0; const g = free[type + color]?.pop() ?? make(type, color), u = g.userData; Object.assign(u, { bob: Math.random() * 6, glow: .3, lean: 0, trim: 0, lit: 1 }); u.body.rotation.set(0, 0, 0); u.body.position.y = 0; u.line.visible = true; scene.add(g); live.add(g); return g; },
    give(g) { if (!live.delete(g)) return; g.removeFromParent(); (free[g.userData.key] ??= []).push(g); },
    /** 배의 등불이 있는 자리 */
    lampAt(g) { const [x, y] = g.userData.form.lamp; g.updateMatrixWorld(); return lamp.set(x, y + .04, 0).applyMatrix4(g.userData.body.matrixWorld); },
    /** 물결을 타고 기울며 간다. 돛은 바람을 찾아 카메라 쪽으로 넓게 돈다 */
    ride(g, x, z, a, t, dt, turn = 0, wind = 0) {
      const u = g.userData, c = Math.cos(a), n = Math.sin(a), k = u.form.long * .42, ease = Math.min(1, dt * 4); g.position.set(x, swell(x, z, t) + .03, z); g.rotation.y = -a; u.lean += (turn * .3 - u.lean) * ease;
      u.body.rotation.z = (swell(x + c * k, z + n * k, t) - swell(x - c * k, z - n * k, t)) * 1.5 + Math.sin(t * 1.3 + u.bob) * .04; u.body.rotation.x = (swell(x - n * .3, z + c * .3, t) - swell(x + n * .3, z - c * .3, t)) * 2 + Math.sin(t * 1.1 + u.bob) * .06 + u.lean + wind * .5;
      let f = u.type === "cargo" ? a + Math.PI / 2 : a; f = Math.atan(Math.tan(f)); const most = u.type === "cargo" ? .6 : .8; u.trim += (Math.max(-most, Math.min(most, f)) - u.trim) * ease; const q = u.cm.userData.u; q.trim.value = u.trim; q.puff.value = 1 + Math.sin(t * 1.6 + u.bob) * .12 + wind;
    },
  };
}
