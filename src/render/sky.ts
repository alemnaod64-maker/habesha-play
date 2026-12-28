/** Sky, sun and time of day. Carried over from the Habesha Play City prototype and adapted. */
import * as THREE from 'three';

type Row = [number, string, string, string, string, number, number, number, number];
// hour, zenith, horizon, sun glow, sunlight, sun strength, sky light, night, exposure
const HOURS = ([
  [0, '#0c1738', '#2b3d68', '#2f4270', '#a9c0f4', 1.5, 1.7, 1, 1.4], [5, '#0b1433', '#4a3f63', '#8a4a55', '#8fa8e0', 0.4, 0.6, 1, 1.15], [6.2, '#2c4c86', '#f0b184', '#ff9a5c', '#ffb07a', 1.8, 0.8, 0.3, 1.0],
  [7.6, '#3277bf', '#ecd6b4', '#ffd9a0', '#ffd9a4', 4.2, 1.1, 0, 1.05], [9, '#2670c4', '#d3e2e4', '#ffe8c4', '#ffecce', 4.6, 1.2, 0, 1.04], [13, '#1f68c0', '#bfdcec', '#fff2d6', '#fff6e4', 4.6, 1.25, 0, 0.98], [16, '#2769b8', '#e6d2b0', '#ffd79c', '#ffdfae', 4.5, 1.15, 0, 1.04],
  [17.3, '#3a5596', '#ffae7b', '#ff8a4c', '#ffb878', 3.4, 0.9, 0.08, 1.0], [18.1, '#2f3a72', '#ee8f6c', '#ff6a3c', '#ff9560', 1.9, 0.95, 0.5, 1.1], [19, '#142048', '#3d4a72', '#4a4a70', '#a9c0f4', 1.5, 1.7, 1, 1.35], [24, '#0c1738', '#2b3d68', '#2f4270', '#a9c0f4', 1.5, 1.7, 1, 1.4],
] as Row[]).map(([t, z, h, g, s, si, a, n, e]) => ({ t, z: new THREE.Color(z), h: new THREE.Color(h), g: new THREE.Color(g), s: new THREE.Color(s), si, a, n, e }));

export class Sky {
  readonly sun = new THREE.DirectionalLight('#fff', 3);
  private hemi = new THREE.HemisphereLight('#fff', '#8a6242', 0.6);
  private u = { zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, night: { value: 0 }, time: { value: 0 } };
  private dome: THREE.Mesh; private probe = new THREE.Scene(); private pmrem: THREE.PMREMGenerator; private env: THREE.WebGLRenderTarget | null = null; private lit = -99;
  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, shadow: number) {
    const m = new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 zenith, horizon, glow, sun; uniform float night, time;
        float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<4;i++){ s += a*n(p); p = p*2.03 + 7.1; a *= .5; } return s; }
        void main(){ vec3 v = normalize(d); float up = max(v.y, 0.), s = max(dot(v, sun), 0.);
          vec3 c = mix(horizon, zenith, pow(up, .5)); c += glow * (pow(s, 5.) * .45 * pow(1. - up, 4.) + pow(s, 40.) * .6) * (1. - night * .8);
          c += step(.9975, h(floor(v.xz / (v.y + .25) * 190.))) * smoothstep(.45, 1., night) * smoothstep(.05, .4, v.y) * .8;
          if (v.y > .015) { vec2 p = v.xz / (v.y + .16) * 1.15 + vec2(time * .004, 0.); float k = fbm(p * vec2(1., 1.9)), cover = smoothstep(.52, .84, k) * smoothstep(.015, .14, v.y), edge = smoothstep(.8, .47, k);
            vec3 lit = mix(horizon * 1.08, glow * 1.25, pow(s, 3.) * .8 + edge * .2), dark = mix(zenith, horizon, .55) * .9; c = mix(c, mix(dark, lit, edge * .75 + .2), cover * (.8 - night * .5)); }
          c += (vec3(1., .78, .45) * smoothstep(.9993, .9998, s) * 7. + vec3(1., .55, .25) * pow(s, 900.) * 1.4) * (1. - night);
          if (v.y < 0.) c = mix(horizon * .85, vec3(.30, .22, .14) * (1.1 - night), smoothstep(0., -.18, v.y));
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const ball = new THREE.SphereGeometry(1, 32, 20); this.dome = new THREE.Mesh(ball, m); this.dome.frustumCulled = false; this.dome.renderOrder = -1; this.dome.scale.setScalar(900); scene.add(this.dome);
    this.probe.add(new THREE.Mesh(ball.clone().scale(50, 50, 50), m)); this.pmrem = new THREE.PMREMGenerator(renderer);
    const s = this.sun.shadow, R = 38; this.sun.castShadow = shadow > 0; if (shadow) s.mapSize.set(shadow, shadow); Object.assign(s.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 260 }); s.bias = -0.0005; s.normalBias = 0.045;
    scene.add(this.sun, this.sun.target, this.hemi); scene.fog = new THREE.FogExp2('#fff', 0.0024);
  }
  update(hour: number, focus: THREE.Vector3, time: number) {
    const t = ((hour % 24) + 24) % 24; let i = 0; while (HOURS[i + 1].t <= t) i++;
    const a = HOURS[i], b = HOURS[i + 1], k = (t - a.t) / (b.t - a.t), mix = (x: number, y: number) => x + (y - x) * k, { u } = this, angle = ((t - 6) / 12) * Math.PI;
    u.sun.value.set(Math.cos(angle), Math.sin(angle) * 0.92, 0.32).normalize(); u.zenith.value.lerpColors(a.z, b.z, k); u.horizon.value.lerpColors(a.h, b.h, k); u.glow.value.lerpColors(a.g, b.g, k); u.night.value = mix(a.n, b.n); u.time.value = time;
    const dir = u.sun.value.y > 0.03 ? u.sun.value.clone() : new THREE.Vector3(-0.35, 0.8, 0.45).normalize(); dir.y = Math.max(dir.y, 0.16);
    this.sun.color.lerpColors(a.s, b.s, k); this.sun.intensity = mix(a.si, b.si);
    // The light moves in whole shadow pixels, so shadow edges stay still while you walk.
    const step = 76 / Math.max(512, this.sun.shadow.mapSize.x) * 8; this.sun.target.position.set(Math.round(focus.x / step) * step, Math.round(focus.y / step) * step, Math.round(focus.z / step) * step); this.sun.position.copy(this.sun.target.position).addScaledVector(dir, 130);
    this.hemi.color.copy(u.zenith.value).lerp(u.horizon.value, 0.5); this.hemi.intensity = mix(a.a, b.a) * 0.7; (this.scene.fog as THREE.FogExp2).color.copy(u.horizon.value).lerp(u.zenith.value, 0.16).multiplyScalar(0.95); this.renderer.toneMappingExposure = mix(a.e, b.e);
    if (Math.abs(t - this.lit) > 0.25) { this.lit = t; const next = this.pmrem.fromScene(this.probe, 0, 1, 100); this.scene.environment = next.texture; this.scene.environmentIntensity = 0.75; this.env?.dispose(); this.env = next; }
    this.dome.position.copy(focus);
  }
  dispose() { this.env?.dispose(); this.pmrem.dispose(); this.sun.dispose(); this.dome.geometry.dispose(); (this.dome.material as THREE.Material).dispose(); this.scene.environment = null; }
}
