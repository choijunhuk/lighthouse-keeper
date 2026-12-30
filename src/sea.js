// 밤바다: 큰 너울, 불빛이 닿은 물, 물거품, 뱃길, 벼락 예고, 안개
import { THREE } from "./stage3d.js";
export const LAMP = 2.95; // 등대 불의 높이
// 너울: [x방향, z방향, 빠르기, 높이]. 화면의 셰이더와 배의 출렁임이 같은 식을 쓴다
const WAVES = [[.17, .5, .72, .088], [-.52, .6, .94, .052], [1.12, .5, 1.3, .02]], TOP = .16;
let height = 1; export const setSwell = (v) => { height = v; };
export const swell = (x, z, t) => WAVES.reduce((n, [a, b, w, h]) => n + Math.sin(a * x + b * z + w * t) * h, 0) * height;
/** 놀이터 너머의 바다는 둥글게 가라앉는다. 카메라를 눕히지 않아도 수평선이 보인다. 배가 다니는 곳은 평평하다 */
export const bend = (z, edge, k) => { const q = Math.max(0, -z - edge); return k * q * q; };
const sum = (f) => WAVES.map((w) => f(...w.map((v) => v.toFixed(3)))).join(" + ");
export const HASH = `float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n2(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+1.), f.x), f.y); }`;

/** 잔물결. 이어 붙는 높이와 기울기를 미리 구워 두면 먼 곳이 자글거리지 않는다 */
function ripples(n = 256) {
  const rnd = (() => { let a = 7; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })(), high = new Float32Array(n * n), s = (v) => v * v * (3 - 2 * v);
  for (const [cells, amp] of [[5, .5], [11, .28], [23, .14], [47, .08]]) {
    const g = Float32Array.from({ length: cells * cells }, rnd), at = (x, y) => g[(y % cells) * cells + x % cells];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * cells, Y = y / n * cells, i = Math.floor(X), j = Math.floor(Y), a = s(X - i), b = s(Y - j), q = (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; high[y * n + x] += q * amp; }
  }
  const d = new Uint8Array(n * n * 4), H = (x, y) => high[((y + n) % n) * n + (x + n) % n], b = (v) => Math.max(0, Math.min(255, v * 255));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d.set([b(H(x, y)), b(.5 + (H(x + 1, y) - H(x - 1, y)) * 5), b(.5 + (H(x, y + 1) - H(x, y - 1)) * 5), 255], (y * n + x) * 4);
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}

const VERT = `uniform float t, tall, edge, curve; varying vec3 p; varying float h, off; void main(){
  vec4 w = modelMatrix * vec4(position, 1.); off = max(0., -w.z - edge); h = ${sum((a, b, w, k) => `sin(${a} * w.x + ${b} * w.z + ${w} * t) * ${k}`)};
  p = vec3(w.x, h * tall * (1. + min(off, 12.) * .16), w.z); w.y = p.y - curve * off * off; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `uniform float t, on, spot, day, rain, tall, gust, blast, road; uniform vec2 light, wind; uniform vec3 rocks[9]; uniform vec4 ships[14]; uniform vec4 lamps[14]; uniform vec4 ports[2]; uniform vec3 bolts[3]; uniform sampler2D foam, rip; uniform vec3 moon, haze; varying vec3 p; varying float h, off;
void main(){
  vec2 q = p.xz; vec3 V = normalize(cameraPosition - p); float lift = h / ${TOP.toFixed(3)} * .5 + .5;
  vec4 a = texture2D(rip, q * .085 + vec2(t * .013, t * .017)), b = texture2D(rip, q * .23 - vec2(t * .021, -t * .016));
  vec2 g = tall * vec2(${sum((a, b, w, k) => `cos(${a} * q.x + ${b} * q.y + ${w} * t) * ${k} * ${a}`)}, ${sum((a, b, w, k) => `cos(${a} * q.x + ${b} * q.y + ${w} * t) * ${k} * ${b}`)}) * 1.9;
  g += ((a.gb - .5) * .62 + (b.gb - .5) * .34) * (.55 + tall * .3);
  vec3 N = normalize(vec3(-g.x, 1., -g.y)), R = reflect(-V, N); float F = .02 + .98 * pow(1. - max(0., dot(N, V)), 5.);

  // 어두운 물. 너울의 등과 골을 넓은 색면으로 나눈다
  float swellTone = smoothstep(.2, .95, lift + (a.r - .5) * .35), lee = clamp(.5 - g.y * 1.6 + g.x * .5, 0., 1.);
  vec3 c = mix(vec3(.0022, .0085, .018), vec3(.008, .031, .052), swellTone * .55 + lee * .45) * (1. + day * 2.4);
  vec3 low = mix(vec3(.075, .14, .22), vec3(1.05, .46, .24), day), high = mix(vec3(.018, .04, .085), vec3(.2, .17, .3), day); c += mix(low, high, clamp(R.y * 1.5, 0., 1.)) * F * 1.05;
  // 달빛 길. 달 아래로만 좁게 난다
  float path = pow(max(0., dot(-normalize(V.xz), normalize(moon.xz))), 260.) * road * smoothstep(-9., 20., -q.y), m = max(0., dot(N, normalize(V + moon))); vec3 mc = mix(vec3(.5, .7, 1.), vec3(1.7, .8, .32), day); c += mc * (pow(m, 40.) * .1 + pow(m, 260.) * .22) * (path + day * .3);

  // 불빛이 닿은 물
  float d = distance(q, light), s = smoothstep(spot, spot * .72, d) * on, near = mix(.55, 1., smoothstep(1.5, 7., length(light)));
  vec4 fa = texture2D(foam, q * .16 + (a.gb - .5) * .12 + vec2(t * .012, -t * .008)), fb = texture2D(foam, q * .3 - (a.gb - .5) * .1 - vec2(t * .015, t * .01)); float lace = fa.r * .6 + fb.r * .5;
  vec3 L = normalize(vec3(0., ${LAMP.toFixed(2)}, 0.) - p); float sp = pow(max(0., dot(N, normalize(L + V))), 40.), heart = smoothstep(spot, 0., d);
  c += s * near * (mix(vec3(.012, .18, .19), vec3(.09, .38, .33), swellTone * .5 + heart * .35) + vec3(1., .66, .27) * (heart * .16 + .05) + vec3(1., .8, .45) * (lace * lace * .55 + sp * .9));
  c += vec3(1., .72, .36) * (smoothstep(.055, .0, abs(d - spot)) * .7 + exp(-max(0., d - spot) * 1.1) * .045 * step(spot, d)) * on;

  // 섬광: 등대에서 번져 나가는 빛의 고리와, 잠깐 드러나는 물결
  if (blast > .001) { float e = length(q), run = (1. - blast) * 34.; c += vec3(.02, .045, .06) * blast * (.6 + swellTone) + vec3(1., .74, .4) * blast * (smoothstep(.7, 0., abs(e - run)) * .95 * (.4 + swellTone) + lace * lace * .1 * smoothstep(run, run - 6., e)); }

  // 물거품: 바위 둘레, 뱃길, 폭풍의 물마루
  float w = smoothstep(.8, 1.02, lift + (a.r - .5) * .5) * gust * smoothstep(.45, .7, texture2D(rip, q * .03 + t * .004).r) * .8;
  for (int i = 0; i < 9; i++) { vec3 r = rocks[i]; if (r.z <= 0.) continue; float k = distance(q, r.xy) - r.z; if (k > 1.4) continue; float pu = .5 + .5 * sin(t * 1.1 + r.x * 3.); w += smoothstep(.3, .02, k + (b.r - .5) * .22) * 1.1 + smoothstep(.09, 0., abs(k - .3 - pu * .3 + (a.r - .5) * .3)) * (.75 - pu * .4); c *= mix(.45, 1., smoothstep(-.1, .7, k)); }
  for (int i = 0; i < 14; i++) { vec4 o = ships[i]; if (o.w <= 0.) continue; float z = lamps[i].w; vec2 e = q - o.xy, r = e / z; float k2 = dot(r, r); vec3 up = normalize(vec3(o.x, .75, o.y) - p); c += lamps[i].rgb * (pow(max(0., dot(R, up)), 26.) * .85 + .035) * exp(-dot(e, e) * .16); if (k2 > 30.) continue;
    vec2 dir = vec2(cos(o.z), sin(o.z)); float x = dot(r, dir), y = abs(dot(r, vec2(-dir.y, dir.x))), back = .1 - x; c *= mix(.3, 1., smoothstep(.12, .5, length(vec2(x * .5, y))));
    if (back > 0. && back < 5.) { float fan = .16 + back * .2, fade = pow(1. - back / 5., 1.6) * o.w; w += (smoothstep(.16, 0., abs(y - fan)) * .85 + smoothstep(fan, 0., y) * .5) * fade; } w += smoothstep(.16, 0., abs(length(vec2(x * .52, y)) - .3)) * .55 * o.w; }
  w = min(w, 1.); float fo = smoothstep(.62 - w * .55, 1.02 - w * .45, lace + (b.r - .5) * .25) * smoothstep(0., .25, w); c = mix(c, mix(vec3(.12, .19, .27), vec3(.8, .5, .4), day) * (.7 + swellTone * .6) + vec3(1.05, .8, .48) * s * near, fo * .88);

  for (int i = 0; i < 2; i++) { vec4 o = ports[i]; float k = distance(q, o.xy); vec3 pc = i == 0 ? vec3(1., .09, .12) : vec3(.07, .36, 1.); c += pc * (exp(-k * .85) * (.13 + swellTone * .12) + smoothstep(.05, 0., abs(k - 1.35)) * (.3 + o.w * .7 + o.z * 3.) + o.z * exp(-k) * .8 + o.w * smoothstep(.2, 0., abs(k - fract(t * .7) * 1.35)) * .35); }
  for (int i = 0; i < 3; i++) { vec3 o = bolts[i]; if (o.z <= 0.) continue; float k = distance(q, o.xy), an = atan(q.y - o.y, q.x - o.x); c += vec3(1.2, .85, 2.4) * (smoothstep(.06, 0., abs(k - 1.35)) * (.7 + step(.5, fract(an * 10. / 6.2832 - t * .5)) * .8) + smoothstep(.07, 0., abs(k - 1.35 * o.z)) * 1.1 + smoothstep(1.35, .2, k) * .12 * (1.5 - o.z)); }
  c = mix(c, haze, smoothstep(2., 17., off)); gl_FragColor = vec4(c, 1.);
}`;
const MIST = `varying float off; uniform float t, amount, on, spot, day; uniform vec2 light, wind; varying vec3 w; ${HASH} void main(){ vec2 q = w.xz * vec2(.16, .3) + wind * t * .7 + vec2(t * .035, w.y * 3.); float a = n2(q + n2(q * 2.) * .7) * .65 + n2(q * 2.7 - t * .06) * .35; float d = distance(w.xz, light); a = smoothstep(.3, .8, a) * amount * (1. - smoothstep(spot * 1.6, spot * .7, d) * on * .94); float isle = smoothstep(1.2, 2.6, length(w.xz)); vec3 c = mix(vec3(.1, .15, .22), vec3(.7, .5, .42), day) + vec3(1., .72, .4) * exp(-abs(d - spot) * 1.3) * .16 * on; gl_FragColor = vec4(c, a * isle * .55 * (1. - smoothstep(2., 9., off)) * (1. - smoothstep(24., 34., abs(w.x)))); }`;

/** 가운데는 촘촘하고 바깥은 성긴 판 */
function sheet(nx, nz) { const g = new THREE.PlaneGeometry(2, 2, nx, nz).rotateX(-Math.PI / 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); a.setXYZ(i, 20 * x + 60 * x ** 5, 0, z < 0 ? 22 * z + 33 * z ** 5 : 22 * z + 14 * z ** 5); } return g; }

export function makeSea({ scene, foam, moon, small }) {
  const arr = (n, C) => Array.from({ length: n }, () => new C());
  const uni = { t: { value: 0 }, on: { value: 1 }, spot: { value: 1.8 }, day: { value: 0 }, rain: { value: 0 }, tall: { value: 1 }, gust: { value: 0 }, blast: { value: 0 }, road: { value: 1 }, edge: { value: 14 }, curve: { value: .02 }, haze: { value: new THREE.Color() }, light: { value: new THREE.Vector2() }, wind: { value: new THREE.Vector2() }, rocks: { value: arr(9, THREE.Vector3) }, ships: { value: arr(14, THREE.Vector4) }, lamps: { value: arr(14, THREE.Vector4) }, ports: { value: arr(2, THREE.Vector4) }, bolts: { value: arr(3, THREE.Vector3) }, foam: { value: foam }, rip: { value: ripples() }, moon: { value: moon } };
  const o = new THREE.Mesh(sheet(small ? 110 : 150, small ? 110 : 140), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: FRAG })); o.frustumCulled = false; scene.add(o);
  const fog = { t: uni.t, on: uni.on, spot: uni.spot, day: uni.day, light: uni.light, wind: uni.wind, edge: uni.edge, curve: uni.curve, amount: { value: 0 } }, fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: fog, vertexShader: "uniform float edge, curve; varying vec3 w; varying float off; void main(){ vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; off = max(0., -q.z - edge); q.y -= curve * off * off; gl_Position = projectionMatrix * viewMatrix * q; }", fragmentShader: MIST });
  const layers = [.4, 1].map((y) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(70, 50, 1, 40).rotateX(-Math.PI / 2), fm); f.position.y = y; f.renderOrder = 3; scene.add(f); return f; });
  return { uni, set fog(v) { fog.amount.value = v; for (const f of layers) f.visible = v > .01; }, get fog() { return fog.amount.value; } };
}
