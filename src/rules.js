// 등대지기: 규칙만 담은 파일. 배는 곧장 가고, 불빛 안에 있을 때만 불빛 가운데로 뱃머리를 돌린다.
export function random(seed) { // 같은 씨앗이면 같은 판
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const SPOT = 1.9, LIVES = 3;
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

export function create(seed, tall = false) {
  const rnd = random(seed), HX = tall ? 8 : 14, HY = tall ? 13 : 8.5;
  const ports = tall ? [{ x: 0, y: -HY + .6, color: 0 }, { x: 0, y: HY - .6, color: 1 }] : [{ x: -HX + .6, y: 0, color: 0 }, { x: HX - .6, y: 0, color: 1 }];
  const rocks = [{ x: 0, y: 0, r: 1.25, isle: true }];
  for (let tries = 0; rocks.length < 9 && tries < 900; tries++) {
    const p = { x: (rnd() * 2 - 1) * (HX - 1.8), y: (rnd() * 2 - 1) * (HY - 1.8), r: .45 + rnd() * .4 };
    if (rocks.every((o) => dist(p.x, p.y, o.x, o.y) > 2.9 + o.r) && ports.every((o) => dist(p.x, p.y, o.x, o.y) > 3.4)) rocks.push(p);
  }
  return { rnd, HX, HY, tall, ports, rocks, ships: [], t: 0, next: .3, id: 1, lives: LIVES, score: 0, saved: 0, chain: 0, chainT: -9, over: false, light: { x: tall ? 3 : 0, y: tall ? 0 : 4 } };
}

function spawn(s) {
  const { rnd, HX, HY, tall } = s, side = rnd() < .5 ? -1 : 1;
  for (let tries = 0; tries < 30; tries++) {
    const along = (rnd() * 2 - 1) * .72, x = tall ? side * (HX + .8) : along * HX, y = tall ? along * HY : side * (HY + .8);
    if (s.ships.some((o) => dist(o.x, o.y, x, y) < 2.6)) continue;
    const tx = (rnd() * 2 - 1) * HX * .35, ty = (rnd() * 2 - 1) * HY * .35;
    const wide = Math.max(0, 2.2 - s.t / 60); // 처음 2분쯤은 곧장 바위로 들어가는 길을 피해 준다
    if (tries < 20 && s.rocks.some((r) => { const q = Math.max(0, Math.min(1, ((r.x - x) * (tx - x) + (r.y - y) * (ty - y)) / (dist(x, y, tx, ty) ** 2))); return !r.isle && dist(x + (tx - x) * q, y + (ty - y) * q, r.x, r.y) < r.r + Math.min(.8, wide); })) continue;
    const color = s.saved + s.ships.length < 2 ? 0 : rnd() < .5 ? 0 : 1; // 처음 두 척은 같은 색
    s.ships.push({ id: s.id++, x, y, a: Math.atan2(ty - y, tx - x), v: .8 + Math.min(.6, s.t / 300) + rnd() * .18, color, lit: false, age: 0 });
    return;
  }
}

/** dt초를 진행한다. 일어난 일을 돌려준다 */
export function tick(s, dt) {
  const log = [];
  if (s.over) return log;
  s.t += dt; s.next -= dt;
  if (s.next <= 0) { spawn(s); s.next = Math.max(2.1, 7.4 - s.t / 42) * (.8 + s.rnd() * .4); }
  for (const b of s.ships) {
    b.age += dt;
    b.lit = dist(b.x, b.y, s.light.x, s.light.y) < SPOT;
    if (b.lit && dist(b.x, b.y, s.light.x, s.light.y) > .12) {
      let d = Math.atan2(s.light.y - b.y, s.light.x - b.x) - b.a; d = Math.atan2(Math.sin(d), Math.cos(d));
      b.a += Math.sign(d) * Math.min(Math.abs(d), 2.3 * dt);
    }
    b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt;
  }
  const gone = new Set();
  const wreck = (b, why) => { if (gone.has(b)) return; gone.add(b); s.lives--; log.push({ t: "wreck", x: b.x, y: b.y, id: b.id, why }); };
  for (const b of s.ships) {
    const port = s.ports.find((p) => dist(p.x, p.y, b.x, b.y) < 1.35);
    if (port) {
      if (port.color === b.color) {
        s.chain = s.t - s.chainT < 3 ? s.chain + 1 : 1; s.chainT = s.t; s.saved++; s.score += 10 * s.chain; gone.add(b);
        log.push({ t: "home", x: b.x, y: b.y, id: b.id, n: s.chain, color: b.color });
      } else if (!b.turned) { b.a += Math.PI; b.turned = true; log.push({ t: "wrong", x: b.x, y: b.y }); } // 다른 항구에서는 돌려보낸다
    } else b.turned = false;
  }
  for (const b of s.ships) { // 항구에 들어간 배는 이미 안전하다
    if (gone.has(b)) continue;
    if (s.rocks.some((r) => dist(r.x, r.y, b.x, b.y) < r.r + .28)) { wreck(b, "rock"); continue; }
    const hit = s.ships.filter((o) => o !== b && !gone.has(o) && dist(o.x, o.y, b.x, b.y) < .62 && !(o.lit && b.lit));
    if (hit.length) { wreck(b, "crash"); s.lives += hit.length; for (const o of hit) wreck(o, "crash"); continue; } // 여럿이 부딪혀도 한 번으로 센다
    if (b.age > 3 && (Math.abs(b.x) > s.HX + 1.2 || Math.abs(b.y) > s.HY + 1.2)) { gone.add(b); log.push({ t: "lost", id: b.id }); s.chain = 0; }
  }
  // 함께 이끄는 배끼리는 살짝 밀어내서 겹치지 않게 한다
  for (const b of s.ships) for (const o of s.ships) if (b.id < o.id && b.lit && o.lit) {
    const d = dist(b.x, b.y, o.x, o.y); if (d < .85 && d > .001) { const p = (.85 - d) / 2 / d; b.x += (b.x - o.x) * p; b.y += (b.y - o.y) * p; o.x -= (b.x - o.x) * p; o.y -= (b.y - o.y) * p; }
  }
  if (gone.size) s.ships = s.ships.filter((b) => !gone.has(b));
  if (s.lives <= 0) { s.over = true; log.push({ t: "over" }); }
  return log;
}
