// Aparte del hilo de la página: descomprime cada fichero de escena/ y lo deja listo para la gráfica. Las letras de cada matriz las explica hornear/aligerar.py
const TIPO = { f4: Float32Array, u1: Uint8Array, i1: Int8Array, u2: Uint16Array, i2: Int16Array, i4: Int32Array, u4: Uint32Array }, SIN = { 1: Uint8Array, 2: Uint16Array, 4: Uint32Array };
const signo = a => { const S = { 1: Int8Array, 2: Int16Array, 4: Int32Array }[a.BYTES_PER_ELEMENT], o = new S(a.length); for (let i = 0; i < a.length; i++) o[i] = (a[i] >>> 1) ^ -(a[i] & 1); return new a.constructor(o.buffer); };
const planos = (b, w) => { const n = b.length / w, o = new Uint8Array(b.length); for (let k = 0; k < w; k++) for (let i = 0, q = k * n; i < n; i++) o[i * w + k] = b[q + i]; return o; };
const traspuesta = (a, c) => { const n = a.length / c, o = new a.constructor(a.length); for (let k = 0, q = 0; k < c; k++) for (let i = 0; i < n; i++) o[i * c + k] = a[q++]; return o; };
const acumula = (a, c) => { for (let i = c; i < a.length; i++) a[i] += a[i - c]; return a; };
function deshaz(b, t, f, ops) {
  const T = TIPO[t], w = T.BYTES_PER_ELEMENT, S = SIN[w], c = f.length > 1 ? f[f.length - 1] : 1, n = b.length / w; let a = null, tras = ops.includes('T'); const lado = tras ? n / c : f.length > 1 ? n / f[0] : 1;
  for (const o of [...ops].reverse()) { if (o === 'P') a = new S(planos(b, w).buffer); a ||= new S(b.slice().buffer); if (o === 'Z') a = signo(a); if (o === 'D') acumula(a, lado); if (o === 'T') a = traspuesta(a, c); }
  a ||= new S(b.slice().buffer); return new T(a.buffer);
}
function malla(bv, bt, nv) {                             // índices por marca de agua; cada vértice nuevo, respecto a los ya vistos de su triángulo
  const c = new Uint16Array(planos(bt, 2).buffer), I = new Uint32Array(c.length); let alto = -1; for (let i = 0; i < c.length; i++) { const x = alto + 1 - c[i]; I[i] = x; if (x > alto) alto = x; }
  const r = traspuesta(signo(new Uint16Array(planos(bv, 2).buffer)), 4), v = new Uint16Array(nv * 4);
  for (let i = 0; i < c.length; i++) { if (c[i]) continue; const a = I[i], t = i - i % 3; let n = 0, k = []; for (let j = 0; j < 3; j++) { const x = I[t + j]; if (t + j !== i && x < a) k[n++] = x; } for (let e = 0; e < 4; e++) v[a * 4 + e] = r[a * 4 + e] + (n === 2 ? Math.floor((v[k[0] * 4 + e] + v[k[1] * 4 + e]) / 2) : n ? v[k[0] * 4 + e] : a ? v[a * 4 - 4 + e] : 0); }
  return [v, I];
}
async function pixeles(b) { const im = await createImageBitmap(new Blob([b], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), { width: w, height: h } = im, c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); im.close(); const p = new Uint32Array(x.getImageData(0, 0, w, h).data.buffer), o = new Uint8Array(w * h); for (let i = 0; i < o.length; i++) o[i] = p[i]; return { w, h, d: o }; }
async function abre(n, b) {
  if (new Uint8Array(b, 0, 1)[0] === 0x1f) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();   // hay servidores que ya lo dan abierto
  const l = new DataView(b).getUint32(4, true), c = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, l))), o = { m: c.m }, K = c.d, crudo = {};
  for (const k in K) { const [t, f, p, ops = ''] = K[k], x = crudo[k] = new Uint8Array(b, 8 + l + p, f.reduce((a, x) => a * x, ops === 'M' ? 2 : TIPO[t].BYTES_PER_ELEMENT));
    if (ops === 'M' || ops === 'V') continue; if (ops === 'U') { const a = o[k] = new Int8Array(x.slice().buffer), w = f[2]; for (let i = 0; i < a.length; i++) if (i % w) a[i] += a[i - 1]; }
    else if (ops === 'R') { const a = o[k] = signo(new Uint16Array(planos(x, 2).buffer)), w = f[1]; acumula(a, w); for (let i = 0; i < a.length; i++) if (i % w) a[i] += a[i - 1]; } else o[k] = deshaz(x, t, f, ops); }
  if (n === 'terreno') { [o.v, o.t] = malla(crudo.v, crudo.t, K.v[1][0]); [o.vs, o.ts] = malla(crudo.vs, crudo.ts, K.vs[1][0]); }
  if (n === 'aire') {                                    // el ruido viene en un mosaico de 16 x 8 rebanadas
    const { d } = await pixeles(o.ruido), v = new Uint8Array(128 ** 3); for (let k = 0; k < 128; k++) for (let j = 0; j < 128; j++) { const q = ((k >> 4) * 128 + j) * 2048 + (k & 15) * 128; for (let i = 0; i < 128; i++) v[k * 16384 + i * 128 + j] = d[q + i]; } o.ruido = v;
    const [lo, hi] = o.m.z, m = a => { const x = new Float32Array(a.length); for (let i = 0; i < x.length; i++) x[i] = lo + a[i] / 65535 * (hi - lo); return x; }; o.fino = m(o.fino); o.grueso = m(o.grueso); o.pen = (await pixeles(o.pen)).d; }
  if (n.startsWith('nieve')) { const ims = {}; for (const k in K) ims[k] = await pixeles(o[k]); for (const k in K) delete o[k];
    if (ims.limpio_s) { const { w, h, d: a } = ims.limpio_s, e = ims.limpio_c, x = new Uint8Array(w * h * 4); for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) { const k = i * w + j; x[k * 4] = a[k]; x[k * 4 + 1] = e.d[Math.min(i >> 1, e.h - 1) * e.w + Math.min(j >> 1, e.w - 1)]; } o.limpio = { w, h, d: x }; delete ims.limpio_s; delete ims.limpio_c; } Object.assign(o, ims); }
  if (o.bL && o.m.bL) { const [n0, a, , d] = K.bL[1], h = a * 3 * d, L = new Float32Array(o.bL.length), e = o.m.bL / 32767, B = acumula(o.bL, h); for (let i = 0; i < L.length; i++) L[i] = B[i] * e; o.bL = L; }
  return o;
}
onmessage = async ({ data: [id, n, b] }) => { try { const o = await abre(n, b), s = new Set(), ve = x => { for (const k in x) { const y = x[k]; if (ArrayBuffer.isView(y)) s.add(y.buffer); else if (y && y.d) s.add(y.d.buffer); } }; ve(o); postMessage([id, o], [...s]); } catch (e) { postMessage([id, null, n + ': ' + (e.message || e)]); } };
