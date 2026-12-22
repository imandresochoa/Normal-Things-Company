// el vídeo de la película, para cuando la escena en directo no puede
import { alVideo, rinde, termina, tiempos } from './carga.js?v=c1a0b71c';
const $ = s => document.querySelector(s); export const MIA = 'ntc-video'; let ya = 0;
export function guarda(k, v) { try { v === undefined ? 0 : localStorage[k] = v; return localStorage[k]; } catch { return undefined; } }
export async function aVideo(motivo, recuerda) {         // el vídeo entra por encima, en el mismo punto: la página mide lo mismo
  if (ya) return; ya = 1; console.info('película en vídeo:', motivo); if (recuerda) guarda(MIA, Date.now()); alVideo(motivo);
  window.__directo?.para(); const v = $('#peli'), n = document.createElement('canvas'); n.setAttribute('aria-hidden', 'true'); v.removeAttribute('id'); v.className = 'vieja'; n.id = 'peli'; v.after(n); document.body.classList.add('video');
  for (const s of ['#medir', '.casa', '#nombre', '#legal', '.bestia']) for (const e of document.querySelectorAll(s)) { const c = e.cloneNode(true); e.replaceWith(c); }      // sin los manejadores de la otra
  const m = $('#medir'), ve = () => { m.hidden = !m.hidden; m.textContent = tiempos(); }; let toques = []; $('.casa').addEventListener('click', e => { toques = toques.filter(t => e.timeStamp - t < 1200).concat(e.timeStamp); if (toques.length > 2) { toques = []; ve(); } });
  setTimeout(rinde, 15000); try { await import('./pelicula.js?v=489777fe') } catch (e) { console.warn(e); return rinde(); } const mira = async () => { const e = window.__peli?.estado; if (e && e.nit > 0 || !document.contains(n)) { await termina(); $('#peli').classList.add('dentro'); if (!document.contains(n)) $('#legal').classList.remove('oscuro'); setTimeout(() => v.remove(), 1200); } else setTimeout(mira, 60); }; mira();
}
