// Bildqualität: Kontaktschatten, Lichtschein, Kantenglättung, Farbkorrektur, Tempo-Unschärfe
const QN = { low: 'Niedrig', mid: 'Mittel', high: 'Hoch', ultra: 'Ultra' }, QL = Object.keys(QN);
class Gfx {
  constructor(R, scene, cam) { Object.assign(this, { R, scene, cam, scale: 1, drop: 0, comp: null }); }
  get q() { const s = Store.set.quality, a = s === 'auto' ? (TOUCH ? 1 : 2) : QL.indexOf(s); return Math.max(0, a - this.drop); }
  apply() {
    const { R, cam } = this, q = this.q, L = window.FX; const pr = Math.min(devicePixelRatio || 1, [1, 1.25, 1.5, 2][q]) * this.scale; R.setPixelRatio(pr); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
    const ms = [1024, 2048, 2048, 4096][q]; if (sunL.shadow.mapSize.x !== ms) { sunL.shadow.mapSize.set(ms, ms); sunL.shadow.map?.dispose(); sunL.shadow.map = null; } if (window.grassMesh) grassMesh.visible = q > 0;
    if (this.comp) { this.passes.forEach(p => p.dispose?.()); this.comp.dispose(); this.comp = null; } if (!q || !L) return;
    const rt = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: q > 1 ? 4 : 2 }), c = this.comp = new L.EffectComposer(R, rt); c.setPixelRatio(pr); const w = innerWidth, h = innerHeight; this.passes = [new L.RenderPass(this.scene, cam)];
    if (q > 1) {
      const a = new L.GTAOPass(this.scene, cam, w, h), f = q > 2 ? .8 : .5, size = a.setSize.bind(a); a.setSize = (x, y) => size(Math.round(x * f), Math.round(y * f));
      a.updateGtaoMaterial({ radius: 1.1, distanceExponent: 1.4, thickness: 1.2, scale: 1.25, samples: q > 2 ? 16 : 10, distanceFallOff: 1, screenSpaceRadius: false }); a.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 10 }); a.blendIntensity = .95;
      a.overrideVisibility = function () { const m = this._visibilityCache; this.scene.traverse(o => { m.set(o, o.visible); if (o.isPoints || o.isLine || o.isSprite || o.material && (o.material.transparent || o === sky)) o.visible = false; }); }; this.passes.push(a);
    }
    this.passes.push(new L.UnrealBloomPass(new T.Vector2(w / 2, h / 2), .28, .5, 1.25), new L.OutputPass);
    this.grade = new L.ShaderPass({ uniforms: { tDiffuse: { value: null }, blur: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float blur,t;void main(){vec2 d=u-.5;float r=dot(d,d);vec3 c=texture2D(tDiffuse,u).rgb;
if(blur>.001){float k=blur*smoothstep(.06,.4,r);for(int i=1;i<7;i++)c+=texture2D(tDiffuse,u-d*k*float(i)/6.).rgb;c/=7.;}
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.1);c=mix(c,c*c*(3.-2.*c),.22);c*=1.-r*.55;
c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5)-.5)*.014;gl_FragColor=vec4(c,1.);}` }); this.passes.push(this.grade);
    this.passes.forEach(p => c.addPass(p)); c.setSize(w, h);
  }
  slower() { if (this.scale > .8) this.scale *= .85; else if (this.q > 0) { this.drop++; this.scale = 1; } else if (sunL.castShadow) sunL.castShadow = false; else return; this.apply(); }
  render(dt, blur) { if (!this.comp) return this.R.render(this.scene, this.cam); this.grade.uniforms.blur.value = blur; this.grade.uniforms.t.value = (this.grade.uniforms.t.value + 7.13) % 97; this.comp.render(dt); }
}
