// 바다의 좌표와 화면의 좌표를 잇는 단 하나의 자리. 누른 곳, 떠오르는 글자, 카메라 맞춤이 모두 여기를 지난다
import { THREE } from "./stage3d.js";
import { swell } from "./sea.js";

export function makeView(camera, dom) {
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), v = new THREE.Vector3(), f = new THREE.Vector3(), u = new THREE.Vector3();
  return {
    /** 화면의 한 점이 가리키는 바다. 물결 높이까지 따져서 보이는 물 위에 정확히 놓는다 */
    toSea(px, py, t) {
      const b = dom.getBoundingClientRect(); ray.setFromCamera(ndc.set((px - b.left) / b.width * 2 - 1, 1 - (py - b.top) / b.height * 2), camera);
      const { origin: o, direction: d } = ray.ray; if (d.y > -.02) return null;
      let x = 0, z = 0, h = 0; for (let i = 0; i < 4; i++) { const k = (h - o.y) / d.y; x = o.x + d.x * k; z = o.z + d.z * k; h = swell(x, z, t); }
      return { x, y: z };
    },
    /** 바다의 한 점이 화면의 어디인가. 왼쪽 위에서 잰 비율 */
    toScreen(x, y, high = 0) { v.set(x, high, y).project(camera); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 }; },
    /** 내려다보는 각도를 정하면, 모든 점이 화면 안의 정한 띠에 들어오는 가장 가까운 자리를 구한다 */
    fit(points, pitch, ratio, { side = 1, top = .5, bottom = -.9 }, p, l) {
      const ty = Math.tan(camera.fov * Math.PI / 360), tx = ty * ratio * side, a = top * ty, b = -bottom * ty; f.set(0, -Math.sin(pitch), -Math.cos(pitch)); u.set(0, Math.cos(pitch), -Math.sin(pitch));
      let far = Infinity, low = -Infinity, high = Infinity;
      for (const [x, y, z] of points) { v.set(0, y, z); const Y = v.dot(u), Z = v.dot(f); far = Math.min(far, Z - Math.abs(x) / tx); low = Math.max(low, Y - a * Z); high = Math.min(high, Y + b * Z); }
      const zc = Math.min(far, (high - low) / (a + b)), yc = high - b * zc; // 바다는 아래로 붙이고 남는 자리는 하늘에 준다
      p.copy(f).multiplyScalar(zc).addScaledVector(u, yc); l.copy(p).addScaledVector(f, p.y / Math.sin(pitch));
    },
  };
}
