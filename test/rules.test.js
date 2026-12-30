import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../src/rules.js";
import { play, median, SKILL } from "./bots.js";

const ship = (id, x, y, more = {}) => ({ id, type: "sail", x, y, a: 0, v: 0, color: 0, lit: false, age: 1, ...more });
/** 배와 바위를 손으로 놓은 바다. 불빛은 멀리 둔다 */
function sea(ships, { rocks = [], light = { x: 99, y: 99 }, ...rest } = {}) { return Object.assign(R.create(3), { next: 99, ships, rocks, light, ...rest }); }
const run = (s, sec, dt = 1 / 60) => { const log = []; for (let t = 0; t < sec && !s.over; t += dt) log.push(...R.tick(s, dt)); return log; };
const nights = (tall, skill, n = 24) => { const r = Array.from({ length: n }, (_, i) => play(i * 77 + 3, tall, skill)); return { night: r.reduce((a, s) => a + s.night, 0) / n, t: median(r.map((s) => s.t)), won: r.filter((s) => s.won).length }; };

test("불빛 밖의 배는 방향을 바꾸지 않는다", () => {
  const s = R.create(7); s.light = { x: 99, y: 99 }; const seen = new Map();
  while (!s.over && s.t < 60 && s.phase === "night") { R.tick(s, 1 / 60); for (const b of s.ships) { if (seen.has(b.id)) { if (!b.turned) assert.equal(b.a, seen.get(b.id)); } seen.set(b.id, b.a); } }
  assert.ok(seen.size > 3);
});
test("바위는 서로 겹치지 않고 항구를 막지 않는다", () => {
  for (let seed = 1; seed <= 200; seed++) for (const tall of [false, true]) {
    const { rocks, ports } = R.create(seed, tall); assert.ok(rocks.length > 5);
    rocks.forEach((a, i) => { for (const b of rocks.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r); for (const p of ports) assert.ok(Math.hypot(a.x - p.x, a.y - p.y) > a.r + 1.35); });
  }
});
for (const tall of [false, true]) test(`${tall ? "세로" : "가로"} 화면: 잘할수록 오래 버티고, 아침을 볼 수 있다`, () => {
  const [idle, novice, good] = [null, SKILL["서툰 손"], SKILL["능숙"]].map((k) => nights(tall, k));
  assert.ok(novice.night > idle.night + .8 && good.night > novice.night + .4 && good.won > novice.won + 8, JSON.stringify([idle, novice, good]));
});
test("보통 실력으로도 이길 수 있고, 처음 세 밤에 끝나는 일은 드물다", () => {
  const r = Array.from({ length: 40 }, (_, i) => play(i * 77 + 3, i % 2 === 0, SKILL["보통"])), won = r.filter((s) => s.won).length, early = r.filter((s) => !s.won && s.night <= 3).length; assert.ok(won >= 8 && early <= 6, `${won} / ${early}`);
});
test("항구에 들어간 배는 같은 순간에 부딪히지 않는다", () => {
  for (const flip of [false, true]) {
    const s = sea([]), p = s.ports[0]; s.ships = [ship(1, p.x + 1.3, p.y), ship(2, p.x + 1.6, p.y)]; if (flip) s.ships.reverse();
    assert.deepEqual(R.tick(s, 1 / 60).map((l) => [l.t, l.id]), [["home", 1]]); assert.equal(s.lives, 3); assert.equal(s.ships.length, 1);
  }
});
test("사고 한 번에 기회가 하나씩 준다. 배의 순서는 상관없다", () => {
  const lose = (list, rocks) => { const s = sea(list.map(([x, y], id) => ship(id, x, y)), { rocks }); R.tick(s, 1 / 60); return [3 - s.lives, s.ships.length]; };
  const every = (list, want, rocks) => { for (const a of [list, [...list].reverse(), [...list].sort((p, q) => q[1] - p[1] || (p[0] * 7) % 3 - (q[0] * 7) % 3), [list[1], list[0], ...list.slice(2)]]) assert.deepEqual(lose(a, rocks), want, JSON.stringify(a)); };
  every([[5, 5], [5.5, 5]], [1, 0]); every([[5, 5], [5.5, 5], [5, 5.5]], [1, 0]);
  every([[5, 5], [5.5, 5], [6, 5], [6.5, 5]], [1, 0]); // 줄줄이 닿은 네 척도 한 번의 사고다
  every([[5, 5], [5.5, 5], [-5, 5], [-5.5, 5]], [2, 0]); // 떨어진 두 무리는 두 번이다
  every([[5, 5], [5.5, 5]], [1, 1], [{ x: 4.5, y: 5, r: .5 }]); // 바위에 부딪힌 배는 옆 배를 끌고 가지 않는다
});
test("함께 비춘 배는 조금씩만 밀려난다", () => {
  for (const gap of [0, .01, .3]) { const s = sea([ship(1, 5, 5), ship(2, 5 + gap, 5)], { light: { x: 5, y: 5 } }); R.tick(s, 1 / 60); const [a, b] = s.ships; assert.ok(Math.abs(a.x - 5) < .5 && Math.abs(b.x - 5 - gap) < .5, `${a.x} ${b.x}`); assert.ok(Math.abs(a.x + b.x - 10 - gap) < 1e-9); }
});
test("항구에 들어가 사라진 배는 옆 배를 밀지 않는다", () => {
  const s = sea([]), p = s.ports[0]; s.light = { x: p.x + 1.3, y: p.y }; s.ships = [ship(1, p.x + 1.3, p.y), ship(2, p.x + 1.4, p.y)]; R.tick(s, 1 / 60); assert.equal(s.ships[0].x, p.x + 1.4);
});

test("화물선은 느리게 돌고 쾌속정은 빠르게 돈다", () => {
  const turned = (type) => { const s = sea([ship(1, 5, 5, { type })], { light: { x: 5, y: 6 } }); run(s, .3); return s.ships[0].a; };
  assert.ok(turned("cargo") < turned("sail") && turned("sail") < turned("fast"));
});
test("유령선은 바위로 보내면 점수를 얻고, 항구에 들이면 기회를 잃는다", () => {
  const s = sea([ship(1, 5, 5, { type: "ghost" })], { rocks: [{ x: 5.4, y: 5, r: .5 }] }), log = R.tick(s, 1 / 60); assert.deepEqual(log.map((l) => l.t), ["wreck", "banish"]); assert.deepEqual([s.lives, s.score], [3, 20]);
  const p = sea([]), port = p.ports[0]; p.ships = [ship(1, port.x + 1, port.y, { type: "ghost" })]; R.tick(p, 1 / 60); assert.deepEqual([p.lives, p.saved], [2, 0]);
});
test("벼락은 먼저 알려 주고, 그 자리에 있던 배만 맞는다", () => {
  const s = sea([ship(1, 6, 4), ship(2, 6.8, 4, { lit: true }), ship(3, -6, 4)], { weather: "bolt", zap: 0 }); let log = []; s.bolts = [{ x: 6.4, y: 4, t: .5 }];
  s.weather = "calm"; log = run(s, .4); assert.ok(!log.length || log.every((l) => l.why === "crash")); const q = sea([ship(1, 6, 4), ship(3, -6, 4)]); q.bolts = [{ x: 6.4, y: 4, t: .5 }]; log = run(q, .6);
  assert.deepEqual(log.map((l) => l.t), ["bolt", "wreck"]); assert.equal(q.lives, 2); assert.deepEqual(q.ships.map((b) => b.id), [3]);
});
test("벼락 예고는 등대와 항구를 피한다", () => {
  let n = 0; for (let seed = 1; seed < 40; seed++) { const s = Object.assign(R.create(seed), { weather: "bolt", zap: 0, lives: 99 }); for (let t = 0; t < 30 && s.phase === "night"; t += .05) for (const l of R.tick(s, .05)) if (l.t === "mark") { n++; assert.ok(Math.hypot(l.x, l.y) >= 2.4); for (const p of s.ports) assert.ok(Math.hypot(p.x - l.x, p.y - l.y) >= 2.6); } } assert.ok(n > 30);
});
test("바람은 모든 배를 같은 쪽으로 민다", () => { const s = sea([ship(1, 5, 5), ship(2, -5, 5)], { wind: [.2, -.1] }); run(s, 1); for (const [b, x] of [[s.ships[0], 5], [s.ships[1], -5]]) { assert.ok(Math.abs(b.x - x - .2) < .01); assert.ok(Math.abs(b.y - 4.9) < .01); } });
test("날씨: 첫 밤은 잔잔하고, 세 가지를 모두 만난 뒤 마지막 밤은 폭풍이다", () => {
  for (let seed = 1; seed < 60; seed++) { const { plan } = R.create(seed); assert.equal(plan.length, R.NIGHTS + 1); assert.equal(plan[1], "calm"); assert.deepEqual([...plan.slice(2, 5)].sort(), ["bolt", "fog", "wind"]); assert.equal(plan[7], "storm"); }
});

test("배가 다 빠지면 새벽이 오고, 하나를 고르면 다음 밤이다", () => {
  const s = sea([], { clock: 99 }); assert.deepEqual(R.tick(s, .01).map((l) => l.t), ["dawn"]); assert.equal(s.phase, "dawn"); assert.deepEqual(R.tick(s, 1), []); assert.notEqual(s.offer[0], s.offer[1]);
  const g = s.offer[0]; R.choose(s, 0); assert.deepEqual([s.night, s.phase, s.gifts], [2, "night", [g]]);
});
test("불빛 안에서 맴도는 배가 있어도 새벽은 온다", () => { const s = sea([ship(1, 5, 5, { v: .01 })], { clock: R.LONG[1] + 29.9 }); assert.ok(run(s, .3).some((l) => l.t === "dawn")); });
test("마지막 밤을 넘기면 이긴다", () => { const s = sea([], { night: R.NIGHTS, clock: 99 }); assert.deepEqual(R.tick(s, .01).map((l) => l.t), ["won"]); assert.ok(s.won && s.over); });
test("새벽마다 기회 하나가 돌아오고, 그래도 모자라면 수리를 고를 수 있다", () => { for (let seed = 1; seed < 30; seed++) { const s = Object.assign(R.create(seed), { clock: 99, ships: [], lives: 1 }); R.tick(s, .01); assert.equal(s.lives, 2); const i = s.offer.indexOf("repair"); assert.ok(i >= 0); R.choose(s, i); assert.equal(s.lives, 3); assert.deepEqual(s.gifts, []); } });
test("등대 손질: 렌즈, 심지, 순풍, 부표, 종", () => {
  assert.ok(R.reach({ gifts: ["wide"], weather: "calm" }) > R.reach({ gifts: [], weather: "calm" })); assert.ok(R.reach({ gifts: [], weather: "fog" }) < R.SPOT);
  const go = (gifts) => { const s = sea([ship(1, 5, 5, { v: 1 })], { gifts, light: { x: 5, y: 6.2 } }); run(s, .3); return s.ships[0]; }; assert.ok(go(["strong"]).a > go([]).a); assert.ok(go(["swift"]).x > go([]).x);
  const s = sea([ship(1, 5, 5), ship(2, 5.9, 5)], { rocks: [{ x: 5.4, y: 5, r: .5 }], buoy: true }), log = R.tick(s, 1 / 60); assert.deepEqual(log.map((l) => l.t), ["buoy", "wreck"]); assert.equal(s.lives, 2);
  const c = (gifts) => { const q = sea([]), p = q.ports[0]; q.gifts = gifts; q.t = 10; q.chain = 1; q.chainT = 6; q.ships = [ship(1, p.x, p.y)]; R.tick(q, .01); return q.chain; }; assert.deepEqual([c([]), c(["bell"])], [1, 2]);
});
test("연습: 기회가 줄지 않고, 불빛으로 끌면 항구에 닿는다", () => {
  for (const tall of [false, true]) {
    const s = R.lesson(5, tall); let home = false;
    for (let t = 0; t < 60 && !home; t += 1 / 30) { const b = s.ships[0], p = s.ports[0], d = Math.hypot(p.x - b.x, p.y - b.y); s.light = { x: b.x + (p.x - b.x) / d, y: b.y + (p.y - b.y) / d }; home = R.tick(s, 1 / 30).some((l) => l.t === "home"); }
    assert.ok(home); assert.equal(s.phase, "night");
    const q = R.lesson(5, tall); q.rocks = [{ ...q.ships[0], r: .5 }]; R.tick(q, .01); assert.equal(q.lives, 3);
  }
});

// ---------- 바깥 검토에서 나온 문제들 ----------
test("무엇을 고르며 가도 새벽마다 서로 다른 두 가지가 나온다", () => {
  const seen = new Set(); const go = (gifts, n) => { const key = [...gifts].sort().join(); if (seen.has(n + key)) return; seen.add(n + key); for (const lives of [3, 1]) for (let seed = 1; seed <= 6; seed++) { const s = Object.assign(R.create(seed), { night: n, clock: 999, ships: [], gifts, lives }); R.tick(s, .01); assert.equal(s.offer.filter(Boolean).length, 2, key); assert.notEqual(s.offer[0], s.offer[1]); if (n < 6) for (const g of s.offer) if (g !== "repair") go([...gifts, g], n + 1); } };
  go([], 1); assert.ok(seen.size > 60);
});
test("시간이 멈추면 아무 일도 일어나지 않는다", () => { const s = sea([ship(1, 1.54, 0), ship(2, 2, 0)], { rocks: [{ x: 0, y: 0, r: 1.25 }], light: { x: 1.8, y: 0 } }); for (let i = 0; i < 5; i++) assert.deepEqual(R.tick(s, 0), []); assert.deepEqual(s.ships.map((b) => b.x), [1.54, 2]); });
test("예고에 쓰는 속도가 실제 움직임과 같다", () => { for (const lit of [true, false]) { const s = sea([ship(1, 5, 5, { v: 1, a: .4 })], { gifts: ["swift"], wind: [.1, .05], light: lit ? { x: 5.05, y: 5 } : { x: 99, y: 99 } }); s.ships[0].lit = lit; const [vx, vy] = R.pace(s, s.ships[0]); R.tick(s, .01); assert.ok(Math.abs(s.ships[0].x - 5 - vx * .01) < 1e-9 && Math.abs(s.ships[0].y - 5 - vy * .01) < 1e-9); } });
test("화면을 돌려도 배들의 형편은 그대로이고, 두 번 돌리면 처음과 같다", () => {
  const make = () => { const s = R.create(9); s.light = { x: 4, y: 3 }; s.weather = "wind"; s.wind = [.1, .2]; for (let i = 0; i < 400; i++) R.tick(s, 1 / 30); return s; }, a = make(), b = make(); assert.ok(a.ships.length); R.flip(b); assert.deepEqual([b.tall, b.HX, b.HY], [true, a.HY, a.HX]);
  for (let i = 0; i < 90; i++) { a.next = b.next = 9; R.tick(a, 1 / 30); R.tick(b, 1 / 30); } assert.equal(a.lives, b.lives); a.ships.forEach((q, i) => assert.ok(Math.abs(q.x - b.ships[i].y) < 1e-6 && Math.abs(q.y - b.ships[i].x) < 1e-6));
});

// ---------- 항로 예고와 섬광 ----------
test("항로 예고는 배가 실제로 지나가는 길과 같다", () => {
  for (const type of ["sail", "cargo", "fast", "ghost"]) for (const burst of [0, 1]) for (const gifts of [[], ["swift", "strong"]]) {
    const s = sea([ship(1, 5, 5, { type, v: 1, a: 2.4 })], { gifts, wind: [.1, .05], light: { x: 5.9, y: 5.6 }, burst }), { at, dt } = R.course(s, s.ships[0], 3); assert.equal(at.length, 60);
    for (const [x, y] of at) { R.tick(s, dt); assert.ok(Math.hypot(s.ships[0].x - x, s.ships[0].y - y) < 1e-9, type); }
  }
});
test("항로 예고는 바위와 항구에서 끝나고, 배를 움직이지 않는다", () => {
  const s = sea([ship(1, 5, 5, { v: 1 })], { rocks: [{ x: 7, y: 5, r: .5 }] }), c = R.course(s, s.ships[0]); assert.equal(c.end, "rock"); assert.equal(s.ships[0].x, 5); run(s, c.at.length * c.dt + .05, c.dt); assert.equal(s.lives, 2);
  const q = sea([]), p = q.ports[0]; for (const [more, end] of [[{}, "home"], [{ color: 1 }, "wrong"], [{ type: "ghost" }, "ghost"]]) assert.equal(R.course(q, ship(1, p.x + 2.4, p.y, { v: 1, a: Math.PI, ...more })).end, end);
});
test("섬광: 모든 배가 거의 멈추고 비춘 배만 돌며, 다시 찰 때까지 쓸 수 없다", () => {
  const s = sea([ship(1, 5, 5, { v: 1 }), ship(2, -5, -5, { v: 1 })], { light: { x: 5, y: 6 } }); assert.ok(R.flare(s)); assert.ok(!R.flare(s)); run(s, 1); const [a, b] = s.ships;
  assert.ok(a.a > 1 && b.a === 0 && Math.hypot(a.x - 5, a.y - 5) < .2 && Math.abs(b.x + 5 - R.FLARE.slow) < .02); run(s, R.FLARE.last); assert.equal(s.burst, 0); assert.ok(!R.flare(s)); s.ships = []; run(s, R.FLARE.wait); assert.ok(R.flare(s));
  const q = sea([ship(1, 5, 5), ship(2, 5.4, 5)]); R.flare(q); run(q, .5); assert.equal(q.lives, 3); assert.ok(q.ships[1].x - q.ships[0].x >= .62);
});
test("밤이 바뀌면 섬광이 다시 차 있다", () => { const s = sea([], { clock: 99, cool: 20 }); R.tick(s, .01); assert.ok(!R.flare(s)); R.choose(s, 0); assert.ok(R.flare(s)); });

// ---------- 잔광 ----------
test("잔광: 불빛이 떠나도 마지막으로 이끌던 쪽으로 이어 돌고, 2초 남짓이면 끝난다", () => {
  const s = sea([ship(1, 5, 5, { type: "cargo", v: .1 })], { light: { x: 5.4, y: 6.2 } }); run(s, R.EMBER.fill + .05); const b = s.ships[0], a = b.a, to = b.to; s.light = { x: 99, y: 99 }; R.tick(s, 1 / 60); // 옮기는 순간
  run(s, .5); assert.ok(!b.lit && b.a > a + .3); run(s, 2); assert.equal(b.ember, 0); assert.ok(Math.abs(b.a - to) < 1e-9); const end = b.a; run(s, 1); assert.equal(b.a, end);
});
test("잔광: 휙 지나간 불빛은 새겨지지 않고, 잠깐 비추면 잠깐만 남는다", () => {
  const s = sea([ship(1, 5, 5)], { light: { x: 5, y: 1 } }); for (let i = 0; i < 30; i++) { s.light.y += .3; R.tick(s, 1 / 60); } assert.ok(!(s.ships[0].ember > 0));
  const q = sea([ship(1, 5, 5)], { light: { x: 5, y: 6 } }); run(q, .1); assert.ok(q.ships[0].ember > .4 && q.ships[0].ember < 1);
});
