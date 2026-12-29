import { kit, space, calm, touch } from "./kit.js";
import { SPOT, create, tick } from "./rules.js";

const COLORS = [0xff4f78, 0x63d2ff], NAME = ["빨간", "파란"];
const SEA = `
uniform float t; uniform vec2 light; uniform vec3 rocks[9]; uniform float wake; varying vec2 p;
float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float sea(vec2 q){ return n(q*.55 + vec2(t*.18, t*.1))*.6 + n(q*1.3 - vec2(t*.22, -t*.16))*.28 + n(q*3.1 + vec2(t*.3, t*.24))*.12; }
void main(){
  float e = .06, c = sea(p); vec2 g = vec2(sea(p + vec2(e, 0.)) - c, sea(p + vec2(0., e)) - c) / e;
  vec3 N = normalize(vec3(-g.x * .9, 1., -g.y * .9));
  vec3 col = mix(vec3(.018, .045, .085), vec3(.05, .115, .185), c);
  float moon = pow(max(0., dot(N, normalize(vec3(-.35, .8, -.55)))), 60.); col += vec3(.35, .45, .6) * moon * .55;
  float d = distance(p, light), spot = smoothstep(${SPOT.toFixed(2)}, ${(SPOT * .35).toFixed(2)}, d), edge = smoothstep(.16, 0., abs(d - ${SPOT.toFixed(2)}));
  float glint = pow(max(0., dot(N, normalize(vec3(light.x - p.x, 2.4, light.y - p.y) + vec3(0., 1.6, 1.2)))), 18.);
  col += vec3(1., .82, .52) * (spot * (.34 + c * .42 + glint * .5) + edge * .10) + vec3(1., .8, .5) * .05 * exp(-d * .35);
  for (int i = 0; i < 9; i++) { vec3 r = rocks[i]; if (r.z <= 0.) continue; float k = distance(p, r.xy) - r.z; float f = smoothstep(.34, 0., abs(k - .12 - .14 * sin(t * 1.3 + r.x * 3.))) * (.35 + .65 * n(p * 5. + t * .5)); col += vec3(.55, .66, .74) * f * .55; }
  float far = smoothstep(16., 46., length(p)); col = mix(col, vec3(.035, .07, .12), far);
  gl_FragColor = vec4(pow(col, vec3(1. / 1.35)), 1.);
}`;

export async function start(root) {
  const k = kit(root, "lighthouse-keeper", "등대지기");
  let s;
  const { THREE, renderer, scene, camera, size, watch } = await space(k, (c, ratio) => {
    if (!s) return; c.fov = 34;
    const f = 2 * Math.tan(17 * Math.PI / 180), d = Math.max((s.HX * 2 + (s.tall ? 1.5 : 4.2)) / (f * ratio), (s.HY * 2 + (s.tall ? 8.5 : 2.5)) * .92 / f), z = s.tall ? 1.6 : 0; // 폰에서는 아래쪽 안내문 자리를 비워 둔다
    c.position.set(0, d * .9, d * .44 + z); c.lookAt(0, 0, .3 + z);
  });
  scene.background = new THREE.Color(0x0b1624);
  scene.add(new THREE.HemisphereLight(0x9fc0e8, 0x0a1420, 1.5));
  const moon = new THREE.DirectionalLight(0xbcd4ff, 1.3); moon.position.set(-6, 10, -6); scene.add(moon);
  const lamp = new THREE.PointLight(0xffd79a, 60, 8, 1.6); scene.add(lamp);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .7, ...o });

  const uni = { t: { value: 0 }, light: { value: new THREE.Vector2() }, rocks: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) }, wake: { value: 0 } };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: "varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: SEA }));
  sea.rotation.x = -Math.PI / 2; scene.add(sea);

  // 등대
  const tower = new THREE.Group(), part = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; tower.add(o); return o; };
  part(new THREE.CylinderGeometry(1.0, 1.35, .5, 9), std(0x4a4a50, { flatShading: true }), .15);
  for (let i = 0; i < 4; i++) part(new THREE.CylinderGeometry(.34 - i * .035, .375 - i * .035, .5, 24), std(i % 2 ? 0xc8174c : 0xf4efe9), .62 + i * .5);
  part(new THREE.CylinderGeometry(.34, .34, .07, 24), std(0x2a2a30), 2.4);
  part(new THREE.CylinderGeometry(.17, .17, .34, 16), new THREE.MeshBasicMaterial({ color: 0xffeec4 }), 2.6);
  part(new THREE.ConeGeometry(.3, .3, 20), std(0xc8174c), 2.92); scene.add(tower);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.1, SPOT * .92, 1, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: "varying float v; void main(){ v = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying float v; void main(){ gl_FragColor = vec4(vec3(1., .84, .56) * (.03 + .24 * v * v * v), 1.); }" }));
  scene.add(beam);

  // 배: 뱃머리는 +x
  const hullShape = new THREE.Shape(); hullShape.moveTo(-.5, -.2); hullShape.lineTo(.12, -.22); hullShape.quadraticCurveTo(.42, -.15, .6, 0); hullShape.quadraticCurveTo(.42, .15, .12, .22); hullShape.lineTo(-.5, .2); hullShape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: .2, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1 }).rotateX(-Math.PI / 2);
  const tri = new THREE.Shape(); tri.moveTo(-.34, 0); tri.lineTo(.42, 0); tri.lineTo(-.04, 1); const square = new THREE.Shape(); square.moveTo(-.3, 0); square.lineTo(.34, 0); square.lineTo(.24, .8); square.lineTo(-.22, .8);
  const sails = [tri, square].map((q) => new THREE.ExtrudeGeometry(q, { depth: .03, bevelEnabled: false })), mast = new THREE.CylinderGeometry(.02, .025, 1.15, 8), ball = new THREE.SphereGeometry(.075, 12, 8), dot = new THREE.CircleGeometry(.11, 10).rotateX(-Math.PI / 2);
  const course = new THREE.PlaneGeometry(1, .05).rotateX(-Math.PI / 2).translate(.5, 0, 0);
  const hullMat = std(0xe9dfd2), woodMat = std(0x6b4a3a);
  function boat(c) {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    body.add(new THREE.Mesh(hullGeo, hullMat)); const m = new THREE.Mesh(mast, woodMat); m.position.set(0, .75, 0); body.add(m);
    const sail = new THREE.Mesh(sails[c], new THREE.MeshStandardMaterial({ color: COLORS[c], emissive: COLORS[c], emissiveIntensity: .38, side: THREE.DoubleSide, roughness: .8 })); sail.position.set(0, .38, -.015); sail.rotation.y = -.35; body.add(sail);
    const l = new THREE.Mesh(course, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .22, depthWrite: false })); l.position.set(.8, .03, 0); l.scale.x = 2; g.add(l);
    g.userData = { body, sail, line: l, foam: 0 }; scene.add(g); return g;
  }
  let boats = new Map(), land = [], fx = [], told = new Set(), aim = new THREE.Vector2(), glowT = 0, shake = 0, tipAt = 0, keys = new Set();
  const say = (key, text) => { if (!told.has(key)) { told.add(key); k.tip(text); tipAt = performance.now(); } };

  function begin() {
    for (const b of boats.values()) scene.remove(b); boats.clear(); land.forEach((o) => scene.remove(o)); land = []; fx.forEach((f) => scene.remove(f.o)); fx = [];
    s = create(Date.now() & 0x7fffffff, k.board.clientWidth < k.board.clientHeight); size();
    aim.set(s.light.x, s.light.y); k.score(0); k.tip(""); tipAt = 0; life();
    uni.rocks.value.forEach((v, i) => { const r = s.rocks[i]; r ? v.set(r.x, r.y, r.r) : v.set(0, 0, 0); });
    for (const r of s.rocks) if (!r.isle) for (let i = 0; i < 3; i++) {
      const o = new THREE.Mesh(new THREE.IcosahedronGeometry(r.r * (i ? .5 : .92), 0), std(0x3c4450, { flatShading: true })), a = i * 2.3 + r.x; o.position.set(r.x + (i ? Math.cos(a) * r.r * .6 : 0), i ? .02 : .1, r.y + (i ? Math.sin(a) * r.r * .6 : 0)); o.rotation.set(a, a * 2, a * 3); o.scale.y = .9; scene.add(o); land.push(o);
    }
    for (const p of s.ports) {
      const g = new THREE.Group(), c = COLORS[p.color], glow = new THREE.MeshBasicMaterial({ color: c });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, .035, 8, 60).rotateX(Math.PI / 2), glow); ring.position.y = .05; g.add(ring);
      const dir = s.tall ? [0, Math.sign(p.y)] : [Math.sign(p.x), 0];
      for (const e of [-1, 1]) { // 양쪽 방파제와 등불
        const w = new THREE.Mesh(new THREE.BoxGeometry(s.tall ? .4 : 1.9, .35, s.tall ? 1.9 : .4), std(0x59616d)); w.position.set(dir[0] * .5 + (s.tall ? e * 1.5 : 0), .1, dir[1] * .5 + (s.tall ? 0 : e * 1.5)); g.add(w);
        const l = new THREE.Mesh(new THREE.SphereGeometry(.16, 16, 12), glow); l.position.set(w.position.x - dir[0] * .75, .62, w.position.z - dir[1] * .75); g.add(l);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .4, 8), std(0x2a2f38)); post.position.set(l.position.x, .38, l.position.z); g.add(post);
      }
      const pl = new THREE.PointLight(c, 14, 5, 1.5); pl.position.set(0, 1, 0); g.add(pl); g.position.set(p.x, 0, p.y); g.userData = { ring, port: p, pulse: 0 }; scene.add(g); land.push(g);
    }
    if (!told.size) say("start", touch ? "바다를 누르고 끌면 불빛이 움직입니다. 배는 불빛 안에서만 방향을 바꿉니다." : "마우스로 불빛을 움직입니다. 배는 불빛 안에서만 방향을 바꿉니다.");
  }
  const lifeEl = document.createElement("p"); lifeEl.className = "life"; lifeEl.setAttribute("role", "img"); root.querySelector(".hud").append(lifeEl);
  const life = () => { lifeEl.textContent = "●".repeat(Math.max(0, s.lives)) + "○".repeat(3 - Math.max(0, s.lives)); lifeEl.setAttribute("aria-label", `남은 기회 ${s.lives}`); };

  function pop(x, y, text, bad) {
    const v = new THREE.Vector3(x, .8, y).project(camera), e = document.createElement("b"); e.className = "pop"; e.textContent = text; if (bad) e.style.color = "#ff8fa8"; else e.style.color = "#ffe9bf";
    e.style.left = (v.x + 1) * 50 + "%"; e.style.top = (1 - v.y) * 50 + "%"; k.board.append(e); setTimeout(() => e.remove(), 900);
  }
  function foam(x, y, grow = 1.6, life = 1.6, op = .32) {
    const o = new THREE.Mesh(dot, new THREE.MeshBasicMaterial({ color: 0xcfe3f2, transparent: true, opacity: op, depthWrite: false })); o.position.set(x, .02, y); scene.add(o);
    fx.push({ o, life, max: life, run: (t) => { o.scale.setScalar(1 + t * grow); o.material.opacity = op * (1 - t); } });
  }
  function splash(x, y) {
    for (let i = 0; i < 5; i++) foam(x + (Math.random() - .5) * .6, y + (Math.random() - .5) * .6, 9, 1.1, .5);
    if (calm) return;
    for (let i = 0; i < 16; i++) { const o = new THREE.Mesh(ball, std(i % 3 ? 0xdfeaf2 : 0x6b4a3a)), v = new THREE.Vector3((Math.random() - .5) * 4, 2 + Math.random() * 3, (Math.random() - .5) * 4); o.position.set(x, .2, y); scene.add(o); fx.push({ o, life: .9, max: .9, run: (t, dt) => { v.y -= 9 * dt; o.position.addScaledVector(v, dt); o.scale.setScalar(1.2 - t); } }); }
  }

  // 조작: 폰에서는 손가락에 가리지 않게 불빛을 조금 위에 둔다
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), el = renderer.domElement;
  const point = (e) => {
    const b = el.getBoundingClientRect(), up = e.pointerType === "touch" ? 46 * Math.max(0, Math.min(1, (b.bottom - e.clientY) / 120)) : 0; // 아래 끝까지 닿도록 점점 줄인다
    ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - up - b.top) / b.height * 2), camera);
    if (ray.ray.intersectPlane(plane, hit)) aim.set(Math.max(-s.HX - 1, Math.min(s.HX + 1, hit.x)), Math.max(-s.HY - 1, Math.min(s.HY + 1, hit.z)));
  };
  k.listen(el, "pointerdown", (e) => { if (e.pointerType === "touch") el.setPointerCapture(e.pointerId); point(e); });
  k.listen(el, "pointermove", (e) => { if (e.pointerType !== "touch" || e.buttons) point(e); });
  const DIR = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
  k.listen(window, "keydown", (e) => { if (DIR[e.key] && !k.paused) { e.preventDefault(); keys.add(e.key); } });
  k.listen(window, "keyup", (e) => keys.delete(e.key)); k.listen(window, "blur", () => keys.clear());

  begin();
  k.loop((dt, t) => {
    watch(dt);
    if (tipAt && performance.now() - tipAt > 9000 && s.t > 9) { tipAt = 0; k.tip(""); }
    for (const q of keys) { aim.x = Math.max(-s.HX, Math.min(s.HX, aim.x + DIR[q][0] * 13 * dt)); aim.y = Math.max(-s.HY, Math.min(s.HY, aim.y + DIR[q][1] * 13 * dt)); }
    const f = Math.min(1, dt * 11); s.light.x += (aim.x - s.light.x) * f; s.light.y += (aim.y - s.light.y) * f;
    const log = k.paused ? [] : tick(s, dt);
    for (const e of log) {
      if (e.t === "home") { k.score(s.score); pop(e.x, e.y, `+${10 * e.n}`); k.beep(523 * 1.189 ** Math.min(8, e.n - 1), .35, "triangle", .08); setTimeout(() => k.beep(784 * 1.189 ** Math.min(8, e.n - 1), .4, "triangle", .06), 90); for (const g of land) if (g.userData.port?.color === e.color) g.userData.pulse = 1; say("home", "여러 척을 한꺼번에 데려가면 점수가 점점 커집니다."); }
      if (e.t === "wreck") { splash(e.x, e.y); pop(e.x, e.y, e.why === "rock" ? "좌초" : "충돌", true); life(); shake = calm ? 0 : .4; k.beep(110, .5, "sawtooth", .07, .35); }
      if (e.t === "wrong") { pop(e.x, e.y, "다른 항구", true); say("wrong", "돛 색과 같은 색 항구로 데려가야 합니다."); }
      if (e.t === "over") setTimeout(() => k.over(s.score >= k.best && s.score ? "최고 기록입니다" : "불이 꺼졌습니다", `${Math.floor(s.t)}초 동안 배 ${s.saved}척을 항구로 데려왔습니다.`, "다시 하기", begin), 900);
    }
    const ids = new Set(s.ships.map((b) => b.id));
    for (const [id, g] of boats) if (!ids.has(id)) { scene.remove(g); boats.delete(id); }
    for (const b of s.ships) {
      let g = boats.get(b.id); if (!g) { g = boat(b.color); boats.set(b.id, g); }
      const u = g.userData; g.position.set(b.x, 0, b.y); g.rotation.y = -b.a;
      u.body.position.y = -.04 + Math.sin(t * 1.7 + b.id) * .035; u.body.rotation.z = Math.sin(t * 1.3 + b.id * 2) * .04; u.body.rotation.x = Math.sin(t * 1.6 + b.id) * .07;
      u.sail.rotation.y = b.a - .25; // 어느 쪽으로 가든 돛 색이 보이게
      u.sail.material.emissiveIntensity = b.lit ? .75 : .38;
      if (b.lit) say("lit", `${NAME[b.color]} 돛은 ${NAME[b.color]} 항구로 데려가세요. 바위와 다른 배는 피해야 합니다.`);
      let warn = false; for (let q = .2; q < 3.2 && !warn; q += .3) { const x = b.x + Math.cos(b.a) * b.v * q, y = b.y + Math.sin(b.a) * b.v * q; warn = s.rocks.some((r) => Math.hypot(r.x - x, r.y - y) < r.r + .3) || s.ships.some((o) => o !== b && !(o.lit && b.lit) && Math.hypot(o.x + Math.cos(o.a) * o.v * q - x, o.y + Math.sin(o.a) * o.v * q - y) < .65); }
      u.line.material.color.setHex(warn ? 0xff4f78 : 0xffffff); u.line.material.opacity = warn ? .55 + .35 * Math.sin(t * 12) : .2; u.line.scale.x = b.v * 2.2; u.line.scale.z = warn ? 2 : 1;
      if ((u.foam -= dt) < 0) { u.foam = .22; foam(b.x - Math.cos(b.a) * .55, b.y - Math.sin(b.a) * .55); }
    }
    for (const g of land) if (g.userData.port) { g.userData.pulse = Math.max(0, g.userData.pulse - dt * 1.4); g.userData.ring.scale.setScalar(1 + g.userData.pulse * .35 + Math.sin(t * 2) * .012); }
    for (const e of [...fx]) { e.life -= dt; if (e.life <= 0) { scene.remove(e.o); e.o.material.dispose(); fx.splice(fx.indexOf(e), 1); } else e.run(1 - e.life / e.max, dt); }
    uni.t.value = t % 1000; uni.light.value.set(s.light.x, s.light.y); lamp.position.set(s.light.x, 2.2, s.light.y);
    const A = new THREE.Vector3(0, 2.6, 0), B = new THREE.Vector3(s.light.x, 0, s.light.y), len = A.distanceTo(B); beam.position.copy(A).lerp(B, .5); beam.scale.set(1, len, 1); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), A.sub(B).normalize());
    beam.material.visible = !s.over; lamp.intensity = s.over ? 0 : 60;
    shake = Math.max(0, shake - dt); scene.position.set(Math.sin(t * 67) * shake * .35, 0, Math.cos(t * 53) * shake * .35);
    renderer.render(scene, camera);
  });
  return { stop: k.stop, get state() { return s; }, aim };
}
