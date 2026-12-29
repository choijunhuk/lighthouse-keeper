// npm run balance: 실력과 화면 방향별로 얼마나 버티는지 표로 보여 준다
import { play, median, SKILL } from "./bots.js";
const rows = {};
for (const [name, skill] of Object.entries(SKILL)) for (const tall of [false, true]) {
  const r = Array.from({ length: 60 }, (_, i) => play(i * 77 + 3, tall, skill));
  rows[`${name}, ${tall ? "세로 화면" : "가로 화면"}`] = { "버틴 시간(초)": Math.round(median(r.map((s) => s.t))), "구한 배": median(r.map((s) => s.saved)), 점수: median(r.map((s) => s.score)) };
}
console.table(rows);
