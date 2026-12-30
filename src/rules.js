// 등대지기: 규칙만 담은 파일. 화면을 모른다.
// 배는 곧장 가고, 불빛 안에 있을 때만 불빛 가운데로 뱃머리를 돌린다. 이레 밤을 버티면 이긴다.
export function random(seed) { // 같은 씨앗이면 같은 판
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const LIVES = 3, NIGHTS = 7, SPOT = 1.8, STRIKE = 1.35, FUSE = 3.2;
export const LONG = [0, 36, 42, 46, 50, 54, 58, 62]; // 밤마다 배가 들어오는 시간(초)
/** 섬광. 잠깐 모든 배가 거의 멈춘다. 그 사이에 불빛을 옮겨 한 척씩 뱃머리를 돌린다. last 이어지는 시간, slow 배의 빠르기, wait 다시 차는 시간(초) */
export const FLARE = { last: 3.5, slow: .15, wait: 28 };
/** 잔광. 불빛이 떠나도 배는 마지막으로 이끌던 쪽으로 이어 돈다. last 가장 길게 남는 시간, fill 가득 차는 데 걸리는 시간(초), still 이보다 빨리 지나가는 불빛은 새겨지지 않는다 */
export const EMBER = { last: 2, fill: .3, still: 7 };
/** 배가 들어오는 간격(초). 첫 밤의 first에서 밤마다 less씩 줄고 floor보다는 짧아지지 않는다 */
export const FLOW = { first: 8, less: .55, floor: 2.2 };
/** 배의 종류. v 빠르기, turn 도는 빠르기, r 크기, pay 점수 */
export const SHIPS = {
  sail: { v: 1, turn: 2.3, r: .31, pay: 10 },
  cargo: { v: .72, turn: 1.35, r: .42, pay: 25 },
  fast: { v: 1.5, turn: 3.2, r: .28, pay: 15 },
  ghost: { v: .9, turn: 2.3, r: .31, pay: 20 }, // 항구에 들이면 안 된다. 바위로 보내거나 바다로 내보낸다
};
export const GIFTS = ["wide", "strong", "swift", "buoy", "bell"];
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const pick = (s, list) => list[Math.floor(s.rnd() * list.length)];
const count = (s, gift) => s.gifts.filter((g) => g === gift).length;

export const reach = (s) => SPOT * (1 + .16 * count(s, "wide")) * (s.weather === "fog" ? .86 : 1); // 불빛의 반지름
export const chainTime = (s) => count(s, "bell") ? 5 : 3;
const shown = (s, b) => b.lit || s.burst > 0; // 섬광은 모든 배를 비춘다. 비춘 배끼리는 부딪히지 않고 살짝 비켜난다
/** 배가 실제로 움직이는 속도. 순풍과 바람까지 더한다. 화면의 예고도 이 값을 쓴다 */
export const pace = (s, b, burst = s.burst) => { const v = b.v * (b.lit && count(s, "swift") ? 1.35 : 1), k = burst > 0 ? FLARE.slow : 1; return [(Math.cos(b.a) * v + s.wind[0]) * k, (Math.sin(b.a) * v + s.wind[1]) * k]; };
/** 배 한 척을 dt초만큼 돌리고 보낸다. 실제 움직임과 화면의 항로 예고가 이 함수를 함께 쓴다 */
function sail(s, b, dt, R, burst, still = true) {
  const far = dist(b.x, b.y, s.light.x, s.light.y), to = Math.atan2(s.light.y - b.y, s.light.x - b.x), strong = 1 + .3 * count(s, "strong"); b.lit = far < R;
  const turn = (goal, k) => { const d = Math.atan2(Math.sin(goal - b.a), Math.cos(goal - b.a)); b.a += Math.sign(d) * Math.min(Math.abs(d), SHIPS[b.type].turn * k * dt); };
  if (b.lit && still) { b.ember = Math.min(EMBER.last, (b.ember ?? 0) + dt * EMBER.last / EMBER.fill); if (far > .3) b.to = to; else b.to ??= b.a; }
  if (b.lit) { if (far > .12) turn(to, strong); }
  else if (b.ember > 0) { turn(b.to, strong); b.ember = Math.max(0, b.ember - dt); }
  const [vx, vy] = pace(s, b, burst); b.x += vx * dt; b.y += vy * dt;
}
const docked = (s, b) => s.ports.find((p) => dist(p.x, p.y, b.x, b.y) < 1.35), aground = (s, b) => s.rocks.find((q) => dist(q.x, q.y, b.x, b.y) < q.r + SHIPS[b.type].r - .03);
/** 불빛을 그대로 두면 배가 지나갈 길. 바위나 항구에 닿으면 거기서 끝난다 */
export function course(s, b, sec = 4, dt = 1 / 20) {
  const c = { ...b }, R = reach(s), at = []; let end = "";
  for (let t = 0; t < sec - 1e-9 && !end; t += dt) { sail(s, c, dt, R, s.burst - t); at.push([c.x, c.y]); const p = docked(s, c); end = p ? c.type !== "ghost" && p.color === c.color ? "home" : c.type === "ghost" ? "ghost" : "wrong" : aground(s, c) ? "rock" : ""; }
  return { at, end, dt };
}
/** 섬광을 터뜨린다. 덜 찼으면 아무 일도 없다 */
export function flare(s) { if (s.over || s.phase !== "night" || s.cool > 0) return false; s.burst = FLARE.last; s.cool = FLARE.wait; return true; }
/** 화면이 돌아가면 바다도 함께 뒤집는다. x와 y를 맞바꾸는 거울상이라 배들의 형편은 그대로다 */
export function flip(s) {
  s.tall = !s.tall; [s.HX, s.HY] = [s.HY, s.HX]; s.wind = [s.wind[1], s.wind[0]]; for (const p of [...s.ports, ...s.rocks, ...s.ships, ...s.bolts, s.light]) [p.x, p.y] = [p.y, p.x]; for (const b of s.ships) { b.a = Math.PI / 2 - b.a; if (b.to !== undefined) b.to = Math.PI / 2 - b.to; } if (s.was) s.was = { x: s.was.y, y: s.was.x };
}

export function create(seed, tall = false) {
  const rnd = random(seed), HX = tall ? 7.6 : 12.6, HY = tall ? 12 : 7.6;
  const ports = tall ? [{ x: 0, y: -HY + .6, color: 0 }, { x: 0, y: HY - .6, color: 1 }] : [{ x: -HX + .6, y: 0, color: 0 }, { x: HX - .6, y: 0, color: 1 }];
  const rocks = [{ x: 0, y: 0, r: 1.25, isle: true }];
  for (let tries = 0; rocks.length < (tall ? 8 : 7) && tries < 900; tries++) {
    const p = { x: (rnd() * 2 - 1) * (HX - 1.8), y: (rnd() * 2 - 1) * (HY - 1.6), r: .45 + rnd() * .4 };
    if (rocks.every((o) => dist(p.x, p.y, o.x, o.y) > 2.9 + o.r) && ports.every((o) => dist(p.x, p.y, o.x, o.y) > 3.4)) rocks.push(p);
  }
  const s = { rnd, HX, HY, tall, ports, rocks, ships: [], bolts: [], gifts: [], t: 0, night: 0, clock: 0, next: 1, id: 1, lives: LIVES, score: 0, saved: 0, chain: 0, chainT: -9, best: 0, phase: "night", weather: "calm", wind: [0, 0], burst: 0, cool: 0, buoy: false, over: false, won: false, light: { x: tall ? 3 : 0, y: tall ? 0 : 3.6 } };
  s.plan = forecast(s); night(s, 1); return s;
}
/** 이레 밤의 날씨. 첫 밤은 잔잔하고, 세 날씨를 하나씩 만난 뒤에 섞인다 */
function forecast(s) {
  const kinds = ["wind", "fog", "bolt"], a = kinds.splice(Math.floor(s.rnd() * 2), 1)[0], b = kinds.splice(Math.floor(s.rnd() * 2), 1)[0], c = kinds[0];
  const five = pick(s, ["wind", "fog"]);
  return ["", "calm", a, b, c, five, five === "fog" ? "bolt" : "fog", "storm"];
}
function night(s, n) {
  s.night = n; s.clock = 0; s.phase = "night"; s.weather = s.plan[n]; s.next = 1; s.zap = 6; s.burst = s.cool = 0; s.bolts = []; s.offer = null; s.buoy = count(s, "buoy") > 0;
  const a = s.rnd() * 6.283, w = s.weather === "wind" ? .2 : s.weather === "storm" ? .14 : 0; s.wind = [Math.cos(a) * w, Math.sin(a) * w];
}
function dawn(s) {
  s.phase = "dawn"; s.score += 20 * s.night; s.healed = s.lives < LIVES; if (s.healed) s.lives++; // 새벽마다 기회 하나가 돌아온다
  // 쌓이는 손질이 둘이고 셋까지 쌓이므로, 여섯 번 골라도 늘 두 가지가 남는다
  const list = GIFTS.filter((g) => count(s, g) < (g === "wide" || g === "strong" ? 3 : 1)), take = () => list.splice(Math.floor(s.rnd() * list.length), 1)[0];
  s.offer = [take(), take()]; if (s.lives < LIVES) s.offer[s.rnd() < .5 ? 0 : 1] = "repair"; // 기회를 잃었으면 고칠 수도 있다
}
/** 새벽에 등대를 손본 뒤 다음 밤으로 간다 */
export function choose(s, i) {
  const g = s.offer[i]; if (g === "repair") s.lives = Math.min(LIVES, s.lives + 1); else s.gifts.push(g);
  night(s, s.night + 1);
}

const wave = (s) => s.night + s.clock / LONG[s.night]; // 1에서 8까지 자라는 난이도
function kind(s) {
  const r = s.rnd(), n = s.night;
  if (n >= 4 && r < .12 + n * .01 && !s.ships.some((b) => b.type === "ghost")) return "ghost";
  if (n >= 2 && r < .4) return "cargo";
  if (n >= 3 && r > (n === 3 ? .88 : .76)) return "fast";
  return "sail";
}
function spawn(s) {
  const { rnd, HX, HY, tall } = s, side = rnd() < .5 ? -1 : 1, type = kind(s);
  for (let tries = 0; tries < 30; tries++) {
    const along = (rnd() * 2 - 1) * .72, x = tall ? side * (HX + .8) : along * HX, y = tall ? along * HY : side * (HY + .8);
    if (s.ships.some((o) => dist(o.x, o.y, x, y) < 2.6)) continue;
    const tx = (rnd() * 2 - 1) * HX * .35, ty = (rnd() * 2 - 1) * HY * .35, wide = Math.max(.35, 2.2 - wave(s) * .4); // 처음에는 곧장 바위로 들어가는 길을 피해 준다
    if (tries < 20 && s.rocks.some((r) => { const q = Math.max(0, Math.min(1, ((r.x - x) * (tx - x) + (r.y - y) * (ty - y)) / (dist(x, y, tx, ty) ** 2))); return !r.isle && dist(x + (tx - x) * q, y + (ty - y) * q, r.x, r.y) < r.r + Math.min(.8, wide); })) continue;
    const color = s.saved + s.ships.length < 2 ? 0 : rnd() < .5 ? 0 : 1; // 처음 두 척은 같은 색
    s.ships.push({ id: s.id++, type, x, y, a: Math.atan2(ty - y, tx - x), v: (.78 + wave(s) * .03 + rnd() * .14) * SHIPS[type].v * (tall ? 1 : .94), color, lit: false, age: 0 });
    return;
  }
}

/** dt초를 진행한다. 일어난 일을 돌려준다 */
export function tick(s, dt) {
  const log = [];
  if (s.over || s.phase !== "night" || dt <= 0) return log; // 멈춘 동안에는 밀어내기도 부딪히기도 없다
  if (s.lesson) for (const b of s.ships) b.v = b.lit ? .5 : .16; // 연습 배는 안내를 읽는 동안 기다린다
  s.t += dt; s.clock += dt; const more = s.lesson || s.clock < LONG[s.night];
  if (more && !s.lesson && (s.next -= dt) <= 0) { spawn(s); s.next = Math.max(FLOW.floor, FLOW.first - wave(s) * FLOW.less) * (.8 + s.rnd() * .4); }
  const R = reach(s), was = s.was ?? s.light, still = dist(was.x, was.y, s.light.x, s.light.y) <= EMBER.still * dt; s.was = { x: s.light.x, y: s.light.y }; for (const b of s.ships) { b.age += dt; sail(s, b, dt, R, s.burst, still); } s.burst = Math.max(0, s.burst - dt); s.cool = Math.max(0, s.cool - dt);
  thunder(s, dt, log, more);
  const gone = new Set(), lose = (n = 1) => { if (!s.lesson) s.lives -= n; s.chain = 0; };
  const sink = (b, why) => { gone.add(b); log.push({ t: "wreck", x: b.x, y: b.y, id: b.id, why, type: b.type }); };
  const banish = (b) => { s.score += SHIPS.ghost.pay; log.push({ t: "banish", x: b.x, y: b.y, id: b.id }); };

  // 1. 항구. 들어간 배는 이미 안전하다
  for (const b of s.ships) {
    const port = docked(s, b);
    if (!port) { b.turned = false; continue; }
    if (b.type === "ghost") { sink(b, "ghost"); lose(); }
    else if (port.color === b.color) {
      s.chain = s.t - s.chainT < chainTime(s) ? s.chain + 1 : 1; s.chainT = s.t; s.saved++; s.best = Math.max(s.best, s.chain); const pay = SHIPS[b.type].pay * s.chain; s.score += pay; gone.add(b);
      log.push({ t: "home", x: b.x, y: b.y, id: b.id, n: s.chain, pay, color: b.color });
    } else if (!b.turned) { b.a += Math.PI; b.ember = 0; b.turned = true; log.push({ t: "wrong", x: b.x, y: b.y }); } // 다른 항구에서는 돌려보낸다
  }
  // 2. 벼락
  for (const z of s.bolts) if (z.t <= 0) { const hit = s.ships.filter((b) => !gone.has(b) && dist(b.x, b.y, z.x, z.y) < STRIKE); hit.forEach((b) => { sink(b, "bolt"); if (b.type === "ghost") banish(b); }); if (hit.some((b) => b.type !== "ghost")) lose(); }
  s.bolts = s.bolts.filter((z) => z.t > 0);
  // 3. 바위를 먼저 모두 본 다음에 배끼리 본다. 그래야 배의 순서가 결과를 바꾸지 않는다
  for (const b of s.ships) {
    if (gone.has(b)) continue;
    const r = aground(s, b); if (!r) continue;
    if (b.type === "ghost") { sink(b, "rock"); banish(b); }
    else if (s.buoy) { s.buoy = false; b.ember = 0; b.a = Math.atan2(b.y - r.y, b.x - r.x); const d = r.r + SHIPS[b.type].r + .05; b.x = r.x + Math.cos(b.a) * d; b.y = r.y + Math.sin(b.a) * d; log.push({ t: "buoy", x: b.x, y: b.y, id: b.id }); }
    else { sink(b, "rock"); lose(); }
  }
  // 4. 부딪힌 배들을 한 무리로 묶고, 무리마다 기회를 하나씩 잃는다
  const alive = s.ships.filter((b) => !gone.has(b)), touch = (a, b) => !(shown(s, a) && shown(s, b)) && dist(a.x, a.y, b.x, b.y) < SHIPS[a.type].r + SHIPS[b.type].r;
  for (const b of alive) {
    if (gone.has(b)) continue;
    const pack = [b]; for (let i = 0; i < pack.length; i++) for (const o of alive) if (!pack.includes(o) && touch(pack[i], o)) pack.push(o);
    if (pack.length > 1) { pack.forEach((o) => sink(o, "crash")); lose(); }
  }
  // 5. 먼바다로 나간 배
  for (const b of alive) if (!gone.has(b) && b.age > 3 && (Math.abs(b.x) > s.HX + 1.2 || Math.abs(b.y) > s.HY + 1.2)) { gone.add(b); log.push({ t: "lost", id: b.id, type: b.type }); if (b.type !== "ghost") s.chain = 0; }
  if (gone.size) s.ships = s.ships.filter((b) => !gone.has(b));
  // 6. 함께 이끄는 배끼리는 살짝 밀어내서 겹치지 않게 한다. 사라진 배는 끼지 않는다
  for (const b of s.ships) for (const o of s.ships) if (b.id < o.id && shown(s, b) && shown(s, o)) {
    let dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy); const room = (SHIPS[b.type].r + SHIPS[o.type].r) * 1.35; if (d >= room) continue;
    if (d < .001) { dx = 1; dy = 0; d = 1; } const p = (room - Math.min(d, room)) / 2 / d; b.x += dx * p; b.y += dy * p; o.x -= dx * p; o.y -= dy * p;
  }
  if (s.lives <= 0) { s.lives = 0; s.over = true; log.push({ t: "over" }); }
  else if (!more && !s.lesson && (!s.ships.length || s.clock > LONG[s.night] + 30)) { // 불빛 안에서 맴도는 배가 있어도 새벽은 온다
    s.ships = [];
    if (s.night === NIGHTS) { s.over = s.won = true; s.phase = "won"; s.score += 300 + s.lives * 100; log.push({ t: "won" }); } else { dawn(s); log.push({ t: "dawn" }); }
  }
  return log;
}

function thunder(s, dt, log, more) { // 떨어질 자리를 먼저 알려 주고 잠시 뒤에 친다
  for (const z of s.bolts) if ((z.t -= dt) <= 0) log.push({ t: "bolt", x: z.x, y: z.y });
  if (s.weather !== "bolt" && s.weather !== "storm" || !more) return;
  if ((s.zap -= dt) > 0) return; s.zap = (s.weather === "storm" ? 10 : 9) * (.8 + s.rnd() * .4);
  const list = s.ships.filter((b) => Math.abs(b.x) < s.HX - 1 && Math.abs(b.y) < s.HY - 1); // 배가 갈 길목 언저리를 노린다. 가만히 두어도 빗나갈 때가 있다
  const b = list.length ? pick(s, list) : { x: 0, y: 0, a: s.rnd() * 6.283, v: 1.6 }, off = () => (s.rnd() * 2 - 1) * 1.2, z = { x: b.x + Math.cos(b.a) * b.v * FUSE + off(), y: b.y + Math.sin(b.a) * b.v * FUSE + off(), t: FUSE };
  if (Math.hypot(z.x, z.y) < 2.4 || s.ports.some((p) => dist(p.x, p.y, z.x, z.y) < 2.6)) return; // 등대와 항구에는 떨어지지 않는다
  s.bolts.push(z); log.push({ t: "mark", x: z.x, y: z.y });
}

/** 첫 판에만 나오는 연습. 배 한 척을 항구까지 데려가면 끝난다. 기회는 줄지 않는다 */
export function lesson(seed, tall) {
  const s = create(seed, tall); s.lesson = true; again(s); return s;
}
export function again(s) {
  const at = s.tall ? { x: -3.4, y: -5.2, a: .5 } : { x: -6.4, y: 3.6, a: .1 };
  s.rocks = s.rocks.filter((r) => r.isle || dist(r.x, r.y, s.ports[0].x, s.ports[0].y) > 9); s.ships = [{ id: s.id++, type: "sail", ...at, v: .16, color: 0, lit: false, age: 0 }]; s.next = 9e9;
}
