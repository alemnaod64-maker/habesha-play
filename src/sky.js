// Sky, sun, stars and clouds. The same sky lights the city and is reflected in cars and windows.
import * as THREE from 'three';

// hour, zenith, horizon, glow around the sun, sunlight, sun strength, sky light, night (0 to 1), exposure
const hours = [
  [0, '#0a1233', '#27355f', '#2a3a66', '#9db4ee', 1.1, 1.3, 1, 1.3],
  [5, '#0b1433', '#4a3f63', '#8a4a55', '#8fa8e0', 0.4, 0.5, 1, 1.1],
  [6.2, '#2c4c86', '#f0a274', '#ff9a5c', '#ffb07a', 1.6, 0.7, 0.35, 1.0],
  [8, '#2f6db3', '#c9dfe8', '#ffe2b8', '#fff0d8', 3.4, 0.9, 0, 0.95],
  [13, '#2566b4', '#bfdcec', '#fff2d6', '#fffaf0', 4.0, 1.0, 0, 0.9],
  [16, '#2c66ac', '#e2cfb4', '#ffd79c', '#ffe3b4', 3.8, 0.9, 0, 0.95],
  [17.3, '#3a5596', '#ff9e6b', '#ff7d3c', '#ffb36b', 3.6, 0.85, 0.12, 1.0],
  [18.1, '#2b2f6b', '#f0607a', '#ff5a3a', '#ff8558', 1.7, 0.75, 0.55, 1.08],
  [19, '#141a4a', '#6b3f70', '#8a4060', '#9db4ee', 0.9, 1.1, 1, 1.25],
  [24, '#0a1233', '#27355f', '#2a3a66', '#9db4ee', 1.1, 1.3, 1, 1.3],
].map(([t, z, h, g, s, si, a, n, e]) => ({
  t, z: new THREE.Color(z), h: new THREE.Color(h), g: new THREE.Color(g), s: new THREE.Color(s), si, a, n, e,
}));

export function createSky(renderer, scene) {
  const uniforms = {
    zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, glow: { value: new THREE.Color() },
    sun: { value: new THREE.Vector3(0, 1, 0) }, night: { value: 0 }, time: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 d; void main(){ d = normalize(position); vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `
      varying vec3 d; uniform vec3 zenith, horizon, glow, sun; uniform float night, time;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*n(p); p = p*2.03 + 7.1; a *= .5; } return s; }
      void main(){
        vec3 v = normalize(d); float up = max(v.y, 0.), s = max(dot(v, sun), 0.);
        vec3 c = mix(horizon, zenith, pow(up, .5));
        float low = pow(1. - up, 4.);
        c += glow * (pow(s, 5.) * .55 * low + pow(s, 40.) * .8) * (1. - night * .8);
        float stars = step(.9975, h(floor(v.xz / (v.y + .25) * 190.))) * smoothstep(.45, 1., night) * smoothstep(.05, .4, v.y);
        c += stars * .8;
        if (v.y > .015) {
          vec2 p = v.xz / (v.y + .16) * 1.15 + vec2(time * .004, 0.);
          float k = fbm(p * vec2(1., 1.9)), cover = smoothstep(.47, .8, k) * smoothstep(.015, .14, v.y);
          float edge = smoothstep(.8, .47, k);
          vec3 lit = mix(horizon * 1.05, glow * 1.35, pow(s, 3.) * .8 + edge * .25);
          vec3 dark = mix(zenith, horizon, .45) * .8;
          c = mix(c, mix(dark, lit, edge * .75 + .2), cover * (.82 - night * .5));
        }
        c += (vec3(1., .74, .4) * smoothstep(.9993, .9998, s) * 7. + vec3(1., .5, .22) * pow(s, 900.) * 1.6) * (1. - night);
        if (v.y < 0.) c = mix(horizon * .82, vec3(.21, .15, .10) * (1.1 - night), smoothstep(0., -.18, v.y));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.SphereGeometry(1, 32, 24);
  const visible = new THREE.Mesh(dome, material);
  visible.frustumCulled = false;
  visible.renderOrder = -1;
  visible.scale.setScalar(900);
  scene.add(visible);
  const probe = new THREE.Scene();
  probe.add(new THREE.Mesh(dome.clone().scale(50, 50, 50), material));
  const pmrem = new THREE.PMREMGenerator(renderer);
  let target = null, lit = -99;

  const sun = new THREE.DirectionalLight('#fff', 3);
  sun.castShadow = true;
  const R = 62;
  Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 340 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  const hemi = new THREE.HemisphereLight('#fff', '#7a5a3c', 0.6);
  scene.add(sun, sun.target, hemi);
  scene.fog = new THREE.FogExp2('#fff', 0.0014);
  const dir = new THREE.Vector3(), light = new THREE.Vector3();

  const state = { hour: 17.15, night: 0 };
  function update(focus, now) {
    const t = ((state.hour % 24) + 24) % 24;
    let i = 0;
    while (hours[i + 1].t < t) i++;
    const a = hours[i], b = hours[i + 1], k = (t - a.t) / (b.t - a.t), mix = (x, y) => x + (y - x) * k;
    const angle = ((t - 6) / 12) * Math.PI;
    dir.set(Math.cos(angle), Math.sin(angle) * 0.92, 0.28).normalize();
    uniforms.zenith.value.lerpColors(a.z, b.z, k);
    uniforms.horizon.value.lerpColors(a.h, b.h, k);
    uniforms.glow.value.lerpColors(a.g, b.g, k);
    uniforms.sun.value.copy(dir);
    uniforms.night.value = state.night = mix(a.n, b.n);
    uniforms.time.value = now;
    // After sunset the moon takes over, from high up.
    if (dir.y > 0.03) light.copy(dir); else light.set(-0.35, 0.8, 0.45).normalize();
    light.y = Math.max(light.y, 0.11);
    sun.color.lerpColors(a.s, b.s, k);
    sun.intensity = mix(a.si, b.si) * (dir.y > 0.03 ? 1 : 0.7);
    // Moves in whole steps, so the edges of shadows do not flicker.
    const step = 4;
    sun.target.position.set(Math.round(focus.x / step) * step, 0, Math.round(focus.z / step) * step);
    sun.position.copy(sun.target.position).addScaledVector(light, 170);
    hemi.color.copy(uniforms.zenith.value).lerp(uniforms.horizon.value, 0.45);
    hemi.intensity = mix(a.a, b.a) * 0.75;
    scene.fog.color.copy(uniforms.horizon.value).multiplyScalar(0.92);
    renderer.toneMappingExposure = mix(a.e, b.e);
    if (Math.abs(t - lit) > 0.12) {
      lit = t;
      const next = pmrem.fromScene(probe, 0, 1, 100);
      scene.environment = next.texture;
      scene.environmentIntensity = 0.85;
      target?.dispose();
      target = next;
    }
    visible.position.copy(focus);
  }
  return { state, sun, update };
}
