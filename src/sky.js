// 하늘, 먼 번개, 비. 모두 뒤에 물러나 있다
import { THREE } from "./stage3d.js";
import { bend } from "./sea.js";
const FRAG = `uniform sampler2D map; uniform vec2 span, moonAt; uniform float sunAt, level, day, white, disc; uniform vec3 haze; varying vec3 w;
void main(){
  vec3 d = normalize(w - cameraPosition); float az = atan(d.x, -d.z), el = asin(d.y) - level, y = el / span.y; vec3 c = texture2D(map, vec2(.5 + az / span.x, clamp(y, .04, .99))).rgb;
  c *= mix(vec3(.62, .74, .98), vec3(1.4, 1., .85), day) * (1. + white * 1.8);
  vec2 q = vec2((az - moonAt.x) * cos(el + level), el - moonAt.y); float r = length(q); c += vec3(.75, .88, 1.) * disc * (1. - day) * (smoothstep(.0165, .0145, r) * .95 + exp(-r * 26.) * .2 + exp(-r * 7.) * .06);
  if (day > .001) { float sun = exp(-pow((az - sunAt) * 1.7, 2.)); vec3 k = mix(vec3(1.5, .62, .2), vec3(.75, .24, .28), smoothstep(.02, .3, y)); k = mix(k, vec3(.2, .16, .38), smoothstep(.24, .7, y)); float e = length(vec2((az - sunAt) * 1.9, (y - .08) * 1.6)); k += vec3(2.2, 1.2, .5) * exp(-e * 9.) + vec3(5., 3.4, 1.8) * smoothstep(.075, .06, e); c = mix(c, k, mix(.95, .35, smoothstep(.1, .75, y)) * (.72 + sun * .28) * day); }
  c = mix(haze * (1. + white), c, smoothstep(-.004, .06, el)); gl_FragColor = vec4(c, 1.);
}`;
export function makeSky({ scene, camera, map, uni, small }) {
  map.wrapS = THREE.MirroredRepeatWrapping; map.colorSpace = THREE.SRGBColorSpace;
  const u = { map: { value: map }, span: { value: new THREE.Vector2(1, .4) }, moonAt: { value: new THREE.Vector2(.2, .08) }, level: { value: 0 }, sunAt: { value: .13 }, day: uni.day, white: { value: 0 }, disc: { value: 1 }, haze: uni.haze };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: "varying vec3 w; void main(){ w = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }", fragmentShader: FRAG })); dome.renderOrder = -2; dome.frustumCulled = false; scene.add(dome);
  return {
    u,
    /** 굽은 바다의 가장 높은 가장자리를 찾아 하늘의 밑변을 거기에 맞춘다 */
    run() { const p = camera.position; let top = -9; for (let z = 0; z > -46; z -= 1.5) top = Math.max(top, Math.atan2(-bend(z, uni.edge.value, uni.curve.value) - p.y, p.z - z)); u.level.value = top; dome.position.copy(p); },
  };
}
