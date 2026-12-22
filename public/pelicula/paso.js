// Del scroll al instante de la película: un muelle con amortiguación crítica que nunca se pasa ni devuelve la película.
// Su firmeza depende de la mano: dedo pegado, casi directo; trackpad, que ya trae inercia, firme; rueda y teclas, blando.
import { INI, FIN } from './carga.js?v=c1a0b71c';
const lim = (x, a, b) => Math.min(b, Math.max(a, x)), MANO = { dedo: 17, suelto: 9, pad: 13, rueda: 7.5, tecla: 6 }, VMAX = 260;      // VMAX: fotogramas por segundo, para Inicio, Fin y saltos largos
export function creaPaso(apoyos, f0, y0) {
  const s = { f: f0, obj: f0, vel: 0, quieto: 1, dir: 1, mano: 'rueda' }; let w = 9, resto = 0, vr = 0, meta = 0, qAnt = f0, yAnt = y0, ancla = y0, tPad = -1e9;
  // el siguiente fotograma con los dos pies en la nieve
  function apoyo(x) { if (x < INI + 2 || x >= FIN) return x; if (s.dir > 0) { if (x > 795) return FIN; for (const p of apoyos) if (p - 1 >= x) return p - 1; return x; } for (let i = apoyos.length - 1; i >= 0; i--) if (apoyos[i] - 1 <= x) return apoyos[i] - 1; return x; }
  s.rueda = (d, modo, t) => { const a = Math.abs(d), pad = !modo && (a < 50 || a % 1 || t - tPad < 400); if (pad) tPad = t; s.mano = pad ? 'pad' : 'rueda'; };
  s.coloca = (q, y) => { s.f = s.obj = qAnt = q; s.vel = resto = vr = meta = 0; yAnt = ancla = y; };
  s.situa = (q, y) => { resto = vr = meta = 0; qAnt = q; yAnt = ancla = y; };
  s.avanza = (dt, q, y) => {
    y = Math.max(0, y); if (Math.abs(y - yAnt) > .5) { yAnt = y; s.quieto = 0; } else s.quieto += dt;
    if ((y - ancla) * s.dir > 0) ancla = y; else if ((ancla - y) * s.dir > 8) { s.dir = -s.dir; ancla = y; }          // un rebote de unos píxeles no es darse la vuelta
    // al soltar, ella termina el paso: arranca y acaba suave, no de golpe. Lo que adelanta se gasta luego con el scroll
    const dq = Math.abs(q - qAnt); qAnt = q; if (dq) { meta = resto = Math.sign(resto) * Math.max(0, Math.abs(resto) - dq * .5); vr *= Math.exp(-dt * 12); } else if (s.quieto > .14 && s.mano !== 'dedo') { const p = apoyo(q + meta); if (Math.abs(p - q) <= 14) meta = p - q; }
    { const x = resto - meta, k = (vr + 3.4 * x) * dt, e = Math.exp(-3.4 * dt); resto = meta + (x + k) * e; vr = (vr - 3.4 * k) * e; if (Math.abs(resto - meta) < .004) { resto = meta; vr = 0; } } s.obj = lim(q + resto, INI, FIN);
    w += (MANO[s.mano] - w) * (1 - Math.exp(-dt * 5)); const lejos = 2 * Math.min(VMAX, Math.abs(s.vel) + 90) / w, o = s.f + lim(s.obj - s.f, -lejos, lejos);
    let x = s.f - o; if (x * s.vel < 0 && Math.abs(s.vel) > w * Math.abs(x)) s.vel = -Math.sign(x) * w * Math.abs(x);          // si el muelle se ablanda de pronto, no se pasa
    const k = (s.vel + w * x) * dt, e = Math.exp(-w * dt); s.f = lim(o + (x + k) * e, INI, FIN); s.vel = (s.vel - w * k) * e; if (Math.abs(s.obj - s.f) < .004 && Math.abs(s.vel) < .05) { s.f = s.obj; s.vel = 0; }
    return s.f;
  };
  return s;
}
