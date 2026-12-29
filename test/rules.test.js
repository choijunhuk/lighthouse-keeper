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
