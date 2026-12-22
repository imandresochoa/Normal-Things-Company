// La melena, simulada en directo: cada guía es una cadena de nueve puntos con peso, viento a rachas y choque con la cabeza y el abrigo.
// En reposo cae por la espalda; la racha la levanta y vuelve a caer. No depende del scroll: solo la raíz sigue a la cabeza.
// El peso, el arrastre, los mechones y el latigazo salen de la melena de la caminante (blender/caminante/scripts/pelo.cpp).
// a: suelta. b: metida por dentro del cuello del abrigo, con unos mechones fuera.
const K = 9, H = 1 / 100, VX = .866, VY = -.5, NT = 36, NZ = 30, Z0 = .5, DZ = .034, NG_ = 20, DG = .034, FUERA = [0, 252, 264, 405, 87, 582, 246, 33, 126, 639, 588, 18], PEINE = [0, 0, .07, .018, .004, 0], dado = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export const racha = t => { const a = .5 + .5 * Math.sin(t * 1.02 + 1.9 * Math.sin(t * .43)), b = .5 + .5 * Math.sin(t * .37 + 2 + Math.sin(t * .23)); return a * a * (.25 + .75 * b); };
export function creaMelena(NG, modo = 'a') {
  const N = NG * K, p = new Float32Array(N * 3), v = new Float32Array(N * 3), q = new Float32Array(N * 3), raiz = new Float32Array(NG * 3), L = new Float32Array(NG), capa = new Float32Array(NG), fase = new Float32Array(NG), suelta = new Uint8Array(NG), rad = new Float32Array(NT * NZ), rad2 = new Float32Array(NT * NZ), alt = new Float32Array(NG_ * NG_), alt2 = new Float32Array(NG_ * NG_), ejeX = new Float32Array(NZ), ejeY = new Float32Array(NZ), cab = [0, 0, 0], peine = new Float32Array(N * 3), socia = new Int16Array(NG), des = new Float32Array(NG * 3), mecha = new Int16Array(NG), sep = new Float32Array(NG), tapada = new Float32Array(NG), lat = new Float32Array(NG), vec = new Uint16Array(NG * 2); let listo = false, resto = 0;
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
    const bz = (cab[2] - .235 - z) / .13; if (bz > -1 && bz < 1) m += .040 * (1 - bz * bz);          // la piel del cuello abulta más que la malla
    const kz = (z - Z0) / DZ - .5; if (kz >= 0 && kz < NZ - 1) { const k = kz | 0, t = kz - k, ex = ejeX[k] + (ejeX[k + 1] - ejeX[k]) * t, ey = ejeY[k] + (ejeY[k + 1] - ejeY[k]) * t, dx = x - ex, dy = y - ey, r = Math.hypot(dx, dy) + 1e-6; if (r < .4) {
      const an = (Math.atan2(dy, dx) / 6.28319 + 1) * NT - .5, a0 = Math.floor(an), u = an - a0, A = a0 % NT, B = (a0 + 1) % NT, R = (rad[k * NT + A] * (1 - u) + rad[k * NT + B] * u) * (1 - t) + (rad[k * NT + NT + A] * (1 - u) + rad[k * NT + NT + B] * u) * t, pr = R + m - r; if (R > 0 && pr > 0) {
        const gx = Math.round((x - cab[0]) / DG + NG_ / 2), gy = Math.round((y - cab[1]) / DG + NG_ / 2), al = gx >= 0 && gy >= 0 && gx < NG_ && gy < NG_ ? alt[gy * NG_ + gx] : -9, pz = al + m - z; if (al < -8 || pz > 0) { if (al > -8 && pz < pr) z += pz; else { x += dx / r * pr; y += dy / r * pr; } toca = true; } } } }
    if (toca) { p[i] = x; p[i + 1] = y; p[i + 2] = z; } return toca;
  }
  function peina(g, base) {                                // la raíz y el arranque, pegados al cráneo y hacia atrás
    const o = g * K * 3; for (let k = 0; k < 2; k++) for (let j = 0; j < 3; j++) { p[o + k * 3 + j] = base[g * K * 4 + j] + peine[o + k * 3 + j]; v[o + k * 3 + j] = 0; }
  }
  function traza(g, base) {                                // el peinado en reposo: por encima del cráneo hasta la nuca, y de ahí abajo. Relativo a la raíz
    const o = g * K * 3, r = [0, 1, 2].map(j => base[g * K * 4 + j]), c = capa[g], E = [.092 + c, .112 + c, .128 + c], P = r.slice(), M = 6, fin = [nuca[0] + (r[0] - cab[0]) * 1.7, nuca[1] - .030 - c, cab[2] - .17];
    let h = false; for (let k = 1; k < K; k++) { for (let e = 0; e < M; e++) { const d = [0, 1, 2].map(j => (P[j] - cab[j]) / E[j]), m = Math.hypot(...d); h ||= Math.hypot(P[0] - fin[0], P[1] - fin[1], P[2] - fin[2]) < .035 || P[2] < fin[2]; let t = h ? [0, -.08, -1] : fin.map((x, j) => x - P[j]); if (!h) { const n = d.map((x, j) => x / E[j]), l = Math.hypot(...n), a = t.reduce((s, x, j) => s + x * n[j] / l, 0); t = t.map((x, j) => x - n[j] / l * a); }
        const l = L[g] / M / Math.max(1e-4, Math.hypot(...t)); for (let j = 0; j < 3; j++) P[j] += t[j] * l; const d2 = [0, 1, 2].map(j => (P[j] - cab[j]) / E[j]), m2 = Math.hypot(...d2); if (m2 < 1 || !h && m2 < 1.15) for (let j = 0; j < 3; j++) P[j] = cab[j] + (P[j] - cab[j]) / m2; } for (let j = 0; j < 3; j++) peine[o + k * 3 + j] = P[j] - r[j]; }
  }
  function recoge(g, base) {                               // B: pegado al cráneo, una bolsa en la nuca y adentro del cuello
    const o = g * K * 3, r = [0, 1, 2].map(j => base[g * K * 4 + j]), q = mecha[g], c = .012 + .008 * dado(q + 31) + .010 * dado(g + 31), E = [.092, .112, .128], X = r[0] - cab[0], lado = X + (dado(q + 41) - .5) * .05 < 0 ? -1 : 1, h = dado(g + 61), Y = nuca[1], P = r.slice(), C = [r.slice()];
    // de la coronilla se abre hacia las sienes, y desde ahí se recoge en curva hacia una bolsa ancha y floja
    const an = Math.max(-.100, Math.min(.100, X * .85 + lado * (.004 + .040 * dado(q + 43) + .016 * dado(g + 43)))), Xb = an * (.70 + .18 * dado(q + 47)), B = .034 * Math.min(1, (Xb / .075) ** 2), sube = r[2] > cab[2] + .035 && r[1] < cab[1] + .06;
    const F = [...(sube ? [[cab[0] + an * 1.06, cab[1] - .060, cab[2] - .022]] : []), [nuca[0] + an * .98, cab[1] - .100 + 3.2 * an * an, cab[2] - .085], [nuca[0] + Xb, Y - .076 - .042 * h + 2.4 * an * an, cab[2] - .130 - .022 * h + B * .4], [nuca[0] + Xb * .82, Y - .062 - .042 * h + 2.4 * an * an, cab[2] - .168 - .030 * h + B], [nuca[0] + Xb * .40, Y + .010, cab[2] - .215]], S = F.length - 4;
    let e = 0; for (let n = 0; n < 180 && e < F.length; n++) { let t = F[e].map((x, j) => x - P[j]); const d = Math.hypot(...t); if (d < .012) { e++; continue; }
      if (e < S) { const N = P.map((x, j) => (x - cab[j]) / E[j] / E[j]), l = Math.hypot(...N), a = t.reduce((s, x, j) => s + x * N[j] / l, 0); t = t.map((x, j) => x - N[j] / l * a); }
      const l = .006 / Math.max(1e-4, Math.hypot(...t)); for (let j = 0; j < 3; j++) P[j] += t[j] * l; if (e < S) { const m = Math.hypot(...P.map((x, j) => (x - cab[j]) / E[j])), w = 1 + c / .11 * Math.min(1, n / 6); if (n > 3 || m < 1) for (let j = 0; j < 3; j++) P[j] = cab[j] + (P[j] - cab[j]) / m * w; } C.push(P.slice()); }
    for (let v = 0; v < 30; v++) for (let i = 1; i < C.length - 1; i++) for (let j = 0; j < 3; j++) C[i][j] = (C[i - 1][j] + 2 * C[i][j] + C[i + 1][j]) / 4;
    const n = C.length - 1; for (let k = 1; k < K; k++) { const x = k / (K - 1) * n, i = Math.min(n - 1, x | 0), u = x - i; for (let j = 0; j < 3; j++) peine[o + k * 3 + j] = C[i][j] * (1 - u) + C[i + 1][j] * u - r[j]; } L[g] = n * .006 / (K - 1) * 1.04;
  }
  function* nace(base) {                                 // cada tanto deja parar: el primer peinado es largo
    const R = (g, j) => base[g * K * 4 + j], dis = (g, h) => Math.hypot(R(g, 0) - R(h, 0), R(g, 1) - R(h, 1), R(g, 2) - R(h, 2)), D = new Float32Array(NG).fill(9); let m = 0;
    // mechones: 84 líderes, los doce sueltos de la B y el resto repartidos por el cráneo; cada guía va con el más cercano
    for (let k = 0; k < 84; k++) { let lejos = 0, sig = 0; for (let g = 0; g < NG; g++) { const d = dis(g, m); if (d < D[g]) { D[g] = d; mecha[g] = m; } } for (let g = 0; g < NG; g += 3) if (D[g] > lejos) { lejos = D[g]; sig = g; } m = FUERA[k + 1] || sig; }
    for (let g = 0; g < NG; g++) { let s = 0; for (let k = 1; k < K; k++) { const a = (g * K + k) * 4; s += Math.hypot(base[a] - base[a - 4], base[a + 1] - base[a - 3], base[a + 2] - base[a - 2]); }
      const q = mecha[g], h = dado(q + 5) * .75 + dado(g) * .25, ga = (dado(q + 1) + dado(q + 2) + dado(q + 3) - 1.5) * 2, va = Math.exp(.14 * ga) * (.9 + .2 * dado(g + 50)); sep[g] = D[g]; tapada[g] = .25 + .75 * h * h; lat[g] = .75 + .5 * dado(q + 9);
      suelta[g] = modo !== 'b' || FUERA.includes(q) ? 1 : 0; capa[g] = .005 + .048 * h; fase[g] = dado(q + 7) + .05 * dado(g + 900); L[g] = (modo === 'b' ? suelta[g] ? .70 * va : .33 + .05 * h : Math.min(1.12, s * 1.17 * va)) / (K - 1); if (suelta[g]) traza(g, base); else recoge(g, base); socia[g] = -1; if (g % 8 === 7) yield; }
    // se simula una de cada tres; las otras acompañan a la más cercana de su mechón, con su raíz y apenas abiertas en la punta
    for (let g = 0; g < NG; g++) { let c = [[9, g], [9, g]], m = 9, s = 0; for (let h = 0; h < NG; h++) { if (h === g || mecha[h] !== mecha[g]) continue; const d = dis(g, h) + .01 * dado(g * 3 + h); if (d < c[1][0]) { c[1] = [d, h]; c.sort((x, y) => x[0] - y[0]); } if (h % 3 === 0 && d < m) { m = d; s = h; } } vec[g * 2] = c[0][1]; vec[g * 2 + 1] = c[1][1];
      if (g % 3) { socia[g] = m < 9 ? s : mecha[g]; for (let j = 0; j < 3; j++) des[g * 3 + j] = (dado(g * 5 + j) - .5) * .018; } }
  }
  const nuca = [0, 0, 0];
  function paso(t) {
    for (let g = 0; g < NG; g += 3) {
      if (!suelta[g]) continue; const o = g * K * 3, f = fase[g] * 6.283, l = L[g];
      const lento = 1 + .55 * Math.sin(t * .83 + f * 3.1) * Math.sin(t * .31 + f * 1.7), m = mecha[g] * K * 3;
      for (let k = 2; k < K; k++) { const i = o + k * 3, u = k / (K - 1), x = p[i], y = p[i + 1], z = p[i + 2], s = x * VX + y * VY, G = racha(t - .16 * u + .05 * Math.sin(f)), W = (.7 + 8 * Math.pow(G, 1.6)) * lento;
        // viento, latigazo que corre de la raíz a la punta y remolinos anchos: nada fino, que encrespa
        const la = .26 * W * Math.pow(u, .8) * Math.sin(6.283 * (1.8 * lat[g] * t - 1.1 * u) + f), r1 = Math.sin(4.83 * (s - 3.2 * t) + z * 3 + f * .3) * .40 * W, r2 = Math.sin(7.85 * (s - 2.6 * t) - z * 4 + 1.3) * .36 * W;
        const rx = W * VX - VY * (la + r1 * .6) - v[i], ry = W * VY + VX * (la + r1 * .6) - v[i + 1], rz = W * .06 + r1 * .35 + r2 * .5 - v[i + 2], R = Math.sqrt(rx * rx + ry * ry + rz * rz);
        // el aire empuja mucho más a través del pelo que a lo largo, y menos a los de debajo
        let tx = x - p[i - 3], ty = y - p[i - 2], tz = z - p[i - 1]; const tl = 1 / (Math.sqrt(tx * tx + ty * ty + tz * tz) + 1e-6); tx *= tl; ty *= tl; tz *= tl; const a = rx * tx + ry * ty + rz * tz, ct = 1 - Math.exp(-.9 * (1 + R) * tapada[g] * H), cl = (1 - Math.exp(-.35 * (1 + .3 * R) * tapada[g] * H) - ct) * a;
        q[i] = x; q[i + 1] = y; q[i + 2] = z; v[i] += rx * ct + tx * cl; v[i + 1] += ry * ct + ty * cl; v[i + 2] += rz * ct + tz * cl - 9.81 * H; p[i] = x + v[i] * H; p[i + 1] = y + v[i + 1] * H; p[i + 2] = z + v[i + 2] * H;
        // cada pelo sigue a su mechón, más cuanto más cerca de la punta
        if (m !== o) { const n = m + k * 3, dx = p[n] - p[i], dy = p[n + 1] - p[i + 1], dz = p[n + 2] - p[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz), M = sep[g] * (1 - .93 * u) + .003 + .012 * Math.max(0, u - .45); if (d > M) { const e = (d - M) / d * .22; p[i] += dx * e; p[i + 1] += dy * e; p[i + 2] += dz * e; } } }
      for (let it = 0; it < 2; it++) {
        for (let k = 2; k < 6; k++) { const i = o + k * 3, e = PEINE[k]; for (let j = 0; j < 3; j++) p[i + j] += (p[o + j] + peine[i + j] - p[i + j]) * e; }          // cerca de la raíz manda el peinado
        for (let k = 2; k < K; k++) { const i = o + k * 3; junta(i - 3, i, l, k > 2 ? .5 : 0, 0); junta(i - 6, i, 2 * l * .985, k > 3 ? .15 : 0, .22 * (1 - .6 * k / K)); }          // no se estira, y se dobla poco
        for (let k = 3; k < K; k++) { const i = o + k * 3, x = p[i - 3] - p[i - 6], y = p[i - 2] - p[i - 5], z = p[i - 1] - p[i - 4], X = p[i] - p[i - 3], Y = p[i + 1] - p[i - 2], Z = p[i + 2] - p[i - 1], c = (x * X + y * Y + z * Z) / (l * l); if (c < -.1) { const e = (-.1 - c) * .5; p[i] += x * e; p[i + 1] += y * e; p[i + 2] += z * e; } }          // sin codos ni bucles
      }
      for (let k = 2; k < K; k++) { const i = o + k * 3, r = choca(i, .005 + capa[g] * Math.min(1, k / 3)) ? .90 : .998; for (let j = 0; j < 3; j++) v[i + j] = (p[i + j] - q[i + j]) / H * r; }
      for (let k = 2; k < K; k++) { const i = o + k * 3, b = k < K - 1 ? 3 : 0; for (let j = 0; j < 3; j++) v[i + j] += ((v[i - 3 + j] + v[i + b + j]) * .5 - v[i + j]) * .12; const m = Math.hypot(v[i], v[i + 1], v[i + 2]); if (m > 9) for (let j = 0; j < 3; j++) v[i + j] *= 9 / m; }
    }
  }
  function junta(i, j, l, wi, solo) { const x = p[j] - p[i], y = p[j + 1] - p[i + 1], z = p[j + 2] - p[i + 2], d = Math.hypot(x, y, z) + 1e-9; if (solo && d > l) return; const s = (d - l) / d * (solo || 1), a = s * wi, b = s * (1 - wi); p[i] += x * a; p[i + 1] += y * a; p[i + 2] += z * a; p[j] -= x * b; p[j + 1] -= y * b; p[j + 2] -= z * b; }
  function une(i, j, l) { const x = p[i] - p[j], y = p[i + 1] - p[j + 1], z = p[i + 2] - p[j + 2], s = l / (Math.hypot(x, y, z) + 1e-9); p[i] = p[j] + x * s; p[i + 1] = p[j + 1] + y * s; p[i + 2] = p[j + 2] + z * s; }
  // base: las raíces del fotograma, relativas a sus pies. t: reloj del aire en segundos. nuevo: de cero, con unos segundos de rodaje
  return { K, NG, vec, mecha, * marcha(base, eV, tipo, t, dt, sal, nuevo, cambia) {
    if (cambia || !listo || nuevo) { let x = 0, y = 0, z = 0; for (let g = 0; g < NG; g++) { x += base[g * K * 4]; y += base[g * K * 4 + 1]; z += base[g * K * 4 + 2]; } cab[0] = x / NG; cab[1] = y / NG + .032; cab[2] = z / NG - .042; nuca[0] = cab[0] + .004; nuca[1] = cab[1] - .062; nuca[2] = cab[2] - .235; abrigo(eV, tipo); }
    let n; if (!listo || nuevo) { yield* nace(base); for (let g = 0; g < NG; g++) { peina(g, base); const o = g * K * 3; for (let k = 2; k < K; k++) { const i = o + k * 3; for (let j = 0; j < 3; j++) p[i + j] = p[o + j] + peine[i + j]; v[i] = v[i + 1] = v[i + 2] = 0; } } listo = true; n = nuevo ? 400 : 120; resto = 0; }
    else { resto += dt; n = Math.min(6, Math.floor(resto / H)); resto = Math.min(H, resto - n * H); if (cambia) for (let g = 0; g < NG; g++) { const o = g * K * 3, dx = base[g * K * 4] - p[o], dy = base[g * K * 4 + 1] - p[o + 1], dz = base[g * K * 4 + 2] - p[o + 2]; for (let k = 2; k < K; k++) { const i = o + k * 3, w = 1 - .35 * k / (K - 1); p[i] += dx * w; p[i + 1] += dy * w; p[i + 2] += dz * w; } peina(g, base); } }
    for (let k = n; k > 0; k--) { paso(t - (k - 1) * H); if (n > 6 && k % 8 === 1) yield; } if (!n && cambia) for (let g = 0; g < NG; g++) for (let k = 2; k < K; k++) une((g * K + k) * 3, (g * K + k - 1) * 3, L[g]);
    // el pelo recogido no necesita cadena: sigue su peinado, y la bolsa de la nuca respira con la racha
    if (modo === 'b') for (let g = 0; g < NG; g++) { if (suelta[g]) continue; const o = g * K * 3, f = fase[g] * 6.283; for (let k = 2; k < K; k++) { const u = k / (K - 1), G = racha(t - .1 * u), b = Math.pow(Math.sin(3.1416 * Math.pow(u, 1.7)), 2), a = b * (.030 * G + .005 * Math.sin(t * 5.1 + f) * (.3 + G)), i = o + k * 3; p[i] = p[o] + peine[i] + VX * a; p[i + 1] = p[o + 1] + peine[i + 1] + VY * a; p[i + 2] = p[o + 2] + peine[i + 2] + a * .5; v[i] = v[i + 1] = v[i + 2] = 0; } }
    for (let g = 0; g < NG; g++) { if (g % 3 === 0 || !suelta[g]) continue; const o = g * K * 3, s = socia[g] * K * 3; for (let k = 2; k < K; k++) { const u = k / (K - 1); for (let j = 0; j < 3; j++) { const n = k * 3 + j; p[o + n] = p[s + n] + (p[o + j] - p[s + j]) * (1 - .85 * u) + des[g * 3 + j] * u * (suelta[g] ? 1 : 0); v[o + k * 3 + j] = v[s + k * 3 + j]; } } }
    for (let i = 0; i < N; i++) { for (let j = 0; j < 3; j++) sal[i * 4 + j] = p[i * 3 + j] + v[i * 3 + j] * resto; sal[i * 4 + 3] = dado(mecha[i / K | 0] + 21) * .99 + (suelta[i / K | 0] ? 0 : 1); }
  } };
}
