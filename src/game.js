// 등대지기: 화면과 조작. 규칙은 rules.js, 바다는 sea.js, 배는 ships.js, 땅은 harbor.js에 있다
import { kit, calm, touch, el } from "./kit.js";
import { NIGHTS, LIVES, FUSE, SHIPS, LONG, create, tick, choose, reach, pace, course, flare, FLARE, EMBER, flip, lesson, again } from "./rules.js";
import { THREE, load, makeStage, sparks, flashes } from "./stage3d.js";
import { makeSea, swell, setSwell, LAMP, HASH } from "./sea.js";
import { makeSky } from "./sky.js";
import { makeView } from "./view.js";
import { makeShips, TINT } from "./ships.js";
import { makeLand } from "./harbor.js";
import { track } from "./music.js";
import { GIFT, SHIP, SKY, FLASH } from "./icons.js";

const NTH = ["", "첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째", "마지막"], COLOR = ["붉은", "푸른"];
// 날씨마다 물결, 비, 안개, 바람의 세기
const MOOD = { calm: { swell: .8, rain: 0, fog: 0, gust: 0 }, wind: { swell: 1.35, rain: .35, fog: 0, gust: 1 }, fog: { swell: .6, rain: 0, fog: 1, gust: 0 }, bolt: { swell: 1.1, rain: 1, fog: .12, gust: .2 }, storm: { swell: 1.6, rain: 1, fog: .2, gust: 1 } };

export async function start(root) {
  const k = kit(root, "lighthouse-keeper", "등대지기", track), small = touch || Math.min(innerWidth, innerHeight) < 620, S = makeStage(k.board, { low: small, label: "밤바다. 마우스나 화살표 키로 불빛을 움직입니다." }), { scene, camera } = S, snd = k.sound; k.onStop(() => S.dispose());
  const tex = (n) => new THREE.TextureLoader().loadAsync(new URL(`../art/${n}.webp`, import.meta.url).href), [harbor, foamT, skyT] = await Promise.all([load("harbor"), tex("foam"), tex("sky")]);
  foamT.wrapS = foamT.wrapT = THREE.RepeatWrapping; foamT.anisotropy = 8; skyT.colorSpace = THREE.SRGBColorSpace; S.r.toneMappingExposure = 1.3; camera.far = 260; S.bloom.strength = .42; S.bloom.radius = .6; S.bloom.threshold = .85;
  scene.background = new THREE.Color(0x060b15); scene.fog = new THREE.FogExp2(0x0a1424, .012);
  const moonAt = new THREE.Vector3(.2, .5, -.8), moonDir = new THREE.Vector3(.36, .5, -.79).normalize(), moon = new THREE.DirectionalLight(0xb9cdf0, 1.7), hemi = new THREE.HemisphereLight(0x93a9c9, 0x1b2a38, 1.35); moon.position.copy(moonDir).multiplyScalar(30); moon.castShadow = true; moon.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); Object.assign(moon.shadow.camera, { left: -19, right: 19, top: 17, bottom: -17, near: 5, far: 60 }); moon.shadow.normalBias = .04; moon.shadow.bias = -.0005; moon.shadow.autoUpdate = false; // 그림자를 드리우는 것은 땅뿐이라 땅을 새로 놓을 때만 그린다
  scene.add(moon, hemi);
  const sea = makeSea({ scene, foam: foamT, moon: moonAt, small }), uni = sea.uni, land = makeLand({ scene, harbor }), sky = makeSky({ scene, camera, map: skyT, uni, small }), V = makeView(camera, S.r.domElement), ships = makeShips({ scene, uni }), glow = sparks(scene, 1100), flash = flashes(scene, 1);

  // ---------- 불빛 ----------
  const spot = new THREE.SpotLight(0xffd392, 260, 28, .2, .5, 1.2); spot.position.set(0, LAMP, 0); scene.add(spot, spot.target);
  // 빛줄기. 밑동이 바다 위의 불빛 테두리와 정확히 만나도록 꼭짓점을 직접 놓는다
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 56, 10, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: uni.t, light: uni.light, spot: uni.spot, k: { value: 1 } }, vertexShader: `uniform vec2 light; uniform float spot; varying float v; varying vec3 n, e, w; void main(){ v = 1. - uv.y; vec2 r = position.xz, f = normalize(light + .0001), g = vec2(-f.y, f.x); float a = atan(r.y, r.x); vec3 top = vec3(0., ${LAMP.toFixed(2)} + sin(a) * .13, 0.) + vec3(g.x, 0., g.y) * cos(a) * .13, low = vec3(light.x, .02, light.y) + vec3(g.x, 0., g.y) * cos(a) * spot - vec3(f.x, 0., f.y) * -sin(a) * spot, ax = normalize(low - top); w = mix(top, low, v); n = normalize(vec3(g.x, 0., g.y) * cos(a) + (vec3(f.x, 0., f.y) + vec3(0., .6, 0.)) * sin(a)); e = normalize(cameraPosition - w); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`, fragmentShader: `uniform float t, k; varying float v; varying vec3 n, e, w; ${HASH} void main(){ float f = pow(abs(dot(normalize(n), normalize(e))), 1.8), dust = .62 + .7 * n2(w.xz * 1.1 + vec2(t * .35, w.y * 1.5 - t * .15)); gl_FragColor = vec4(vec3(1., .77, .44) * f * (.045 + .36 * pow(1. - v, 2.4)) * dust * k, 1.); }` })); beam.frustumCulled = false; beam.renderOrder = 5; scene.add(beam);
  const ringM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: uni.t }, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 v; uniform float t; void main(){ vec2 p = v - .5; float r = length(p) * 2., a = atan(p.y, p.x) + t; gl_FragColor = vec4(vec3(1.9, 1.4, .55) * smoothstep(.05, .01, abs(r - .86 + sin(t * 5.) * .04)) * step(.3, fract(a * 6. / 6.2832)), 1.); }" }), guide = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), ringM); guide.position.y = .2; guide.visible = false; scene.add(guide);

  // 불빛을 그대로 두면 배가 지나갈 길. 규칙의 course가 준 자리에 납작한 빛 점을 띄운다
  const DOTS = 420, trail = new THREE.InstancedMesh(new THREE.CircleGeometry(.105, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ depthWrite: false, fog: false }), DOTS), dotM = new THREE.Matrix4(), dotC = new THREE.Color(); trail.frustumCulled = false; trail.renderOrder = 4; trail.setColorAt(0, dotC); scene.add(trail); let dots = 0;
  const dot = (x, z, t, size, r, g, b) => { if (dots >= DOTS) return; trail.setMatrixAt(dots, dotM.makeScale(size, 1, size).setPosition(x, swell(x, z, t) + .07, z)); trail.setColorAt(dots++, dotC.setRGB(r, g, b)); };
  /** 배에서 멀어질수록 잘아지는 점선. 점은 가는 쪽으로 흐른다. 불빛 가운데를 지나면 그 뒤로는 맴돌 뿐이라 조금만 더 그린다 */
  function route({ at, end }, t, warn, far = 6) {
    const flow = calm ? 0 : (t * 1.6) % 1; let run = -.62 + flow * .34, [px, py] = at[0], n = 0; const ends = { rock: [3, .35, .3], ghost: [3, .35, .3], home: [2.6, 1.9, .7] }[end];
    let left = far < 6 ? far : Infinity;
    for (const [x, y] of at) { if (Math.hypot(x - s.light.x, y - s.light.y) < .3) left = Math.min(left, 4); run += Math.hypot(x - px, y - py); px = x; py = y; if (run < .34) continue; run -= .34; if (left-- <= 0) break; const f = 1 - n++ * .34 / 6; if (f <= .05) break; const k = .45 + f * .55; warn ? dot(x, y, t, k, 1.7, .12, .1) : dot(x, y, t, k, 1.35, .62, .1); }
    if (ends && left === Infinity) { const [x, y] = at.at(-1); dot(x, y, t, 1.9 + (calm ? 0 : Math.sin(t * 7) * .3), ...ends); }
  }

  /** 잔광. 불빛이 떠난 배가 이어 도는 동안 고물에서 금빛 꼬리가 흐르고, 뱃전의 고리가 남은 시간만큼 줄어든다 */
  function wake(b, t, dt, ember, way, warn) {
    route(way, t, warn, 1 + Math.round(ember * 4)); const c = Math.cos(b.a), n = Math.sin(b.a), r = SHIPS[b.type].r, l = r * 2.1, R = r * 1.5 + .42, N = 22, left = Math.ceil(ember * N); glow.mark(b.x, .4, b.y, 1.3 + ember * 1.4, .55 * ember, .34 * ember, .11 * ember);
    for (let i = 0; i < left; i++) { const a = b.a + Math.PI + (i - (left - 1) / 2) / N * Math.PI * 2; dot(b.x + Math.cos(a) * R, b.y + Math.sin(a) * R, t, .62, 1.6, .85, .22); }
    for (let i = calm ? 0 : Math.random() < dt * 70 ? 1 : 0; i > 0; i--) { const e = (Math.random() - .5) * r, v = .9 + Math.random() * .7; glow.add({ x: b.x - c * l - n * e, y: .14 + swell(b.x, b.y, t), z: b.y - n * l + c * e, vx: -c * v, vy: .05, vz: -n * v, r: 2.2 * ember + .4, gr: 1.35 * ember + .2, b: .4 * ember, life: .6 + Math.random() * .6, size: .24, drag: 1.1 }); }
  }

  // ---------- 벼락과 비 ----------
  const boltM = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.6, 8), side: THREE.DoubleSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), strikes = [];
  /** 들쭉날쭉한 번개 줄기. 카메라를 보는 얇은 띠로 만든다 */
  function zap(x, z, high, wide, life = .34) {
    const pos = [], idx = [], side = new THREE.Vector3().subVectors(camera.position, new THREE.Vector3(x, 0, z)).setY(0).normalize(), rx = side.z, rz = -side.x, go = (x0, y0, x1, y1, n, w) => { let px0 = x0, py0 = y0; for (let i = 1; i <= n; i++) { const q = i / n, nx = x0 + (x1 - x0) * q + (i < n ? (Math.random() - .5) * high * .09 : 0), ny = y0 + (y1 - y0) * q, b = pos.length / 3, ww = w * (1 - q * .5); for (const [a, h] of [[px0, py0], [nx, ny]]) for (const e of [-1, 1]) pos.push(x + rx * (a + e * ww), h, z + rz * (a + e * ww)); idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); if (w > wide * .6 && Math.random() < .3 && i < n - 1) go(nx, ny, nx + (Math.random() - .5) * high * .4, ny - high * .3, 5, w * .4); px0 = nx; py0 = ny; } };
    go((Math.random() - .5) * high * .25, high, 0, 0, 13, wide); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const o = new THREE.Mesh(g, boltM); o.frustumCulled = false; scene.add(o); strikes.push({ o, t: life });
  }
  const RN = small ? 300 : 700, rainP = new Float32Array(RN * 6), rainM = new THREE.LineBasicMaterial({ color: 0x9db8dc, transparent: true, opacity: 0, depthWrite: false }), rain = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(rainP, 3)), rainM), drops = Array.from({ length: RN }, () => [(Math.random() - .5) * 36, Math.random() * 14, (Math.random() - .5) * 30]); rain.frustumCulled = false; scene.add(rain);

  // ---------- 위쪽 표시 ----------
  const lifeEl = el("p", "life", k.hud), nightEl = el("div", "goal", k.hud), scoreEl = el("p", "score", k.hud, "<b>0</b>"), giftEl = el("ul", "gifts", k.hud), banner = el("div", "banner", root); lifeEl.setAttribute("role", "img");
  const burstEl = el("button", "burst", k.foot.querySelector(".keys"), `${FLASH}<span>섬광</span>${touch ? "" : "<kbd>스페이스</kbd>"}`); burstEl.type = "button";
  let s = create(1), boats = new Map(), sinking = [], jobs = [], clock = 0, view = "title", begun = false, shake = 0, hurt = 0, white = 0, storm = 6, shown = 0, day = 0, lampOn = 1, tipAt = 0, blast = 0, cause = "", before = 0, camK = 1.2, ratio = 1, slow = 0; const aim = new THREE.Vector2(3, 3), keys = new Set(), mood = { swell: 1, rain: 0, fog: 0, gust: 0 }, camP = new THREE.Vector3(), camL = new THREE.Vector3(), goal = { p: new THREE.Vector3(), l: new THREE.Vector3() }, v3 = new THREE.Vector3();
  const later = (ms, fn) => jobs.push({ at: clock + ms / 1000, fn }), jolt = (v) => { if (k.tremble) shake = Math.max(shake, v); }, told = new Set((k.keep("told") ?? "").split(",").filter(Boolean));
  const tip = (t) => { k.tip(t); tipAt = clock; }, once = (key, t) => { if (told.has(key)) return; told.add(key); k.keep("told", [...told].join(",")); tip(t); };
  function hud() { lifeEl.innerHTML = Array.from({ length: LIVES }, (_, i) => `<i class="${i < s.lives ? "on" : ""}">${SHIP}</i>`).join(""); lifeEl.setAttribute("aria-label", `남은 기회 ${s.lives}`); giftEl.innerHTML = [...new Set(s.gifts)].map((g) => `<li title="${GIFT[g].name}: ${GIFT[g].what}" aria-label="${GIFT[g].name}">${GIFT[g].icon}</li>`).join(""); nightEl.innerHTML = s.lesson ? "<b>연습</b>" : `<b>${NTH[s.night]} 밤</b><span>${SKY[s.weather]}</span><i class="bar"><i></i></i>`; }
  const burst = (x, y, z, n, o) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, e = Math.random(), v = (o.v ?? 2) * (.4 + Math.random() * .8); glow.add({ x, y, z, vx: Math.cos(a) * v * .8, vy: (o.up ?? 1) * v * e, vz: Math.sin(a) * v * .8, life: .6 + Math.random() * .6, size: .1, ...o.p }); } };
  function pop(x, y, text, bad) { const v = V.toScreen(x, y, 1.6), e = el("b", "pop" + (bad ? " bad" : ""), k.board, text); e.style.left = Math.max(12, Math.min(88, v.x * 100)) + "%"; e.style.top = Math.max(16, v.y * 100) + "%"; setTimeout(() => e.remove(), 1300); }
  function shout(big, sub) { banner.innerHTML = `<b>${big}</b><span>${sub}</span>`; banner.classList.remove("on"); void banner.offsetWidth; banner.classList.add("on"); }
  const fade = (fn, ms = 360) => { jobs.length = 0; k.veil.classList.add("on"); later(ms, () => { fn(); k.veil.classList.remove("on"); }); };

  // ---------- 판의 흐름 ----------
  function lay(next) { // 바다를 새로 깐다
    root.classList.remove("scene"); k.close(false); day = white = shake = slow = 0; Object.assign(mood, MOOD[next.weather]); for (const z of strikes) { scene.remove(z.o); z.o.geometry.dispose(); } strikes.length = 0;
    s = next; for (const g of [...boats.values(), ...sinking.map((q) => q.g)]) ships.give(g); boats.clear(); sinking = []; jobs.length = 0; ground(); lampOn = 1; guide.visible = false; hurt = 0; hud();
  }
  function ground() { land.build(s); moon.shadow.needsUpdate = true; uni.rocks.value.forEach((v, i) => { const r = s.rocks[i]; r ? v.set(r.x, r.y, r.r) : v.set(0, 0, 0); }); s.ports.forEach((p, i) => uni.ports.value[i].set(p.x, p.y, 0, 0)); aim.set(s.light.x, s.light.y); }
  /** 폰을 돌리거나 창 모양이 바뀌면 바다도 같은 방향으로 돌린다 */
  function turned() { if (!begun || tall() === s.tall) return; flip(s); ground(); if (view === "play") snap("play"); }
  const tall = () => k.board.clientWidth < k.board.clientHeight, seed = () => Date.now() & 0x7fffffff;
  function newRun() { before = k.best; shown = 0; scoreEl.firstChild.textContent = "0"; cause = ""; lay(create(seed(), tall())); view = "play"; camK = 1.6; k.tip(""); snap("play", 1.08); nightfall(); }
  function nightfall() { view = "play"; camK = 1.7; root.classList.remove("scene"); hud(); snd.scene(s.weather === "storm" ? "storm" : "night"); snd.danger(0); shout(`${NTH[s.night]} 밤`, { calm: "배를 같은 색 항구로 데려가세요", wind: "바람이 배를 한쪽으로 밉니다", fog: "안개가 불빛을 좁힙니다", bolt: "보랏빛 원에는 곧 벼락이 떨어집니다", storm: "바람과 벼락이 함께 옵니다" }[s.weather]); }
  function practice() { lay(lesson(seed(), tall())); view = "play"; camK = 1.6; snap("play", 1.08); snd.scene("night"); tip(touch ? "바다를 누르고 끌어 <b>불빛을 배 위로</b> 옮기세요." : "마우스나 화살표 키로 <b>불빛을 배 위로</b> 옮기세요."); }
  function dawnBreak() {
    view = "dawn"; camK = .9; root.classList.add("scene"); snd.scene("dawn"); snd.danger(0); k.tip(""); shout(`${NTH[s.night]} 밤이 지났습니다`, `+${20 * s.night}${s.healed ? ", 기회 하나를 되찾았습니다" : ""}`); hud(); snd.fx((v, t, to) => [0, 4, 7, 12].forEach((n, i) => v.bell(523 * 2 ** (n / 12), t + i * .16, .16, 2, to)));
    later(2500, () => {
      const o = k.open({ cls: "dawn", html: `<div><h2>등대를 손볼 시간입니다</h2><p>다음은 ${NTH[s.night + 1]} 밤, ${SKY[s.plan[s.night + 1]]}입니다.</p><div class="pair">${s.offer.map((g, i) => `<button type="button" class="gift" data-i="${i}">${GIFT[g].icon}<strong>${GIFT[g].name}</strong><span>${GIFT[g].what}</span></button>`).join("")}</div></div>` }), list = [...o.querySelectorAll(".gift")];
      const take = (i) => { if (s.phase !== "dawn") return; snd.fx((v, t, to) => { v.bell(660, t, .2, 1.2, to); v.bell(990, t + .1, .16, 1.4, to); }); k.close(); choose(s, i); uni.ports.value.forEach((p) => { p.z = .6; }); nightfall(); };
      list.forEach((b, i) => { b.onclick = () => take(i); }); o.onkeydown = (e) => { const i = { ArrowLeft: 0, KeyA: 0, Digit1: 0, ArrowRight: 1, KeyD: 1, Digit2: 1 }[e.code]; if (i === undefined) return; e.preventDefault(); list[i].focus(); if (e.code.startsWith("Digit")) take(i); };
    });
  }
  function finish(won) {
    view = won ? "win" : "dark"; root.classList.add("scene"); camK = won ? .8 : 1; k.tip(""); snd.danger(0); snd.scene(won ? "dawn" : "title"); k.record(s.score); const fresh = s.score > before; // 판 도중에도 기록을 적으므로, 시작할 때의 기록과 견준다
    if (!won) snd.fx((v, t, to) => { v.tone(147, t, .3, 1.6, "sawtooth", .4, to); v.bell(98, t + .2, .3, 3, to); }); else snd.fx((v, t, to) => [0, 4, 7, 12, 16].forEach((n, i) => v.bell(523 * 2 ** (n / 12), t + i * .16, .2, 2.4, to)));
    later(won ? 2600 : 2100, () => { k.open({ cls: won ? "end won" : "end", wait: 350, html: `<div><h2>${won ? "아침이 왔습니다" : "불이 꺼졌습니다"}</h2><p>${won ? "이레 밤을 모두 지켰습니다." : `${NTH[s.night]} 밤, ${cause}`}</p><dl><div><dt>점수</dt><dd>${s.score.toLocaleString()}</dd></div><div><dt>최고</dt><dd>${k.best.toLocaleString()}</dd></div><div><dt>구한 배</dt><dd>${s.saved}</dd></div><div><dt>이어 넣기</dt><dd>${s.best}</dd></div></dl>${fresh && s.score ? '<p class="fresh">최고 기록입니다</p>' : ""}<button type="button" class="btn">다시 켜기</button></div>` }).querySelector(".btn").onclick = () => { k.close(); fade(newRun); }; });
  }

  // ---------- 규칙이 알려 준 일 ----------
  const WHY = { rock: "배가 바위에 부딪혔습니다.", crash: "배끼리 부딪혔습니다.", bolt: "배가 벼락을 맞았습니다.", ghost: "유령선이 항구에 들어왔습니다." }, SHOUT = { rock: "좌초", crash: "충돌", bolt: "벼락", ghost: "유령선" };
  function happen(e) {
    if (e.t === "home") {
      const c = TINT[e.color]; pop(e.x, e.y, `${e.n > 1 ? `<i>${e.n}척 이어서</i>` : ""}+${e.pay}`); uni.ports.value[e.color].z = 1; flash.at(e.x, 1.4, e.y, c, 40, .7); burst(e.x, .5, e.y, 50, { v: 2.8, up: 2, p: { r: 2.4, gr: 1.6, b: .6, g: 3, size: .11 } }); burst(e.x, .4, e.y, 30, { v: 1.8, up: 1.6, p: { r: e.color ? .3 : 2.6, gr: e.color ? 1 : .35, b: e.color ? 2.6 : .5, size: .18, life: 1.1 } });
      snd.fx((v, t, to) => { const f = 523 * 1.1225 ** Math.min(9, (e.n - 1) * 2); v.bell(f, t, .24, 1.4, to); v.bell(f * 1.5, t + .1, .18, 1.6, to); v.whoosh(t, .12, 300, 900, .5, .6, to); }); if (!s.lesson) k.record(s.score);
      if (s.lesson) { k.keep("taught", 1); guide.visible = false; tip("잘했습니다. 이제 밤이 옵니다."); later(1700, () => fade(newRun)); } else once("home", "서둘러 이어서 넣으면 점수가 두 배, 세 배로 커집니다.");
    }
    if (e.t === "wreck") {
      const g = boats.get(e.id); if (g) { boats.delete(e.id); g.userData.line.visible = false; sinking.push({ g, t: 0 }); } const ghost = e.type === "ghost"; burst(e.x, .1, e.y, small ? 50 : 100, { v: 3.8, up: 1.8, p: { r: .5, gr: .66, b: .9, g: 7, size: .13, floor: 0 } }); burst(e.x, .4, e.y, 24, { v: 2.6, p: ghost ? { r: .4, gr: 2.4, b: 1.4, size: .14, life: 1.4 } : { r: 2.4, gr: .7, b: .2, g: 5, size: .09 } });
      if (ghost && e.why !== "ghost") { snd.fx((v, t, to) => { v.tone(420, t, .14, 1.1, "sine", .3, to); v.whoosh(t, .2, 1200, 200, .8, 1, to); }); return; }
      pop(e.x, e.y, SHOUT[e.why], true); cause = WHY[e.why]; hud(); if (!s.lesson) { lifeEl.classList.remove("lost"); void lifeEl.offsetWidth; lifeEl.classList.add("lost"); } jolt(.55); hurt = 1; slow = calm ? 0 : .35; flash.at(e.x, 1, e.y, 0xff6a3a, 40, .5); snd.fx((v, t, to) => { v.drum(46, t, 1, .6, to); v.whoosh(t, .8, 900, 160, .7, .6, to); v.tick(t, .4, 900, .16, to); v.tone(130, t + .05, .2, .8, "sawtooth", .5, to); });
      if (s.lesson) { tip(e.why === "rock" ? "바위에 부딪혔습니다. <b>불빛을 배 조금 앞에</b> 두고 이끄세요." : "한 번 더 해 보세요. <b>불빛을 배 조금 앞에</b> 두세요."); later(1500, () => again(s)); }
    }
    if (e.t === "banish") { pop(e.x, e.y, `<i>유령선을 쫓았습니다</i>+${SHIPS.ghost.pay}`); k.record(s.score); }
    if (e.t === "buoy") { pop(e.x, e.y, "부표가 막았습니다"); burst(e.x, .2, e.y, 40, { v: 2.8, p: { r: 1.6, gr: 1.4, b: .5, g: 5, size: .11 } }); snd.fx((v, t, to) => { v.bell(330, t, .3, 1.4, to); v.drum(80, t, .5, .2, to); }); jolt(.25); }
    if (e.t === "wrong") { pop(e.x, e.y, "다른 항구", true); snd.fx((v, t, to) => v.tone(196, t, .14, .4, "square", .8, to)); once("wrong", `<b>돛과 같은 색 항구</b>로 데려가야 합니다.`); }
    if (e.t === "mark") { snd.fx((v, t, to) => { v.tick(t, .12, 5200, .3, to); v.tone(1200, t, .04, .5, "sawtooth", 1.6, to); }); once("bolt", "보랏빛 원에는 곧 <b>벼락</b>이 떨어집니다. 배를 빼내세요."); }
    if (e.t === "bolt") { zap(e.x, e.y, 15, .09); white = 1; jolt(.45); flash.at(e.x, 1.6, e.y, 0xcfc0ff, 160, .5); burst(e.x, .1, e.y, 60, { v: 4, up: 1.6, p: { r: 1.2, gr: 1.2, b: 2.2, g: 7, size: .12, floor: 0 } }); snd.fx((v, t, to) => { v.whoosh(t, 1, 4200, 200, .5, .5, to); v.drum(36, t, 1, 1.2, to); v.whoosh(t + .15, .6, 400, 60, 1.6, .5, to); }); }
    if (e.t === "lost" && s.lesson) { tip("배가 먼바다로 나갔습니다. 불빛을 배 조금 앞에 두세요."); again(s); }
    if (e.t === "dawn") dawnBreak(); if (e.t === "won") finish(true); if (e.t === "over") finish(false);
  }

  // ---------- 조작: 폰에서는 손가락에 가리지 않게 불빛을 조금 위에 둔다 ----------
  const dom = S.r.domElement, inPlay = () => begun && view === "play" && !k.paused;
  const point = (e) => { if (!inPlay()) return; const b = dom.getBoundingClientRect(), up = e.pointerType === "touch" ? 46 * Math.max(0, Math.min(1, (b.bottom - e.clientY) / 120)) : 0, q = V.toSea(e.clientX, e.clientY - up, uni.t.value); if (q) aim.set(Math.max(-s.HX - 1, Math.min(s.HX + 1, q.x)), Math.max(-s.HY - 1, Math.min(s.HY + 1, q.y))); };
  let finger = null; // 먼저 닿은 손가락 하나만 따른다
  k.listen(dom, "pointerdown", (e) => { if (e.pointerType === "touch") { if (finger !== null) return; finger = e.pointerId; dom.setPointerCapture(e.pointerId); } point(e); }); k.listen(dom, "pointermove", (e) => { if (e.pointerType !== "touch" || e.pointerId === finger) point(e); }); for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) k.listen(dom, type, (e) => { if (e.pointerId === finger) finger = null; });
  /** 섬광을 쓴다. 덜 찼으면 단추만 흔든다 */
  function fire() {
    if (!inPlay()) return; if (!flare(s)) { burstEl.classList.remove("no"); void burstEl.offsetWidth; burstEl.classList.add("no"); return; }
    blast = 1; if (!calm) white = Math.max(white, .35); jolt(.2); snd.fx((v, t, to) => { v.whoosh(t, .5, 300, 3200, .7, .5, to); v.bell(392, t, .24, 2, to); v.bell(784, t + .06, .16, 2.2, to); v.drum(58, t, .6, .5, to); });
  }
  k.listen(burstEl, "pointerdown", (e) => { e.preventDefault(); fire(); }); k.listen(burstEl, "click", (e) => { if (!e.detail) fire(); }); // 다른 손가락이 바다를 누르고 있어도 눌린다
  k.listen(window, "keydown", (e) => { if (e.code !== "Space" || e.repeat || !inPlay() || e.target.closest?.("button, input, a")) return; e.preventDefault(); fire(); });
  const DIR = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1], KeyD: [1, 0], KeyA: [-1, 0], KeyS: [0, 1], KeyW: [0, -1] }; k.listen(window, "keydown", (e) => { if (DIR[e.code] && inPlay() && !e.ctrlKey && !e.metaKey) { e.preventDefault(); keys.add(e.code); } }); k.listen(window, "keyup", (e) => keys.delete(e.code)); k.listen(window, "blur", () => keys.clear());
  k.menuItems = () => begun ? [["처음부터 다시", () => fade(newRun)], ["연습 다시 하기", () => fade(practice)]] : [];

  // ---------- 카메라 ----------
  const VIEW = {
    play() {
      const { HX, HY, tall } = s, wide = Math.max(0, Math.min(1, (ratio - .9) / .8)), tilt = tall ? 50 : (44 - wide * 12), pts = []; for (const x of [-1, 1]) { pts.push([x * HX, 0, HY + .4], [x * HX, 1.6, -HY - .4]); tall || pts.push([x * (HX + 2.3), 0, 0]); } if (tall) pts.push([0, 0, HY + 3.2], [0, 1, -HY - 4]);
      V.fit(pts, tilt * Math.PI / 180, ratio, tall ? { side: .99, top: .66, bottom: -.68 } : { side: .99, top: .52, bottom: ratio > 2 ? -.93 : -.84 }, goal.p, goal.l);
    },
    title() { ratio < .8 ? (goal.p.set(-3, 1.15, 9.8), goal.l.set(-.1, 1.75, 0)) : (goal.p.set(-4.6, 1.05, 6.6), goal.l.set(-1.85, 2.25, 0)); },
    dawn() { ratio < .8 ? (goal.p.set(-2.6, 2.2, 13), goal.l.set(0, 2.7, 0)) : (goal.p.set(-3.4, 1.7, 9.4), goal.l.set(-2, 2.6, 0)); }, win() { VIEW.dawn(); }, dark() { ratio < .8 ? (goal.p.set(2.4, 2.4, 11), goal.l.set(0, -1.6, 0)) : (goal.p.set(3, 2.4, 9.4), goal.l.set(0, -.7, 0)); },
  };
  const snap = (v, far = 1) => { VIEW[v](); camP.copy(goal.p).multiplyScalar(far); camL.copy(goal.l); }, fit = (r) => { ratio = r; }, resize = () => S.size(fit), ro = new ResizeObserver(() => requestAnimationFrame(() => { turned(); resize(); S.comp.render(); })); ro.observe(k.board); k.onStop(() => ro.disconnect());

  // ---------- 시작 화면 ----------
  const splash = el("div", "title", root, `<h2>등대지기</h2><p>불빛이 닿는 배만 길을 찾습니다.<br>이레 밤을 지켜 주세요.</p><button type="button" class="btn">불 켜기</button>${k.best ? `<small>최고 ${k.best.toLocaleString()}점</small>` : ""}`); root.classList.add("intro");
  const enter = () => { if (begun) return; begun = true; snd.wake(); snd.fx((v, t, to) => { v.drum(48, t, .8, .8, to); v.bell(196, t, .24, 3, to); }); root.classList.remove("intro"); splash.classList.add("off"); splash.inert = true; setTimeout(() => splash.remove(), 700); k.focus(); fade(k.keep("taught") ? newRun : practice, 450); };
  splash.querySelector(".btn").addEventListener("click", enter); splash.querySelector(".btn").focus({ preventScroll: true });
  { const t = create(11, false); t.rocks = [t.rocks[0], { x: 4.6, y: -5.4, r: .8 }, { x: -11, y: -9.6, r: .8 }]; t.weather = "bolt"; lay(t); t.ships = [{ id: 1, type: "sail", x: -9.5, y: -17, a: .25, v: .16, color: 0, lit: false, age: 9 }, { id: 2, type: "cargo", x: 9.5, y: -13, a: 2.9, v: .1, color: 1, lit: false, age: 9 }]; t.lesson = true; t.next = 9e9; }
  resize(); snap("title"); hud();

  const A0 = new THREE.Vector3(), B0 = new THREE.Vector3(), moonN = new THREE.Color(0xb9cdf0), moonD = new THREE.Color(0xffa864), skyN = new THREE.Color(0x93a9c9), skyD = new THREE.Color(0xffc4a0);
  k.loop((dt, t, real) => {
    S.watch(dt, fit); if (k.paused) { if (view === "play") dt = 0; real = 0; } if (slow > 0) { slow -= real; dt *= .4; real *= .4; } clock += real;
    for (const j of [...jobs].sort((a, b) => a.at - b.at)) if (j.at <= clock && jobs.includes(j)) { jobs.splice(jobs.indexOf(j), 1); j.fn(); }
    if (tipAt && clock - tipAt > 8 && !s.lesson) { tipAt = 0; k.tip(""); }
    if (view === "play") for (const q of keys) { aim.x = Math.max(-s.HX, Math.min(s.HX, aim.x + DIR[q][0] * 14 * dt)); aim.y = Math.max(-s.HY, Math.min(s.HY, aim.y + DIR[q][1] * 14 * dt)); }
    if (view === "title") aim.set(-1.4 + Math.sin(t * .3) * 3.6, 3 + Math.cos(t * .42) * .8); else if (view === "dawn" || view === "win") aim.set(Math.sin(t * .35) * 5, 5);
    const f = Math.min(1, dt * 12); s.light.x += (aim.x - s.light.x) * f; s.light.y += (aim.y - s.light.y) * f;
    if (view === "play" && dt > 0) for (const e of tick(s, dt)) happen(e); else if (view === "title") for (const b of s.ships) { b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt; }

    // 배
    const lantern = (g) => { const u = g.userData, p = ships.lampAt(g), c = u.tint, q = u.lit * (.85 + Math.sin(t * 9 + u.bob) * .06); glow.mark(p.x, p.y, p.z, u.type === "ghost" ? 1.5 : 1.15, c.r * .8 * q, c.g * .8 * q, c.b * .8 * q); glow.mark(p.x, p.y, p.z, .3, 1.6 * q, 1.2 * q, .7 * q); };
    let heat = 0, pressed = 0; dots = 0; const speed = new Map(s.ships.map((b) => [b, pace(s, b)])), ahead = new Map(s.ships.map((b) => [b, course(s, b, 4.4)])), live = new Set(s.ships.map((b) => b.id)); for (const [id, g] of boats) if (!live.has(id)) { ships.give(g); boats.delete(id); }
    uni.ships.value.forEach((v, i) => { const b = s.ships[i], g = b && boats.get(b.id); v.set(b?.x ?? 0, b?.y ?? 0, b?.a ?? 0, b ? Math.min(1.4, .35 + b.v * .9) : 0); if (g) uni.lamps.value[i].set(g.userData.tint.r, g.userData.tint.g, g.userData.tint.b, SHIPS[b.type].r * 3.9); else uni.lamps.value[i].set(0, 0, 0, 1); });
    for (const b of s.ships) {
      let g = boats.get(b.id); if (!g) { g = ships.take(b.type, b.color); boats.set(b.id, g); g.userData.was = b.a; if (begun && !s.lesson) { if (b.type === "ghost") { once("ghost", "<b>유령선</b>입니다. 항구에 들이지 말고 바위로 이끌거나 바다로 내보내세요."); snd.fx((v, q, to) => { v.tone(330, q, .1, 1.6, "sine", .6, to); v.tone(349, q + .1, .08, 1.6, "sine", .6, to); }); } else if (b.type === "cargo") once("cargo", "<b>화물선</b>은 천천히 돌지만 점수가 큽니다."); else if (b.type === "fast") once("fast", "<b>쾌속정</b>은 빨리 달리고 빨리 돕니다."); } }
      const u = g.userData, turn = dt ? Math.atan2(Math.sin(b.a - u.was), Math.cos(b.a - u.was)) / dt : 0; u.was = b.a; ships.ride(g, b.x, b.y, b.a, t, dt, Math.max(-1.6, Math.min(1.6, turn)), mood.gust * .15); u.glow += ((b.lit || s.burst > 0 ? .95 : Math.max(b.type === "ghost" ? .6 : .2, .2 + (b.ember ?? 0) / EMBER.last * .6)) - u.glow) * Math.min(1, dt * 7); u.cm.emissiveIntensity = u.glow;
      if (b.lit && !s.lesson && b.type !== "ghost") once("lit", `${COLOR[b.color]} 돛은 <b>${COLOR[b.color]} 항구</b>로 데려가세요.`); if (b.ember > EMBER.last * .5 && !b.lit && !s.lesson && s.ships.length > 1) once("ember", "불빛을 떼도 <b>금빛 꼬리</b>가 남아 있는 동안은 배가 이어 돕니다. 여러 척을 번갈아 비추세요.");
      const [vx, vy] = speed.get(b), r = SHIPS[b.type].r, way = ahead.get(b), spotAt = (w, q) => w.at[Math.min(w.at.length - 1, Math.round(q / w.dt) - 1)]; let warn = (way.end === "rock" && b.type !== "ghost" || way.end === "ghost") && way.at.length * way.dt < 3.2 ? way.at.length * way.dt : 0; for (let q = .2; q < Math.min(3.2, way.at.length * way.dt) && !warn; q += .25) { const [x, y] = spotAt(way, q); if (s.ships.some((o) => { if (o === b || o.lit && b.lit || s.burst > 0) return false; const w = ahead.get(o); if (w.at.length * w.dt < q) return false; const p = spotAt(w, q); return Math.hypot(p[0] - x, p[1] - y) < r + SHIPS[o.type].r; }) || s.bolts.some((z) => Math.abs(z.t - q) < .3 && Math.hypot(z.x - x, z.y - y) < 1.35)) warn = q; }
      if (warn) { heat = Math.max(heat, 1 - warn / 4); pressed++; } const led = view === "play" && (b.lit || s.burst > 0); if (led) { route(way, t, warn); glow.mark(b.x, .5, b.y, 3, .34, .22, .08); } const ember = view === "play" && !led ? (b.ember ?? 0) / EMBER.last : 0; if (ember > .02) wake(b, t, dt, ember, way, warn);
      const m = u.line.material.uniforms, go = Math.hypot(vx, vy); m.c.value.setRGB(warn ? 6 : 1, warn ? .5 : 1.1, warn ? .7 : 1.3); m.a.value = view === "title" || led || ember > .02 ? 0 : warn ? .95 : .3; m.n.value = go * 2.2; u.line.rotation.y = -(Math.atan2(vy, vx) - b.a); u.line.scale.set(go * 2.6, 1, warn ? 2.4 : 1.5); u.line.position.x = u.form.long * .56; lantern(g);
      if (Math.random() < dt * 10 * b.v) glow.add({ x: b.x + Math.cos(b.a) * r * 2, y: .12, z: b.y + Math.sin(b.a) * r * 2, vx: -Math.sin(b.a) * (Math.random() - .5) * 1.8, vy: .9, vz: Math.cos(b.a) * (Math.random() - .5) * 1.8, r: .4, gr: .55, b: .75, g: 4, life: .5, size: .08 }); if (b.type === "ghost" && Math.random() < dt * 14) glow.add({ x: b.x + (Math.random() - .5) * .8, y: .1 + Math.random() * .9, z: b.y + (Math.random() - .5) * .8, vx: 0, vy: .25, vz: 0, r: .25, gr: 1.4, b: .8, life: 1.3, size: .2, sway: .3, bright: .5 });
    }
    trail.count = dots; trail.instanceMatrix.needsUpdate = trail.instanceColor.needsUpdate = true;
    if (pressed > 1 && s.cool <= 0 && !s.lesson) once("flare", `여럿이 위험하면 ${touch ? "<b>섬광</b> 단추를 누르세요" : "<b>스페이스</b>로 섬광을 터뜨리세요"}. 모든 배가 거의 멈춥니다. 그 사이에 한 척씩 비추세요.`);
    burstEl.style.setProperty("--full", 1 - s.cool / FLARE.wait); burstEl.classList.toggle("ready", s.cool <= 0); burstEl.style.visibility = s.lesson && begun ? "hidden" : ""; burstEl.setAttribute("aria-label", s.cool > 0 ? `섬광, ${Math.ceil(s.cool)}초 뒤` : "섬광 쓰기"); blast = Math.max(0, blast - dt / 1.5); uni.blast.value = calm ? blast * .4 : blast * blast; uni.road.value = s.tall ? .45 : 1;
    if (view === "play") snd.danger(heat * .7 + (s.lives === 1 ? .2 : 0) + s.night * .03);
    if (s.lesson && begun) { const b = s.ships[0], p = s.ports[0]; guide.visible = !!b; if (b) { b.lit ? guide.position.set(p.x, .2, p.y) : guide.position.set(b.x, .3, b.y); uni.ports.value[0].w = b.lit ? 1 : 0; if (b.lit && !s.seen) { s.seen = true; tip("배는 불빛을 따라옵니다. 불빛을 조금 앞에 두고 <b>붉은 항구까지 끌고 가세요.</b>"); } } }
    for (const q of [...sinking]) { q.t += dt; const p = q.g.position, u = q.g.userData; u.body.rotation.x += dt * .9; u.body.rotation.z += dt * .4; p.y = swell(p.x, p.z, t) - Math.max(0, q.t - .3) * .85; u.lit = Math.max(0, 1 - q.t); lantern(q.g); if (Math.random() < dt * 34) glow.add({ x: p.x + (Math.random() - .5) * .8, y: .05, z: p.z + (Math.random() - .5) * .8, vx: 0, vy: .6, vz: 0, r: .4, gr: .55, b: .75, life: .7, size: .12 }); if (q.t > 2.4) { ships.give(q.g); sinking.splice(sinking.indexOf(q), 1); } }

    // 날씨와 하늘
    const w = MOOD[s.weather], ease = Math.min(1, dt * .9), sun = view === "dawn" || view === "win" ? 1 : 0; for (const key in mood) mood[key] += ((sun ? { swell: .7, rain: 0, fog: key === "fog" ? .3 : 0, gust: 0 }[key] : w[key]) - mood[key]) * ease; day += (sun - day) * Math.min(1, dt * .9); setSwell(mood.swell); uni.tall.value = mood.swell; uni.rain.value = mood.rain; uni.gust.value = mood.gust; sea.fog = mood.fog * (view === "title" ? .3 : 1); uni.day.value = day; uni.wind.value.set(...s.wind);
    const ease2 = day * day * (3 - 2 * day); sky.u.white.value = white; uni.haze.value.setRGB(.022 + ease2 * .9, .045 + ease2 * .4, .075 + ease2 * .2); moon.color.lerpColors(moonN, moonD, ease2); moon.intensity = 1.6 + ease2 * 1.4 + white * 5; hemi.color.lerpColors(skyN, skyD, ease2); hemi.intensity = 1.3 + ease2 * .9 + white * 2; scene.fog.color.setRGB(.04 + ease2 * .5, .08 + ease2 * .24, .14 + ease2 * .12);
    if ((storm -= dt) < 0 && !k.paused) { storm = (view === "title" ? 5 : 9) + Math.random() * 9; if (!sun && mood.rain > .5) { white = Math.max(white, .8); if (view === "title") { const x = Math.random() < .5 ? -30 - Math.random() * 20 : 22 + Math.random() * 20; zap(x, -62, 34, .34, .42); } const wait = 300 + Math.random() * 900; later(wait, () => { if (!k.paused) snd.fx((v, q, to) => { v.drum(34, q, .5, 1.8, to); v.whoosh(q, .4, 300, 60, 2, .5, to); }); }); } } white = Math.max(0, white - dt * 2.4);
    for (const z of [...strikes]) { z.t -= dt; z.o.visible = z.t > 0 && Math.sin(z.t * 90) > -.4; if (z.t <= 0) { scene.remove(z.o); z.o.geometry.dispose(); strikes.splice(strikes.indexOf(z), 1); } }
    uni.bolts.value.forEach((v, i) => { const z = s.bolts[i]; z && view === "play" ? v.set(z.x, z.y, Math.max(.001, z.t / FUSE)) : v.set(0, 0, 0); });
    rain.visible = mood.rain > .02 && !calm; if (rain.visible) { const gx = 2.2 + mood.gust * 5 * Math.sign(s.wind[0] || 1); drops.forEach((d, i) => { d[1] -= dt * 19; d[0] -= dt * gx; if (d[1] < 0) { d[0] = (Math.random() - .5) * 38; d[1] = 14; d[2] = (Math.random() - .5) * 30; } rainP.set([d[0], d[1], d[2], d[0] + gx * .022, d[1] + .42, d[2]], i * 6); }); rain.geometry.attributes.position.needsUpdate = true; rainM.opacity = .11 * mood.rain; }
    const still = k.paused ? .35 : 1; snd.bed("sea", (.1 + mood.swell * .05) * still, 420, .4); snd.bed("rain", mood.rain * .1 * still, 3800, .3); snd.bed("wind", (.02 + mood.gust * .16) * still, 520 + Math.sin(t * .7) * 220, 2.4);

    // 불빛
    uni.ports.value.forEach((p, i) => { p.z = Math.max(0, p.z - dt * 1.1); if (!s.lesson) { const call = s.night === 1 && s.ships.some((b) => b.lit && b.color === i && b.type !== "ghost"); p.w += ((call ? 1 : 0) - p.w) * Math.min(1, dt * 5); } }); // 첫 밤에는 비춘 배가 갈 항구가 빛난다
    if (s.lesson && begun) uni.ports.value[1].w = 0; const want = view === "dark" ? 0 : 1 - ease2 * .7; lampOn += (want - lampOn) * Math.min(1, dt * (view === "dark" ? 2.4 : 5)); if (view === "dark" && lampOn > .05) lampOn *= .85 + Math.random() * .2; const on = Math.max(0, Math.min(1, lampOn)), R = reach(s); uni.t.value = t % 2000; uni.light.value.set(s.light.x, s.light.y); uni.on.value = on; uni.spot.value += (R - uni.spot.value) * Math.min(1, dt * 3);
    A0.set(0, LAMP, 0); B0.set(s.light.x, 0, s.light.y); const len = A0.distanceTo(B0); beam.visible = on > .03; beam.material.uniforms.k.value = on * (1 + mood.fog * .9 + mood.rain * .2); spot.target.position.copy(B0); spot.angle = Math.min(1, Math.atan(uni.spot.value / len) * 1.08); spot.intensity = 165 * on; land.lamp(on); land.run(t); if (on > .02) { glow.mark(0, LAMP, 0, 2.6, 1 * on, .62 * on, .26 * on); glow.mark(0, LAMP, 0, .9, 1.5 * on, 1.1 * on, .6 * on); } for (const [x, y, z, c] of land.lamps) { const q = c ? [.12, .42, 1] : [1, .14, .2]; glow.mark(x, y, z, 1.25, ...q.map((v) => v * .8)); } flash.run(dt);

    if (shown !== s.score && view !== "title") { const d = s.score - shown; shown = d < 2 ? s.score : shown + Math.ceil(d * Math.min(1, dt * 9)); scoreEl.firstChild.textContent = shown.toLocaleString(); } if (!s.lesson) { const bar = nightEl.querySelector(".bar i"); if (bar) bar.style.width = Math.min(100, s.clock / LONG[s.night] * 100) + "%"; }
    glow.run(dt, t); glow.m.uniforms.px.value = S.r.domElement.height * 1.85;
    { const far = view === "play", q = begun && camK < 2 ? 1 - Math.exp(-real * camK) : 1, to = (o, key, v) => { o[key] += (v - o[key]) * q; }, u = sky.u; to(uni.curve, "value", far ? (s.tall ? .05 : .026) : .012); uni.edge.value = s.tall ? s.HY + 6 : s.HY + 4.5; to(u.span.value, "x", far ? .95 : 2.7); to(u.span.value, "y", far ? .2 : .9); to(u.disc, "value", far && !s.tall ? 1 : 0); u.sunAt.value = ratio < .8 ? .13 : -.14; const strip = Math.asin(camera.getWorldDirection(v3).y) + camera.fov * Math.PI / 360 - u.level.value; u.moonAt.value.set(s.tall ? .045 : .2, Math.max(.026, Math.min(.07, strip * .48))); const az = far ? u.moonAt.value.x : .61, el = far ? .52 : .3; moonAt.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); }
    VIEW[view](); scene.fog.density = .012 * Math.min(1, 46 / camP.length()); const q = 1 - Math.exp(-(k.paused ? dt : real) * camK); camP.lerp(goal.p, q); camL.lerp(goal.l, q); camera.position.copy(camP); if (!calm) { const m = view === "play" ? .12 : .34; camera.position.x += Math.sin(t * .2) * m; camera.position.y += Math.sin(t * .5) * m * .22; }
    shake = Math.max(0, shake - dt * 1.7); hurt = Math.max(0, hurt - dt * 1.5); const jig = shake * shake * 1.5; camera.position.x += Math.sin(t * 67) * jig; camera.position.z += Math.cos(t * 53) * jig; camera.lookAt(camL); camera.updateMatrixWorld(); sky.run();
    S.grade.t.value = t % 10; S.grade.hurt.value = hurt; S.grade.punch.value = white * .5; S.comp.render();
  });
  return { stop: k.stop, enter, newRun, practice, k, S, V, ships, ground, get time() { return uni.t.value; }, jobs, lay, snap, happen, hud, get view() { return view; }, set view(v) { view = v; }, get state() { return s; }, set state(v) { s = v; }, aim, mood, set day(v) { day = v; }, get info() { return { ...S.r.info.memory, programs: S.r.info.programs.length }; } };
}
