// 난이도를 재는 봇. 가장 급한 배를 골라 바위를 피하는 방향으로 불빛을 비춘다.
import { create, tick, choose, random, reach, flare, course, FLARE, STRIKE } from "../src/rules.js";
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function danger(s, b) { // 몇 초 뒤에 부딪히나
  const way = (o) => (o.ember > .3 && !o.lit ? o.to : o.a), at = (o, t) => ({ x: o.x + (Math.cos(way(o)) * o.v + s.wind[0]) * t, y: o.y + (Math.sin(way(o)) * o.v + s.wind[1]) * t });
  for (let t = 0; t < 5; t += .2) {
    const p = at(b, t);
    if (b.type === "ghost") { if (s.ports.some((q) => dist(q, p) < 1.6)) return t; if (s.ships.some((o) => o !== b && dist(at(o, t), p) < .8)) return t; continue; }
    if (s.rocks.some((r) => dist(r, p) < r.r + .45) || s.ships.some((o) => o !== b && dist(at(o, t), p) < .8) || s.bolts.some((z) => Math.abs(z.t - t) < .3 && dist(z, p) < STRIKE + .2)) return t;
    if (Math.abs(p.x) > s.HX + 1 || Math.abs(p.y) > s.HY + 1) return t + 2;
  }
  return 99;
}
export function aim(s, b) {
  let best = b, low = Infinity; const R = reach(s) * .8;
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * Math.PI * 2, q = { x: b.x + Math.cos(a) * R, y: b.y + Math.sin(a) * R };
    let cost = b.type === "ghost" ? 30 - Math.min(...s.ports.map((p) => dist(q, p))) : dist(q, s.ports[b.color]) + (dist(q, s.ports[1 - b.color]) < 2 ? 9 : 0);
    if (b.type !== "ghost") for (let t = .3; t < 4; t += .3) { const p = { x: b.x + Math.cos(a) * t, y: b.y + Math.sin(a) * t }; if (s.rocks.some((r) => dist(r, p) < r.r + .55) || s.bolts.some((z) => dist(z, p) < STRIKE + .1)) { cost += 20 / t; break; } }
    if (cost < low) { low = cost; best = q; }
  }
  return best;
}
/** 지금 가장 급한 배 */
export function urgent(s, cur, target) {
  const seen = s.ships.filter((b) => Math.abs(b.x) < s.HX && Math.abs(b.y) < s.HY).map((b) => { const d = danger(s, b); return [d - (target === b.id ? 1 : 0) + dist(b, cur) * .12 + (b.type === "ghost" ? 3 : 0) + (d > 50 ? dist(b, s.ports[b.color]) * .02 : 0), b]; });
  return seen.sort((a, b) => a[0] - b[0])[0]?.[1];
}
export const gift = (s) => Math.max(0, s.offer.findIndex((g) => g === "repair"));
/** 두 척이 떨어진 곳에서 한꺼번에 위험하면 섬광을 쓴다 */
export const pinch = (s, within) => { const list = s.ships.filter((b) => b.type !== "ghost" && Math.abs(b.x) < s.HX && Math.abs(b.y) < s.HY && danger(s, b) < within); return list.some((a) => list.some((b) => dist(a, b) > reach(s) * 1.5)); };
/** 섬광을 쓰면 바위로 가는 배가 줄어드는가 */
const helps = (s) => { const n = (burst) => s.ships.filter((b) => b.type !== "ghost" && course(Object.assign({ ...s }, { burst }), b, 5, .1).end === "rock").length; return n(FLARE.last) < n(0); };
/** react: 다시 생각하는 간격(초), err: 손 떨림, speed: 불빛 속도. skill이 없으면 가만히 있는다 */
export const SKILL = { "가만히": null, "서툰 손": { react: 1.2, err: 1, speed: 12 }, "보통": { react: .6, err: .5, speed: 18 }, "능숙": { react: .25, err: .1, speed: 30 } };
/** 봇이 s를 끝까지, 또는 sec초 동안 다룬다. see는 생각할 때마다 판을 들여다보는 함수(시험용) */
export function run(s, cur, target, skill, sec, seed, see) {
  const rnd = random(seed), end = s.t + sec; let wait = 0, to = null, n = 0;
  while (!s.over && s.t < end) {
    if (s.phase === "dawn") { if (sec < 100) return s; choose(s, gift(s)); continue; }
    if (skill && (wait -= 1 / 30) <= 0) { wait = skill.react; target = urgent(s, cur, target)?.id; see?.(s, cur, target); if (!s.dark && s.cool <= 0 && pinch(s, 1.8) && helps(s)) flare(s); }
    const b = s.ships.find((o) => o.id === target);
    if (b && skill) { if (n++ % 4 === 0 || !to) to = aim(s, b); const q = { ...to }; q.x += (rnd() - .5) * skill.err; q.y += (rnd() - .5) * skill.err; const d = dist(q, cur), m = Math.min(d, skill.speed / 30); if (d > .01) { cur.x += (q.x - cur.x) / d * m; cur.y += (q.y - cur.y) / d * m; } }
    s.light = { ...cur }; tick(s, 1 / 30);
  }
  return s;
}
export function play(seed, tall, skill, dark = false, see) { const s = Object.assign(create(seed, tall), { dark }); return run(s, { ...s.light }, null, skill, 900, seed ^ 0x5bd1e995, see); }
export const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
