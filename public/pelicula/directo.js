import * as SH from './sombras.js?v=7b1cce02';
import * as CA from './carga.js?v=c1a0b71c';
import { aVideo, guarda } from './respaldo.js?v=0d49496d';
import { DATOS } from './huellas.js?v=752d0bc7';
import { creaPaso } from './paso.js?v=0a3fcd39';
import { creaMelena } from './melena.js?v=511513f1';
const { NL, NLUZ } = SH, $ = s => document.querySelector(s), Q = new URLSearchParams(location.search);
const lim = (x, a, b) => Math.min(b, Math.max(a, x)), mez = (a, b, t) => a + (b - a) * t;
const cv = $('#peli'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: Q.has('f') });
if (!gl) throw Error('sin WebGL2');
if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw Error('sin lienzos de precisión media'); const ANI = gl.getExtension('EXT_texture_filter_anisotropic');
const MOVIL = Math.min(screen.width, screen.height) < 600;

// ------------------------------------------------------------------ datos
const obrero = new Worker(new URL('./obrero.js?v=530d6473', import.meta.url)), espera_ = new Map(); let turno = 0;          // descomprime y prepara fuera del hilo de la página
obrero.onmessage = ({ data: [id, o, mal] }) => { const [a, b] = espera_.get(id); espera_.delete(id); o ? a(o) : b(Error(mal)); }; obrero.onerror = e => { for (const [, b] of espera_.values()) b(Error('obrero: ' + e.message)); espera_.clear(); };
const abre = (n, b) => new Promise((a, m) => { espera_.set(++turno, [a, m]); obrero.postMessage([turno, n, b]); }), trae = async n => abre(n, await CA.trae(n)), { respira } = CA;

// ------------------------------------------------------------------ ayudas de WebGL
const MEM = {}; let dibujos = 0, triang = 0;
function programa([vs, fs], n) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); p[t] = h; }
  gl.linkProgram(p); p.n = n; return p;
}
function lista(p) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(p.n + ': ' + [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map(t => gl.getShaderInfoLog(p[t])).join(' ') + gl.getProgramInfoLog(p));
  p.u = {}; let k = 0; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i), m = a.name.replace('[0]', ''), l = gl.getUniformLocation(p, a.name); p.u[m] = [l, a.type, a.size, /SAMPLER/.test(NOM[a.type]) ? k++ : -1]; }
}
const NOM = {}; for (const k of ['SAMPLER_2D', 'SAMPLER_3D', 'UNSIGNED_INT_SAMPLER_2D']) NOM[gl[k]] = k;
const PON = { [gl.FLOAT]: 'uniform1fv', [gl.FLOAT_VEC2]: 'uniform2fv', [gl.FLOAT_VEC3]: 'uniform3fv', [gl.FLOAT_VEC4]: 'uniform4fv', [gl.INT]: 'uniform1iv' };
const uno = new Float32Array(1), unoI = new Int32Array(1);
let U = {};                                              // uniformes comunes del fotograma
function usa(p, extra) {
  gl.useProgram(p);
  for (const n in p.u) {
    const [l, t, , s] = p.u[n], v = extra && n in extra ? extra[n] : U[n]; if (v === undefined) throw Error(p.n + ' sin ' + n);
    if (s >= 0) { gl.activeTexture(gl.TEXTURE0 + s); gl.bindTexture(v.t, v); gl.uniform1i(l, s); }
    else if (t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v);
    else if (typeof v === 'number') { if (t === gl.INT) { unoI[0] = v; gl.uniform1iv(l, unoI); } else { uno[0] = v; gl.uniform1fv(l, uno); } }
    else gl[PON[t]](l, v);
  }
}
const FOR = { R8: ['RED', 'UNSIGNED_BYTE', 1], R16F: ['RED', 'FLOAT', 2], RG16F: ['RG', 'HALF_FLOAT', 4], RGBA16F: ['RGBA', 'HALF_FLOAT', 8], RGBA8: ['RGBA', 'UNSIGNED_BYTE', 4], RGBA32F: ['RGBA', 'FLOAT', 16], RG16UI: ['RG_INTEGER', 'UNSIGNED_SHORT', 4] };
function textura(n, f, w, h, d, datos, { filtro = gl.LINEAR, borde = gl.CLAMP_TO_EDGE, niveles = 1 } = {}) {
  const t = gl.createTexture(), T = t.t = d ? gl.TEXTURE_3D : gl.TEXTURE_2D, [a, b, k] = FOR[f]; gl.bindTexture(T, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  if (d) gl.texStorage3D(T, 1, gl[f], w, h, d); else gl.texStorage2D(T, niveles, gl[f], w, h);
  if (datos) d ? gl.texSubImage3D(T, 0, 0, 0, 0, w, h, d, gl[a], gl[b], datos) : gl.texSubImage2D(T, 0, 0, 0, w, h, gl[a], gl[b], datos);
  gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, filtro); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, niveles > 1 ? gl.LINEAR_MIPMAP_LINEAR : filtro); for (const e of ['S', 'T', 'R']) gl.texParameteri(T, gl['TEXTURE_WRAP_' + e], borde);
  t.w = w; t.h = h; t.d = d; t.f = f; t.niveles = niveles; MEM[n] = w * h * (d || 1) * k * (niveles > 1 ? 4 / 3 : 1); return t;
}
let abierto = false, prisa = false;                                     // lo grande sube por franjas y se cede un cuadro entre medias: 1 MB antes de abrir, un cuarto con la película en marcha
async function sube2D(n, f, w, h, datos, op) {
  const t = textura(n, f, w, h, 0, null, op), [a, b] = FOR[f], c = datos.length / w / h; for (let y = 0; y < h;) { const m = Math.min(h - y, Math.max(8, (abierto && !prisa ? 1 << 18 : 1 << 20) / (w * c * datos.BYTES_PER_ELEMENT) | 0)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, m, gl[a], gl[b], datos.subarray(y * w * c, (y + m) * w * c)); y += m; await respira(); }
  if (op?.niveles > 1) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); if (ANI) gl.texParameteri(gl.TEXTURE_2D, ANI.TEXTURE_MAX_ANISOTROPY_EXT, 8); await respira(); } return t;
}
const marcos = () => { const f = gl.createFramebuffer(); return f; };
function lienzo(t, capa) {                               // marco sobre una textura 2D, o sobre cuatro rebanadas de una 3D
  const f = marcos(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  if (capa === undefined) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  else { const b = []; for (let i = 0; i < 4; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, t, 0, capa + i); b.push(gl.COLOR_ATTACHMENT0 + i); } gl.drawBuffers(b); }
  f.w = t.w; f.h = t.h; return f;
}
const rebanadas = t => Array.from({ length: t.d / 4 }, (_, i) => lienzo(t, i * 4));
const vacio = gl.createVertexArray();
function todo(p, f, extra) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (f) gl.viewport(0, 0, f.w, f.h); usa(p, extra); gl.bindVertexArray(vacio); gl.drawArrays(gl.TRIANGLES, 0, 3); dibujos++; }
function malla(n, ats, ind) {                            // ats: [datos o buffer, tamaño, tipo, normalizado, paso, desplazamiento, por instancia, entero]
  const v = gl.createVertexArray(); gl.bindVertexArray(v); v.b = []; let m = 0; const ya = new Map();
  ats.forEach(([d, s, t, no, st = 0, of = 0, ins = 0, ent = 0], i) => { let b = ya.get(d); if (!b) { b = gl.createBuffer(); ya.set(d, b); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (d.cabe) { gl.bufferData(gl.ARRAY_BUFFER, d.cabe, gl.STATIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); } else gl.bufferData(gl.ARRAY_BUFFER, d, d.vivo ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); m += d.cabe || d.byteLength; } else gl.bindBuffer(gl.ARRAY_BUFFER, b); v.b.push(b);
    gl.enableVertexAttribArray(i); ent ? gl.vertexAttribIPointer(i, s, t, st, of) : gl.vertexAttribPointer(i, s, t, no, st, of); if (ins) gl.vertexAttribDivisor(i, 1); });
  if (ind) { const b = v.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ind, gl.STATIC_DRAW); m += ind.byteLength; v.n = ind.length; v.i = ind instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT; }
  gl.bindVertexArray(null); MEM[n] = m; return v;
}
const pinta = v => { gl.bindVertexArray(v); gl.drawElements(gl.TRIANGLES, v.n, v.i, 0); dibujos++; triang += v.n / 3; };
const repite = (v, modo, n, m) => { gl.bindVertexArray(v || vacio); gl.drawArraysInstanced(modo, 0, n, m); dibujos++; triang += modo === gl.TRIANGLE_STRIP ? (n - 2) * m : 0; };

// ------------------------------------------------------------------ calidad
// se adapta sola: primero la resolución, luego la bruma y el pelo. ?calidad=0..4 la fija
const NIVELES = [{ alto: 540, ms: 0, lat: [96, 54], pasos: 48, pelo: .5, hijos: 2, motas: 24000, heb: 4, suave: .6 }, { alto: 720, ms: 2, lat: [128, 72], pasos: 56, pelo: .6, hijos: 2, motas: 36000, heb: 5, suave: .5 },
  { alto: 900, ms: 4, lat: [240, 135], pasos: 88, pelo: 1, hijos: 3, motas: 60000, heb: 12, suave: .25 }, { alto: 1440, ms: 4, lat: [320, 180], pasos: 88, pelo: 1, hijos: 4, motas: 60000, heb: 16, suave: .16 },
  { alto: 2160, ms: 2, lat: [384, 216], pasos: 88, pelo: 1, hijos: 5, motas: 60000, heb: 22, suave: .12 }];          // solo en ordenador: la densidad real de la pantalla
let nivel = +(Q.get('calidad') ?? (MOVIL ? 1 : 2)); const FIJA = Q.has('calidad') || Q.has('f');

// ------------------------------------------------------------------ montaje
const P = {}, KH = gl.getExtension('KHR_parallel_shader_compile'), datos = Object.fromEntries(['guion', 'terreno', 'aire', 'ella'].map(n => [n, trae(n)])); for (const n in datos) datos[n].catch(() => {}); Promise.all(Object.values(datos)).then(() => CA.marca('datos'), () => {});
// los programas, de pocos en pocos y sin preguntar por uno que no está: el logo sigue moviéndose
const programas = (async () => {
  const cola = Object.keys(SH).filter(n => Array.isArray(SH[n])), n = cola.length, van = []; let k = 0;
  while (cola.length || van.length) { const t = performance.now(); while (cola.length && van.length < (KH ? 6 : 1) && performance.now() - t < 6) { const x = cola.shift(); van.push(programa(SH[x], x)); gl.flush(); } await respira(); for (let p; (p = van[0]) && performance.now() - t < 24 && (!KH || gl.getProgramParameter(p, KH.COMPLETION_STATUS_KHR));) { lista(p); P[p.n] = p; van.shift(); CA.avisa('prog', ++k / n); if (!KH) break; } }
  CA.marca('programas');
})(); programas.catch(() => {});
const gui = await datos.guion, ter = await datos.terreno, T = {};
const M = {
  ladera: malla('ladera', [[ter.v, 4, gl.UNSIGNED_SHORT, true]], ter.t), sierra: malla('sierra', [[ter.vs, 4, gl.UNSIGNED_SHORT, true]], ter.ts),
}; ter.v = ter.t = ter.vs = ter.ts = null;
if (Q.has('copos')) { const { copos } = await trae('copos'); M.copos = malla('copos', [[copos, 4, gl.UNSIGNED_SHORT, true, 20, 0, 1], [copos, 4, gl.UNSIGNED_SHORT, true, 20, 8, 1], [copos, 2, gl.UNSIGNED_SHORT, true, 20, 16, 1]]); }
for (const k of ['cabeza', 'cuerno', 'cuerpo']) for (const c of 'HV') M['so_' + k + '_' + c] = malla('sombra', [[gui[`so_${k}_${c}`], 3, gl.FLOAT, false]], gui['st_' + k]);
function pintaLadera(c, fw) {                            // solo los bloques que quedan por delante de la cámara
  const { bloques: b, cajas: q } = ter.m; gl.bindVertexArray(M.ladera); let a = -1; const si = k => { const x = q[k]; return Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map(e => (x[e & 1 ? 3 : 0] - c[0]) * fw[0] + (x[e & 2 ? 4 : 1] - c[1]) * fw[1] + (x[e & 4 ? 5 : 2] - c[2]) * fw[2])) > 0; };
  for (let k = 0; k <= q.length; k++) { const ve = k < q.length && si(k); if (ve && a < 0) a = k; else if (!ve && a >= 0) { gl.drawElements(gl.TRIANGLES, b[k] - b[a], gl.UNSIGNED_INT, b[a] * 4); dibujos++; triang += (b[k] - b[a]) / 3; a = -1; } }
}
await respira(); const air = await datos.aire;
{ const f = air.m.fino, g = air.m.grueso; if (f[3] !== f[4]) throw Error('relieve fino no cuadrado'); U.rF = [f[0], f[1], 1 / f[2], 1 / f[3]]; U.rG = [g[0], g[1], 1 / g[2], 1 / g[3]];
  T.N = textura('ruido', 'R8', 128, 128, 128, null, { borde: gl.REPEAT }); for (let k = 0; k < 128; k += 64) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, T.N); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, k, 128, 128, 64, gl.RED, gl.UNSIGNED_BYTE, air.ruido.subarray(k * 16384, (k + 64) * 16384)); await respira(); }
  T.hF = await sube2D('relieve', 'R16F', f[3], f[4], air.fino); T.hG = await sube2D('relieve lejos', 'R16F', g[3], g[4], air.grueso); T.pF = await sube2D('penachos', 'R8', f[3], f[4], air.pen); T.AZ = textura('azul', 'R8', 64, 64, 0, air.azul, { filtro: gl.NEAREST }); }
// ---- la luz de la nieve y las bestias. Lo de esta cámara se queda en la gráfica; lo de la otra se suelta
const { FIN } = CA, CLS = Q.has('f') ? gui.m.nieve : Object.fromEntries(['H', 'V'].map(c => [c, CA.claves(c).map(n => +n.slice(8))])), trozos = {}, borra = t => { gl.deleteTexture(t); }, sueltaMalla = v => { v.b.forEach(b => gl.deleteBuffer(b)); v.ib && gl.deleteBuffer(v.ib); gl.deleteVertexArray(v); };
const gris = (n, im) => sube2D(n, 'R8', im.w, im.h, im.d, { niveles: Math.log2(im.w) | 0 });
const nada = textura('nada', 'R8', 1, 1, 0, new Uint8Array(1));
async function ponNieve(d, n) {
  const o = { m: d.m, n: [], cerca: null, lejos: null, limpio: nada };
  for (const k of ['cerca', 'lejos']) if (d[k + '_s']) { o[k] = [await gris(n + k + 's', d[k + '_s']), await gris(n + k + 'c', d[k + '_c'])]; o.n.push(n + k + 's', n + k + 'c'); }
  if (d.limpio) { o.limpio = textura(n + 'limpio', 'RGBA8', d.limpio.w, d.limpio.h, 0, d.limpio.d); o.n.push(n + 'limpio'); }
  o.suelta = () => { [...(o.cerca || []), ...(o.lejos || []), o.limpio].forEach(t => t !== nada && borra(t)); o.n.forEach(k => delete MEM[k]); }; return o;
}
// tono de la piel, del pelo, de la punta y del canto
const PAL = { bisonte: [.004, .0032, .012, .010], carnero: [.006, .006, .030, .022], cancerbero: [.006, .006, .030, .022], falsa: [0, 0, 0, 0] };
async function ponBestia(d, n) {
  const p = d.m.pelo, o = { d, m: d.m, nh: d.bL.length / 12 / (Math.ceil((d.m.tramo[1] - d.m.tramo[0] + 1) / d.m.paso) + 1), pal: PAL[n] }, W = 2 * Math.PI, [B, per, amp, em, es] = d.m.viento; o.vi = [W / B, W / per, es, B / 12 | 0]; o.vi2 = [amp, em];
  o.bL = d.bL; o.tiene = d.pr.length / 3; o.tieneM = d.mr ? d.mr.length / 3 : 0; if (n + '_2' in DATOS) for (const [k, c] of Object.entries({ pr: 6, pd: 12, ph: 4, pn: 4, pv: 2 })) d[k].cabe = p.asoman * c; if (d.mr) { d.mr.cabe = d.m.motas[2] * 6; d.mh.cabe = d.m.motas[2] * 4; }
  o.piel = malla(n, [[d.bv, 3, gl.UNSIGNED_SHORT, true, 6], [d.bi, 4, gl.UNSIGNED_BYTE, false, 0, 0, 0, 1], [d.bw, 4, gl.UNSIGNED_BYTE, true]], d.bt); await respira();
  o.pelo = malla(n + ' pelo', [[d.pr, 3, gl.UNSIGNED_SHORT, true, 0, 0, 1], [d.pd, 4, gl.BYTE, true, 12, 0, 1], [d.pd, 4, gl.BYTE, true, 12, 4, 1], [d.pd, 4, gl.BYTE, true, 12, 8, 1], [d.ph, 4, gl.UNSIGNED_BYTE, false, 0, 0, 1, 1], [d.pn, 4, gl.BYTE, true, 0, 0, 1], [d.pv, 2, gl.UNSIGNED_BYTE, true, 0, 0, 1]]);
  await respira(); if (d.mr) o.motas = malla(n + ' motas', [[d.mr, 3, gl.UNSIGNED_SHORT, true, 0, 0, 1], [d.mh, 4, gl.UNSIGNED_BYTE, false, 0, 0, 1, 1]]); o.H = textura(n + ' huesos', 'RGBA32F', 3, o.nh, 0, null, { filtro: gl.NEAREST });
  o.suelta = () => { [o.piel, o.pelo, o.motas].forEach(v => v && sueltaMalla(v)); borra(o.H); [n, n + ' pelo', n + ' motas', n + ' huesos'].forEach(k => delete MEM[k]); }; for (const k in d) if (!/^(m|bA|bA_V|ojo.*)$/.test(k)) delete d[k]; return o;
}
async function ponMas(d, n) {                            // la segunda parte del pelo y del enjambre, a continuación de la primera
  const o = trozos[n.slice(0, -2)].o, cola = async (b, x, ya) => { for (let i = 0; i < x.length; i += 1 << 17) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, ya * x.BYTES_PER_ELEMENT + i * x.BYTES_PER_ELEMENT, x, i, Math.min(1 << 17, x.length - i)); await respira(); } };
  for (const [k, i, c] of [['pr', 0, 3], ['pd', 1, 12], ['ph', 4, 4], ['pn', 5, 4], ['pv', 6, 2]]) await cola(o.pelo.b[i], d[k], o.tiene * c); if (d.mr) { await cola(o.motas.b[0], d.mr, o.tieneM * 3); await cola(o.motas.b[1], d.mh, o.tieneM * 4); o.tieneM += d.mr.length / 3; } o.tiene += d.pr.length / 3; return { suelta() {} };
}
const BES = { bisonte: [F0_(), 440], carnero: [430, 740], cancerbero: [678, 960] }; function F0_() { return gui.m.f0; }
function pintaPelo(pr, n, o, com, C, h_, mas) {
  const p = o.m.pelo, cu = Math.min(Math.round(p.asoman * C.pelo), o.tiene), nh = h_ || (n === 'bisonte' ? C.hijos : Math.min(C.hijos + 1, 4)); usa(pr, { ...com, lo: p.lo, hi: p.hi, es: [p.largo, p.radio, p.vuela, p.mece], hijos: nh, grueso: .84 * (n === 'cancerbero' ? 4 : p.cobertura) / nh / (cu / p.asoman) ** .5, ...mas });
  if (o.pelo.hijos !== nh) { o.pelo.hijos = nh; gl.bindVertexArray(o.pelo); for (let k = 0; k < 7; k++) gl.vertexAttribDivisor(k, nh); } repite(o.pelo, gl.TRIANGLE_STRIP, 10, cu * nh);
}
const nomNieve = (c, k) => `nieve_${c}_${String(k).padStart(3, '0')}`;
let fila = Promise.resolve();                            // baja una vez, se prepara en el obrero y sube a la gráfica, de uno en uno
const sube = n => { const t = trozos[n] ||= { n }; return t.o ? Promise.resolve(t.o) : t.va ||= (async () => { try {
  if (n.endsWith('_2')) await sube(n.slice(0, -2)); t.b ||= await CA.trae(n); const d = await abre(n, t.b); fila = fila.catch(() => {}).then(async () => { t.o = await (n.startsWith('nieve') ? ponNieve : n.endsWith('_2') ? ponMas : ponBestia)(d, n); }); await fila; return t.o; } catch (e) { t.falla = performance.now(); throw e; } finally { t.va = null; } })(); };
const falta = (f, cam) => { const CL = CLS[cam]; let i = 0; while (i < CL.length - 2 && CL[i + 1] <= f) i++; return [nomNieve(cam, CL[i]), nomNieve(cam, CL[i + 1]), ...Object.keys(BES).filter(n => f >= Math.max(BES[n][0], n === 'bisonte' ? 150 : 0) && f <= BES[n][1])].filter(n => !trozos[n]?.o); };      // lo imprescindible en f que aún no está
// ella: componentes principales, sumadas en el procesador solo cuando cambia el instante
const fig = await datos.ella, MEL = Q.get('melena') || 'b', guias = MEL === 'b' ? { gm: fig.gmr, gb: fig.gbr } : await trae('melena0'), SG = MEL === 'b' ? 9 : 1, KG = guias.gb.length / guias.gm.length, NE = fig.em.length / 3, KE = fig.eb.length / fig.em.length, NG = fig.gj.length / 2 * 9,  BU = 191, eV = new Float32Array(NE * 6), gV = new Float32Array(NG * 4), eT = new Float32Array(Math.ceil(NE / 128) * 128 * 4); eV.vivo = true;
M.ella = malla('ella', [[eV, 3, gl.FLOAT, false, 24, 0], [eV, 3, gl.FLOAT, false, 24, 12], [fig.etipo, 1, gl.UNSIGNED_BYTE, false]], fig.et);
M.cuello = malla('piel del cuello', [[fig.pi, 1, gl.UNSIGNED_SHORT, false, 0, 0, 1, 1], ...[0, 3, 6].map(o => [fig.po, 3, gl.UNSIGNED_BYTE, true, 9, o, 1])]);
T.Q = textura('melena', 'RGBA32F', 9, NG / 9, 0, gV, { filtro: gl.NEAREST }); T.E = textura('ella sitios', 'RGBA32F', 128, eT.length / 512, 0, eT, { filtro: gl.NEAREST }); T.J = textura('melena vecinas', 'RG16UI', 1, NG / 9, 0, fig.gj, { filtro: gl.NEAREST });
function suma(m, b, c, K, o, paso, n, A) {                // media + componentes, y de sus ejes al mundo (con el origen en sus pies)
  const s = new Float32Array(n * 3); for (let e = 0; e < 3; e++) for (let i = 0; i < n; i++) s[e * n + i] = m[i * 3 + e];
  for (let j = 0, q = 0; j < K; j++) { const w = c[j]; for (let i = 0; i < n * 3; i++) s[i] += b[q++] * w; }
  for (let i = 0, d = 0; i < n; i++, d += paso) { const x = s[i], y = s[n + i], z = s[2 * n + i]; o[d] = A[0] * x + A[1] * y + A[2] * z + A[3]; o[d + 1] = A[4] * x + A[5] * y + A[6] * z + A[7]; o[d + 2] = A[8] * x + A[9] * y + A[10] * z + A[11]; }
}
const gB = new Float32Array(NG * 4), melena = MEL === '0' ? null : creaMelena(NG / 9, MEL === 'a' ? 'a' : 'b'); /* ?melena=0: la de las guías guardadas */
let feElla = -1, enc_ = null;
function* peina(t, dt, nuevo) { const c = peina.f !== feElla; if (!c && !(melena && (nuevo || dt))) return; peina.f = feElla; if (melena) { let t0 = performance.now(); for (const _ of melena.marcha(gB, eV, fig.etipo, t, dt, gV, nuevo, c)) if (calienta && performance.now() - t0 > 10) { yield; t0 = performance.now(); } if (nuevo || !peina.ya) { peina.ya = 1; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.J); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1, NG / 9, gl.RG_INTEGER, gl.UNSIGNED_SHORT, melena.vec); } } else gV.set(gB); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.Q); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 9, NG / 9, gl.RGBA, gl.FLOAT, gV); }
function moverElla(f, i, t, pie) {
  if (f === feElla) return; feElla = f; const g = f - 1, j = Math.floor(g), u = g - j, c = (a, K) => { const p = k => ((j + k) % BU + BU) % BU * K, o = new Float32Array(K), [q, r, s, v] = [-1, 0, 1, 2].map(p); for (let k = 0; k < K; k++) { const A = a[q + k], B = a[r + k], C = a[s + k], D = a[v + k]; o[k] = B + .5 * u * (C - A + u * (2 * A - 5 * B + 4 * C - D + u * (3 * (B - C) + D - A))); } return o; };
  const A = Array.from({ length: 12 }, (_, k) => lee(fig.sitio, 12, i, t, k)); for (let k = 0; k < 3; k++) A[k * 4 + 3] -= pie[k]; suma(fig.em, fig.eb, c(fig.ec, KE), KE, eV, 6, NE, A); suma(guias.gm, guias.gb, c(fig.gc, KG), KG, gB, 4 * SG, NG / SG, A);
  const I = fig.et; for (let k = 0; k < NE; k++) eV[k * 6 + 3] = eV[k * 6 + 4] = eV[k * 6 + 5] = 0;
  for (let k = 0; k < I.length; k += 3) { const a = I[k] * 6, b = I[k + 1] * 6, d = I[k + 2] * 6, x = eV[b] - eV[a], y = eV[b + 1] - eV[a + 1], z = eV[b + 2] - eV[a + 2], u = eV[d] - eV[a], v = eV[d + 1] - eV[a + 1], w = eV[d + 2] - eV[a + 2], p = y * w - z * v, q = z * u - x * w, r = x * v - y * u; for (const e of [a, b, d]) { eV[e + 3] += p; eV[e + 4] += q; eV[e + 5] += r; } }
  for (let k = 0; k < NE; k++) { const a = k * 6; eT[k * 4] = eV[a]; eT[k * 4 + 1] = eV[a + 1]; eT[k * 4 + 2] = eV[a + 2]; }
  gl.bindBuffer(gl.ARRAY_BUFFER, M.ella.b[0]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, eV); gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, T.E); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, eT.length / 512, gl.RGBA, gl.FLOAT, eT);
}

// ------------------------------------------------------------------ lienzos, según pantalla y calidad
let R = null; const suelta = o => { for (const k in o) { const x = o[k]; Array.isArray(x) ? x.forEach(f => gl.deleteFramebuffer(f)) : x instanceof WebGLTexture ? gl.deleteTexture(x) : x instanceof WebGLFramebuffer ? gl.deleteFramebuffer(x) : x instanceof WebGLRenderbuffer && gl.deleteRenderbuffer(x); } };
function lienzos(w, h, C, cam) {
  if (R) suelta(R); const V = cam === 'V', la = V ? [...C.lat].reverse() : C.lat, ll = V ? [36, 64] : [64, 36], r = R = { w, h, cam, C, clave: [w, h, cam, C.lat[0], C.ms].join() };
  r.V = textura('luz del aire', 'R8', ...ll, NLUZ, null); r.fV = rebanadas(r.V); r.A = textura('celdas de aire', 'RG16F', ...la, NL, null); r.fA = rebanadas(r.A); r.A2 = textura('celdas de aire, antes', 'RG16F', ...la, NL, null); r.fA2 = rebanadas(r.A2); r.B = textura('aire acumulado', 'RG16F', ...la, NL, null); r.fB = rebanadas(r.B);
  const e = Math.min(1, 720 / h) * .5, a = Math.round(w * e), b = Math.round(h * e); r.Z = textura('distancia', 'R16F', a, b, 0, null, { filtro: gl.NEAREST }); r.fZ = lienzo(r.Z); r.zr = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r.zr); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, a, b); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r.zr);
  for (const k of ['D', 'D2']) { r[k] = textura('ventisca ' + k, 'RGBA16F', a, b, 0, null, { filtro: gl.NEAREST }); r['f' + k] = lienzo(r[k]); } MEM['fondos'] = a * b * 4;
  r.X = textura('imagen', 'RG16F', w, h, 0, null, { niveles: 1 + (Math.log2(Math.max(w, h)) | 0) }); r.fX = lienzo(r.X); r.fS = marcos(); gl.bindFramebuffer(gl.FRAMEBUFFER, r.fS); const ms = Math.min(C.ms, gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RG16F, gl.SAMPLES)[0] || 0); r.ms = ms;
  for (const [k, f, at] of [['cs', gl.RG16F, gl.COLOR_ATTACHMENT0], ['ds', gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { r[k] = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r[k]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r[k]); } r.fS.w = w; r.fS.h = h; MEM['imagen con suavizado'] = w * h * 8 * Math.max(1, ms);
  const est = gl.checkFramebufferStatus(gl.FRAMEBUFFER); if (est !== gl.FRAMEBUFFER_COMPLETE) throw Error('lienzo ' + est);
  for (const [k, al] of [['b1', 180], ['b2', 90], ['b3', 45], ['b4', 45]]) for (const s of ['', 't']) { const q = k + s, z = [Math.round(al * w / h), al]; r[q] = textura('halo ' + q, 'RGBA16F', ...z, 0, null); r['f' + q] = lienzo(r[q]); }
}

const SM = { c: textura('sombra del carnero', 'R8', 512, 512, 0, null), c2: textura('sombra del carnero, difuminada', 'R8', 512, 512, 0, null), e: textura('sombra de ella', 'R8', 256, 256, 0, null, { niveles: 7 }) }; for (const k of ['c', 'c2', 'e']) SM['f' + k] = lienzo(SM[k]);
function sombras(f, i, t, cam, Ls, pie, tam, C) {        // las siluetas que tapan el sol, vistas desde el sol
  const h = norma([-Ls[1], Ls[0], 0]), v = [h[1] * Ls[2] * -1, h[0] * Ls[2], Ls[1] * h[0] * -1 + Ls[0] * h[1]].map((x, k) => [Ls[1] * h[2] - Ls[2] * h[1], Ls[2] * h[0] - Ls[0] * h[2], Ls[0] * h[1] - Ls[1] * h[0]][k]), [de, sa, ha] = gui.m.sombra, hay = !!calienta || f >= de && f <= ha, R1 = 22, R2 = 1.7;
  const j = lim(Math.floor(f) - de, 0, ha - de - 1), tt = lim(f - de - j, 0, 1), s1 = [0, 1, 2].map(k => mez(gui['so1_' + cam][j * 3 + k], gui['so1_' + cam][j * 3 + 3 + k], tt)), s2 = [0, 1, 2].map(k => mez(gui['so2_' + cam][j * 3 + k], gui['so2_' + cam][j * 3 + 3 + k], tt)), oS = pie.map((x, k) => x + Ls[k] * gui.m.huecos), oE = [pie[0], pie[1], pie[2] + .95];
  Object.assign(U, { sH: h, sV: v, oS, oE, kS: [R1, R2, hay ? 1 : 0], tam: tam * Math.PI / 180, SO: SM.c, SE: SM.e }); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 1);
  if (hay) { gl.bindFramebuffer(gl.FRAMEBUFFER, SM.fc); gl.viewport(0, 0, 512, 512); gl.clear(gl.COLOR_BUFFER_BIT); usa(P.siluetaC, { va: s1 }); pinta(M['so_cabeza_' + cam]); pinta(M['so_cuerno_' + cam]); if (f >= sa) { usa(P.siluetaC, { va: s2 }); pinta(M['so_cuerpo_' + cam]); }
    const sg = Math.max(gui.m.huecos * tam * Math.PI / 360 * .5 / (2 * R1 / 512), .6); todo(P.mancha, SM.fc2, { X: SM.c, d: [1 / 512, 0], sg }); todo(P.mancha, SM.fc, { X: SM.c2, d: [0, 1 / 512], sg }); }
  const VP = new Float32Array(16); for (let k = 0; k < 3; k++) { VP[k * 4] = h[k] / R2; VP[k * 4 + 1] = v[k] / R2; } VP[12] = -pto(h, oE) / R2; VP[13] = -pto(v, oE) / R2; VP[15] = 1; const o = { VP, cT: [R2, R2], pant: [256, 256] };
  gl.bindFramebuffer(gl.FRAMEBUFFER, SM.fe); gl.viewport(0, 0, 256, 256); gl.clear(gl.COLOR_BUFFER_BIT); usa(P.siluetaE, o); pinta(M.ella); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); usa(P.siluetaM, { ...o, grueso: .0012, porGuia: 2 }); repite(null, gl.TRIANGLE_STRIP, 28, NG / 9 * 2); gl.disable(gl.BLEND);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, SM.e); gl.generateMipmap(gl.TEXTURE_2D);
}

// ------------------------------------------------------------------ un fotograma
async function previo() {                                // el ruido del enjambre, que se calcula en la gráfica
  await programas; const L = 96, m = marcos(), des = s => { const F = x => { const f = new Float32Array([x]), u = new Uint32Array(f.buffer); return u[0]; }, rot = (x, k) => (x << k | x >>> 32 - k) >>> 0; return [0, 1, 2].map(i => { let a, b, c; a = b = c = (0xdeadbeef + (2 << 2) + 13) >>> 0; b = (b + F(i)) >>> 0; a = (a + F(s)) >>> 0; const X = (p, q, k) => ((p ^ q) - rot(q, k)) >>> 0; c = X(c, b, 14); a = X(a, c, 11); b = X(b, a, 25); c = X(c, b, 16); a = X(a, c, 4); b = X(b, a, 14); c = X(c, b, 24); return 100 + c / 4294967295 * 100; }); }, d1 = des(3), d2 = des(4); T.RM = textura('ruido del enjambre', 'RGBA8', L, L, L, null); m.w = m.h = L;
  for (let k = 0; k < L; k++) { gl.bindFramebuffer(gl.FRAMEBUFFER, m); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T.RM, 0, k); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); todo(P.ruidoMotas, m, { capa: k, lado: L, d1, d2 }); if (k % 16 === 15) await respira(); }
}
const falsa = () => ponBestia({ m: { pelo: { lo: [0, 0, 0], hi: [1, 1, 1], largo: .1, radio: .01, asoman: 4, vuela: 1, mece: 1, cobertura: 1 }, piel: [[0, 0, 0], [1, 1, 1]], motas: [[0, 0, 0], [1, 1, 1], 8], tramo: [0, 1], paso: 1, viento: [12, 5, .1, .1, 1], escala: 1, ojos: 0 }, bL: new Float32Array(36), bv: new Uint16Array(9), bi: new Uint8Array(12), bw: new Uint8Array(12), bt: Uint16Array.of(0, 1, 2),
  pr: new Uint16Array(12), pd: new Int8Array(48), ph: new Uint8Array(16), pn: new Int8Array(16), pv: new Uint8Array(8), mr: new Uint16Array(24), mh: new Uint8Array(32) }, 'falsa');
const NC = gui.m.claves.length, IX = Object.fromEntries(gui.m.claves.map((k, i) => [k, i])), F0 = gui.m.f0, F1 = gui.m.f1, FN = F1 - F0;
const lee = (a, K, i, t, o = 0) => mez(a[i * K + o], a[Math.min(i + 1, FN) * K + o], t);
const TX = { H: 16 / 9, V: 9 / 19.5 }, norma = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, pto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const COPOS = Q.has('copos');                            // la nieve suelta por delante, solo si se pide
let paso = 0; const ARRANQUE = +(Q.get('arranque') || (Q.has('f') ? 16 : 4)), halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = i / b | 0; } return r; };
let calienta = false;                                    // de prueba, antes de abrir: por partes, y con una bestia de mentira que pasa por todos los programas
let nace = 1;                                            // la apertura: 0 negro, 1 la luz de la película
let aire = null;                                         // en la página el aire lleva su propio reloj: ni corre con el scroll ni vuelve atrás
const dibuja = (...a) => { const g = pasos(...a); for (;;) { const r = g.next(); if (r.done) return r.value; } };
function* pasos(f, vivo, W, H, viva = 1, cam) {                // f: instante de la película; vivo: segundos de más que lleva corriendo el aire
  cam ||= W / H < .8 ? 'V' : 'H'; const C = NIVELES[nivel], CL = CLS[cam]; f = lim(f, F0, F1);
  let ia = 0; while (ia < CL.length - 2 && CL[ia + 1] <= f) ia++; const luzde = k => trozos[nomNieve(cam, CL[k])]?.o, cual = (k, d) => { for (let e = 0; e < CL.length; e++) { const o = luzde(k + d * e) || luzde(k - d * e); if (o) return o; } }, Na = cual(ia, -1), Nb = cual(ia + 1, 1); if (!Na || !Nb) return false; const mw = Na === Nb ? 0 : lim((f - Na.m.f) / (Nb.m.f - Na.m.f), 0, 1);
  if (!R || R.clave !== [W, H, cam, C.lat[0], C.ms].join()) lienzos(W, H, C, cam);
  dibujos = triang = 0; const i = Math.min(Math.floor(f - F0), FN - 1), t = f - F0 - i, l = k => lee(gui['luz_' + cam], NC, i, t, IX[k]), q = Array.from({ length: 13 }, (_, k) => lee(gui['cam_' + cam], 13, i, t, k));
  // cámara
  const ej = k => norma([q[k], q[4 + k], q[8 + k]]), c = [q[3], q[7], q[11]], ty0 = 12 / q[12]; let rt = ej(0), up = ej(1), fw = ej(2).map(x => -x), ty = 12 / q[12], tx = ty * TX[cam]; const as = W / H; if (as > TX[cam]) ty = tx / as; else tx = ty * as;
  if (enc_) { const r = enc_(f, cam, as); if (r) { const w = norma([0, 1, 2].map(k => fw[k] + rt[k] * r[0] * 24 / q[12] * TX[cam] - up[k] * r[1] * 24 / q[12])), h = norma(rt.map((x, k) => x - w[k] * pto(rt, w))); fw = w; rt = h; up = [h[1] * w[2] - h[2] * w[1], h[2] * w[0] - h[0] * w[2], h[0] * w[1] - h[1] * w[0]]; } }
  const n = .5, F = 6000, a = -(F + n) / (F - n), b = -2 * F * n / (F - n), fila = [rt.map(x => x / tx), up.map(x => x / ty), fw.map(x => x * -a), fw], d = [-pto(fila[0], c), -pto(fila[1], c), -pto(fila[2], c) + b, -pto(fw, c)], VP = new Float32Array(16); for (let r = 0; r < 4; r++) { for (let k = 0; k < 3; k++) VP[k * 4 + r] = fila[r][k]; VP[12 + r] = d[r]; }
  // luz y aire
  const az = l('az') * Math.PI / 180, el = l('el') * Math.PI / 180, Ls = [Math.sin(az) * Math.cos(el), Math.cos(az) * Math.cos(el), Math.sin(el)], hor = l('hor'), cen = l('cen'), aura = l('aura'), pie = [0, 1, 2].map(k => lee(gui.pie, 3, i, t, k)), ra = lee(gui.aire, 2, i, t, 1), rec = lee(gui.aire, 2, i, t, 0), av = aire ? (aire.av ??= rec, aire.av += 6.5 * ra * aire.dt) : rec + 6.5 * ra * vivo, fA = aire ? aire.f : f + vivo * 24, tA = fA / 24;
  const fijas = gui.m['cor_' + cam], nc = fijas.length + 1, cr = []; for (let k = 0; k < nc; k++) { const d = lee(gui['cor_' + cam], nc, i, t, k); if (d > 1e-5) cr.push([...(fijas[k] || [pie[0] + .6, pie[1] + 4.6, pie[2] + 2, 5.5, 2, 2.4]), d]); } cr.sort((a, b) => b[6] - a[6]).splice(4); const nC = cr.length; while (cr.length < 4) cr.push([0, 0, 0, 1, 1, 1, 0]);
  const pr = p => { const e = p.map((x, k) => x - c[k]), z = pto(e, fw); return [.5 + pto(e, rt) / z / tx / 2, .5 + pto(e, up) / z / ty / 2, z]; }, p0 = pr([pie[0], pie[1], pie[2] + .05]), p1 = pr([pie[0], pie[1], pie[2] + 1.62]);
  Object.assign(U, T, { fija: !melena ? 1 : MEL === 'a' ? 0 : .25, VP, cC: c, cF: fw, cR: rt, cU: up, cT: [tx, ty], L: Ls, sol: l('sol'), amb: .55 * hor + .45 * cen + .05 * aura, G0_: [l('niebla'), l('mar'), pie[2] + l('nivel'), l('bancos')], G1_: [l('ventisca'), av, tA, ra], zPie: pie[2], corC: cr.flatMap(x => x.slice(0, 3)), corR: cr.flatMap(x => x.slice(3, 6)), corD: cr.map(x => x[6]), nC,
    V: R.V, B: R.B, D: R.D, dT: [1 / R.D.w, 1 / R.D.h], px: [1 / W, 1 / H], pant: [W, H], hor, cen, aura, disco: l('disco'), nub: l('nubes'), pie, tv: tA, vt: vivo, viva, fA, res: l('resplandor'), ella: [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, p1[1] - p0[1], W / H], sil: l('silueta'), ni: l('nieve') });
  moverElla(f, i, t, pie); if (calienta) yield; yield* peina(tA, aire ? aire.dt : 0, !aire); if (calienta) yield; sombras(f, i, t, cam, Ls, pie, l('tam'), C);
  // bestias de este tramo: huesos y sitio
  if (calienta) yield; const van = []; if (calienta) van.push({ n: 'falsa', o: calienta, vl: [1, 0, 0], com: { H: calienta.H, Ab: Float32Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1), pal: calienta.pal, esB: 1, vi: calienta.vi, vi2: calienta.vi2, aO: [1, 0, 0], vl: [1, 0, 0] } }); for (const n in BES) { const o = trozos[n]?.o; if (!o || f < BES[n][0] || f > BES[n][1]) continue; const d = o.d, { tramo: [a, b], paso: ps } = o.m, r = lim(f - a, 0, b - a) / ps, j = Math.floor(r), u = r - j, h = o.nh * 12, hb = new Float32Array(h), Ab = new Float32Array(16); Ab[15] = 1; for (let k = 0; k < h; k++) hb[k] = mez(o.bL[j * h + k], o.bL[Math.min((j + 1) * h, o.bL.length - h) + k], u);
    const bA = cam === 'V' && d.bA_V || d.bA, g = bA.length > 12 ? lim(f - a, 0, b - a) : 0, y = Math.floor(g); for (let e = 0; e < 3; e++) for (let k = 0; k < 4; k++) Ab[k * 4 + e] = mez(bA[y * 12 + e * 4 + k], bA[Math.min(y * 12 + 12, bA.length - 12) + e * 4 + k], g - y);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.H); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 3, o.nh, gl.RGBA, gl.FLOAT, hb); for (let e = 8; e < 11; e++) Ab[e] *= 1 + .035 * (U.caricia || 0); const vl = norma([0, 1, 2].map(k => Ab[k * 4] * .866 - Ab[k * 4 + 1] * .5)); van.push({ n, o, vl, com: { H: o.H, Ab, pal: o.pal, esB: o.m.escala, vi: o.vi, vi2: o.vi2, aO: vl, vl } }); }
  U.fh = fA; const lobo = van.find(x => x.n === 'cancerbero'); U.hv = 0; U.hc = [0, 0, 1, 0]; if (lobo) { const { d, m } = lobo.o, j = Math.min(Math.floor(f) - m.tramo[0], m.tramo[1] - m.tramo[0]), J = e => pr([0, 1, 2].map(k => (cam === 'V' ? d.ojo_en_V : d.ojo)[(j * 6 + e) * 3 + k])), a = J(0), b = J(1), e = J(2), v = d['ojo_' + cam][j * 24 + 1]; if (v > 0 && a[2] > 0) { U.hv = v; U.hc = [(a[0] + b[0]) / 2 * W, (a[1] + b[1]) / 2 * H, Math.abs(a[1] - e[1]) * H, Math.min(a[2], b[2]) - .1]; } }
  // aire
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
  for (let k = 0; k < R.fV.length; k++) { todo(P.luz, R.fV[k], { capa: k * 4 }); if (calienta && k % 4 === 0) yield; }
  const an_ = R.an, va = an_ ? Math.abs(an_.f - f) : 99, salto = va > 12, vueltas = salto ? an_?.salto && aire ? 2 : ARRANQUE : 1, yo = { salto, f, pC: c, pF: fw, pR: rt, pU: up, pT: [tx, ty] };
  for (let v = 0; v < vueltas; v++) { const e = salto ? { nuevo: 1 / (v + 1), ...yo } : { nuevo: lim(.16 + va * .2, 0, .85), ...an_ }; paso++; [R.A, R.A2, R.fA, R.fA2] = [R.A2, R.A, R.fA2, R.fA]; R.fA.forEach((m, k) => todo(P.celdas, m, { capa: k * 4, A: R.A2, toca: salto || va > 1 || (k + paso & 1) ? 1 : 0, az3: [halton(paso, 2), halton(paso, 3), halton(paso, 5)], cel: [1 / R.A.w, 1 / R.A.h], ...e })); if (calienta) yield; } R.an = yo;
  R.fB.forEach((m, k) => todo(P.suma, m, { capa: k * 4, A: R.A }));
  if (calienta) yield; gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.bindFramebuffer(gl.FRAMEBUFFER, R.fZ); gl.viewport(0, 0, R.Z.w, R.Z.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const tl = { lo: ter.m.lo, hi: ter.m.hi, oC: ter.m.C }, ts = { lo: ter.m.los, hi: ter.m.his, oC: ter.m.C }; usa(P.fondoBajo, tl); pintaLadera(c, fw); usa(P.fondoBajo, ts); pinta(M.sierra); for (const { n, o, com } of van) if (n !== 'bisonte') { usa(P.pielBajo, { ...com, lo: o.m.piel[0], hi: o.m.piel[1] }); pinta(o.piel); pintaPelo(P.peloBajo, n, o, com, C, 1, { pant: [R.Z.w, R.Z.h] }); } gl.disable(gl.DEPTH_TEST);
  if (calienta) yield; todo(P.arrastre, R.fD2, { Z: R.Z, pasos: C.pasos - 1 }); todo(P.alisa, R.fD, { D: R.D2, eje: [1, 0] }); todo(P.alisa, R.fD2, { D: R.D, eje: [0, 1] }); U.D = R.D2;
  // escena
  if (calienta) yield; gl.bindFramebuffer(gl.FRAMEBUFFER, R.fS); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  usa(P.cuerpo); pinta(M.ella);
  const hq = []; for (let k = 0; k < gui.huellas.length; k += 3) { const h = gui.huellas; if (h[k + 2] > f - 1.5 && h[k + 2] < f + 130 && hq.length < 8) hq.push([h[k], h[k + 1], 1 - lim((f - h[k + 2] + 1.5) / 2, 0, 1)]); } const nH = hq.length; while (hq.length < 8) hq.push([0, 0, 0]);
  const so = l('sol'), am = U.amb, clave = (o, q, k) => { const p = o.m[k], m = o.m['m_' + k] || [0, 0], c = o.m.caja, n = o.m.m_limpio || [0, 0], t = o[k] || [nada, nada]; return { ['S' === q ? 'Ss' : 'Ts']: t[0], [q + 'c']: t[1], [q + 'l']: o.limpio, ['p' + q]: p ? [...p.C, p.a0, 1 / (p.a1 - p.a0)] : [0, 0, 0, 1], ['q' + q]: p ? [1 / p.r0, 1 / Math.log(p.r1 / p.r0)] : [1, 1], ['m' + q]: [m[0] * so, m[1] * am], [q === 'S' ? 'cS' : 'cT_']: c && k === 'cerca' ? [c[0], c[1], 1 / (c[2] - c[0]), 1 / (c[3] - c[1])] : [0, 0, 0, 0], ['n' + q]: [n[0] * so, n[1] * am] }; };
  if (calienta) yield; usa(P.nieve, { ...tl, ...clave(Na, 'S', 'cerca'), ...clave(Nb, 'T', 'cerca'), w: mw, hu: hq.flat(), nH }); pintaLadera(c, fw);
  if (Na.lejos || Nb.lejos) { const a = Na.lejos ? Na : Nb, b = Nb.lejos ? Nb : Na; usa(P.nieve, { ...ts, ...clave(a, 'S', 'lejos'), ...clave(b, 'T', 'lejos'), w: mw, hu: hq.flat(), nH: 0 }); pinta(M.sierra); }
  if (calienta) yield; for (const { o, com } of van) { usa(P.piel, { ...com, lo: o.m.piel[0], hi: o.m.piel[1] }); pinta(o.piel); } usa(P.cielo); gl.bindVertexArray(vacio); gl.drawArrays(gl.TRIANGLES, 0, 3); dibujos++;
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  if (calienta) yield; for (const { n, o, com } of van) { pintaPelo(P.pelo, n, o, com, C);
    if (o.motas) { usa(P.motas, { ...com, lo: o.m.motas[0], hi: o.m.motas[1], fm: fA, cobre: Math.sqrt(60000 / Math.min(C.motas, o.tieneM)) }); repite(o.motas, gl.POINTS, 3, Math.min(C.motas, o.tieneM)); } }
  if (calienta) yield; usa(P.melena, { grueso: .0005 * Math.sqrt(9 / C.heb), porGuia: C.heb }); repite(null, gl.TRIANGLE_STRIP, 28, NG / 9 * C.heb);
  usa(P.pielCuello, { lo: fig.m.pielab[0], hi: fig.m.pielab[1] }); repite(M.cuello, gl.TRIANGLE_STRIP, 6, fig.pi.length);
  gl.blendFunc(gl.ONE, gl.ONE); if (COPOS) { usa(P.copos, { av3: [av, av - .4 / 24 * 6.5 * ra, av + .4 / 24 * 6.5 * ra], t3: [tA, tA - .4 / 24, tA + .4 / 24], cop: l('copos') }); repite(M.copos, gl.TRIANGLE_STRIP, 4, 7500); }
  if (calienta) { usa(P.ojo, { s: [3, 3, .001, 0], f: [0, .4] }); repite(null, gl.TRIANGLE_STRIP, 4, 1); yield; }
  // el ojo asoma entre dos rachas
  let foco = null; const oz = [], dz = [];
  for (const { n, o } of van) { const d = o.d, K = o.m.ojos, [a, b] = o.m.tramo, r = lim(f - a, 0, b - a - .001), j = Math.floor(r), u = r - j; if (!K) continue;
    const oj = cam === 'V' && d.ojo_en_V || d.ojo; for (let e = 0; e < K; e++) { const p = pr([0, 1, 2].map(k => mez(oj[(j * K + e) * 3 + k], oj[((j + 1) * K + e) * 3 + k], u))), [ra_, vi, du, dv] = [0, 1, 2, 3].map(k => mez(d['ojo_' + cam][(j * K + e) * 4 + k], d['ojo_' + cam][((j + 1) * K + e) * 4 + k], u)), aj = TX[cam] < as ? as / TX[cam] : 1; p[0] += du * TX[cam] * 12 / q[12] / tx; p[1] -= dv * 12 / q[12] / ty; if (!foco || vi > foco.vi) foco = { n, p, vi };
      if (n === 'bisonte') { const as_ = [[302, 344], [372, 404]].reduce((m, [u, v]) => Math.max(m, lim((f - u + 9) / 12, 0, 1) * lim((v - f + 9) / 16, 0, 1)), 0), g = as_ * as_ * (3 - 2 * as_); if (g * vi > .01) { gl.disable(gl.DEPTH_TEST); usa(P.ojo, { s: [p[0] * 2 - 1, p[1] * 2 - 1, (cam === 'V' ? .0023 : .003) * H * aj, 0], f: [g * vi, .4] }); repite(null, gl.TRIANGLE_STRIP, 4, 1); } }
      else if (n === 'cancerbero' && vi > .01) { const h = e >> 1, r = (tA / (6.1 + h * 1.7) + h * .37) % 1 * (6.1 + h * 1.7), vv = aire ? (.9 + .1 * Math.sin(tA * 1.1 + h * 2.1)) * (r < .26 ? 1 - Math.sin(r / .26 * Math.PI) ** 2 : 1) : 1; oz.push(p[0] * W, p[1] * H, Math.max(ra_ * .55, .0018) * H * aj, vi * vv); dz.push(p[2]); } } }
  const nO = dz.length; while (oz.length < 24) oz.push(0); while (dz.length < 6) dz.push(1);
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.fS); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.fX); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.X); gl.generateMipmap(gl.TEXTURE_2D);
  // revelado
  const nk = nace * nace * (3 - 2 * nace), ex = l('exp') * (nace < 1 ? Math.sqrt(nk) * 2 ** (-5.5 * (1 - nk)) : 1), des = (o, d, sg) => { const u = 1 / R[d].w, v = 1 / R[d].h; todo(P.difumina, R['f' + d + 't'], { X: R[o], d: [u, 0], sg }); todo(P.difumina, R['f' + d], { X: R[d + 't'], d: [0, v], sg }); };
  if (calienta) yield; todo(P.baja, R.fb1t, { X: R.X, niv: Math.log2(H / 180), ex }); { const v = [1 / R.b1.w, 1 / R.b1.h]; todo(P.difumina, R.fb1, { X: R.b1t, d: [v[0], 0], sg: .8 }); todo(P.difumina, R.fb1t, { X: R.b1, d: [0, v[1]], sg: .8 }); } des('b1t', 'b2', 1.7); des('b2', 'b3', 1.8); des('b2', 'b4', 3.4);
  if (calienta) yield; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); usa(P.revela, { X: R.X, b1: R.b1t, b2: R.b2, b3: R.b3, b4: R.b4, ex, oz, dz, nO, suave: C.suave, gr: Q.has('f') ? 0 : .016 * nk, fg: Q.has('f') ? 0 : (fA * 1 | 0) % 97 }); gl.bindVertexArray(vacio); gl.drawArrays(gl.TRIANGLES, 0, 3); dibujos++;
  U.foco = foco; return true;
}

// ------------------------------------------------------------------ página
const casa = $('.casa'), nombre = $('#nombre'), legal = $('#legal'), els = [...document.querySelectorAll('.bestia')], medir = $('#medir');
const memoria = () => Object.values(MEM).reduce((a, b) => a + b, 0);
function cifras() { return { triangulos: Math.round(triang), dibujos, lienzo: `${R.w}×${R.h}`, suavizado: R.ms, bruma: `${R.A.w}×${R.A.h}×${NL} celdas, 2 pasos cada una; luz ${R.V.w}×${R.V.h}×${NLUZ}`, ventisca: `${R.D.w}×${R.D.h}, hasta ${NIVELES[nivel].pasos} pasos`, puntos: NIVELES[nivel].motas * 3, copos: COPOS ? 7500 : 0, memoriaMB: +(memoria() / 1e6).toFixed(1), bajadoMB: +(CA.cuenta.bajado / 1e6).toFixed(2), nivel }; }
if (Q.has('f')) {                                        // un fotograma exacto, para comparar: ?f=330[&w=1280&h=720]
  const W = +(Q.get('w') || 1280), H = +(Q.get('h') || 720); document.body.classList.add('prueba'); cv.width = W; cv.height = H; cv.style.width = W + 'px'; cv.style.height = H + 'px'; const c_ = W / H < .8 ? 'V' : 'H';
  window.pide = async (f, vivo = 0, viva = 0) => { const L = falta(f, c_); await Promise.all(L.map(sube)); if (NIVELES[nivel].pelo > .6) for (const n in BES) if (trozos[n]?.o) await sube(n + '_2'); const t = performance.now(); U.vq = viva; dibuja(f, vivo, W, H, viva); gl.finish(); return { ms: performance.now() - t, err: gl.getError(), ...cifras() }; }; window.cambia = n => nivel = n; await previo(); window.listo = JSON.stringify(await window.pide(+Q.get('f'), +(Q.get('vivo') || 0), +(Q.get('viva') || 0)));
} else {
  // el tiempo de la película, como en pelicula.js: la rueda nunca la devuelve y, al soltar, ella termina el paso
  const calma = matchMedia('(prefers-reduced-motion: reduce)'), PG = gui.m.pagina, N = 960, { INI, deSitio, alSitio: sitio } = CA, ss = (a, b, x) => (x = lim((x - a) / (b - a), 0, 1), x * x * (3 - 2 * x));
  let f = INI, obj = INI, quieto = 0, vel = 0, vivo = 0, antes = 0, escala = 1, med = 16, cuenta = 0, desde = 0, lento = 0, fatal = 0, lat = [], cam = '', caricia = 0, calmo = 0, sobre = null, parado = false, rAF = 0;
  const maxY = () => document.documentElement.scrollHeight - cv.clientHeight, quiere = () => deSitio(scrollY / Math.max(1, maxY())), elige = () => innerWidth / cv.clientHeight < .82 ? 'V' : 'H', MAXR = Math.min(devicePixelRatio || 1, 3);
  const P_ = creaPaso(PG.apoyos, quiere(), scrollY);
  // con la película abierta, nunca va más allá de lo que ya ha llegado: espera ahí con el viento en marcha
  const llega = q => { prisa = false; if (completo === cam || !cam) return q; const l = llega_(q); prisa = l !== q; return l; }, llega_ = q => { const s = q < f ? -6 : 6; if (falta(f, cam).length) return f; for (let x = f; (q - x) * s > 0; x += s) if (falta(lim(x + s, F0, FIN), cam).length) return x; return q; }; let completo = '';
  function avanza(dt) { const q = llega(quiere()); if (calma.matches) { const x = lim(Math.round(Math.round(quiere() / 47.95) * 47.95), INI, FIN); if (!cam || !falta(x, cam).length) f = obj = x; quieto = 1; return; }          // sin travelling: poses quietas cada dos segundos
    f = P_.avanza(dt, q, scrollY); obj = P_.obj; vel = P_.vel; quieto = P_.quieto; }
  const caja = (c, n, f) => { const a = PG[c].sitio[n], k = f / PG.paso, i = lim(Math.floor(k), 0, a.length - 2), x = a[i], z = a[i + 1]; if (!x && !z) return null; if (!x || !z) return (x || z).slice(0, 4).concat(0); return x.map((v, j) => v + (z[j] - v) * lim(k - i, 0, 1)); };
  // si hay que recortar, se sigue a ella y a la bestia. Se calcula entero y se suaviza una vez
  const dentro = (x, r, a, z) => { const m = Math.max(0, Math.min(.07 * r, (r - (z - a)) / 2)); return lim(Math.min(Math.max(x, z + m - r), a - m), 0, 1 - r); }; let encDe = '', enc = null;
  const recorte = (c, as) => [Math.min(1, as / TX[c]), Math.min(1, TX[c] / as)];
  function encuadre(c, as, f) {
    const [rw, rh] = recorte(c, as), de = c + rw.toFixed(3) + rh.toFixed(3); if (de !== encDe) {
      encDe = de; const X = [new Float32Array(N), new Float32Array(N)], S = 12, K = 3 * S, g = Array.from({ length: 2 * K + 1 }, (_, i) => Math.exp(-.5 * ((i - K) / S) ** 2)), sg = g.reduce((a, b) => a + b);
      for (let n = 0; n < N; n++) { const e = caja(c, 'CAMINANTE', n) || [.4, .5, .5, .8, 1], bs = []; for (const k in PG.bestias) { const b = caja(c, k, n), v = PG.bestias[k].visible; if (!b) continue; const w = ss(.02, .35, b[4]) * ss(v[0] - 40, v[0] + 10, n) * (1 - ss(v[1] - 10, v[1] + 40, n)); if (w > 0) bs.push([b, w]); }
        [rw, rh].forEach((r, k) => { let x = (e[k] + e[k + 2]) / 2 * .75 + .125, q = 0, W = 0; for (const [b, w] of bs) { const a = Math.min(e[k], b[k]), z = Math.max(e[k + 2], b[k + 2]), l = ss(r * .9, r * 1.3, z - a); q += w * ((a + z) / 2 * (1 - l) + (b[k] + b[k + 2]) / 2 * l); W += w; } if (W) x = x * (1 - Math.min(1, W)) + q / Math.max(1, W); X[k][n] = dentro(lim(x - r / 2, 0, 1 - r), r, e[k], e[k + 2]); }); }
      enc = X.map((x, k) => x.map((_, n) => { let s = 0; for (let i = -K; i <= K; i++) s += x[lim(n + i, 0, N - 1)] * g[i + K]; const e = caja(c, 'CAMINANTE', n); return e ? dentro(s / sg, k ? rh : rw, e[k], e[k + 2]) : s / sg; }));
    }
    const i = Math.min(N - 2, Math.floor(f)), t = f - i; return enc.map(x => x[i] + (x[i + 1] - x[i]) * t);
  }
  enc_ = (f, c, as) => { const [rw, rh] = recorte(c, as); if (rw > .999 && rh > .999) return null; const [x, y] = encuadre(c, as, f - 1); return [x + rw / 2 - .5, y + rh / 2 - .5]; };
  // rótulos: qué bestia se ve, su enlace encima de ella, y tinta o papel según la luz que hay debajo
  let nomAct = '', oscL = null, oscN = null;
  function rotula(f) {
    const w = cv.clientWidth, h = cv.clientHeight, as = w / h, l = PG[cam].luz, k = lim(f / 8, 0, l.length - 1.001), i = Math.floor(k), L = [0, 1].map(e => mez(l[i][e], l[i + 1][e], k - i) * (nace < 1 ? nace ** 3 : 1)), osc = (v, a) => a === null ? v > .46 : a ? v > .45 : v > .52, x = osc(L[0], oscL), m = osc(L[1], oscN);
    if (x !== oscL) casa.classList.toggle('oscuro', oscL = x); if (m !== oscN) { nombre.classList.toggle('oscuro', oscN = m); legal.classList.toggle('oscuro', m); } const [rw, rh] = recorte(cam, as), [cx, cy] = encuadre(cam, as, f - 1); let b = null, quien = null;
    for (const n in PG.bestias) { const c = caja(cam, n, f - 1), v = PG.bestias[n].visible; if (c && c[4] > .06 && f >= v[0] && f <= v[1]) { b = c; quien = n; } }
    for (const e of els) { const s = e.dataset.b === quien; e.classList.toggle('esta', s); if (!s) { if (document.activeElement !== e && e.style.transform) e.style.cssText = ''; continue; } const p = 6, x0 = lim((b[0] - cx) / rw * w - p, 0, w), x1 = lim((b[2] - cx) / rw * w + p, 0, w), y0 = lim((b[1] - cy) / rh * h - p, 0, h), y1 = lim((b[3] - cy) / rh * h + p, 0, h), ww = Math.max(44, x1 - x0), hh = Math.max(44, y1 - y0);
      e.style.transform = `translate(${lim((x0 + x1 - ww) / 2, 0, w - ww).toFixed(1)}px,${lim((y0 + y1 - hh) / 2, 0, h - hh).toFixed(1)}px)`; e.style.width = ww.toFixed(1) + 'px'; e.style.height = hh.toFixed(1) + 'px'; }
    legal.classList.toggle('esta', f > FIN - 8); const nn = quien ? PG.bestias[quien].nombre : ''; if (nn !== nomAct) { nomAct = nn; if (nn) nombre.textContent = nn; nombre.classList.toggle('esta', !!nn); }
  }
  const mide = () => { const cw = cv.clientWidth, ch = cv.clientHeight, C = NIVELES[nivel], e = Math.min(MAXR, C.alto / ch * (cw < ch ? 1.35 : 1)) * escala, W = Math.max(2, Math.round(cw * e / 8) * 8), H = Math.max(2, Math.round(ch * e / 8) * 8); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } return [W, H]; };
  // peldaños de calidad: nivel y escala. En el móvil se buscan 30 uniformes con holgura; en el ordenador, 60
  const ESC = [[0, .7], [0, .84], [0, 1], [1, .85], [1, 1], [2, 1], [3, 1], [4, 1]], META = MOVIL ? 25 : 12.5, CLAVE = 'ntc-calidad', yo_ = () => `${MAXR}:${cv.clientWidth}x${cv.clientHeight}`; let esc = MOVIL ? 2 : 5;
  const ponEsc = () => { [nivel, escala] = ESC[esc]; }, recuerda = () => guarda(CLAVE, JSON.stringify([yo_(), esc, Date.now()])), sabida = () => { try { const [a, b, t] = JSON.parse(guarda(CLAVE)); return a === yo_() && Date.now() - t < 3 * 864e5 && ESC[b] ? b : -1; } catch { return -1; } };
  const cuadro = ah => {
    if (parado) return; rAF = requestAnimationFrame(cuadro); if (document.hidden || gl.isContextLost()) return; const dt = Math.min(.1, (ah - antes) / 1000 || .016); { const q = Math.min(1500, ah - antes || 16); med = mez(med, q, 1 - Math.exp(-q / 450)); } antes = ah; avanza(Math.min(.05, dt)); if (!calma.matches) vivo += dt; nace = calma.matches ? 1 : Math.min(1, nace + Math.min(.12, dt) / (CA.plan.vuelta ? .8 : 1.8)); (aire ||= { f }).dt = calma.matches ? 0 : dt; aire.f += aire.dt * 24; caricia += ((sobre ? .5 + .5 * Math.sin(vivo * 3) : 0) - caricia) * (1 - Math.exp(-dt * 4)); U.caricia = caricia; calmo += ((quieto > .25 ? 1 : 0) - calmo) * (1 - Math.exp(-dt * 1.3)); U.vq = calmo;
    const [W, H] = mide();
    cam = elige(); if (!dibuja(f, vivo, W, H, calma.matches ? 0 : 1, cam)) return; if (!cuadro.ya) { cuadro.ya = 1; document.body.classList.add('lista'); document.documentElement.classList.remove('sin'); desde = ah; } rotula(f);
    // la calidad se elige antes de abrir. Después solo baja, y solo mientras la película corre: nunca a la vista ni al pararse
    cuenta++; if (!FIJA && ah - desde > 2500) { lento = med > (MOVIL ? 45 : 24) ? lento + dt : Math.max(0, lento - dt); if (lento > 1.5 && esc > 0 && (Math.abs(vel) > 40 || med > 110)) { esc = Math.max(0, esc - (med > 70 ? 3 : 1)); ponEsc(); recuerda(); lento = 0; desde = ah - 1000; }
      if (esc === 0 && med > 50) { fatal += dt; if (fatal > 2.5) return aVideo('va lento', true); } else fatal = Math.max(0, fatal - dt); }
    if (!medir.hidden) { lat.push(ah); while (ah - lat[0] > 1000) lat.shift(); if (cuenta % 15 === 0) { const c = cifras(); medir.textContent = CA.tiempos() + `\n\n${lat.length} imágenes/s   ${med.toFixed(1)} ms   fotograma ${f.toFixed(1)}\nnivel ${nivel}  escala ${escala.toFixed(2)}  lienzo ${c.lienzo}  suavizado ×${c.suavizado}\n${c.triangulos.toLocaleString('es')} triángulos  ${c.dibujos} dibujos  ${c.puntos.toLocaleString('es')} motas\nbruma ${c.bruma}\nventisca ${c.ventisca}\n${c.memoriaMB} MB en la gráfica  ${c.bajadoMB} MB bajados\ncargado: ${Object.keys(trozos).filter(k => trozos[k].o).join(' ')}`; } }
  };
  // enlaces: con el tabulador, la película va hasta la bestia
  const mejor = k => { const a = PG[cam || elige()].sitio[k], v = PG.bestias[k].visible, d = v[1] - v[0]; let m = v[0], s = -1; a.forEach((c, i) => { const x = i * PG.paso; if (c && x >= v[0] + d * .2 && x <= v[1] - d * .35) { const p = c[4] + Math.min(.3, (c[2] - c[0]) * (c[3] - c[1]) * 3); if (p > s) { s = p; m = x; } } }); return m; };
  const ve = y => scrollTo({ top: y, behavior: calma.matches ? 'auto' : 'smooth' }); let raton = false; const quita = new AbortController(), S = { signal: quita.signal }; addEventListener('pointerdown', () => raton = true, { capture: true, ...S }); addEventListener('keydown', e => { raton = false; if (/^( |Arrow|Page|Home|End)/.test(e.key)) P_.mano = 'tecla'; }, { capture: true, ...S });
  const O = { passive: true, ...S }; addEventListener('wheel', e => P_.rueda(e.deltaY, e.deltaMode, e.timeStamp), O); addEventListener('touchstart', () => P_.mano = 'dedo', O); for (const n of ['touchend', 'touchcancel']) addEventListener(n, e => { if (!e.touches.length) P_.mano = 'suelto'; }, O);
  if (window.top !== window) for (const e of els) if (e.href) { e.target = '_blank'; e.rel = 'noopener'; }
  for (const e of els) { e.addEventListener('focus', () => { if (!raton) ve(sitio(mejor(e.dataset.b)) * maxY()); }); e.addEventListener('pointerenter', () => sobre = e); e.addEventListener('pointerleave', () => sobre = null);
    if (!e.href) { const t = ev => { ev.preventDefault(); sobre = e; setTimeout(() => { if (!e.matches(':hover')) sobre = null; }, 1400); }; e.addEventListener('click', t); e.addEventListener('keydown', ev => ev.key === 'Enter' && t(ev)); } }
  casa.addEventListener('click', ev => { ev.preventDefault(); ve(0); toques = toques.filter(t => ev.timeStamp - t < 1200).concat(ev.timeStamp); if (toques.length > 2) { toques = []; medir.hidden = !medir.hidden; } });          // tres toques seguidos en el logo, o la tecla M: el medidor
  addEventListener('keydown', ev => { if (ev.key.toLowerCase() === 'm' && !ev.metaKey && !ev.ctrlKey && !ev.altKey) medir.hidden = !medir.hidden; }, S); let toques = [];
  // al girar el teléfono cambia la cámara, no el momento; y al volver de Legal se sigue donde se estaba
  let largo = maxY(); const situa = p => { largo = maxY(); scrollTo(0, p * largo); P_.situa(quiere(), scrollY); }; addEventListener('resize', () => { if (Math.abs(maxY() - largo) > 2) situa(sitio(obj)); }, S);
  addEventListener('pagehide', () => { try { const m = maxY(); if (m > 1) sessionStorage.peli = lim(scrollY / m, 0, 1); } catch {} }, S);
  // ---- antes de abrir: lo del primer tercio en la gráfica (o, si se hace tarde, lo justo para empezar) y todos los programas usados una vez
  const vista = n => { const [a, b] = PG.bestias[n.slice(0, -2).toUpperCase()].visible; return f > a - 60 && f < b + 20; };
  async function trabaja() {                             // con la película abierta: lo que queda, por orden de cercanía y a trozos pequeños
    let c = ''; while (!parado) { const e = elige(); if (e !== c) { c = e; completo = ''; const L = CA.orden(c, f); CA.adelanta(L.filter(n => !trozos[n]?.b && !trozos[n]?.va)); for (const n in trozos) if (n.startsWith('nieve') && n[6] !== c && trozos[n].o) { trozos[n].o.suelta(); trozos[n].o = null; } }
      const L = CA.orden(c, f).concat(nivel > 1 ? Object.keys(BES).map(n => n + '_2') : []), n = [...falta(f, c), ...L].find(n => !trozos[n]?.o && !(performance.now() - trozos[n]?.falla < 3000) && !(n.endsWith('_2') && (vista(n) || nivel < 2)));
      if (n) await sube(n).catch(() => {}); else { if (L.every(n => n.endsWith('_2') || trozos[n]?.o)) { completo = c; CA.marca('todo'); } await new Promise(s => setTimeout(s, 500)); } }
  }
  {
    const { plan } = CA, hasta = t => new Promise(s => setTimeout(s, Math.max(0, t - performance.now()))), tengo = new Set(), van = L => Promise.all(L.map(n => S_[n] ||= sube(n).then(() => { tengo.add(n); CA.avisa('sube', plan.primero.filter(k => tengo.has(k)).length / plan.primero.length); }))), S_ = {};
    const min = van(plan.minimo), pri = van(plan.primero); pri.catch(() => {}); await programas; await Promise.race([min.then(() => pri), Promise.all([min, hasta(CA.TOPE - 1500)])]); CA.marca('subida');
    const valla = async () => { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t = performance.now(); gl.flush(); await respira(); while (gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() - t < 4000) await new Promise(s => setTimeout(s, 4)); gl.deleteSync(s); };
    const c = elige(), q = quiere(); aire = { f: q, dt: 0 }; U.vq = 1; U.caricia = 0; await previo(); await valla();
    { calienta = await falsa(); const g = pasos(q, 0, ...mide(), 1, c); for (let k = 1, r; !r?.done; k++) { r = g.next(); await valla(); CA.avisa('calienta', Math.min(.9, k / 30)); } calienta = false; }
    if (!FIJA && !calma.matches) {                       // se cronometra el tramo más caro que haya llegado y se elige el peldaño, todavía en negro
      const b = sabida(), toro = trozos.bisonte?.o; if (b >= 0) { esc = b; ponEsc(); } else {
        const x = toro ? 300 : q, t1 = performance.now(), queda = () => performance.now() - t1 < (performance.now() < CA.TOPE ? 1500 : 700), prueba = async () => { ponEsc(); aire.dt = 1 / 60; dibuja(x, 0, ...mide(), 1, c); await valla(); const t = performance.now(); for (let k = 1; k < 6; k++) dibuja(x + k * .4, 0, ...mide(), 1, c); await valla(); return (performance.now() - t) / 5 * (toro ? 1 : 1.5); };
        let ms = await prueba(); if (ms > META * 2.5) esc = 0; else if (ms > META) while (esc > 0 && ms > META && queda()) { esc--; ms = await prueba(); } else while (esc < (MOVIL ? 4 : 7) && queda()) { esc++; if (await prueba() > META) { esc--; break; } } ponEsc(); if (toro) recuerda(); aire = { f: q, dt: 0 }; } }
    dibuja(q, 0, ...mide(), 1, c); await valla(); const e = gl.getError(); if (e) throw Error('error de la gráfica ' + e); CA.avisa('calienta', 1); CA.marca('caliente'); await CA.termina(); abierto = true; nace = 0;
  }
  P_.coloca(quiere(), scrollY); avanza(0); trabaja(); medir.hidden = !Q.has('medir');
  window.__directo = { para() { parado = true; cancelAnimationFrame(rAF); quita.abort(); }, get estado() { return { f, obj, cam, nivel, escala, med, nomAct, cargado: Object.keys(trozos).filter(k => trozos[k].o), bajado: CA.cuenta.bajado, memoria: memoria() }; } }; rAF = requestAnimationFrame(cuadro);
}
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); let n = 1; try { n = sessionStorage.perdido = +(sessionStorage.perdido || 0) + 1; } catch {} n > 1 ? aVideo('la gráfica se cayó', true) : setTimeout(() => location.reload(), 300); });
