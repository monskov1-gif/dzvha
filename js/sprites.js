// Герои: листы нарисованы и собраны в LibreSprite (art/sprites/*.ase), карты нормалей сделаны в Laigter.
import * as THREE from '../vendor/three.module.min.js';
export const PW = 72, PH = 90;
const ROWN = { nona: 10, hera: 10, aphrodite: 10, athena: 10, kronos: 3 }, tl = new THREE.TextureLoader(), jobs = [];
function mk(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.anisotropy = 4; return t; }
const pix = (f, srgb) => { let ok; jobs.push(new Promise(r => ok = r)); const t = tl.load(`assets/sprites/${f}.png`, ok, undefined, ok); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };
export const spritesReady = () => Promise.all(jobs);

// Спрайт освещён объёмно: нормали Laigter + солнце + ближайшие свечи, свет ложится ступенями, чтобы остаться пиксельным
export const charLight = { tint: { value: new THREE.Color('#fff') }, rim: { value: new THREE.Color('#ffd9a0') }, sunD: { value: new THREE.Vector3(0, -1, 0) }, sunC: { value: new THREE.Color('#fff') }, lp: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, lc: { value: [0, 1, 2].map(() => new THREE.Color(0, 0, 0)) }, back: { value: 0 } };
const VS = 'varying vec2 vUv;varying vec3 wp,tx,tz;uniform vec4 fr;void main(){vUv=uv*fr.xy+fr.zw;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;tx=normalize(modelMatrix[0].xyz);tz=normalize(modelMatrix[2].xyz);gl_Position=projectionMatrix*viewMatrix*w;}';
const FS = `varying vec2 vUv;varying vec3 wp,tx,tz;uniform sampler2D map,nor;uniform vec3 tint,rim,sunD,sunC,lp[3],lc[3];uniform vec2 px;uniform float op,flat_,back;
void main(){vec4 c=texture2D(map,vUv);if(c.a<.5)discard;vec3 m=texture2D(nor,vUv).xyz*2.-1.;vec3 n=normalize(tx*m.x+vec3(0.,1.,0.)*m.y+tz*max(.15,m.z));
float s=max(0.,dot(n,-sunD));s=floor(s*5.+.5)/5.;vec3 l=tint*.74+sunC*s*.5;for(int i=0;i<3;i++){vec3 d=lp[i]-wp;float r=length(d),q=max(0.,dot(n,d/r)*.8+.2)/(1.+r*r*.045);l+=lc[i]*floor(q*6.+.5)/6.;}
vec3 k=c.rgb*mix(l,tint,flat_);float e=1.-texture2D(map,vUv+px*vec2(-1.,1.)).a;e=max(e,1.-texture2D(map,vUv+px*vec2(0.,1.))  .a);e=max(e,back*(1.-texture2D(map,vUv+px*vec2(1.,0.)).a));k+=rim*e*(.3+c.g)*(1.+.3*back)*(1.-flat_);gl_FragColor=vec4(k,op);}`;
export class Doll {
  constructor(who, h = 3) {
    const rows = ROWN[who] || 2, sheet = pix(who, true), nor = pix(who + '_n'); this.a = { sheet, rows }; this.who = who; this.t = Math.random() * 8; this.flip = 1; this.back = false; this.mode = 'idle'; const geo = new THREE.PlaneGeometry(h * PW / PH, h); geo.translate(0, h / 2 - h * 4 / PH, 0); this.fr = { value: new THREE.Vector4(1 / 8, 1 / rows, 0, 0) };
    const mat = (op, flat_) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { map: { value: sheet }, nor: { value: nor }, fr: this.fr, ...charLight, px: { value: new THREE.Vector2(1 / 8 / PW, 1 / rows / PH) }, op: { value: op }, flat_: { value: flat_ } }, side: 2, transparent: op < 1, depthTest: op === 1, depthWrite: op === 1 });
    this.mesh = new THREE.Mesh(geo, mat(1, 0)); this.mesh.castShadow = true; const dt = pix(who, true); this.dt = dt; this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: dt, alphaTest: .5 });
    this.mirror = new THREE.Mesh(geo, mat(.17, 1)); this.mirror.renderOrder = 3; this.obj = new THREE.Group(); this.obj.add(this.mesh, this.mirror); this.sq = 0;
  }
  update(dt, speed = 1) {
    const m = this.mode, N = this.a.rows === 10; this.t += dt * (m === 'walk' ? 14.5 * speed : m === 'run' ? 20 : m === 'glide' ? 8 : m === 'cast' ? 9 : m === 'talk' ? 5 : 3); const r = this.a.rows, b = this.back ? 1 : 0, row = N ? ({ walk: 2, glide: 4, run: 6 }[m] ?? 0) + b + (m === 'cast' ? 8 - b : m === 'talk' ? 9 - b : 0) : m === 'talk' && !b ? r - 1 : Math.min(b, r - 2), N0 = Math.floor(this.t) % 8, i = this.i = m === 'glide' && !this.held ? (this.vy > 1 ? 2 : 6) : m === 'idle' && N0 === 6 && this.t % 1 > .4 ? 5 : N0;
    this.fr.value.set(1 / 8, 1 / r, i / 8, 1 - (row + 1) / r); this.dt.repeat.set(1 / 8, 1 / r); this.dt.offset.set(i / 8, 1 - (row + 1) / r); this.sq *= Math.exp(-9 * dt); const k = this.sq; this.fx = (this.fx ?? this.flip) + (this.flip - (this.fx ?? this.flip)) * (1 - Math.exp(-22 * dt)); const fl = this.flip * Math.max(.3, this.fx * this.flip); this.mesh.scale.set(fl * (1 + k * .14), 1 - k * .16, 1); this.mirror.scale.set(fl, -1, 1); // сжатие при приземлении, вытяжка в прыжке
  }
}

export function doveTexture() {
  const A = ['....................', '...........lll......', '..........lwwwl.....', '..........lwkwoo....', '..ll......lwwwl.....', '.lwwl...llwwwwl.....', '.lswwlllwwwwwwl.....', '..lsswwwssswwwl.....', '...llwsssswwwl......', '.....lwwwwwwl.......', '......lllpll........', '........p.p.........'];
  const B = ['......ll............', '.....lwwl..lll......', '.....lwwwllwwwl.....', '.....lswwwlwkwoo....', '..ll..lswwwwwwl.....', '.lwwl..lswwwwwl.....', '.lswwlllwwwwwwl.....', '..lsswwwwwwwwwl.....', '...llwwwwwwwl.......', '.....lwwwwwwl.......', '......lllpll........', '........p.p.........'];
  const c = document.createElement('canvas'), k = 8; c.width = 40 * k; c.height = 12 * k; const g = c.getContext('2d'), pal = { l: '#54466e', w: '#fff', s: '#c5bce0', k: '#1b1324', o: '#f0a35e', p: '#dd7a78' };
  [A, B].forEach((f, i) => f.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect((i * 20 + x) * k, y * k, k, k); } }))); return mk(c);
}
