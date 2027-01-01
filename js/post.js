// Кинематографичная картинка: мягкое свечение, глубина резкости вокруг героини, цветокоррекция двух сторон дома.
import * as THREE from '../vendor/three.module.min.js';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function createPost(renderer, cam) {
  const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, ...o }), main = rt({ samples: 4 }); main.depthTexture = new THREE.DepthTexture(4, 4); main.depthTexture.type = THREE.UnsignedIntType;
  const a = [rt(), rt(), rt(), rt()], b = [rt(), rt(), rt(), rt()], sc = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; sc.add(q);
  const mat = (u, f) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;' + f, uniforms: Object.fromEntries(Object.entries(u).map(([k, x]) => [k, { value: x }])), depthTest: false, depthWrite: false });
  const down = mat({ t: null, px: new THREE.Vector2(), th: 0 }, 'uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);for(int i=-1;i<2;i+=2)for(int j=-1;j<2;j+=2){vec3 q=texture2D(t,v+px*vec2(i,j)).rgb;if(!(q.r>=0.&&q.g>=0.&&q.b>=0.))q=vec3(0.);c+=min(q,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));c*=th>0.?smoothstep(th,th+.9,l):1.;gl_FragColor=vec4(c,1.);}');
  const blur = mat({ t: null, d: new THREE.Vector2() }, 'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
  const fin = mat({ t: null, dep: null, s0: null, b1: null, b2: null, b3: null, focus: 14, m: 0, nf: new THREE.Vector2(), tm: 0, dof: 1 }, `uniform sampler2D t,dep,s0,b1,b2,b3;uniform float focus,m,tm,dof;uniform vec2 nf;
    float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
    void main(){float z=lin(texture2D(dep,v).r);float k=max(smoothstep(focus+14.,focus+75.,z)*.85,smoothstep(focus-3.,focus-10.,z))*dof;k=max(k,smoothstep(.34,.56,abs(v.y-.45))*.45*dof);
    vec3 c0=texture2D(t,v).rgb;if(!(c0.r>=0.&&c0.g>=0.&&c0.b>=0.))c0=texture2D(s0,v).rgb;vec3 c=mix(c0,texture2D(s0,v).rgb,k);c+=texture2D(b1,v).rgb*.2+texture2D(b2,v).rgb*.2+texture2D(b3,v).rgb*.24;
    c*=mix(.86,1.,m);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);float l=dot(c,vec3(.3,.59,.11));
    vec3 sh=mix(vec3(.94,.92,1.14),vec3(.84,.9,1.22),m),hi=mix(vec3(1.03,1.,.985),vec3(1.02,.99,1.05),m);c*=mix(sh,hi,smoothstep(0.,.7,l));c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.14);
    vec2 q=v-.5;c*=1.-dot(q,q)*.62;c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=fract(sin(dot(v*971.+tm,vec2(12.99,78.23)))*43758.5)*.012-.006;gl_FragColor=vec4(c,1.);}`);
  const pass = (m, to) => { q.material = m; renderer.setRenderTarget(to); renderer.render(sc, oc); };
  return {
    fin, size(w, h) { main.setSize(w, h); for (let i = 0; i < 4; i++) { const k = [2, 4, 8, 16][i]; a[i].setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0)); b[i].setSize(a[i].width, a[i].height); } },
    render(scene, t) {
      renderer.setRenderTarget(main); renderer.render(scene, cam); let src = main.texture, W = main.width, H = main.height;
      for (let i = 0; i < 4; i++) { down.uniforms.t.value = i === 1 ? a[0].texture : src; down.uniforms.px.value.set(.5 / W, .5 / H); down.uniforms.th.value = i === 1 ? 1.15 : 0; pass(down, a[i]); W = a[i].width; H = a[i].height; for (let n = 0; n < (i ? 2 : 1); n++) { blur.uniforms.t.value = a[i].texture; blur.uniforms.d.value.set((1 + n) / W, 0); pass(blur, b[i]); blur.uniforms.t.value = b[i].texture; blur.uniforms.d.value.set(0, (1 + n) / H); pass(blur, a[i]); } src = a[i].texture; }
      const u = fin.uniforms; u.t.value = main.texture; u.dep.value = main.depthTexture; u.s0.value = a[0].texture; u.b1.value = a[1].texture; u.b2.value = a[2].texture; u.b3.value = a[3].texture; u.nf.value.set(cam.near, cam.far); u.tm.value = t % 10; pass(fin, null);
    }
  };
}
