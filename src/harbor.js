// 땅: 등대섬, 바위, 두 항구 마을
import { THREE, stone, assemble, drop } from "./stage3d.js";
import { TINT, SAIL, DEEP } from "./ships.js";
import { forge, clay, cloth, emblem } from "./forge.js";
import { swell } from "./sea.js";
const BASE = .5, LAMPY = 2.93;

export function makeLand({ scene, harbor }) {
  const A = assemble(harbor.scene), map = A.map; map.colorSpace = THREE.SRGBColorSpace;
  const town = stone(new THREE.MeshStandardMaterial({ map }), { scale: 2.6, bump: .1, stain: .3, wet: .1, moss: 0, rim: .35 }), rockM = clay({ scale: 2.4, bump: .55, stain: .5, wet: .45, moss: .15, rim: .5 }), propM = clay({ scale: 4, bump: .16, stain: .3, wet: .15, rim: .35 });
  const flagM = emblem.map((f, i) => f(new THREE.Color(SAIL[i]).getStyle())).map((map) => new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .3, side: THREE.DoubleSide, roughness: .9 })), glass = new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffc870, emissiveIntensity: 2.2, roughness: .1, transparent: true, opacity: .5 }), bulb = new THREE.MeshBasicMaterial();
  const keep = new Set([town, rockM, propM, ...flagM]), solid = (geo, m, p) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; p.add(o); return o; }, light = (x, y, z, c, i, r, p) => { const l = new THREE.PointLight(c, i, r, 1.7); l.position.set(x, y, z); p.add(l); return l; };

  // ---------- 등대섬 ----------
  const isle = new THREE.Group(); scene.add(isle);
  { const R = forge(); R.crag(0, 0, 1.12, .58, 3, { detail: 11, cuts: 20, grass: .8 }); for (const [x, z, r, h, q] of [[.95, .42, .4, .52, 9], [-.98, .5, .42, .34, 5], [-.72, -.78, .44, .7, 7], [.8, -.68, .4, .5, 12], [.42, .98, .3, .26, 14]]) R.crag(x, z, r, h, q, { detail: 6 }); solid(R.done(), rockM, isle); }
  { const T = forge(), K = 1.18, wide = (y) => .42 - y * .1, cream = 0xf3e9d6, red = 0xc22433, iron = 0x252b34, at = (y) => BASE - .08 + y * K, disc = (r0, r1, h, c, y, o = {}) => T.rod(r0 * K, r1 * K, h * K, c, 0, at(y), 0, { sides: 36, ...o });
    disc(.5, .58, .18, 0x7b828a, .02); disc(.45, .5, .06, 0xa9b0b6, .13); for (let i = 0; i < 5; i++) disc(wide((i + 1) * .34), wide(i * .34), .34, i % 2 ? red : cream, .3 + i * .34); disc(.27, .25, .05, cream, 1.83);
    disc(.4, .28, .08, iron, 1.87); disc(.2, .2, .07, cream, 1.94); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; T.rod(.012, .012, .36, iron, Math.cos(a) * .205, at(2.13), Math.sin(a) * .205, { sides: 5 }); } for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; T.rod(.009, .009, .19, iron, Math.cos(a) * .45, at(1.98), Math.sin(a) * .45, { sides: 4 }); } for (const y of [1.98, 2.06]) T.add(new THREE.TorusGeometry(.45, .011, 5, 40).rotateX(Math.PI / 2), iron, 0, at(y), 0);
    T.add(new THREE.SphereGeometry(.265, 24, 10, 0, 6.3, 0, Math.PI / 2), red, 0, at(2.28), 0).rod(.27, .29, .04, iron, 0, at(2.28), 0, { sides: 24 }).ball(.045, 0xf0c46a, 0, at(2.28) + .28, 0).rod(.006, .012, .26, iron, 0, at(2.28) + .4, 0);
    for (const [y, a] of [[.72, .35], [1.12, -.5], [1.5, .3], [1.3, 2.4], [.9, 3.6]]) { const r = wide(y - .13) * K, X = Math.sin(a), Z = Math.cos(a); T.box(.13, .2, .03, cream, X * r, at(y), Z * r, { turn: [0, a, 0] }).box(.085, .15, .036, 0xffb85a, X * (r + .004), at(y), Z * (r + .004), { turn: [0, a, 0], glow: 4 }); }
    T.box(.26, .38, .05, 0x5b3a24, .02, at(.25), .475).box(.32, .05, .1, cream, .02, at(.25) + .21, .49).box(.05, .06, .05, 0xffb85a, .2, at(.25) + .16, .5, { glow: 5 }); for (let i = 0; i < 4; i++) T.box(.34, .05, .1, 0x8a8f95, .02, BASE - .1 - i * .06, .58 + i * .1);
    // 지기와 나루
    T.rod(.045, .085, .2, 0xf2b83a, .38, BASE + .1, .62).ball(.058, 0xe6b48c, .38, BASE + .24, .62).rod(.02, .1, .06, 0xf2b83a, .38, BASE + .29, .62).box(.03, .05, .03, 0xffc766, .47, BASE + .1, .66, { glow: 6 });
    for (let i = 0; i < 7; i++) T.box(.4, .035, .085, i % 2 ? 0x8a6540 : 0x9a7048, -.42, .2, 1 + i * .1); for (const x of [-.6, -.24]) for (const z of [1.1, 1.6]) T.rod(.026, .03, .55, 0x4a3626, x, .1, z, { sides: 6 });
    solid(T.done(), propM, isle); }
  { A.put("building_home_B_red", -.72, .42, .22, -.45, .62); A.put("tree_single_A", -1.02, .3, -.22, 0, .5); A.put("tree_single_B", .82, .36, .2, 1, .46); A.put("tree_single_A", .62, .4, -.5, 2, .44); A.put("barrel", -.36, .4, .72, 0, .7); A.put("crate_A_big", -.2, .4, .78, .5, .6); isle.add(A.build(town)); }
  { const g = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .36, 16, 1, true), glass); g.position.y = LAMPY; isle.add(g); const b = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), bulb); b.position.y = LAMPY; isle.add(b); }
  light(-.5, .95, .95, 0xffa850, 2.6, 3.4, isle); const lampL = light(0, 2.95, 0, 0xffd08a, 9, 7, isle);

  // ---------- 항구 마을 ----------
  /** a는 뭍 쪽으로 들어간 거리, b는 화면에서 옆(세로 화면) 또는 아래(가로 화면) */
  function village(p, tall, R, T) {
    const n = ["red", "blue"][p.color], sign = tall ? Math.sign(p.y) : Math.sign(p.x), at = (a, b) => tall ? [p.x + b, p.y + sign * a] : [p.x + sign * a, p.y + b], face = tall ? (sign > 0 ? Math.PI : 0) : -sign * Math.PI / 2, near = tall && sign > 0, k = near ? .5 : 1; // 아래쪽 항구는 앞을 가리지 않게 낮춘다
    const crag = (a, b, r, h, q, o) => { const [x, z] = at(a, b); R.crag(x, z, r, h * k, q + p.color * 40, o); };
    for (const [a, b, r, h, q] of [[3, 0, 1.45, .42, 21], [3.1, -2.5, 1.35, .55, 23], [3, 2.5, 1.2, .4, 25], [5, -1.4, 1.7, .95, 27], [5, 1.6, 1.6, .7, 29], [4.2, -4.9, 1.7, 1.3, 31], [4, 4.7, 1.4, .6, 33], [6.4, -4, 2, 2, 35], [7, 0, 2, 1.5, 37], [3.1, -6.8, 1.1, 1.5, 39], [3.4, 6.4, .9, .5, 41]]) crag(a, b, r, h, q, { detail: 5, cuts: 13, grass: .95 });
    const B = (name, a, b, y, turn, size) => { const [x, z] = at(a, b); A.put(name, x, y * (y > .5 ? k : 1), z, face + turn, size, 0, near ? .8 : 1); };
    B(`building_market_${n}`, 2.35, .05, .4, 0, .95); B(`building_home_B_${n}`, 2.75, 1.45, .4, .25, 1.15); B(`building_home_A_${n}`, 2.6, -1.5, .4, -.2, 1.25); B(`building_tower_B_${n}`, 2.75, -2.85, .5, 0, near ? .8 : 1.1); B(`building_church_${n}`, 4.15, -.5, .5, .1, near ? .9 : 1.25); B(`building_home_A_${n}`, 3.8, .95, .5, .2, 1.15); B(`building_home_B_${n}`, 4.3, -2.3, .75, -.3, 1.1); B(`building_windmill_${n}`, 5, 2, .6, .4, near ? .8 : 1.2);
    for (const [a, b, y] of [[2.5, .85, .38], [2.6, -.75, .38], [2.6, 2.5, .36], [3.4, -3.7, .55], [3.3, 2.3, .4], [3.9, -4.6, 1.1], [4.3, -5.3, 1.2], [3.3, .3, .42], [4.9, .6, .7], [3.4, 3.6, .4]]) B(["tree_single_A", "tree_single_B"][Math.round(a * 10) % 2], a, b, y, a * 3, .95); B("barrel", 1.98, .62, .28, 0, 1); B("crate_A_big", 1.95, -.6, .28, .4, .95); B("crate_long_A", 1.98, -.95, .28, 1, .95);
    // 두 방파제가 규칙의 항구 입구(반지름 1.35)를 양쪽에서 감싼다
    for (const b of [-1.32, 1.32]) {
      for (let i = 0; i < 20; i++) { const [x, z] = at(2.1 - i * .1, b); T.box(tall ? .56 : .085, .045, tall ? .085 : .56, i % 3 ? 0x9a7048 : 0x835c39, x, .22, z); } for (let i = 0; i < 4; i++) for (const e of [-.24, .24]) { const [x, z] = at(2 - i * .55, b + e); T.rod(.036, .036, .7, 0x4a3626, x, .05, z, { sides: 6 }); }
      const [x, z] = at(.16, b); T.rod(.035, .055, 1.15, 0x3a2c22, x, .75, z).rod(.13, .13, .04, 0x252b34, x, 1.3, z, { sides: 6 }).rod(.09, .09, .2, TINT[p.color], x, 1.42, z, { sides: 6, glow: 3.2 }).rod(.02, .15, .1, 0x252b34, x, 1.57, z, { sides: 6 }); lamps.push([x, 1.42, z, p.color]);
    }
    const flags = []; for (const [a, b] of [[1.75, -1.72], [1.75, 1.72]]) { const [x, z] = at(a, b), high = near ? 1.5 : 2.2; T.rod(.026, .036, high, 0x6b4a30, x, .2 + high / 2, z).ball(.05, 0xf0c46a, x, .22 + high, z); flags.push(cloth([[0, high - .72], [.62, high - .72], [.62, high + .12], [0, high + .12]], .09, 8).translate(x, 0, z)); }
    const g = new THREE.Group(); for (const f of flags) { const o = new THREE.Mesh(f, flagM[p.color]); g.add(o); }
    const [wx, wz] = at(1.6, 0); light(wx, 1.6, wz, 0xffa04a, 15, 6.5, g); const [lx, lz] = at(.6, 0); light(lx, 1.1, lz, TINT[p.color], 9, 5, g);
    for (const [a, b, y] of [[2.28, -1.3, .78], [2.28, -1.62, .78], [2.42, 1.3, .8], [2.02, .1, .72], [2.4, -2.8, 1.1], [3.5, -.45, 1.35], [3.45, .9, 1.02]]) { const [x, z] = at(a, b); T.box(tall ? .12 : .03, .15, tall ? .03 : .12, 0xffb055, x, y * (near ? .82 : 1), z, { glow: 3.5 }); }
    return g;
  }
  // 입구를 따라 떠 있는 부표. 이 선을 넘으면 항구에 든 것이다
  const float = (() => { const F = forge(); return F.add(new THREE.SphereGeometry(.085, 8, 6), 0xffffff, 0, .02, 0).rod(.012, .02, .16, 0x2a2f38, 0, .14, 0, { sides: 5 }).add(new THREE.SphereGeometry(.034, 6, 5), 0xffffff, 0, .24, 0, { glow: 4 }).done(); })(), buoys = new THREE.InstancedMesh(float, propM, 14), spots = [], lamps = [], m4 = new THREE.Matrix4(); buoys.frustumCulled = false; scene.add(buoys);
  let built = [];
  return {
    map, isle, lamps,
    build(s) {
      built.forEach((o) => drop(o, keep)); built = []; lamps.length = spots.length = 0; const put = (o) => { scene.add(o); built.push(o); return o; }, R = forge(), T = forge();
      s.rocks.forEach((r, i) => { if (r.isle) return; const q = i * 7 + Math.round(r.x * 10); R.crag(r.x, r.y, r.r * .92, r.r * (1.7 + (q & 3) * .16), q, { detail: 6, cuts: 17 }); R.crag(r.x + r.r * (i % 2 ? .5 : -.5), r.y + r.r * .28, r.r * .46, r.r * .85, q + 5, { detail: 4, cuts: 11 }); R.crag(r.x + r.r * (i % 2 ? -.42 : .5), r.y - r.r * .3, r.r * .4, r.r * 1.15, q + 9, { detail: 4, cuts: 11 }); });
      s.ports.forEach((p) => { put(village(p, s.tall, R, T)); for (let i = 0; i < 7; i++) { const a = (i - 3) / 3 * 1.12 + (s.tall ? (p.y < 0 ? Math.PI / 2 : -Math.PI / 2) : p.x < 0 ? 0 : Math.PI); spots.push([p.x + Math.cos(a) * 1.35, p.y + Math.sin(a) * 1.35]); buoys.setColorAt(spots.length - 1, new THREE.Color(TINT[p.color])); } }); buoys.instanceColor.needsUpdate = true;
      put(A.build(town)); put(solid(R.done(), rockM, scene)); put(solid(T.done(), propM, scene));
    },
    run(t) { spots.forEach(([x, z], i) => { const y = swell(x, z, t); buoys.setMatrixAt(i, m4.makeRotationZ((swell(x + .3, z, t) - y) * 3).setPosition(x, y, z)); }); buoys.instanceMatrix.needsUpdate = true; },
    lamp(on) { lampL.intensity = 9 * on; bulb.color.setRGB(.2 + 14 * on, .2 + 9 * on, .2 + 4 * on); glass.emissiveIntensity = 2.2 * on; },
  };
}
