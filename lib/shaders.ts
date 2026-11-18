// GLSL for the studio stage. Three programs:
//   SCENE     raymarches the creatures into an HDR buffer
//   BLUR      separable gaussian used for the bloom chain
//   COMPOSITE picks a render style per horizontal band (ray / ascii / thermal)

export const VERT = /* glsl */ `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const SCENE = /* glsl */ `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTime;
uniform vec3 uW;           // blend weights: eel, jellyfish, manta
uniform float uFocal;
uniform float uCamZ;
uniform mat3 uEelRot;      // world -> eel space
uniform mat3 uJellyRot;
uniform vec3 uJellyPos;
uniform float uPulse;      // jellyfish bell contraction 0..1
uniform mat3 uMantaRot;
uniform vec3 uMantaPos;

// material written by map()
float gT = 0.0;           // eel: position along the body
vec2 gCS = vec2(0.0);     // eel: cross-section coords (dorsal, lateral)
float gEye = 0.0;         // eel: eye mask
float gFin = 0.0;         // eel: dorsal fin mask
float gPart = 0.0;        // jelly: 0 bell, 1 arms, 2 tentacles
vec3 gLocal = vec3(0.0);  // jelly: local position
float gMPart = 0.0;       // manta: 0 body, 1 tail, 2 eye
vec3 gML = vec3(0.0);     // manta: local position, wings unflapped

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x),
             mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; }
  return s;
}
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// The eel lives in its own space, head up along +y. Its centreline is an
// analytic travelling wave, so the body is one smooth field: no segments.
// These constants are mirrored in engine.ts for the HUD anchors.
const float EEL_TOP = 1.22;
const float EEL_LEN = 2.6;

vec2 eelCentre(float s) {
  s = max(s, 0.0);
  float amp = 0.05 + 0.4 * pow(s, 1.2);
  return vec2(amp * sin(6.6 * s - uTime * 2.6),
              0.1 * s * sin(5.0 * s - uTime * 1.9 + 1.0));
}

float eelRadius(float s) {
  float snout = mix(0.34, 1.0, pow(smoothstep(0.0, 0.085, s), 0.75));
  float jowl = 1.0 + 0.14 * exp(-pow((s - 0.075) / 0.04, 2.0));
  return 0.135 * snout * jowl * mix(1.0, 0.1, pow(s, 1.5));
}

float mapEel(vec3 p) {
  vec3 q = uEelRot * p;
  float sr = (EEL_TOP - q.y) / EEL_LEN;
  float s = clamp(sr, 0.0, 1.0);
  float over = (abs(sr - 0.5) - 0.5) * EEL_LEN;   // > 0 past the snout or the tail tip
  vec2 c = eelCentre(s);
  vec2 dc = (eelCentre(s + 0.01) - eelCentre(s - 0.01)) / (0.02 * EEL_LEN);
  float slope = inversesqrt(1.0 + dot(dc, dc));

  // cross-section frame twists along the body, like a ribbon eel
  float tw = 1.3 + 0.75 * sin(3.4 * s - uTime * 0.55) * smoothstep(0.05, 0.5, s);
  float ct = cos(tw), st = sin(tw);
  vec2 o = q.xz - c;
  float a = o.x * st + o.y * ct;    // dorsal-ventral (seen broad when untwisted: z)
  float b = o.x * ct - o.y * st;    // lateral

  float R = eelRadius(s);
  float ra = R * mix(1.0, 1.25, smoothstep(0.1, 0.7, s));
  float rb = R * mix(0.8, 0.34, smoothstep(0.06, 0.95, s));
  float k0 = length(vec2(a / ra, b / rb));
  float k1 = length(vec2(a / (ra * ra), b / (rb * rb)));
  float body = k0 * (k0 - 1.0) / max(k1, 1e-4);

  // dorsal and anal fins: one rippling ribbon on each edge
  float fh = 0.1 * smoothstep(0.1, 0.24, s) * (1.0 - 0.35 * s) * (1.0 - smoothstep(0.93, 1.0, s));
  float edge = clamp((abs(a) - ra) / max(fh, 0.001), 0.0, 1.0);
  float ripple = 0.014 * sin(s * 70.0 - uTime * 7.0 + sign(a) * 1.5) * edge;
  vec2 fq = vec2(abs(abs(a) - (ra + fh * 0.5 - 0.012)) - fh * 0.5, abs(b - ripple) - 0.0035);
  float fin = length(max(fq, 0.0)) + min(max(fq.x, fq.y), 0.0);

  // pectoral fins: two small paddles behind the head
  float py = q.y - (EEL_TOP - 0.135 * EEL_LEN);
  vec3 pf = vec3(a + ra * 0.35, abs(b) - rb - 0.035, py + (abs(b) - rb) * 0.9);
  const vec3 pr = vec3(0.01, 0.055, 0.036);
  float pk = length(pf / pr);
  float pec = pk * (pk - 1.0) / max(length(pf / (pr * pr)), 1e-4);

  float d = min(body, min(fin, pec));
  gFin = step(min(fin, pec), body);
  d = length(vec2(max(d, 0.0), max(over, 0.0))) + min(d, 0.0);

  // eyes sit on the flanks of the head
  float ey = q.y - (EEL_TOP - 0.042 * EEL_LEN);
  float re = eelRadius(0.042);
  float e = length(vec3(a - re * 0.3, abs(b) - re * 0.66, ey)) - 0.021;
  gEye = step(e, d);
  gT = s;
  gCS = vec2(a / ra, b / rb);
  return min(d, e) * slope * 0.85;
}

float mapJelly(vec3 p) {
  vec3 q = uJellyRot * (p - uJellyPos);
  gLocal = q;
  float w = 0.74 - 0.1 * uPulse;
  float hgt = 0.5 + 0.06 * uPulse;

  // bell: a hollow dome
  vec3 b = q - vec3(0.0, 0.42, 0.0);
  float k = length(b / vec3(w, hgt, w));
  float outer = (k - 1.0) * hgt;
  float bell = abs(outer + 0.028) - 0.028;
  bell = max(bell, -(b.y + 0.06));

  // oral arms: four frilled ribbons
  float y = q.y;
  float arms = 1e5;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float a0 = fi * 1.5708 + 0.6;
    vec2 c = 0.11 * vec2(cos(a0), sin(a0)) * (1.0 - y * 0.35);
    c += 0.06 * vec2(sin(y * 5.0 + uTime * 1.3 + fi * 2.0), cos(y * 4.3 + uTime * 1.1 + fi));
    float r = 0.075 * smoothstep(-1.5, -0.1, y) + 0.01;
    r *= 1.0 + 0.3 * sin(y * 24.0 + fi * 3.0 + uTime);
    float d = length(q.xz - c) - r;
    d = max(d, y - 0.45);
    d = max(d, -1.45 - 0.1 * sin(fi * 5.0) - y);
    arms = min(arms, d);
  }

  // tentacles: thin lines hanging from the rim
  float n = 12.0, sa = 6.28318 / n;
  float ang = atan(q.z, q.x);
  float ia = floor(ang / sa);
  float la = ang - (ia + 0.5) * sa;
  vec2 lp = vec2(cos(la), sin(la)) * length(q.xz);
  float sway = 0.05 * sin(y * 6.0 + uTime * 1.5 + ia * 1.7) * (0.45 - y);
  float flare = (0.4 - y) * (0.1 - 0.16 * uPulse);
  float ten = length(lp - vec2(w * 0.95 + flare + sway * 0.5, sway)) - 0.011;
  ten = max(ten, y - 0.42);
  ten = max(ten, -1.0 - 0.3 * sin(ia * 4.0) - y);

  float d = smin(bell, arms * 0.75, 0.05);
  gPart = arms * 0.75 < bell ? 1.0 : 0.0;
  if (ten < d) { d = ten; gPart = 2.0; }
  return d;
}

float mapManta(vec3 p) {
  vec3 q = uMantaRot * (p - uMantaPos);
  const float span = 1.25;
  float ax = abs(q.x);
  float u = clamp(ax / span, 0.0, 1.0);
  // the wings beat as a wave running out to the tips
  q.z -= 0.36 * sin(uTime * 1.9 - ax * 1.5) * pow(u, 1.6);
  gML = q;

  // body and wings: a lens whose chord and thickness shrink toward the tips
  float y0 = 0.12 - 0.5 * u * u;
  float c = max(0.6 * pow(1.0 - u, 0.75), 0.03);
  float th = 0.15 * pow(1.0 - u, 1.4) + 0.008;
  vec2 e = vec2(q.y - y0, q.z);
  float k0 = length(e / vec2(c, th));
  float k1 = length(e / vec2(c * c, th * th));
  float body = k0 * (k0 - 1.0) / max(k1, 1e-4);
  body = (length(vec2(max(body, 0.0), max(ax - span, 0.0))) + min(body, 0.0)) * 0.6;

  // cephalic fins: two lobes ahead of the mouth
  vec3 h = vec3(ax, q.y, q.z);
  vec3 pa = h - vec3(0.15, 0.5, 0.0), ba = vec3(0.05, 0.36, 0.06);
  float hh = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  vec3 dv = pa - ba * hh;
  dv.x *= 1.8;
  float ceph = (length(dv) - mix(0.075, 0.035, hh)) * 0.55;

  // tail: a whip trailing behind
  float tx = q.x - 0.07 * sin(q.y * 4.0 + uTime * 2.0) * smoothstep(-0.4, -1.4, q.y);
  float tail = length(vec2(tx, q.z)) - mix(0.004, 0.022, smoothstep(-1.55, -0.4, q.y));
  tail = max(max(tail, q.y + 0.3), -1.55 - q.y) * 0.8;

  float eye = length(h - vec3(0.36, 0.56, 0.0)) - 0.032;

  float d = smin(body, ceph, 0.06);
  gMPart = 0.0;
  if (tail < d) { d = tail; gMPart = 1.0; }
  if (eye < d) { d = eye; gMPart = 2.0; }
  return d;
}

float map(vec3 p) {
  float d = 0.0;
  if (uW.x > 0.001) d += uW.x * mapEel(p);
  if (uW.y > 0.001) d += uW.y * mapJelly(p);
  if (uW.z > 0.001) d += uW.z * mapManta(p);
  return d;
}

vec3 calcNormal(vec3 p) {
  const vec2 e = vec2(1.0, -1.0) * 0.0012;
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) +
                   e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

// Procedural studio: an overhead softbox, a side strip and a warm floor bounce.
vec3 env(vec3 r) {
  float top = smoothstep(0.78, 0.97, r.y) * (0.6 + 0.4 * step(0.5, fract(r.x * 3.0 + 0.25)));
  float strip = smoothstep(0.8, 0.99, dot(r, normalize(vec3(-0.75, 0.25, 0.6))));
  float kick = smoothstep(0.7, 0.98, dot(r, normalize(vec3(0.8, -0.1, 0.55))));
  float floorB = smoothstep(0.55, 1.0, -r.y);
  return vec3(0.72, 0.85, 1.0) * top * 2.4
       + vec3(0.6, 0.55, 1.0) * strip * 2.0
       + vec3(0.35, 0.6, 1.0) * kick * 1.2
       + vec3(0.9, 0.3, 0.75) * floorB * 0.4;
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
  vec3 ro = vec3(0.0, 0.0, uCamZ);
  vec3 rd = normalize(vec3(uv, -uFocal));

  vec3 col = vec3(0.0);
  float glow = 0.0;

  const float BR = 2.05;
  float b = dot(ro, rd);
  float disc = b * b - (dot(ro, ro) - BR * BR);
  if (disc > 0.0) {
    float sq = sqrt(disc);
    float t = max(-b - sq, 0.0);
    float tmax = -b + sq;
    bool hit = false;
    for (int i = 0; i < 96; i++) {
      float d = map(ro + rd * t);
      float st = max(d * 0.8, 0.003);
      glow += exp(-max(d, 0.0) * 15.0) * st;
      if (d < 0.0012) { hit = true; break; }
      t += st;
      if (t > tmax) break;
    }

    if (hit) {
      vec3 p = ro + rd * t;
      vec3 n = calcNormal(p);
      map(p);
      float mT = gT; vec2 mCS = gCS; float mEye = gEye; float mFin = gFin; float mPart = gPart; vec3 mL = gLocal; float mMP = gMPart; vec3 mM = gML;

      vec3 v = -rd;
      float ndv = clamp(dot(n, v), 0.0, 1.0);
      float fres = pow(1.0 - ndv, 2.6);
      vec3 refl = env(reflect(rd, n));
      float thick = clamp(-map(p + rd * 0.1) / 0.1, 0.0, 1.0);
      float key = clamp(dot(n, normalize(vec3(-0.3, 0.8, 0.5))), 0.0, 1.0);

      // ---- eel
      float streak = fbm(vec2(mT * 40.0, mCS.x * 2.6));
      float back = smoothstep(-0.9, 0.9, mCS.x);
      vec3 eBase = mix(vec3(0.3, 0.34, 0.75), vec3(0.008, 0.012, 0.07), back);   // pale belly, dark back
      eBase = mix(eBase, vec3(0.4, 0.46, 1.0), streak * streak * 0.8);
      // lateral line, gill slit and mouth
      eBase *= 1.0 - 0.45 * smoothstep(0.06, 0.0, abs(mCS.x - 0.05)) * smoothstep(0.12, 0.2, mT);
      eBase *= 1.0 - 0.7 * smoothstep(0.004, 0.0, abs(mT - 0.1)) * step(abs(mCS.x), 0.6);
      eBase *= 1.0 - 0.85 * smoothstep(0.12, 0.0, abs(mCS.x + 0.35)) * smoothstep(0.045, 0.02, mT);
      // electric discharge: a soft pulse travelling tailward, and bolts in bursts
      float burst = smoothstep(0.45, 1.0, sin(uTime * 0.9) * sin(uTime * 0.37 + 1.0));
      float tick = floor(uTime * 24.0);
      float travel = pow(max(0.0, sin(mT * 9.4 - uTime * 3.0)), 18.0);
      float bolt = smoothstep(0.09, 0.0, abs(mCS.x - (noise(vec2(mT * 46.0, tick)) - 0.5) * 1.3));
      bolt *= step(0.35, hash21(vec2(tick, 3.0)));
      vec3 eEmit = vec3(0.55, 0.85, 1.0) * (travel * 0.45 + bolt * burst * 3.5);
      float spec = pow(max(dot(reflect(rd, n), normalize(vec3(-0.25, 0.75, 0.6))), 0.0), 48.0);
      float sheen = pow(max(dot(reflect(rd, n), normalize(vec3(-0.25, 0.75, 0.6))), 0.0), 7.0);
      vec3 irid = 0.5 + 0.5 * cos(6.2832 * (ndv * 1.1 + mT * 0.6 + vec3(0.55, 0.7, 0.95)));
      vec3 eCol = eBase * (0.2 + 1.2 * key)
                + refl * (0.12 + 0.88 * fres)
                + irid * vec3(0.3, 0.45, 1.0) * fres * 1.3
                + vec3(0.45, 0.6, 1.0) * sheen * 0.7
                + vec3(0.9, 0.95, 1.0) * spec * 3.0
                + vec3(0.2, 0.25, 0.9) * (1.0 - thick) * 0.25
                + eEmit;
      float rays = 0.5 + 0.5 * sin(mT * 300.0);
      vec3 finCol = vec3(0.08, 0.14, 0.7) * (0.3 + 0.9 * rays) + vec3(0.4, 0.6, 1.0) * fres * 0.8
                  + refl * 0.2 + vec3(0.3, 0.5, 1.0) * smoothstep(1.0, 1.8, abs(mCS.x)) * 0.5 + eEmit * 0.6;
      eCol = mix(eCol, finCol, mFin);
      vec3 eyeCol = vec3(0.004, 0.004, 0.015) + refl * 0.5 + fres * vec3(0.3, 0.4, 0.8);
      eCol = mix(eCol, eyeCol, mEye);

      // ---- jellyfish
      float veins = smoothstep(0.75, 1.0, abs(sin(atan(mL.z, mL.x) * 8.0)));
      vec3 bellC = mix(vec3(0.28, 0.3, 0.85), vec3(0.75, 0.8, 1.0), smoothstep(0.3, 0.9, mL.y));
      bellC += vec3(0.6, 0.3, 0.9) * veins * 0.35;
      float dots = smoothstep(0.6, 0.85, noise(mL.xy * 26.0 + mL.z * 9.0));
      vec3 armC = mix(vec3(0.5, 0.16, 0.8), vec3(0.95, 0.4, 0.75), fbm(mL.xy * 7.0));
      armC += vec3(1.0, 0.45, 0.25) * dots * 0.7;
      vec3 tenC = vec3(0.25, 0.3, 1.0);
      vec3 jBase = mPart < 0.5 ? bellC : (mPart < 1.5 ? armC : tenC);
      vec3 jCol = jBase * (0.3 + 0.8 * key)
                + refl * (0.12 + 0.6 * fres)
                + vec3(0.45, 0.55, 1.0) * fres * 1.6
                + jBase * (1.0 - thick) * 0.9;

      // ---- manta
      float mAx = abs(mM.x);
      float belly = smoothstep(-0.015, 0.015, mM.z);
      float blotch = smoothstep(0.5, 0.7, fbm(mM.xy * 5.0 + 3.0));
      vec3 mVent = mix(vec3(0.42, 0.47, 0.9), vec3(0.05, 0.06, 0.3), blotch * smoothstep(0.25, 0.9, mAx));
      float gills = step(0.07, mAx) * step(mAx, 0.3) * smoothstep(0.4, 0.33, mM.y) * smoothstep(-0.04, 0.03, mM.y);
      mVent *= 1.0 - 0.85 * gills * smoothstep(0.55, 0.9, sin(mM.y * 80.0 - mAx * 14.0));
      mVent *= 1.0 - 0.8 * smoothstep(0.13, 0.08, mAx) * smoothstep(0.06, 0.0, abs(mM.y - 0.52));   // mouth
      vec3 mDors = mix(vec3(0.008, 0.012, 0.07), vec3(0.25, 0.3, 0.7), smoothstep(0.45, 0.75, fbm(mM.xy * 3.0)) * 0.6);
      vec3 mBase = mix(mDors, mVent, belly);
      mBase *= 0.75 + 0.5 * fbm(vec2(mAx * 3.0, mM.y * 22.0));
      if (mMP > 0.5) mBase = vec3(0.1, 0.14, 0.5);
      vec3 mCol = mBase * (0.22 + 1.1 * key)
                + refl * (0.1 + 0.8 * fres)
                + vec3(0.3, 0.5, 1.0) * fres * 1.4
                + vec3(0.45, 0.6, 1.0) * sheen * 0.5
                + vec3(0.9, 0.95, 1.0) * spec * 2.0
                + vec3(0.25, 0.35, 1.0) * (1.0 - thick) * 0.5;
      if (mMP > 1.5) mCol = eyeCol;

      col = eCol * uW.x + jCol * uW.y + mCol * uW.z;
      // fade into the dark with depth
      col *= mix(1.0, 0.5, smoothstep(uCamZ - 1.2, uCamZ + 1.6, t));
    }
  }

  // marine snow sinking past: everything here is swimming up
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 g = uv * (5.0 + fi * 4.0) + vec2(fi * 7.3, uTime * (0.55 + fi * 0.3));
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5 - (vec2(hash21(id), hash21(id + 9.1)) - 0.5) * 0.7;
    f.y *= 0.45;
    float on = step(0.72, hash21(id + 3.3));
    col += vec3(0.3, 0.42, 0.9) * on * smoothstep(0.035, 0.0, length(f)) * (0.16 - fi * 0.04);
  }

  vec3 aura = vec3(0.16, 0.3, 1.0) * uW.x + vec3(0.4, 0.3, 1.0) * uW.y + vec3(0.2, 0.32, 1.0) * uW.z;
  col += aura * glow * 0.2;
  outColor = vec4(col, 1.0);
}
`;

export const BLUR = /* glsl */ `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uTex;
uniform vec2 uOutRes;
uniform vec2 uDir;      // texel step in uv
uniform float uThresh;
vec3 tap(vec2 uv) { return max(texture(uTex, uv).rgb - uThresh, 0.0); }
void main() {
  vec2 uv = gl_FragCoord.xy / uOutRes;
  vec3 c = tap(uv) * 0.2270270270;
  c += (tap(uv + uDir * 1.3846153846) + tap(uv - uDir * 1.3846153846)) * 0.3162162162;
  c += (tap(uv + uDir * 3.2307692308) + tap(uv - uDir * 3.2307692308)) * 0.0702702703;
  outColor = vec4(c, 1.0);
}
`;

export const COMPOSITE = /* glsl */ `#version 300 es
precision highp float;
out vec4 outColor;

uniform sampler2D uScene;
uniform sampler2D uBloomA;
uniform sampler2D uBloomB;
uniform sampler2D uGlyphs;
uniform vec2 uRes;
uniform float uTime;
uniform int uModeA;
uniform int uModeB;
uniform float uMix;       // 0 = all A, 1 = all B
uniform float uSeed;
uniform float uGlitch;    // 0..1
uniform vec2 uCell;       // ascii cell in px
uniform float uGlyphCount;

float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

vec3 lit(vec2 uv) {
  return texture(uScene, uv).rgb
       + texture(uBloomA, uv).rgb * 0.6
       + texture(uBloomB, uv).rgb * 0.9;
}
vec3 tone(vec3 c) { return 1.0 - exp(-c * 1.25); }

vec3 styleRay(vec2 uv) {
  vec2 off = (uv - 0.5) * 0.0035;
  vec3 c = vec3(lit(uv + off).r, lit(uv).g, lit(uv - off).b);
  return pow(tone(c), vec3(0.92));
}

vec3 thermal(float x) {
  x = clamp(x, 0.0, 1.0);
  vec3 c = mix(vec3(0.0, 0.0, 0.03), vec3(0.3, 0.03, 0.6), smoothstep(0.0, 0.3, x));
  c = mix(c, vec3(0.88, 0.1, 0.42), smoothstep(0.25, 0.55, x));
  c = mix(c, vec3(1.0, 0.52, 0.1), smoothstep(0.5, 0.78, x));
  c = mix(c, vec3(1.0, 0.97, 0.8), smoothstep(0.76, 1.0, x));
  return c;
}
vec3 styleThermal(vec2 uv) {
  float l = luma(tone(lit(uv)));
  return thermal(pow(l, 0.62) * 1.08) * smoothstep(0.0, 0.05, l);
}

vec3 styleAscii(vec2 frag) {
  vec2 cellId = floor(frag / uCell);
  vec2 cuv = (cellId + 0.5) * uCell / uRes;
  vec3 s = texture(uScene, cuv).rgb + texture(uBloomA, cuv).rgb * 0.25;
  float l = luma(tone(s));
  if (l < 0.045) return vec3(0.0);
  // digits ordered by ink; a slow per-cell tick keeps them alive
  float tick = floor(uTime * 5.0 + hash21(cellId) * 9.0);
  float jitter = step(0.82, hash21(cellId + tick)) * (hash21(cellId - tick) * 4.0 - 2.0);
  float idx = clamp(floor(pow(l, 0.55) * uGlyphCount + jitter), 0.0, uGlyphCount - 1.0);
  vec2 local = fract(frag / uCell);
  float m = texture(uGlyphs, vec2((idx + local.x) / uGlyphCount, local.y)).r;
  // near-constant opacity: the figure reads through which digit, not how faint
  return vec3(0.84, 0.89, 1.0) * m * (0.82 + 0.18 * smoothstep(0.05, 0.6, l));
}

vec3 style(int mode, vec2 uv, vec2 frag) {
  if (mode == 1) return styleAscii(frag);
  if (mode == 2) return styleThermal(uv);
  return styleRay(uv);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uRes;

  // horizontal slices of uneven height
  float coarse = floor(uv.y * 6.0 + uSeed);
  float fine = floor(uv.y * 26.0 + hash11(coarse) * 7.0);
  float bandR = mix(hash11(coarse * 7.13 + uSeed), hash11(fine * 3.7 + uSeed), 0.4);

  // slice displacement while glitching
  float gt = floor(uTime * 16.0);
  float gb = floor(uv.y * mix(9.0, 40.0, hash11(gt)));
  float gr = hash21(vec2(gb, gt));
  if (gr > 1.0 - uGlitch * 0.55) {
    float dx = (hash21(vec2(gt, gb)) - 0.5) * 0.3 * uGlitch;
    uv.x += dx;
    frag.x += dx * uRes.x;
  }

  int mode = bandR < uMix ? uModeB : uModeA;

  // stray thermal bands crossing the ray render, as in a faulty sensor
  if (mode == 0) {
    float slow = floor(uTime * 0.55);
    float big = floor(uv.y * 4.0 + hash11(slow) * 4.0);
    float on = step(0.86 - uGlitch * 0.5, hash21(vec2(big, slow)));
    float flick = step(0.25, hash21(vec2(big, floor(uTime * 9.0))));
    if (on * flick > 0.5) mode = 2;
  }

  vec3 col = style(mode, uv, frag);

  // grain and vignette
  col += (hash21(frag + fract(uTime) * 91.7) - 0.5) * 0.022;
  vec2 q = uv - 0.5;
  col *= 1.0 - dot(q, q) * 0.5;
  outColor = vec4(max(col, 0.0), 1.0);
}
`;
