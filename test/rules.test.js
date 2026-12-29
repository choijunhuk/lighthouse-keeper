import test from "node:test";
import assert from "node:assert/strict";
import { create, tick } from "../src/rules.js";
import { play, median, SKILL } from "./bots.js";
const time = (tall, skill) => median(Array.from({ length: 30 }, (_, i) => play(i * 77 + 3, tall, skill).t));

test("불빛 밖의 배는 방향을 바꾸지 않는다", () => {
  const s = create(7); s.light = { x: 99, y: 99 };
  const seen = new Map();
  while (!s.over && s.t < 60) { tick(s, 1 / 60); for (const b of s.ships) { if (seen.has(b.id)) assert.equal(b.a, seen.get(b.id)); seen.set(b.id, b.a); } }
  assert.ok(seen.size > 3);
});
test("바위는 서로 겹치지 않고 항구를 막지 않는다", () => {
  for (let seed = 1; seed <= 200; seed++) for (const tall of [false, true]) {
    const { rocks, ports } = create(seed, tall);
    rocks.forEach((a, i) => { for (const b of rocks.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r); for (const p of ports) assert.ok(Math.hypot(a.x - p.x, a.y - p.y) > a.r + 1.35); });
  }
});
for (const tall of [false, true]) test(`${tall ? "세로" : "가로"} 화면: 잘할수록 오래 버틴다`, () => {
  const [idle, novice, good] = [null, SKILL["서툰 손"], SKILL["능숙"]].map((k) => time(tall, k));
  assert.ok(novice > idle * 1.4 && good > novice * 1.3, `${idle} / ${novice} / ${good}`);
});
test("항구에 들어간 배는 같은 순간에 부딪히지 않는다", () => {
  for (const flip of [false, true]) {
    const s = create(3), p = s.ports[0], ship = (id, x) => ({ id, x, y: p.y, a: 0, v: 0, color: 0, lit: false, age: 1 });
    s.next = 99; s.ships = [ship(1, p.x + 1.3), ship(2, p.x + 1.6)]; if (flip) s.ships.reverse();
    const log = tick(s, 1 / 60);
    assert.deepEqual(log.map((l) => [l.t, l.id]), [["home", 1]]); assert.equal(s.lives, 3); assert.equal(s.ships.length, 1);
  }
});
test("사고 한 번에 기회가 하나씩 준다", () => {
  const lose = (ships, rocks = []) => { const s = create(3); s.next = 99; s.rocks = rocks; s.ships = ships.map(([x, y], id) => ({ id, x, y, a: 0, v: 0, color: 0, lit: false, age: 1 })); tick(s, 1 / 60); return [3 - s.lives, s.ships.length]; };
  assert.deepEqual(lose([[5, 5], [5.5, 5]]), [1, 0]); // 두 척
  assert.deepEqual(lose([[5, 5], [5.5, 5], [5, 5.5]]), [1, 0]); // 세 척
  assert.deepEqual(lose([[5, 5], [5.5, 5]], [{ x: 4.5, y: 5, r: .5 }]), [1, 1]); // 바위에 부딪힌 배는 옆 배를 끌고 가지 않는다
});
