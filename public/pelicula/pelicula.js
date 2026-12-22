import { INI, FIN, alSitio, deSitio } from './carga.js?v=c1a0b71c';
// Trazos del logo manuscrito, copiados de normal-things-company/lib/logo-strokes.ts
const LOGO=["M17.2 49.8C16.9 38.2 17.4 24.6 18.6 14.2C20.4 22.8 25.2 37.6 29.4 49.2C29.9 38.4 30.3 24.8 30.9 16.2", "M40.2 26.2C44 27.4 44.6 32.2 44 37.4C43.4 42.4 40.6 44.4 38 44.2C34.4 43.8 32.6 39.6 33 34.6C33.4 29.4 36.2 25.2 39.9 25.6", "M46.4 23.2C45.9 30.4 45.6 37.8 46 45.4", "M46.6 23.4C52.4 22.6 58.2 25.8 57.8 31.6C57.4 36.2 52.2 36.4 47.2 35.6C51.8 38.2 56.4 42.2 60.8 45.8", "M62.2 45.6C62 37.2 62.2 27.4 62.8 21.2C64.6 28.4 66.4 35.2 67.8 39.2C69.2 32.4 70.4 26.2 71.4 21.8C72.6 29.2 73.8 37.6 74.8 45.4", "M77.8 43.2C79.2 35.4 80.8 26.8 82.2 21.4C83.8 26.6 85.8 35.2 87.6 43.4", "M80.2 32.4C81.8 31.8 83.6 31.6 85.4 32", "M90.2 22.8C89.6 28.6 89.2 34.8 89.6 40.4C93.4 40.6 97.6 40.4 101.4 40.8", "M110.4 21.6C115.2 20.4 121.4 19.2 126.6 19.8", "M119.6 21.2C119.8 28.6 120.4 36.4 121.2 43.8", "M129.6 24.2C129.3 30.6 129.2 36.8 129.4 43.2", "M129.6 33.8C131.8 33.4 133.8 33.2 135.8 33.6", "M135.5 24.6C135.8 30.4 136.2 36.8 136.6 42.4", "M138.4 20.2C141.6 19.2 144.8 18.8 147.6 19.6", "M142.8 21.4C142.7 27.6 143 34.2 143.6 40.2", "M139.2 42.4C142.6 43.2 145.8 43.8 148.4 44.6", "M149.6 40.6C149.4 33.8 149.8 26.6 150.4 22.2C152.2 27.8 154.6 34.6 156.6 40.2C156.9 34.2 157.2 27.4 157.8 22.6", "M168.4 21.6C164.2 19.4 161.2 23.2 161.4 28.8C161.6 34.6 165.2 38.2 169.2 37.4C169 34.8 167.4 33.4 165.2 33.6", "M178.2 19.2C173.2 17.4 170.4 21.4 171.8 26.2C174.4 31.6 178.6 35.4 177.2 40.4C175.6 44.6 171.2 44.8 170.2 42.6", "M64.4 58.2C58.6 55.6 52.8 59.8 52.6 67.2C52.6 74.2 58.2 77.8 64.8 76.4", "M74.2 60.2C78.4 61.2 79.2 66.2 78.6 70.8C77.8 74.8 74.8 75.8 72.2 75.2C68.8 74.4 68.2 69.6 68.8 64.8C69.6 60.6 72.2 59.2 74.6 59.6", "M81.4 74.2C81.2 68.2 81.4 62.2 82.2 58.4C83.6 63.2 84.8 67.8 85.6 70.6C86.6 66.2 87.6 61.4 88.8 58.8C89.6 63.4 90 69.2 90.3 74.6", "M92.4 54.2C93.2 61.2 94.4 68.6 95.4 75.2", "M92.6 54.4C98.2 53.2 102.8 56.6 102.2 61.8C101.6 66.2 97.2 67.2 94.2 66.4", "M103.6 75.4C105.2 68.4 106.6 62.2 107.8 59C109.2 62.4 111 68.6 112.6 76.2", "M105.6 68.2C107.4 67.6 109.2 67.6 110.8 68.4", "M113.8 74.6C113.4 68.2 113.8 62.2 114.6 58.2C116.4 62.8 119.2 68.6 121.6 74.2C122.1 69.2 122.6 63.4 123.3 58.4", "M133.6 57.4C132.4 61.6 131.4 65.2 130.6 68.2", "M127.6 57.6C128.8 62.2 129.8 65.8 130.6 68.2C130.2 72.4 129.2 76.8 128.2 80.2"];

// El rollo: descarga tramos, descodifica fotogramas y los deja en texturas.
// WebCodecs va exacto al fotograma, hacia delante y hacia atrás; un <video> con currentTime no lo garantiza en iPhone.
// Lo primero es tener siempre algo nítido cerca: tras un salto, el fotograma clave más próximo y luego el exacto;
// si el aparato no da para todos mientras se avanza, solo los clave (uno de cada `gop`).
class Rollo {
  constructor(gl, base, ind, { cabe = 32, alListo = () => {} } = {}) {
    Object.assign(this, { gl, base, ind, alListo, G: ind.gop, nG: Math.ceil(ind.n / ind.gop) });
    this.nT = Math.ceil(ind.n / ind.tramo); this.trozos = ind.trozos || Array.from({ length: this.nT }, (_, i) => i);          // primer tramo de cada fichero
    this.tramos = new Array(this.nT).fill(null); this.bajando = 0; this.fallos = 0;
    this.actual = 0; this.dir = 1; this.vel = 0; this.off = []; let o = 0; for (let i = 0; i < ind.n; i++) { if (i % ind.tramo === 0) o = 0; this.off.push(o); o += ind.tam[i] }
    this.libres = Array.from({ length: cabe }, () => this.textura()); this.hay = new Map();          // fotograma → textura
    this.dec = null; this.tanda = null; this.msF = 12; this.stat = { fot: 0, ms: 0, tandas: 0, tiradas: 0, clave: 0 }; this.muerto = false; this.errores = 0;
  }
  static async vale(ind) {
    if (!('VideoDecoder' in window)) return false;
    try { return (await VideoDecoder.isConfigSupported(Rollo.conf(ind))).supported } catch { return false }
  }
  static conf(ind) {
    return { codec: ind.codec, codedWidth: ind.ancho, codedHeight: ind.alto, description: Uint8Array.from(atob(ind.avcc), c => c.charCodeAt(0)), optimizeForLatency: true };
  }
  textura() {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  dame(f) { return this.hay.get(f) || null }
  // lo más parecido que hay a f (con decimales): los dos vecinos, si están muy juntos, o el más cercano
  cerca(f) {
    let a = -1, b = 1e9; for (const k of this.hay.keys()) { if (k <= f && k > a) a = k; if (k >= f && k < b) b = k }
    if (a < 0 && b > 1e8) return null; if (a < 0) return [b, b, 0]; if (b > 1e8 || a === b) return [a, a, 0];
    if (b - a <= this.G) { let z = (f - a) / (b - a); if (b - a > 1) z = z < .3 ? 0 : z > .7 ? 1 : (z - .3) / .4; return [a, b, z] }
    return f - a <= b - f ? [a, a, 0] : [b, b, 0];
  }
  // la página dice dónde está, hacia dónde va y a qué velocidad (fotogramas por segundo)
  mira(f, dir, vel = 0) {
    this.actual = Math.max(0, Math.min(this.ind.n - 1, f)); if (dir) this.dir = dir; this.vel = vel; this.baja();
    // lo pendiente ya no sirve: se tira
    const t = this.tanda; if (t && this.actual !== t.pide && !t.fs.some(k => (k - this.actual) * this.dir > -2 * this.G && Math.abs(k - this.actual) < 40)) { this.stat.tiradas++; this.tanda = null; try { this.dec.reset(); this.dec.configure(Rollo.conf(this.ind)) } catch { this.dec = null } }
    this.bombea();
  }
  baja() {
    const t0 = Math.floor(this.actual / this.ind.tramo);
    while (this.bajando < 4) {
      // el más cercano primero, con preferencia por donde se avanza; se sigue hasta tenerlo todo
      let m = -1, c = 1e9;
      for (let t = 0; t < this.nT; t++) if (!this.tramos[t]) { const d = (t - t0) * this.dir, k = d >= 0 ? d : -d * 2.5; if (k < c) { c = k; m = t } }
      if (m < 0) return;
      let q = 0; while (this.trozos[q + 1] <= m) q++; const a = this.trozos[q], z = this.trozos[q + 1] ?? this.nT, pon = x => { for (let t = a; t < z; t++) this.tramos[t] = x };
      pon('va'); this.bajando++;
      fetch(`${this.base}/${String(q).padStart(2, '0')}.bin`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer() })
        .then(b => { let o = 0; for (let t = a; t < z; t++) { const f = t * this.ind.tramo, l = this.ind.tam.slice(f, f + this.ind.tramo).reduce((x, y) => x + y, 0); this.tramos[t] = new Uint8Array(b, o, l); o += l } this.fallos = 0 }, () => { this.fallos++; return new Promise(s => setTimeout(() => { pon(null); s() }, Math.min(8000, 500 * 2 ** this.fallos))) })
        .finally(() => { this.bajando--; if (!this.muerto) { this.baja(); this.bombea(); this.alListo() } });
    }
  }
  get todo() { return this.tramos.every(t => t?.byteLength) }
  tramo(f) { const t = this.tramos[Math.floor(f / this.ind.tramo)]; return t?.byteLength ? t : null }
  // qué descodificar ahora: una lista corta de fotogramas que empieza siempre en uno clave
  elige() {
    const G = this.G, n = this.ind.n, a = this.actual, d = this.dir, g = Math.floor(a / G), clave = x => x >= 0 && x < this.nG && !this.hay.has(x * G) && this.tramo(x * G);
    const near = this.cerca(a), lejos = near ? Math.min(Math.abs(near[0] - a), Math.abs(near[1] - a)) : 1e9;
    if (lejos >= G) { const r = Math.round(a / G); for (const x of [r, g, g + 1]) if (clave(x)) return [x * G] }                      // nada nítido cerca: el clave más próximo
    const apura = Math.abs(this.vel) * this.msF / 1000; this.solo = apura > (this.solo ? .45 : .7);
    if (this.solo) {                                                                                                         // no llega a todos: claves por delante
      this.stat.clave++; const s = Math.max(1, Math.ceil(Math.abs(this.vel) / G * this.msF / 1000 / .6)), q = []; for (let i = 0; i <= 6 && q.length < 2; i++) { const x = g + (d > 0 ? 1 : 0) * 1 + d * i * s; if (clave(x)) q.push(x * G) } return q.length ? q.sort((x, y) => x - y) : null;
    }
    for (const x of d > 0 ? [g, g + 1, g + 2, g + 3, g - 1] : [g, g - 1, g - 2, g - 3, g + 1]) {
      if (x < 0 || x >= this.nG || !this.tramo(x * G)) continue; const fs = []; let falta = false; for (let k = x * G; k < Math.min(n, x * G + G); k++) { fs.push(k); if (!this.hay.has(k)) falta = true }
      if (falta) return fs;
    }
    return null;
  }
  bombea() {
    if (this.tanda || this.muerto || this.errores > 5) return; const fs = this.elige(); if (!fs) return;
    const t = this.tanda = { fs, pide: this.actual, t0: performance.now(), n: 0 };
    try {
      if (!this.dec || this.dec.state !== 'configured') this.abre();
      for (const f of fs) this.dec.decode(new EncodedVideoChunk({ type: f % this.G ? 'delta' : 'key', timestamp: f * 1e4, data: this.tramo(f).subarray(this.off[f], this.off[f] + this.ind.tam[f]) }));
      this.dec.flush().then(() => this.cierraTanda(t), () => this.tanda === t && this.falla());
    } catch { this.falla() }
  }
  cierraTanda(t) {
    if (this.tanda !== t || this.muerto) return; const ms = (performance.now() - t.t0) / t.fs.length;
    this.msF += (ms - this.msF) * .25; this.stat.fot += t.fs.length; this.stat.tandas++; this.stat.ms += ms * t.fs.length; this.errores = 0; this.tanda = null; this.bombea();
  }
  falla() { try { this.dec?.close() } catch {} this.dec = null; this.errores++; setTimeout(() => { this.tanda = null; this.bombea() }, 200 * this.errores) }          // iOS cierra el descodificador al pasar a segundo plano
  // una textura para f: libre, o la del fotograma que menos falta hace
  sitio(f) {
    if (this.libres.length) return this.libres.pop(); let m = -1, c = -1;
    for (const k of this.hay.keys()) { const d = (k - this.actual) * this.dir, x = d >= -1 ? d : -d * 2.2; if (x > c && !this.vistos?.includes(k)) { c = x; m = k } }
    const d = (f - this.actual) * this.dir; if (m < 0 || (d >= -1 ? d : -d * 2.2) > c) return null; const t = this.hay.get(m); this.hay.delete(m); return t;
  }
  abre() {
    this.dec = new VideoDecoder({
      output: v => {
        const f = Math.round(v.timestamp / 1e4), gl = this.gl;
        if (!this.muerto && !this.hay.has(f)) { const t = this.sitio(f); if (t) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); this.hay.set(f, t); this.alListo() } }
        v.close();
      }, error: () => { this.dec = null },
    });
    this.dec.configure(Rollo.conf(this.ind));
  }
  reanima() { this.errores = 0; this.bombea() }
  cierra() { this.muerto = true; try { this.dec?.close() } catch {} for (const t of [...this.libres, ...this.hay.values()]) this.gl.deleteTexture(t); this.hay.clear() }
}

// Sin WebCodecs: imágenes fijas cada 16 fotogramas, fundidas entre sí.
class Fijas {
  constructor(gl, base, ind, { alListo = () => {} } = {}) { Object.assign(this, { gl, base, ind, alListo }); this.lam = null; this.P = ind.pmini * 2; this.m = new Map(); this.fijas = true }
  dame(f) { const k = Math.floor(f / this.P) * this.P, e = this.m.get(k); return e?.t || null }
  // sueltas, o todas en un fichero con sus posiciones
  async ruta(k) {
    if (!this.ind.fijas) return `${this.base}/fijas/${String(k * this.P + 1).padStart(4, '0')}.webp`;
    const b = await (this.lam ||= fetch(`${this.base}/fijas.bin`).then(r => { if (!r.ok) throw r.status; return r.blob() }).catch(e => { this.lam = null; throw e })), p = this.ind.fijas; return URL.createObjectURL(b.slice(p[k], p[k + 1], 'image/webp'));
  }
  mira(f) {
    const k0 = Math.floor(f / this.P);
    for (const k of [k0, k0 + 1, k0 - 1, k0 + 2]) { const i = k * this.P; if (i < 0 || i >= this.ind.n || this.m.has(i)) continue; const e = {}; this.m.set(i, e);
      const im = new Image(); im.onload = () => { const gl = this.gl; e.t = Rollo.prototype.textura.call(this); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); this.alListo() }; im.onerror = () => setTimeout(() => this.m.delete(i), 2000); this.ruta(k).then(u => { im.src = u; if (u.startsWith('blob')) im.addEventListener('load', () => URL.revokeObjectURL(u)) }, () => setTimeout(() => this.m.delete(i), 2000)) }
    for (const [i, e] of this.m) if (Math.abs(i / this.P - k0) > 6 && e.t) { this.gl.deleteTexture(e.t); this.m.delete(i) }
  }
  cierra() { for (const e of this.m.values()) e.t && this.gl.deleteTexture(e.t) }
}


const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search);
const cv = $('#peli'), casa = $('.casa'), nombre = $('#nombre'), legal = $('#legal'), els = [...document.querySelectorAll('.bestia')];
const calma = matchMedia('(prefers-reduced-motion: reduce)');
if (!casa.firstChild) casa.innerHTML = `<svg viewBox="6 8 176 74" aria-hidden="true">${LOGO.map((d, i) => `<path pathLength="1" style="--i:${i}" d="${d}"/>`).join('')}</svg>`;
const lim = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => (x = lim((x - a) / (b - a), 0, 1), x * x * (3 - 2 * x));

const VS = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D A,B,M;            // dos fotogramas vecinos y la miniatura (para la bruma y mientras carga)
uniform float mz,t,viva,nitido,luzM,esc,px;uniform vec4 rec;uniform vec2 res;uniform vec4 mA,mB;uniform vec4 ella,bes;uniform float alien,ang;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.28+n(p*4.3+3.)*.17;}
vec3 mini(vec2 u){u=clamp(u,.012,.988);return mix(texture(M,mA.xy+u*mA.zw).rgb,texture(M,mB.xy+u*mB.zw).rgb,mz);}
// copos: capas de celdas; el viento los estira y los tumba. Cada uno con su velocidad y su giro
float copos(vec2 p,float s,float vel,float lar,float gro,float cant){
  p*=s;p+=vec2(-t*vel,t*vel*ang)+vec2(0.,.25*sin(t*.4+p.x*.3));vec2 i=floor(p),f=fract(p)-.5;float r=h(i+s);if(r>cant)return 0.;
  float k=h(i+1.7);vec2 c=(vec2(h(i+3.1),h(i+7.7))-.5)*vec2(.3,.7);c.y+=.08*sin(t*(1.+k*3.)+k*40.);
  float g=ang+(h(i+5.3)-.5)*.45;vec2 d=f-c;d=mat2(cos(g),sin(g),-sin(g),cos(g))*d;float l=lar*(.35+k)*mix(.8,.45,smoothstep(.04,.2,ang));
  d.x-=clamp(d.x,-l,l);return smoothstep(gro,gro*.1,length(d))*(.18+.82*k*k);}
void main(){
  vec2 q=vec2(v.x,1.-v.y),u=rec.xy+q*rec.zw;float asp=res.x/res.y;
  // viento en la ropa y el pelo de ella: el bajo y la melena ondean, los pies no se mueven
  vec2 d=(u-ella.xy)/ella.zw;float en=exp(-dot(d*vec2(.95,.8),d*vec2(.95,.8))*1.1);float bajo=smoothstep(-.1,.75,d.y)*smoothstep(1.02,.8,d.y),alto=smoothstep(-.35,-.75,d.y)*.5;
  float rf=.6+.4*sin(t*.43)*sin(t*.31+1.);
  u.x+=viva*en*ella.z*rf*(bajo*(.075*sin(t*2.3-d.y*4.)+.035*sin(t*5.1-d.y*7.))+alto*(.05*sin(t*3.1-d.y*6.)));
  // la bestia respira
  vec2 b=(u-bes.xy)/bes.zw;float eb=exp(-dot(b,b)*1.3);u.y+=bes.w*eb*b.y*(-.016*viva*sin(t*1.15)-.05*alien);
  vec3 nit=mix(texture(A,u).rgb,texture(B,u).rgb,mz),bor=mini(u);vec3 c=mix(bor,nit,nitido);
  // bruma que deriva: arrastra el color de su zona, así no ensucia los negros
  float y=u.y;vec2 w=vec2(u.x*asp*rec.w/max(rec.z,.01),u.y);w=mat2(.89,-.45,.45,.89)*w;
  float br=fb(vec2(w.x*2.2-t*.045,w.y*5.+t*.012)+fb(w*3.+t*.03)*.9);float hz=smoothstep(.12,.42,y)*smoothstep(.98,.6,y);
  vec3 cb=bor;float lu=dot(cb,vec3(.3,.59,.11));
  float k=(br-.42)*viva*hz;float fig=1.-.85*en;
  c=mix(c,cb+.05*lu,clamp(k*1.1,0.,.32)*fig);c*=1.+k*.16*fig;
  // ventisca a ras de nieve
  float vt=fb(vec2(w.x*3.-t*.34,w.y*13.+1.6*fb(w*4.-vec2(t*.2,0.))));c+=viva*smoothstep(.55,.85,vt)*smoothstep(.55,.95,y)*(.006+.12*lu)*fig;
  vec2 p=vec2(q.x*asp,-q.y);p*=res.y/900.;
  float s=copos(p,34.,6.2,.22,.040*max(1.,px),.24)*.45+copos(p+3.,19.,5.,.20,.032,.26)*.75+copos(p+6.,12.,4.1,.15,.024,.20)*.85+copos(p+9.,7.5,3.2,.10,.018,.13)*.9+copos(p+5.,3.4,2.1,.05,.040,.05)*.18;
  float l=dot(c,vec3(.3,.59,.11));c+=viva*s*(vec3(.985,.975,.95)-c)*mix(.7,1.,smoothstep(.75,.25,l))*mix(.28,1.,smoothstep(.02,.16,l));
  float g=h(gl_FragCoord.xy+floor(t*12.)*vec2(17.3,9.1))+h(gl_FragCoord.xy*1.01+floor(t*12.)*vec2(5.1,13.7))-1.;
  c+=g*(.026+.022*(1.-abs(l*2.-.8)));
  o=vec4(c*luzM,1.);}`;

const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
let enc = null, encDe = '', bor = null;
let P, U = {}, mini = null, rollo = null, ind = null, cam = '', W = 0, H = 0, dprMax = 2;

function prepara() {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(o)); return o };
  P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P); gl.useProgram(P);
  U = {}; for (let i = 0; i < gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(P, i).name; U[n] = gl.getUniformLocation(P, n) }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1); gl.uniform1i(U.M, 2); gl.activeTexture(gl.TEXTURE3);
}
function tamano() {
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, dprMax); let w = r.width * dpr, h = r.height * dpr; const k = Math.min(1, Math.sqrt(2.6e6 / (w * h)));
  w = Math.round(w * k); h = Math.round(h * k); if (w === W && h === H) return; W = cv.width = w; H = cv.height = h; sucio = true;
}
let hay = ['H'], sinGrande = false;                    // versiones que existen: H y V; Hg es la horizontal grande
const elige = () => hay.includes('V') && innerWidth / cv.clientHeight < .82 ? 'V' : 'H';
const carga = {};
async function trae(c) {
  for (let k = 0; ; k++) {
    try {
      const r = await fetch(`datos/${c}/indice.json`); if (!r.ok) throw r.status;
      const i = await r.json(); i.n = Math.min(i.n, FIN + 1); const im = new Image(), b = await fetch(`datos/${c}/borrador.webp`); if (!b.ok) throw b.status; const u = im.src = URL.createObjectURL(await b.blob()); await im.decode(); URL.revokeObjectURL(u); return [i, im];          // como dato, no como enlace: vale también en un marco aislado
    } catch { await new Promise(s => setTimeout(s, Math.min(8000, 500 * 2 ** k))) }
  }
}
let turno = 0, puesta = null;
const pon = c => c === cam ? puesta : (puesta = ponla(c));
async function ponla(c) {
  cam = c; const yo = ++turno;
  const [i, im] = await (carga[c] ||= trae(c)); if (yo !== turno) return puesta;
  const vale = !Q.has('fijas') && await Rollo.vale(i); if (yo !== turno) return puesta;
  rollo?.cierra(); rollo2?.cierra(); rollo2 = null; monta(i, im);
  rollo = new (vale ? Rollo : Fijas)(gl, `datos/${c}`, ind, { alListo: () => { sucio = true } }); ultima = null; nit = 0; sucio = true;
}
function monta(i, im) {
  ind = i; encDe = ''; gl.deleteTexture(mini); mini = Rollo.prototype.textura.call({ gl }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
  ind.hoja = [im.naturalWidth, im.naturalHeight]; const c = document.createElement('canvas'); [c.width, c.height] = ind.hoja; const x = c.getContext('2d'); x.drawImage(im, 0, 0); bor = x.getImageData(0, 0, ...ind.hoja).data;
}
// en pantallas grandes y con el aparato desahogado se pasa a la versión grande; si no puede con ella, se vuelve
let rollo2 = null, sube = false, bien = 0;
async function mejora(dt) {
  if (rollo.fijas || sube) return;
  if (cam === 'Hg') { if (rollo.stat.fot > 60 && (rollo.msF > 22 || rollo.solo && Math.abs(rollo.vel) < 40)) { bien -= dt; if (bien < -1.5) { sinGrande = true; const c = 'H'; cambia(c) } } else bien = Math.min(0, bien + dt); return }
  if (sinGrande || cam !== 'H' || !hay.includes('Hg') || H < 700) return;
  bien = rollo.stat.fot > 60 && rollo.msF < 9 && lento < .02 && rollo.todo ? bien + dt : 0; if (bien > 1) cambia('Hg');
}
// el cambio es invisible: la otra versión se prepara aparte y entra cuando ya tiene el fotograma que se está viendo
async function cambia(c) {
  sube = true; bien = 0; const yo = turno, [i, im] = await (carga[c] ||= trae(c)); if (yo !== turno || !await Rollo.vale(i)) { sube = false; return }
  const r2 = rollo2 = new Rollo(gl, `datos/${c}`, i, {});
  const mira = () => { if (yo !== turno || rollo2 !== r2) { sube = false; return } r2.mira(Math.round(f), 0, 0); if (Math.abs(obj - f) < .5 && r2.dame(Math.floor(f)) && (c === 'H' || r2.todo)) { rollo.cierra(); rollo = r2; r2.alListo = () => { sucio = true }; rollo2 = null; cam = c; ultima = null; monta(i, im); sucio = true; sube = false } else setTimeout(mira, 60) }; mira();
}

// ---- el tiempo de la película
let f = 0, obj = 0, dir = 1, quieto = 0, yAnt = 0, T = 0, ant = 0, sucio = true, nit = 0, ultima = null, entra = 0, caricia = 0, sobre = null, lento = .016, n = 0, poseA = 0, poseB = 0, fundido = 1;
const maxY = () => document.documentElement.scrollHeight - cv.clientHeight;      // la barra de Safari no mueve la película
// INI, en carga.js                        // se empieza aquí: en el 0 una ráfaga la tapa
const sitio = alSitio;
const quiere = () => deSitio(scrollY / Math.max(1, maxY()));
let resto = 0, qAnt = null;           // lo que ella adelanta al terminar el paso: se gasta con la rueda, así que nunca vuelve atrás
// al soltar, ella termina el paso: la película sigue hasta el siguiente fotograma con los dos pies en la nieve
function apoyo(x) {
  if (x < INI + 2 || x >= FIN) return x; const a = ind.apoyos; if (dir > 0 && x > 795) return FIN;
  if (dir > 0) { for (const p of a) if (p - 1 >= x) return p - 1; return x } for (let i = a.length - 1; i >= 0; i--) if (a[i] - 1 <= x) return a[i] - 1; return x;
}
function avanza(dt) {
  const y = scrollY; if (Math.abs(y - yAnt) > .5) { dir = Math.sign(y - yAnt); yAnt = y; quieto = 0 } else quieto += dt;
  const q = quiere(), f0 = f;
  if (calma.matches) {
    // sin travelling: poses quietas cada dos segundos, con un fundido corto
    const p = Math.round(q / 47.95) * 47.95; if (Math.round(p) !== poseB) { poseA = poseB; poseB = Math.round(p); fundido = 0 } fundido = Math.min(1, fundido + dt / .35); f = poseB; return f !== f0 || fundido < 1;
  }
  if (qAnt === null) qAnt = q;
  const dq = Math.abs(q - qAnt); qAnt = q;
  if (dq) resto = Math.sign(resto) * Math.max(0, Math.abs(resto) - dq * .5);
  else if (quieto > .14) { const p = apoyo(q + resto); if (Math.abs(p - q) <= 14) resto = p - q }
  obj = lim(q + resto, INI, ind.n - 1);
  const d = obj - f;
  if (quieto > .14 && Math.abs(d) < 16) f += Math.sign(d) * Math.min(Math.abs(d), dt * 24 * lim(Math.abs(d) / 5, .12, 1));    // termina el paso a su velocidad real
  else f += d * (1 - Math.exp(-dt * 7.5));
  if (Math.abs(obj - f) < .01) f = obj; return f !== f0;
}
const caja = (n, f) => {
  const a = ind.sitio[n], k = f / ind.paso, i = lim(Math.floor(k), 0, a.length - 2), x = a[i], z = a[i + 1]; if (!x && !z) return null; if (!x || !z) return (x || z).slice(0, 4).concat(0);
  return x.map((v, j) => v + (z[j] - v) * lim(k - i, 0, 1));
};
// la inclinación de la ventisca en la película: cae hacia la derecha y se tumba cuando arrecia
const viento = f => { const k = [[0, .24], [430, .22], [560, .18], [740, .03], [840, .05], [959, .16]]; let i = 1; while (i < k.length - 1 && k[i][0] < f) i++; const [a, b] = [k[i - 1], k[i]]; return a[1] + (b[1] - a[1]) * lim((f - a[0]) / (b[0] - a[0]), 0, 1) };
// si hay que recortar, se sigue a ella y a la bestia. Se calcula entero y se suaviza una vez: sin tirones al pasar de una a otra
const dentro = (x, r, a, z) => { const m = Math.max(0, Math.min(.07 * r, (r - (z - a)) / 2)); return lim(Math.min(Math.max(x, z + m - r), a - m), 0, 1 - r) };

// luz que hay bajo un rótulo, medida en el borrador con el recorte real de esta pantalla
function luzEn(rec, x, y, w, h, f) {
  const [mw, mh, mc] = ind.mini, m = lim(Math.round(f / ind.pmini), 0, Math.ceil(ind.n / ind.pmini) - 1), px = (u, v) => { const i = (Math.floor(m / mc) * mh + lim(Math.floor(v * mh), 0, mh - 1)) * ind.hoja[0] + m % mc * mw + lim(Math.floor(u * mw), 0, mw - 1); return bor[i * 4 + 1] / 255 };
  let s = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) s += px(rec[0] + (x + w * (i + .5) / 6) * rec[2], rec[1] + (y + h * (j + .5) / 4) * rec[3]); return s / 24;
}
function encuadre(rw, rh) {
  const de = `${ind.ancho}x${ind.alto} ${rw.toFixed(3)} ${rh.toFixed(3)}`, N = ind.n;
  if (de !== encDe) {
    encDe = de; const X = [new Float32Array(N), new Float32Array(N)], S = 12, K = 3 * S, g = Array.from({ length: 2 * K + 1 }, (_, i) => Math.exp(-.5 * ((i - K) / S) ** 2)), sg = g.reduce((a, b) => a + b);
    for (let n = 0; n < N; n++) {
      const e = caja('CAMINANTE', n) || [.4, .5, .5, .8, 1], bs = [];
      for (const k in ind.bestias) { const c = caja(k, n), v = ind.bestias[k].visible; if (!c) continue; const w = ss(.02, .35, c[4]) * ss(v[0] - 40, v[0] + 10, n) * (1 - ss(v[1] - 10, v[1] + 40, n)); if (w > 0) bs.push([c, w]) }
      [rw, rh].forEach((r, k) => {
        let c = (e[k] + e[k + 2]) / 2 * .75 + .125, q = 0, W = 0;
        // entran las dos si caben; si no, se busca a la bestia, pero sin perderla a ella
        for (const [b, w] of bs) { const a = Math.min(e[k], b[k]), z = Math.max(e[k + 2], b[k + 2]), l = ss(r * .9, r * 1.3, z - a); q += w * ((a + z) / 2 * (1 - l) + (b[k] + b[k + 2]) / 2 * l); W += w }
        if (W) c = c * (1 - Math.min(1, W)) + q / Math.max(1, W); X[k][n] = dentro(lim(c - r / 2, 0, 1 - r), r, e[k], e[k + 2]);
      });
    }
    enc = X.map((x, k) => x.map((_, n) => { let s = 0; for (let i = -K; i <= K; i++) s += x[lim(n + i, 0, N - 1)] * g[i + K]; const e = caja('CAMINANTE', n); return e ? dentro(s / sg, k ? rh : rw, e[k], e[k + 2]) : s / sg }));
  }
  const i = Math.min(N - 2, Math.floor(f)), t = f - i; return enc.map(x => x[i] + (x[i + 1] - x[i]) * t);
}
const u4 = (l, a) => gl.uniform4f(l, a[0], a[1], a[2], a[3]);
function pinta() {
  const asp = W / H, ai = ind.ancho / ind.alto, rw = Math.min(1, asp / ai), rh = Math.min(1, ai / asp);
  const i = Math.floor(f), j = Math.min(ind.n - 1, i + 1); let mz = f - i, A = null, B = null, fv = f;
  if (calma.matches) { A = rollo.dame(poseA); B = rollo.dame(poseB); mz = A ? ss(0, 1, fundido) : 1; A ||= B; if (!B && ultima) [A, B, mz] = ultima }
  else if (rollo.fijas) { const p = rollo.P; A = rollo.dame(i); B = rollo.dame(Math.min(ind.n - 1, i + p)) || A; mz = ss(.15, .85, (f % p) / p) }
  else { const c = rollo.cerca(f); if (c) { [A, B, mz] = [rollo.dame(c[0]), rollo.dame(c[1]), c[2]]; fv = c[0] + (c[1] - c[0]) * mz; rollo.vistos = c } }       // lo nítido más cercano; el borrador, solo antes del primero
  muestra = A ? fv : null;
  { const f = fv; pintaEn(f, A, B, mz, rw, rh) }
}
let muestra = null;
function pintaEn(f, A, B, mz, rw, rh) {
  const e = caja('CAMINANTE', f) || [.4, .5, .5, .8, 1]; let b = null, quien = null;
  for (const k in ind.bestias) { const c = caja(k, f), v = ind.bestias[k].visible; if (c && c[4] > .06 && f + 1 >= v[0] && f + 1 <= v[1]) { b = c; quien = k } }
  const [x0, y0] = encuadre(rw, rh), rec = [x0, y0, rw, rh];
  if (A) ultima = [A, B, mz]; nit = A ? Math.min(1, nit + .2) : 0;
  gl.viewport(0, 0, W, H);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A || mini); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B || A || mini); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, mini); gl.activeTexture(gl.TEXTURE3);
  const [mw, mh, mc] = ind.mini, km = f / ind.pmini, m0 = lim(Math.floor(km), 0, Math.ceil(ind.n / ind.pmini) - 1), m1 = Math.min(m0 + 1, Math.ceil(ind.n / ind.pmini) - 1), cel = m => [m % mc * mw / ind.hoja[0], Math.floor(m / mc) * mh / ind.hoja[1], mw / ind.hoja[0], mh / ind.hoja[1]];
  u4(U.mA, cel(m0)); u4(U.mB, cel(m1)); u4(U.rec, rec);
  gl.uniform1f(U.mz, nit > 0 ? mz : km - m0); gl.uniform1f(U.t, T); gl.uniform1f(U.viva, calma.matches ? 0 : 1); gl.uniform1f(U.nitido, nit); gl.uniform1f(U.luzM, ss(0, 1, entra)); gl.uniform1f(U.px, 1.4 / Math.max(1, H / cv.clientHeight)); gl.uniform1f(U.alien, caricia); gl.uniform1f(U.ang, viento(f)); gl.uniform2f(U.res, W, H);
  gl.uniform4f(U.ella, (e[0] + e[2]) / 2, (e[1] + e[3]) / 2, Math.max(.01, (e[2] - e[0]) / 2), Math.max(.02, (e[3] - e[1]) / 2));
  if (b) gl.uniform4f(U.bes, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2, (b[3] - b[1]) / 2); else gl.uniform4f(U.bes, -9, -9, 1, 0.0001);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  rotula(rec, b, quien, f);
}
let nomAct = '', oscL = null, oscN = null;
function rotula(rec, b, quien, f) {
  const w = cv.clientWidth, h = cv.clientHeight, L = [luzEn(rec, .05, .02, 130 / w, 60 / h, f), luzEn(rec, .04, 1 - 40 / h, 60 / w, 24 / h, f)];
  // con histéresis, para que no parpadee cuando el fondo está a medias
  const osc = (v, a) => a === null ? v > .46 : a ? v > .45 : v > .52;
  const l = osc(L[0], oscL), m = osc(L[1], oscN); if (l !== oscL) casa.classList.toggle('oscuro', oscL = l); if (m !== oscN) nombre.classList.toggle('oscuro', oscN = m);
  for (const e of els) {
    const s = e.dataset.b === quien; e.classList.toggle('esta', s); if (!s) { if (document.activeElement !== e && e.style.transform) e.style.cssText = ''; continue }
    let x0 = (b[0] - rec[0]) / rec[2] * w, x1 = (b[2] - rec[0]) / rec[2] * w, y0 = (b[1] - rec[1]) / rec[3] * h, y1 = (b[3] - rec[1]) / rec[3] * h; const p = 6;
    x0 = lim(x0 - p, 0, w); x1 = lim(x1 + p, 0, w); y0 = lim(y0 - p, 0, h); y1 = lim(y1 + p, 0, h); const ww = Math.max(44, x1 - x0), hh = Math.max(44, y1 - y0);
    e.style.transform = `translate(${lim((x0 + x1 - ww) / 2, 0, w - ww).toFixed(1)}px,${lim((y0 + y1 - hh) / 2, 0, h - hh).toFixed(1)}px)`; e.style.width = ww.toFixed(1) + 'px'; e.style.height = hh.toFixed(1) + 'px';
  }
  legal.classList.toggle('esta', f > FIN - 8);
  const nn = quien ? ind.bestias[quien].nombre : ''; if (nn !== nomAct) { nomAct = nn; if (nn) nombre.textContent = nn; nombre.classList.toggle('esta', !!nn) }
}
let vel = 0, fAnt = 0;
function cuadro(ms) {
  const dt = Math.min(.05, (ms - ant) / 1000 || .016); ant = ms;
  if (ind && rollo && !document.hidden && !gl.isContextLost()) {
    tamano(); const m = avanza(dt); T += dt; if (nit > 0 || entra > 0) entra = Math.min(1, entra + dt / 1.2); else if (T > .05) entra += .01;
    const c0 = caricia; caricia += ((sobre ? .5 + .5 * Math.sin(T * 3) : 0) - caricia) * (1 - Math.exp(-dt * 4));
    const f1 = calma.matches ? poseB : f; vel += ((f1 - fAnt) / dt - vel) * .3; fAnt = f1; rollo.mira(Math.round(f1), Math.abs(obj - f) > .5 ? Math.sign(obj - f) : 0, vel); mejora(dt);
    if (!calma.matches || m || sucio || entra < 1 || nit < 1 || Math.abs(c0 - caricia) > .002) { sucio = false; pinta() }
    // si el aparato no llega, menos píxeles: la película manda
    if (!Q.has('fijo') && ++n > 8) { lento += (dt - lento) * .15; if (lento > .024 && dprMax > .5) { dprMax = Math.max(.5, Math.min(dprMax, devicePixelRatio || 1) * .78); n = 0; lento = .018 } }
  }
  requestAnimationFrame(cuadro);
}

// ---- enlaces: con el tabulador, la película va hasta la bestia
const mejor = k => { const a = ind.sitio[k], v = ind.bestias[k].visible; let m = v[0], s = -1; a.forEach((c, i) => { const x = i * ind.paso, d = v[1] - v[0]; if (c && x >= v[0] + d * .2 && x <= v[1] - d * .35) { const p = c[4] + Math.min(.3, (c[2] - c[0]) * (c[3] - c[1]) * 3); if (p > s) { s = p; m = x } } }); return m };
const ve = (y) => scrollTo({ top: y, behavior: calma.matches ? 'auto' : 'smooth' });
let raton = false; addEventListener('pointerdown', () => raton = true, true); addEventListener('keydown', () => raton = false, true);
if (window.top !== window) for (const e of els) if (e.href) { e.target = '_blank'; e.rel = 'noopener' }          // dentro de un marco, el enlace se abre fuera
for (const e of els) {
  e.addEventListener('focus', () => { if (!raton && ind) ve(sitio(mejor(e.dataset.b)) * maxY()) });
  e.addEventListener('pointerenter', () => sobre = e); e.addEventListener('pointerleave', () => sobre = null);
  // sin página todavía: respira hondo y ya está
  if (!e.href) { const t = ev => { ev.preventDefault(); sobre = e; setTimeout(() => { if (!e.matches(':hover')) sobre = null }, 1400) }; e.addEventListener('click', t); e.addEventListener('keydown', ev => ev.key === 'Enter' && t(ev)) }
}
casa.addEventListener('click', ev => { ev.preventDefault(); ve(0) });
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); rollo && (rollo.muerto = true); rollo2 = null; turno++; sube = false });
cv.addEventListener('webglcontextrestored', () => { prepara(); mini = null; rollo = null; const c = cam; cam = ''; pon(c) });
// al girar el teléfono cambia la cámara, no el momento
let largo = 0; const situa = p => { largo = maxY(); scrollTo(0, p * largo); resto = 0; qAnt = quiere(); yAnt = scrollY; sucio = true };
addEventListener('resize', () => { if (!ind) { if (cam) pon(elige()); return } const p = ind ? sitio(obj) : 0, c = elige(); if (c !== cam[0]) pon(c).then(() => situa(p)); if (Math.abs(maxY() - largo) > 2) situa(p); sucio = true });
calma.addEventListener('change', () => sucio = true);

// al volver de Legal se sigue donde se estaba
const nota = () => { try { const m = maxY(); if (m > 1) sessionStorage.peli = lim(scrollY / m, 0, 1) } catch {} }, vuelve = () => { try { const p = +sessionStorage.peli, t = performance.getEntriesByType('navigation')[0]?.type; if (p > 0 && t === 'back_forward' && scrollY < 2) scrollTo(0, p * maxY()) } catch {} };
addEventListener('pagehide', nota);
addEventListener('visibilitychange', () => document.hidden || rollo?.reanima?.());
if (gl) { prepara(); fetch('datos/hay.json').then(r => r.json()).then(h => { hay = h }, () => {}).then(() => pon(elige())).then(() => { vuelve(); largo = maxY(); f = obj = quiere(); poseA = poseB = Math.round(Math.round(f / 47.95) * 47.95); if (calma.matches) f = poseB; yAnt = scrollY; requestAnimationFrame(cuadro) }) }
else { cv.outerHTML = `<img id="peli" alt="" src="datos/portada.webp" style="object-fit:cover">`; $('#largo').style.height = 0; legal.classList.add('esta') }
window.__peli = { get estado() { return { f, obj, nit, muestra, cam, W, H, msF: rollo?.msF, solo: rollo?.solo, lento, stat: rollo?.stat, tramos: rollo?.tramos?.filter(x => x?.byteLength).length, nomAct } }, para(x) { resto = 0; scrollTo(0, sitio(x) * maxY()); qAnt = quiere(); f = obj = x; quieto = 0; sucio = true }, tiempo(x) { T = x } };

