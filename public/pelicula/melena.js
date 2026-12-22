// La melena, simulada en directo: cada guía es una cadena de nueve puntos con peso, viento a rachas y choque con la cabeza y el abrigo.
// En reposo cae por la espalda; la racha la levanta y vuelve a caer. No depende del scroll: solo la raíz sigue a la cabeza.
// a: suelta. b: metida por dentro del cuello del abrigo, con unos mechones fuera.
const K = 9, H = 1 / 100, VX = .866, VY = -.5, NT = 36, NZ = 30, Z0 = .5, DZ = .034, NG_ = 20, DG = .034, PEINE = [0, 0, .06, .014, .003, 0], dado = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export const racha = t => { const a = .5 + .5 * Math.sin(t * 1.02 + 1.9 * Math.sin(t * .43)), b = .5 + .5 * Math.sin(t * .37 + 2 + Math.sin(t * .23)); return a * a * (.25 + .75 * b); };
export function creaMelena(NG, modo = 'a') {
  const N = NG * K, p = new Float32Array(N * 3), v = new Float32Array(N * 3), q = new Float32Array(N * 3), raiz = new Float32Array(NG * 3), L = new Float32Array(NG), capa = new Float32Array(NG), fase = new Float32Array(NG), suelta = new Uint8Array(NG), rad = new Float32Array(NT * NZ), rad2 = new Float32Array(NT * NZ), alt = new Float32Array(NG_ * NG_), alt2 = new Float32Array(NG_ * NG_), ejeX = new Float32Array(NZ), ejeY = new Float32Array(NZ), cab = [0, 0, 0], peine = new Float32Array(N * 3), socia = new Int16Array(NG), des = new Float32Array(NG * 3); let listo = false, resto = 0;
  function abrigo(eV, tipo) {                              // hasta dónde llega el abrigo: por ángulo y altura, y visto desde arriba
    const n = tipo.length; rad.fill(0); alt.fill(-9); const sx = new Float32Array(NZ), sy = new Float32Array(NZ), sn = new Float32Array(NZ);
    for (let i = 0; i < n; i++) { if (tipo[i] > 253) continue; const z = eV[i * 6 + 2], k = (z - Z0) / DZ | 0; if (z < Z0 || k >= NZ) continue; const x = eV[i * 6], y = eV[i * 6 + 1]; if (Math.hypot(x - cab[0], y - cab[1]) < .24) { sx[k] += x; sy[k] += y; sn[k]++; } }
    for (let k = 0; k < NZ; k++) { ejeX[k] = sn[k] ? sx[k] / sn[k] : cab[0]; ejeY[k] = sn[k] ? sy[k] / sn[k] : cab[1]; }
    for (let i = 0; i < n; i++) { if (tipo[i] > 253) continue; const x = eV[i * 6], y = eV[i * 6 + 1], z = eV[i * 6 + 2]; if (z < Z0) continue; const kz = Math.round((z - Z0) / DZ - .5); if (kz >= 0 && kz < NZ) { const dx = x - ejeX[kz], dy = y - ejeY[kz], a = Math.floor((Math.atan2(dy, dx) / 6.28319 + 1) * NT) % NT, r = Math.min(.34, Math.hypot(dx, dy)); if (r > rad[kz * NT + a]) rad[kz * NT + a] = r; }
      const gx = Math.round((x - cab[0]) / DG + NG_ / 2), gy = Math.round((y - cab[1]) / DG + NG_ / 2); if (gx >= 0 && gy >= 0 && gx < NG_ && gy < NG_ && z > alt[gy * NG_ + gx]) alt[gy * NG_ + gx] = z; }
    for (let e = 0; e < 2; e++) { for (let z = 0; z < NZ; z++) for (let a = 0; a < NT; a++) { const i = z * NT + a; let s = 0, w = 0; for (const [da, dz, c] of [[0, 0, 2], [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1]]) { const zz = z + dz; if (zz < 0 || zz >= NZ) continue; const r = rad[zz * NT + (a + da + NT) % NT]; if (r > 0) { s += r * c; w += c; } } rad2[i] = w ? Math.max(e ? 0 : rad[i], s / w) : 0; } rad.set(rad2); }
    for (let y = 0; y < NG_; y++) for (let x = 0; x < NG_; x++) { let m = alt[y * NG_ + x]; if (m < -8) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < NG_ && b < NG_) m = Math.max(m, alt[b * NG_ + a]); } alt2[y * NG_ + x] = m; } alt.set(alt2);
  }
  function choca(i, m) {
    let x = p[i], y = p[i + 1], z = p[i + 2], toca = false; const a = (x - cab[0]) / (.092 + m), b = (y - cab[1]) / (.112 + m), c = (z - cab[2]) / (.128 + m), d = a * a + b * b + c * c;
    if (d < 1) { const s = 1 / Math.sqrt(d + 1e-9); x = cab[0] + (x - cab[0]) * s; y = cab[1] + (y - cab[1]) * s; z = cab[2] + (z - cab[2]) * s; toca = true; }
    const kz = (z - Z0) / DZ - .5; if (kz >= 0 && kz < NZ - 1) { const k = kz | 0, t = kz - k, ex = ejeX[k] + (ejeX[k + 1] - ejeX[k]) * t, ey = ejeY[k] + (ejeY[k + 1] - ejeY[k]) * t, dx = x - ex, dy = y - ey, r = Math.hypot(dx, dy) + 1e-6; if (r < .4) {
      const an = (Math.atan2(dy, dx) / 6.28319 + 1) * NT - .5, a0 = Math.floor(an), u = an - a0, A = a0 % NT, B = (a0 + 1) % NT, R = (rad[k * NT + A] * (1 - u) + rad[k * NT + B] * u) * (1 - t) + (rad[k * NT + NT + A] * (1 - u) + rad[k * NT + NT + B] * u) * t, pr = R + m - r; if (R > 0 && pr > 0) {
        const gx = Math.round((x - cab[0]) / DG + NG_ / 2), gy = Math.round((y - cab[1]) / DG + NG_ / 2), al = gx >= 0 && gy >= 0 && gx < NG_ && gy < NG_ ? alt[gy * NG_ + gx] : -9, pz = al + m - z; if (al < -8 || pz > 0) { if (al > -8 && pz < pr) z += pz; else { x += dx / r * pr; y += dy / r * pr; } toca = true; } } } }
    if (toca) { p[i] = x; p[i + 1] = y; p[i + 2] = z; } return toca;
  }
  function peina(g, base) {                                // la raíz y el arranque, pegados al cráneo y hacia atrás
    const o = g * K * 3; for (let k = 0; k < 2; k++) for (let j = 0; j < 3; j++) { p[o + k * 3 + j] = base[g * K * 4 + j] + peine[o + k * 3 + j]; v[o + k * 3 + j] = 0; }
  }
  function traza(g, base) {                                // el peinado en reposo: por encima del cráneo hasta la nuca, y de ahí abajo. Relativo a la raíz
    const o = g * K * 3, r = [0, 1, 2].map(j => base[g * K * 4 + j]), c = capa[g], E = [.092 + c, .112 + c, .128 + c], P = r.slice(), M = 6, fin = [nuca[0] + (r[0] - cab[0]) * 1.5, nuca[1] - .030 - c, cab[2] - .17];
    let h = false; for (let k = 1; k < K; k++) { for (let e = 0; e < M; e++) { const d = [0, 1, 2].map(j => (P[j] - cab[j]) / E[j]), m = Math.hypot(...d); h ||= Math.hypot(P[0] - fin[0], P[1] - fin[1], P[2] - fin[2]) < .035 || P[2] < fin[2]; let t = h ? [0, -.08, -1] : fin.map((x, j) => x - P[j]); if (!h) { const n = d.map((x, j) => x / E[j]), l = Math.hypot(...n), a = t.reduce((s, x, j) => s + x * n[j] / l, 0); t = t.map((x, j) => x - n[j] / l * a); }
        const l = L[g] / M / Math.max(1e-4, Math.hypot(...t)); for (let j = 0; j < 3; j++) P[j] += t[j] * l; const d2 = [0, 1, 2].map(j => (P[j] - cab[j]) / E[j]), m2 = Math.hypot(...d2); if (m2 < 1 || !h && m2 < 1.15) for (let j = 0; j < 3; j++) P[j] = cab[j] + (P[j] - cab[j]) / m2; } for (let j = 0; j < 3; j++) peine[o + k * 3 + j] = P[j] - r[j]; }
  }
  function nace(base) {
    for (let g = 0; g < NG; g++) { let s = 0; for (let k = 1; k < K; k++) { const a = (g * K + k) * 4; s += Math.hypot(base[a] - base[a - 4], base[a + 1] - base[a - 3], base[a + 2] - base[a - 2]); } const h = dado(g), m = Math.floor(base[g * K * 4] * 61) * 7 + Math.floor(base[g * K * 4 + 2] * 53) * 13 + Math.floor(base[g * K * 4 + 1] * 47);
      suelta[g] = modo !== 'b' || dado(m + 3) < .2 ? 1 : 0; capa[g] = .004 + .036 * h; fase[g] = dado(m) + .16 * dado(g + 900); L[g] = (modo === 'b' ? suelta[g] ? .50 + .16 * dado(g + 50) : .33 + .05 * h : Math.min(.90, s * .96)) / (K - 1); traza(g, base); socia[g] = -1; }
    // se simula una de cada tres; las otras acompañan a la más cercana, con su raíz y un poco abiertas en la punta
    for (let g = 0; g < NG; g++) { if (g % 3 === 0) continue; let m = 9, s = 0; for (let h = 0; h < NG; h += 3) { if (suelta[h] !== suelta[g]) continue; const d = Math.hypot(base[g * K * 4] - base[h * K * 4], base[g * K * 4 + 1] - base[h * K * 4 + 1], base[g * K * 4 + 2] - base[h * K * 4 + 2]) + .01 * dado(g * 3 + h); if (d < m) { m = d; s = h; } } socia[g] = s; for (let j = 0; j < 3; j++) des[g * 3 + j] = (dado(g * 5 + j) - .5) * .075; }
  }
  const nuca = [0, 0, 0];
  function paso(t) {
    for (let g = 0; g < NG; g += 3) {
      const o = g * K * 3, f = fase[g] * 6.283, l = L[g], ata = !suelta[g];
      for (let k = 2; k < K; k++) { const i = o + k * 3, u = k / (K - 1), x = p[i], y = p[i + 1], z = p[i + 2], s = x * VX + y * VY, ti = t - .16 * u, G = racha(ti + .10 * Math.sin(f)), W = 1.9 + 12.5 * G, w1 = Math.sin(s * 7 - ti * 6.1 + f), w2 = Math.sin(s * 13 - ti * 10.7 + f * 1.7 + z * 5), w3 = Math.sin(z * 6 - ti * 4.3 + f * 2.3), T = W * (.18 + .34 * u);
        const wx = W * VX * (1 + .16 * w3) - VY * T * (w1 * .7 + w2 * .4), wy = W * VY * (1 + .16 * w3) + VX * T * (w1 * .7 + w2 * .4), wz = W * .10 + T * (w3 * .55 + w2 * .45), c = 1 - Math.exp(-(1.5 + .10 * W) * H * (ata ? .8 : 1));
        q[i] = x; q[i + 1] = y; q[i + 2] = z; v[i] += (wx - v[i]) * c; v[i + 1] += (wy - v[i + 1]) * c; v[i + 2] += (wz - v[i + 2]) * c - 9.81 * H; p[i] = x + v[i] * H; p[i + 1] = y + v[i + 1] * H; p[i + 2] = z + v[i + 2] * H; }
      const i9 = o + (K - 1) * 3, e9 = (dado(g + 77) - .5) * .11;
      for (let it = 0; it < 2; it++) {
        for (let k = 2; k < 6; k++) { const i = o + k * 3, e = PEINE[k]; for (let j = 0; j < 3; j++) p[i + j] += (p[o + j] + peine[i + j] - p[i + j]) * e; }          // cerca de la raíz manda el peinado
        for (let k = 2; k < K; k++) { const i = o + k * 3; junta(i - 3, i, l, k > 2 ? .5 : 0, 0); junta(i - 6, i, 2 * l * .985, k > 3 ? .15 : 0, .25); }          // no se estira, y se dobla poco
        if (ata) { p[i9] = nuca[0] + e9; p[i9 + 1] = nuca[1] + Math.abs(e9) * .25; p[i9 + 2] = nuca[2]; }
      }
      for (let k = 2; k < K; k++) { const i = o + k * 3, r = !(ata && k > K - 3) && choca(i, .005 + capa[g] * Math.min(1, k / 3)) ? .90 : .998; for (let j = 0; j < 3; j++) v[i + j] = (p[i + j] - q[i + j]) / H * r; }
      for (let k = 2; k < K; k++) { const i = o + k * 3, b = k < K - 1 ? 3 : 0; for (let j = 0; j < 3; j++) v[i + j] += ((v[i - 3 + j] + v[i + b + j]) * .5 - v[i + j]) * .12; const m = Math.hypot(v[i], v[i + 1], v[i + 2]); if (m > 9) for (let j = 0; j < 3; j++) v[i + j] *= 9 / m; }
    }
  }
  function junta(i, j, l, wi, solo) { const x = p[j] - p[i], y = p[j + 1] - p[i + 1], z = p[j + 2] - p[i + 2], d = Math.hypot(x, y, z) + 1e-9; if (solo && d > l) return; const s = (d - l) / d * (solo || 1), a = s * wi, b = s * (1 - wi); p[i] += x * a; p[i + 1] += y * a; p[i + 2] += z * a; p[j] -= x * b; p[j + 1] -= y * b; p[j + 2] -= z * b; }
  function une(i, j, l) { const x = p[i] - p[j], y = p[i + 1] - p[j + 1], z = p[i + 2] - p[j + 2], s = l / (Math.hypot(x, y, z) + 1e-9); p[i] = p[j] + x * s; p[i + 1] = p[j + 1] + y * s; p[i + 2] = p[j + 2] + z * s; }
  // base: las raíces del fotograma, relativas a sus pies. t: reloj del aire en segundos. nuevo: de cero, con unos segundos de rodaje
  return { K, NG, avanza(base, eV, tipo, t, dt, sal, nuevo, cambia) {
    if (cambia || !listo || nuevo) { let x = 0, y = 0, z = 0; for (let g = 0; g < NG; g++) { x += base[g * K * 4]; y += base[g * K * 4 + 1]; z += base[g * K * 4 + 2]; } cab[0] = x / NG; cab[1] = y / NG + .032; cab[2] = z / NG - .042; nuca[0] = cab[0] + .004; nuca[1] = cab[1] - .062; nuca[2] = cab[2] - .235; abrigo(eV, tipo); }
    let n; if (!listo || nuevo) { nace(base); for (let g = 0; g < NG; g++) { peina(g, base); const o = g * K * 3; for (let k = 2; k < K; k++) { const i = o + k * 3; for (let j = 0; j < 3; j++) p[i + j] = p[o + j] + peine[i + j]; v[i] = v[i + 1] = v[i + 2] = 0; } } listo = true; n = 120; resto = 0; }
    else { resto += dt; n = Math.min(6, Math.floor(resto / H)); resto = Math.min(H, resto - n * H); if (cambia) for (let g = 0; g < NG; g++) { const o = g * K * 3, dx = base[g * K * 4] - p[o], dy = base[g * K * 4 + 1] - p[o + 1], dz = base[g * K * 4 + 2] - p[o + 2]; for (let k = 2; k < K; k++) { const i = o + k * 3, w = 1 - .35 * k / (K - 1); p[i] += dx * w; p[i + 1] += dy * w; p[i + 2] += dz * w; } peina(g, base); } }
    for (let k = n; k > 0; k--) paso(t - (k - 1) * H); if (!n && cambia) for (let g = 0; g < NG; g++) for (let k = 2; k < K; k++) une((g * K + k) * 3, (g * K + k - 1) * 3, L[g]);
    for (let g = 0; g < NG; g++) { if (g % 3 === 0) continue; const o = g * K * 3, s = socia[g] * K * 3; for (let k = 2; k < K; k++) { const u = k / (K - 1); for (let j = 0; j < 3; j++) { p[o + k * 3 + j] = p[s + k * 3 + j] + (p[o + j] - p[s + j]) * (1 - .55 * u) + des[g * 3 + j] * u * (suelta[g] ? 1 : 0); v[o + k * 3 + j] = v[s + k * 3 + j]; } } }
    for (let i = 0; i < N; i++) { for (let j = 0; j < 3; j++) sal[i * 4 + j] = p[i * 3 + j] + v[i * 3 + j] * resto; }
  } };
}
