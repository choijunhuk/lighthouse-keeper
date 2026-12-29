// 난이도를 재는 봇. 가장 급한 배를 골라 바위를 피하는 방향으로 불빛을 비춘다.
import { create, tick, random } from "../src/rules.js";
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function danger(s, b) { // 몇 초 뒤에 부딪히나
  for (let t = 0; t < 5; t += .2) {
    const at = (o) => ({ x: o.x + Math.cos(o.a) * o.v * t, y: o.y + Math.sin(o.a) * o.v * t }), p = at(b);
    if (s.rocks.some((r) => dist(r, p) < r.r + .35) || s.ships.some((o) => o !== b && dist(at(o), p) < .7)) return t;
    if (Math.abs(p.x) > s.HX + 1 || Math.abs(p.y) > s.HY + 1) return t + 2;
  }
  return 99;
}
function aim(s, b) {
  let best = b, low = Infinity;
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * Math.PI * 2, q = { x: b.x + Math.cos(a) * 1.5, y: b.y + Math.sin(a) * 1.5 };
    let cost = dist(q, s.ports[b.color]) + (dist(q, s.ports[1 - b.color]) < 2 ? 9 : 0);
    for (let t = .3; t < 4; t += .3) if (s.rocks.some((r) => dist(r, { x: b.x + Math.cos(a) * t, y: b.y + Math.sin(a) * t }) < r.r + .5)) { cost += 20 / t; break; }
    if (cost < low) { low = cost; best = q; }
  }
  return best;
}
/** react: 다시 생각하는 간격(초), err: 손 떨림, speed: 불빛 속도. skill이 없으면 가만히 있는다 */
export const SKILL = { "가만히": null, "서툰 손": { react: 1.2, err: 1, speed: 12 }, "보통": { react: .6, err: .5, speed: 18 }, "능숙": { react: .25, err: .1, speed: 30 } };
export function play(seed, tall, skill) {
  const s = create(seed, tall), rnd = random(seed ^ 0x5bd1e995), cur = { ...s.light }; let target = null, wait = 0;
  while (!s.over && s.t < 900) {
    if (skill && (wait -= 1 / 30) <= 0) {
      wait = skill.react;
      const seen = s.ships.filter((b) => Math.abs(b.x) < s.HX && Math.abs(b.y) < s.HY).map((b) => { const d = danger(s, b); return [d - (target === b.id ? 1 : 0) + dist(b, cur) * .12 + (d > 50 ? dist(b, s.ports[b.color]) * .02 : 0), b]; });
      target = seen.sort((a, b) => a[0] - b[0])[0]?.[1].id;
    }
    const b = s.ships.find((o) => o.id === target);
    if (b) { const q = aim(s, b); q.x += (rnd() - .5) * skill.err; q.y += (rnd() - .5) * skill.err; const d = dist(q, cur), m = Math.min(d, skill.speed / 30); if (d > .01) { cur.x += (q.x - cur.x) / d * m; cur.y += (q.y - cur.y) / d * m; } }
    s.light = { ...cur }; tick(s, 1 / 30);
  }
  return s;
}
export const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
