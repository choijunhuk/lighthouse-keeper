// 음악: 여섯 박자로 흔들리는 오르골. 배가 위험할수록 낮은 현과 북이 들어온다
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const CHORD = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [38, 57, 62, 65], [40, 56, 59, 64], [40, 56, 59, 62]], TUNE = [76, 0, 72, 0, 74, 0, 72, 0, 69, 0, 0, 0, 67, 0, 72, 0, 76, 0, 74, 0, 71, 0, 0, 0, 72, 0, 76, 0, 81, 0, 77, 0, 74, 0, 0, 0, 76, 0, 71, 0, 68, 0, 71, 0, 76, 0, 0, 0];
export const track = {
  length: (scene) => scene === "storm" ? .2 : .235,
  play(v, i, t, heat, scene) {
    const s = i % 6, bar = Math.floor(i / 6), [root, ...up] = CHORD[(bar >> 1) % 8], long = scene === "storm" ? 2.4 : 2.8;
    if (s === 0 && bar % 2 === 0) v.pad(up.map((n) => hz(n - (scene === "dawn" ? 0 : 12))), t, scene === "dawn" ? .036 : .03, long, scene === "dawn" ? 1500 : 520 + heat * 700);
    if (s === 0) v.tone(hz(root - 12), t, .09, 1.1, "triangle");
    const tune = TUNE[i % 48]; if (tune && (scene === "title" || scene === "dawn" || Math.floor(i / 48) % 2 === 1)) v.bell(hz(tune), t, scene === "dawn" ? .05 : .034, 1.8);
    if (scene === "title") return; if (s % 2 === 0) v.bell(hz(up[(s / 2 + bar) % 3] + 12), t, .018, 1.1); if (scene === "dawn") return;
    if (heat > .25) { if (s === 0 || s === 3) v.bass(hz(root), t, .05 + heat * .09, .26); if (s === 0) v.drum(42, t, .2 + heat * .2, .4); }
    if (heat > .5) { v.pluck(hz(root + (s % 3 ? 12 : 0)), t, .02 + heat * .03, .16, 700 + heat * 900); if (s === 4) v.drum(60, t, heat * .2, .2); }
    if (scene === "storm" && s % 3 === 0) v.drum(s ? 52 : 38, t, .26, .35);
  },
};
