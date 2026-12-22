// decide entre la escena en directo y la película en vídeo. ?video y ?directo lo fuerzan
const Q = new URLSearchParams(location.search), $ = s => document.querySelector(s), MIA = 'ntc-video';
let ya = 0;
export function guarda(k, v) { try { v === undefined ? 0 : localStorage[k] = v; return localStorage[k]; } catch { return undefined; } }
export async function aVideo(motivo, recuerda) {         // el vídeo entra por encima, en el mismo punto: la página mide lo mismo
  if (ya) return; ya = 1; console.info('película en vídeo:', motivo); if (recuerda) guarda(MIA, Date.now());
  window.__directo?.para(); const v = $('#peli'), n = document.createElement('canvas'); n.setAttribute('aria-hidden', 'true'); v.removeAttribute('id'); v.className = 'vieja'; n.id = 'peli'; v.after(n); document.body.classList.add('video');
  $('#medir')?.remove(); if (window.__directo) $('.casa').classList.add('quieta');
  for (const s of ['.casa', '#nombre', '#legal', '.bestia']) for (const e of document.querySelectorAll(s)) { const c = e.cloneNode(true); e.replaceWith(c); }      // sin los manejadores de la otra
  await import('./pelicula.js'); const mira = () => { const e = window.__peli?.estado; if (e && e.nit > 0 || !document.contains(n)) { $('#peli').classList.add('dentro'); if (!document.contains(n)) $('#legal').classList.remove('oscuro'); setTimeout(() => v.remove(), 1200); } else setTimeout(mira, 60); }; mira();
}
const lento = +guarda(MIA) > Date.now() - 7 * 864e5;      // si hace poco no pudo, no se vuelve a intentar
if (Q.has('video') || lento && !Q.has('directo') && !Q.has('f') && !Q.has('medir')) aVideo(lento ? 'la última vez iba lento' : 'pedido');
else import('./directo.js').catch(e => { console.warn(e); window.fallo = String(e); aVideo(e.message); });
