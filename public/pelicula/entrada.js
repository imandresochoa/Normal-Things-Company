// decide entre la escena en directo y la película en vídeo. ?video y ?directo lo fuerzan
import { empieza } from './carga.js?v=c1a0b71c';
import { aVideo, guarda, MIA } from './respaldo.js?v=ccb31dbd';
const Q = new URLSearchParams(location.search), lento = +guarda(MIA) > Date.now() - 7 * 864e5;      // si hace poco no pudo, no se vuelve a intentar
const video = Q.has('video') || lento && !Q.has('directo') && !Q.has('f') && !Q.has('medir');
if (Q.has('f')) document.documentElement.classList.remove('cargando'); else empieza(!video);
if (video) aVideo(lento ? 'la última vez iba lento' : 'pedido');
else import('./directo.js?v=dae9f221').catch(e => { console.warn(e); window.fallo = String(e); aVideo(e.message); });
