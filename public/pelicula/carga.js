// La carga: baja los datos en paralelo y por orden de necesidad, y el logo se dibuja con lo que de verdad va llegando.
import { DATOS } from './huellas.js?v=752d0bc7';
const $ = s => document.querySelector(s), raiz = document.documentElement, lim = (x, a, b) => Math.min(b, Math.max(a, x)), espera = ms => new Promise(s => setTimeout(s, ms));
// la película acaba en FIN, con los dos pies en la nieve junto al lobo. Los últimos FRENA fotogramas piden cada vez más scroll: llega, no se corta
window.__viva = 1;                                      // señal para la red de seguridad de index.html
export const INI = 24, FIN = 810, FRENA = 40; const U = FIN - INI + FRENA;      // U manda en la altura de #largo: 100 + 1300 · U / 935 lvh
export const deSitio = p => { const u = lim(p, 0, 1) * U, t = 1 - (u - (U - 2 * FRENA)) / (2 * FRENA); return t >= 1 ? INI + u : FIN - FRENA * t * t; }, alSitio = f => lim((f < FIN - FRENA ? f - INI : U - 2 * FRENA * Math.sqrt(lim(FIN - f, 0, FRENA) / FRENA)) / U, 0, 1);
export const TOPE = 5000, TERCIO = 300;                  // se abre con el primer tercio; a los 5 s, con lo justo para empezar. Lo demás sigue bajando con la película abierta
export const MAS = Math.min(screen.width, screen.height) >= 600;          // el ordenador baja también la segunda parte del pelo
const BASE = ['guion', 'terreno', 'aire', 'ella'], TRAMO = { bisonte: [150, 440], carnero: [430, 740], cancerbero: [678, 960] };
export const calma = matchMedia('(prefers-reduced-motion: reduce)');
export const respira = () => new Promise(s => { const t = setTimeout(s, 60); requestAnimationFrame(() => { clearTimeout(t); setTimeout(s); }); });          // deja pintar entre dos trabajos largos

// ---- descargas: seis a la vez, primero lo que hace falta antes
const cola = new Map(), hecho = {}; let van = 0; export const cuenta = { bajado: 0 };
async function baja(n, e) {
  const [v, peso] = DATOS[n] || ['', 1];
  for (let k = 0; ; k++) {
    const c = new AbortController(); let t, seco = 0; const vigila = () => { clearTimeout(t); t = setTimeout(() => { seco = 1; c.abort(); }, 15000); };
    try {
      vigila(); const r = await fetch(new URL(`escena/${n}.bin?v=${v}`, import.meta.url), { signal: c.signal, priority: e.pri < 1000 ? 'high' : 'low' }); if (!r.ok) throw Error(n + ' ' + r.status);
      const p = []; let s = 0; for (const l = r.body.getReader(); ;) { const { done, value } = await l.read(); if (done) break; vigila(); p.push(value); s += value.length; hecho[n] = Math.min(1, s / peso); }
      hecho[n] = 1; cuenta.bajado += s; return await new Blob(p).arrayBuffer();
    } catch (x) { if (k > 3 || seco && k) throw x; await espera(400 * 2 ** k); } finally { clearTimeout(t); }
  }
}
const tanda = e => e.pri < 20 ? 0 : e.pri < 1000 ? 1 : 2;       // lo justo, el primer tercio y el resto: una tanda no le quita red a la anterior
function sigue() {
  while (van < 6) { let e = null; for (const x of cola.values()) if (!x.va && (!e || x.pri < e.pri)) e = x; if (!e || [...cola.values()].some(x => x.va && !x.ya && tanda(x) < tanda(e))) return; e.va = 1; van++; baja(e.n, e).then(e.ok, e.no).finally(() => { e.ya = 1; van--; sigue(); }); }
}
function pide(n, pri) { let e = cola.get(n); if (e) { e.pri = Math.min(e.pri, pri); return e; } e = { n, pri }; e.p = new Promise((a, b) => { e.ok = a; e.no = b; }); e.p.catch(() => {}); cola.set(n, e); queueMicrotask(sigue); return e; }
export function trae(n) { const e = pide(n, 0), x = () => cola.delete(n); e.p.then(x, x); return e.p; }
export const claves = c => { const K = Object.keys(DATOS).filter(n => n.startsWith('nieve_' + c)).sort(); return K.slice(0, K.findIndex(n => +n.slice(8) >= FIN) + 1); };      // lo que viene después del final no se baja
const con2 = n => MAS ? [n, n + '_2'] : [n];
export function hace_falta(c, f, largo) {                // la nieve y las bestias que se ven entre f y f + largo
  const K = claves(c), en = K.map(n => +n.slice(8)); let a = 0; while (a < K.length - 2 && en[a + 1] <= f) a++; let b = a + 1; while (b < K.length - 1 && en[b] < f + largo) b++;
  return [...K.slice(a, b + 1), ...Object.keys(TRAMO).filter(n => TRAMO[n][0] <= f + largo && TRAMO[n][1] >= f).flatMap(con2)];
}
export function orden(c, f) { const de = n => n.startsWith('nieve') ? +n.slice(8) : TRAMO[n.replace('_2', '')][0], d = n => { const x = de(n) - f; return x < -120 ? 960 - x : Math.max(0, x); }; return [...claves(c), ...Object.keys(TRAMO).flatMap(con2)].sort((a, b) => d(a) - d(b)); }

// ---- el logo es la barra de carga
export const plan = { cam: 'H', f: 24, vuelta: false, minimo: [], primero: [], todo: [] };
export const adelanta = L => L.forEach((n, i) => pide(n, 1000 + i));
// los tiempos de la carga, para el medidor
export const marcas = { via: 'directo' }, marca = k => { marcas[k] ??= Math.round(performance.now()); };
let atasco = 0, cuando = 0;
export function tiempos() { const m = marcas, s = x => x === undefined ? '—' : (x / 1000).toFixed(2) + ' s', pp = performance.getEntriesByType('paint')[0]?.startTime; return `carga: ${m.via}\nprimer pintado ${s(pp)}  código en marcha ${s(m.trazo)}\ndatos ${s(m.datos)}  programas ${s(m.programas)}\nsubida ${s(m.subida)}  calentamiento ${s(m.caliente)}  apertura ${s(m.abre)}\natasco más largo ${Math.round(atasco)} ms (a los ${s(cuando)})  todo dentro ${s(m.todo)}\nabrió con ${((m.bytes || 0) / 1e6).toFixed(1)} MB`; }
const T85 = -2 * Math.log(1 - .85 / .9), alT = p => p <= .85 ? -2 * Math.log(1 - p / .9) : T85 + (p - .85) * 40, deT = t => t <= T85 ? .9 * (1 - Math.exp(-t / 2)) : .85 + (t - T85) / 40;      // el avance mínimo, por tiempo: el mismo que escribe index.html
let real = { baja: 0, prog: 0, sube: 0, calienta: 0 }, quiere = [], p = 0, meta = 0, fin = null, tramos = null, ant = 0, y0 = 0, video = 0, abierta = !raiz.classList.contains('cargando'), pMov = 0, tMov = 0;
export const avisa = (k, x) => { real[k] = Math.max(real[k], x); };
export const basta = l => { quiere = [...BASE, ...l]; };  // con esto se abre: el dibujo cuenta solo lo que falta para eso
function progreso() {
  if (video) return Math.max(meta, 1 - Math.exp(-(performance.now() - video) / 9000));
  let a = 0, b = 0; for (const n of quiere) { const q = DATOS[n]?.[1] || 1; a += q * (hecho[n] || 0); b += q; } real.baja = b ? a / b : 0; return .74 * real.baja + .08 * real.prog + .11 * real.sube + .07 * real.calienta;
}
const trazos = () => document.querySelectorAll('.trazo path'), largoDe = e => +e.style.getPropertyValue('--l');
function dibujaLogo(t) {
  const L = trazos(); if (!tramos) { const l = [...L].map(largoDe), s = l.reduce((a, b) => a + b, 0); let q = 0; tramos = l.map(x => [q / s, (q += x) / s, x]); p = [...L].reduce((a, e, i) => a + tramos[i][2] * (1 - lim(parseFloat(getComputedStyle(e).strokeDashoffset) / tramos[i][2] || 0, 0, 1)), 0) / s; T0 = alT(p) - t / 1000; }      // sigue desde donde lo dejó el CSS
  if (calma.matches) return; L.forEach((e, i) => { const [a, b, l] = tramos[i], u = lim((p - a) / (b - a), 0, 1); e.style.animation = 'none'; e.style.strokeDashoffset = (u > 0 ? l * (1 - u) : l + 4) + 'px'; });
  // si está casi escrito y aún falta, un brillo recorre la línea en bucle
  const c = $('.casa'), si = p > .96 && !fin; if (si !== brilla) { brilla = si; t0B = t; c.classList.toggle('brilla', si); } if (si || !c.dataset.limpio) { const h = si ? (t - t0B) / 2200 % 1.25 : 9; document.querySelectorAll('.tenue path').forEach((e, i) => { const [a, b, l] = tramos[i], u = lim((h - .16 - a) / (b - a), 0, 1) * l, v = lim((h - a) / (b - a), 0, 1) * l; e.style.strokeDasharray = si ? `${(v - u).toFixed(2)}px 999px` : ''; e.style.strokeDashoffset = si ? (v - 2 * u + 999).toFixed(2) + 'px' : ''; e.style.visibility = si && v <= u ? 'hidden' : ''; }); c.dataset.limpio = si ? '' : 1; }
}
let T0 = 0, brilla = false, t0B = 0;
function late(t) {
  if (abierta) return; requestAnimationFrame(late); const dt = Math.min(.05, (t - ant) / 1000 || 0), r = progreso(); if (ant && t - ant > atasco && !document.hidden) { atasco = t - ant; cuando = t; } ant = t; if (r > pMov + .002) { pMov = r; tMov = t; } if (document.hidden) tMov = t; if (!fin && t - tMov > 25000) return rinde();
  meta = fin ? 1 : Math.max(meta, Math.min(.97, r), Math.min(.985, deT(T0 + t / 1000))); if (p > .96) meta = 1; const d = meta - p; p = Math.min(meta, p + Math.min(Math.max(d * (1 - Math.exp(-dt * 6)), fin ? dt * .6 : dt * .004), dt / (plan.vuelta || fin ? .55 : 1.15))); dibujaLogo(t); if (fin && p >= 1) { const f = fin; fin = null; setTimeout(f, plan.vuelta ? 0 : 160); }
}
const maxY = () => raiz.scrollHeight - $('#peli').clientHeight, quieto = e => e.preventDefault(), clava = () => { if (Math.abs(scrollY - y0) > 1) scrollTo(0, y0); }, teclas = e => { if ([' ', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) e.preventDefault(); };
const NO = { passive: false }; let pos = 0; const gira = () => { y0 = Math.round(pos * maxY()); clava(); };
export function empieza(enDirecto) {
  let g = 0; try { g = +sessionStorage.peli || 0; } catch {} const t = performance.getEntriesByType('navigation')[0]?.type; try { history.scrollRestoration = 'manual'; } catch {}
  if (g > 0 && (t === 'back_forward' || t === 'reload')) pos = lim(g, 0, 1); plan.vuelta = t === 'back_forward' && pos > 0; gira();
  const casa = $('.casa'); if (!abierta) { addEventListener('wheel', quieto, NO); addEventListener('touchmove', quieto, NO); addEventListener('keydown', teclas); addEventListener('scroll', clava); addEventListener('resize', gira); }
  if (!plan.vuelta && !abierta) casa.classList.add('grande'); $('#largo').setAttribute('aria-busy', 'true');
  const s = document.createElement('p'); s.id = 'estado'; s.setAttribute('role', 'status'); document.body.append(s); setTimeout(() => { if (!abierta) s.textContent = 'Loading'; }, 400);
  if (enDirecto) { plan.cam = innerWidth / $('#peli').clientHeight < .82 ? 'V' : 'H'; plan.f = deSitio(pos); plan.minimo = hace_falta(plan.cam, plan.f, 0); plan.primero = plan.vuelta ? plan.minimo : hace_falta(plan.cam, plan.f, TERCIO); plan.todo = orden(plan.cam, plan.f); basta(plan.primero);
    BASE.forEach((n, i) => pide(n, i)); plan.minimo.forEach((n, i) => pide(n, i + 5)); plan.primero.forEach((n, i) => pide(n, 20 + i)); plan.todo.forEach((n, i) => pide(n, 1000 + i)); } else video = performance.now();
  if (abierta) return; marca('trazo'); dibujaLogo(performance.now()); requestAnimationFrame(late);
}
const suelta = () => { abierta = true; $('#largo').removeAttribute('aria-busy'); $('#estado').textContent = ''; removeEventListener('wheel', quieto, NO); removeEventListener('touchmove', quieto, NO); removeEventListener('keydown', teclas); removeEventListener('scroll', clava); removeEventListener('resize', gira); const v = $('.casa svg'); if (!calma.matches) v.animate({ opacity: [getComputedStyle(v).opacity, 1] }, 400); raiz.classList.remove('cargando', 'vuelta'); $('.casa').classList.remove('brilla'); document.querySelectorAll('.casa path').forEach(e => { for (const k of ['animation', 'stroke-dashoffset', 'stroke-dasharray', 'visibility']) e.style.removeProperty(k); }); };
export function rinde() { if (abierta) return; suelta(); $('.casa').classList.remove('grande'); fin?.(); window.__red?.(); }      // nada avanza: imagen fija y enlaces; si luego llega, entra igual
export const alVideo = motivo => { video ||= performance.now(); marcas.via = 'vídeo, ' + motivo; };
// acaba el dibujo y abre: el mismo logo encoge hasta su esquina
export async function termina() {
  marcas.bytes = cuenta.bajado; if (!abierta) { await new Promise(s => fin = s); if (!abierta) suelta(); } marca('abre'); raiz.classList.remove('sin'); const c = $('.casa'); if (!c.classList.contains('grande')) return;
  if (calma.matches) { c.animate({ opacity: [1, 0] }, { duration: 350, fill: 'forwards' }).finished.then(a => { c.classList.remove('grande'); a.cancel(); c.animate({ opacity: [0, 1] }, 500); }); return; }
  const a = c.getBoundingClientRect(); c.classList.remove('grande'); const b = c.getBoundingClientRect(); c.classList.add('grande'); const x = a.left + a.width / 2, y = a.top + a.height / 2;
  c.animate({ transform: [`translate(${-a.width / 2}px,${-a.height / 2}px) scale(1)`, `translate(${b.left - x}px,${b.top - y}px) scale(${b.width / a.width})`] }, { duration: 1500, easing: 'cubic-bezier(.65,0,.12,1)', fill: 'forwards' }).finished.then(m => { c.classList.remove('grande'); m.cancel(); });
}
