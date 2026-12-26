// The camera's lens: focus on the puppy, a soft background, light bleeding, a gentle vignette and grain.
import * as THREE from 'three';
export class Lens {
  constructor(renderer) {
    this.r = renderer; this.taps = 28; this.rt = null; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, defines: { TAPS: 28 }, uniforms: { tC: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, near: { value: .1 }, far: { value: 400 }, focus: { value: 8 }, blur: { value: 1 }, maxR: { value: 14 }, tint: { value: new THREE.Vector3(1, 1, 1) }, seed: { value: 0 }, asp: { value: 1 }, tV: { value: null }, fit: { value: new THREE.Vector2(1, 1) } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D tC, tD; uniform vec2 px; uniform float near, far, focus, blur, maxR, seed, asp; uniform vec3 tint;
        #ifdef HERE
        uniform sampler2D tV; uniform vec2 fit;
        #endif
        float Z(vec2 p){ float d = texture2D(tD, p).x; return near * far / (far - d * (far - near)); }
        float coc(float z){ float a = abs(1. - focus / z); return clamp((a - .16) * 1.35, 0., 1.) * (z < focus ? .7 : blur); }
        float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
        void main(){
          #ifdef HERE
          vec4 q = texture2D(tC, u); gl_FragColor = vec4(min(q.rgb / max(1. - q.a, .004), vec3(14.)) * tint, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb = mix(gl_FragColor.rgb + (rnd(gl_FragCoord.xy) - .5) * .03, texture2D(tV, (u - .5) * fit + .5).rgb, clamp(q.a, 0., 1.));
          #else
          float z = Z(u), c = coc(z); vec3 sum = min(texture2D(tC, u).rgb, vec3(14.)); float w = 1.;
          #if TAPS > 0
          float a = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) * .45; float R = maxR;
          for (int i = 1; i <= TAPS; i++) { float k = sqrt(float(i) / float(TAPS)), an = a + float(i) * 2.39996; vec2 q = u + vec2(cos(an), sin(an)) * k * R * px; float zz = Z(q), cc = coc(zz); if (zz > z) cc = min(cc, c * 1.6);
            float g = smoothstep(k * .92 - .10, k * .92 + .05, cc); sum += min(texture2D(tC, q).rgb, vec3(14.)) * g; w += g; }
          #endif
          vec3 col = sum / w * tint; vec2 v = (u - .5) * vec2(min(asp, 1.25), 1.); col *= 1. - dot(v, v) * .62;
          gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb += (rnd(gl_FragCoord.xy) - .5) * .018;
          #endif
        }` });
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
  }
  quality(t) { if (t !== this.taps) { this.taps = t; this.m.defines.TAPS = t; this.m.needsUpdate = true; } }
  // seen through: `here` (src/here.js) gives the camera's picture, which then lies behind everything. Null: back to normal
  through(here) { this.here = here; if (here) { this.m.defines.HERE = 1; this.m.uniforms.tV.value = here.map; this.m.uniforms.fit.value = here.fit; } else { delete this.m.defines.HERE; this.m.uniforms.tV.value = null; for (const [m, o] of this.clear ?? []) Object.assign(m, o); this.clear = null; } this.m.needsUpdate = true; }
  // every surface leaves in alpha how much of the picture behind it still shows: solid ones nothing, shadows some. Fur needs this, as its own alpha is already spent on coverage
  glass(scene) { const K = this.clear ??= new Map(); scene.traverse(o => { for (const m of o.material ? [o.material].flat() : []) if (!K.has(m)) { const { blending, blendSrc, blendDst, blendSrcAlpha, blendDstAlpha } = m; K.set(m, { blending, blendSrc, blendDst, blendSrcAlpha, blendDstAlpha }); const T = m.transparent, A = T && blending === THREE.AdditiveBlending; Object.assign(m, { blending: THREE.CustomBlending, blendSrc: T ? THREE.SrcAlphaFactor : THREE.OneFactor, blendDst: A ? THREE.OneFactor : T ? THREE.OneMinusSrcAlphaFactor : THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: A ? THREE.OneFactor : T ? THREE.OneMinusSrcAlphaFactor : THREE.ZeroFactor }); } }); }
  render(scene, cam, focus) {
    if (this.here) this.glass(scene);
    const r = this.r, s = r.getDrawingBufferSize(new THREE.Vector2()); if (!this.rt || this.rt.width !== s.x || this.rt.height !== s.y) { this.rt?.depthTexture?.dispose(); this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: 4 }); this.rt.depthTexture = new THREE.DepthTexture(s.x, s.y, THREE.UnsignedIntType); }
    const U = this.m.uniforms; U.tC.value = this.rt.texture; U.tD.value = this.rt.depthTexture; U.px.value.set(1 / s.x, 1 / s.y); U.near.value = cam.near; U.far.value = cam.far; U.focus.value = focus; U.maxR.value = Math.min(s.y, s.x * 1.4) * .0125; U.asp.value = s.x / s.y; U.seed.value = Math.random() * 9;
    r.setRenderTarget(this.rt); r.render(scene, cam); r.setRenderTarget(null); r.render(this.s, this.cam);
  }
}
