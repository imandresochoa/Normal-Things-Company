import { Hud, type Pt, type Rect } from "./hud";
import { MODES, PROJECTS } from "./projects";
import { BLUR, COMPOSITE, SCENE, VERT } from "./shaders";

const EEL_TOP = 1.1;
const EEL_LEN = 2.6;
const FOCAL = 3.0;
const CAM_Z = 4.4;
const GLYPHS = "1742359608"; // digits, lightest to heaviest
const QUALITY = [1, 0.8, 0.64, 0.5];

type V3 = [number, number, number];
type Target = { fbo: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number };

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const rotX = (p: V3, a: number): V3 => {
  const c = Math.cos(a), s = Math.sin(a);
  return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
};
const rotY = (p: V3, a: number): V3 => {
  const c = Math.cos(a), s = Math.sin(a);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
};
const rotZ = (p: V3, a: number): V3 => {
  const c = Math.cos(a), s = Math.sin(a);
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
};

export type EngineEvents = {
  onMode?: (index: number) => void;
  onProject?: (index: number) => void;
};

export class Engine {
  private gl: WebGL2RenderingContext;
  private hud: Hud;
  private progs: Record<"scene" | "blur" | "comp", WebGLProgram>;
  private locs = new Map<string, WebGLUniformLocation | null>();
  private targets: Record<"scene" | "a1" | "a2" | "b1" | "b2", Target> | null = null;
  private glyphTex: WebGLTexture;
  private floatFmt: boolean;
  private raf = 0;
  private w = 1;
  private h = 1;
  private dpr = 1;
  private quality = 0;
  private slow = 0;
  private last = 0;
  private time = 0;
  private reduced: boolean;

  private modeA = 0;
  private modeB = 0;
  private modeMix = 0;
  private modeSeed = 1;
  private from = 0;       // creature at rest
  private to = 0;         // creature being morphed into
  private trans = 0;      // 0 at rest, otherwise progress of the morph
  private project = 0;
  private mouse = { x: 0, y: 0, tx: 0, ty: 0 };


  constructor(
    private canvas: HTMLCanvasElement,
    hudCanvas: HTMLCanvasElement,
    private events: EngineEvents = {},
  ) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 unavailable");
    this.gl = gl;
    this.floatFmt = !!gl.getExtension("EXT_color_buffer_float");
    this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.hud = new Hud(hudCanvas);
    this.hud.setWords(PROJECTS[0].words, 0);

    this.progs = {
      scene: this.program(SCENE),
      blur: this.program(BLUR),
      comp: this.program(COMPOSITE),
    };

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    for (const p of Object.values(this.progs)) {
      const loc = gl.getAttribLocation(p, "aPos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    }

    this.glyphTex = gl.createTexture()!;
    this.buildGlyphs("monospace");
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-mono").trim();
    if (family) {
      this.hud.setFont(family);
      document.fonts.load(`600 64px ${family}`, GLYPHS).then(() => this.buildGlyphs(family)).catch(() => {});
    }

    this.resize();
    this.raf = requestAnimationFrame(this.frame);
  }

  // ---------- public

  nextMode() {
    if (this.modeMix > 0) this.modeA = this.modeB;
    this.modeB = (this.modeA + 1) % MODES.length;
    this.modeMix = 0.0001;
    this.modeSeed = Math.random() * 50 + 1;
    this.events.onMode?.(this.modeB);
  }

  /** Move one project forward (1) or back (-1). Positions are closed and
   *  the list wraps, so there is no halfway and no end. */
  step(dir: 1 | -1) {
    if (this.trans > 0) return false;
    const n = PROJECTS.length;
    this.to = (this.from + dir + n) % n;
    this.trans = 0.0001;
    return true;
  }

  get busy() {
    return this.trans > 0;
  }

  /** Screen rectangles (CSS px) the HUD must keep clear, e.g. the wordmark. */
  setAvoid(rects: Rect[]) {
    this.hud.setAvoid(rects);
  }

  setPointer(x: number, y: number) {
    this.mouse.tx = x;
    this.mouse.ty = y;
  }

  resize = () => {
    const gl = this.gl;
    this.w = this.canvas.clientWidth || 1;
    this.h = this.canvas.clientHeight || 1;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.round(this.w * this.dpr), ch = Math.round(this.h * this.dpr);
    this.canvas.width = cw;
    this.canvas.height = ch;
    this.hud.resize(this.w, this.h, this.dpr);

    if (this.targets) for (const t of Object.values(this.targets)) { gl.deleteFramebuffer(t.fbo); gl.deleteTexture(t.tex); }
    // scene buffer: about CSS resolution, capped, then scaled by adaptive quality
    const base = Math.min(1, Math.sqrt(900_000 / (this.w * this.h))) * QUALITY[this.quality];
    const sw = Math.max(2, Math.round(this.w * base)), sh = Math.max(2, Math.round(this.h * base));
    const t = (d: number) => this.target(Math.max(2, Math.round(sw / d)), Math.max(2, Math.round(sh / d)));
    this.targets = { scene: this.target(sw, sh), a1: t(2), a2: t(2), b1: t(7), b2: t(7) };
  };

  destroy() {
    // The canvas outlives the engine (React remounts effects), so the
    // context is left alive for the next engine to pick up.
    cancelAnimationFrame(this.raf);
  }

  // ---------- gl plumbing

  private program(frag: string) {
    const gl = this.gl;
    const mk = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader error");
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, mk(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, frag));
    gl.bindAttribLocation(p, 0, "aPos");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link error");
    return p;
  }

  private u(prog: keyof Engine["progs"], name: string) {
    const key = prog + ":" + name;
    if (!this.locs.has(key)) this.locs.set(key, this.gl.getUniformLocation(this.progs[prog], name));
    return this.locs.get(key)!;
  }

  private target(w: number, h: number): Target {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (this.floatFmt) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fbo, tex, w, h };
  }

  private buildGlyphs(family: string) {
    const gl = this.gl;
    const cw = 48, ch = 80;
    const c = document.createElement("canvas");
    c.width = cw * GLYPHS.length;
    c.height = ch;
    const x = c.getContext("2d")!;
    x.fillStyle = "#000";
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = "#fff";
    x.font = `600 62px ${family}`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    for (let i = 0; i < GLYPHS.length; i++) x.fillText(GLYPHS[i], i * cw + cw / 2, ch / 2 + 3);
    gl.bindTexture(gl.TEXTURE_2D, this.glyphTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  // ---------- creatures (CPU side: pose + HUD anchors)

  private project3(p: V3): Pt {
    const k = FOCAL / (CAM_Z - p[2]);
    const half = Math.min(this.w, this.h) / 2;
    return { x: this.w / 2 + p[0] * k * half, y: this.h / 2 - p[1] * k * half };
  }

  private poseEel(t: number) {
    const yaw = 0.45 * Math.sin(t * 0.17) + this.mouse.x * 0.35;
    const pitch = 0.1 + this.mouse.y * 0.2;
    const tilt = 0.1 * Math.sin(t * 0.4);
    const world = (p: V3) => rotY(rotX(rotZ(p, tilt), pitch), yaw);
    const cx = world([1, 0, 0]), cy = world([0, 1, 0]), cz = world([0, 0, 1]);
    const rot = new Float32Array([cx[0], cy[0], cz[0], cx[1], cy[1], cz[1], cx[2], cy[2], cz[2]]);
    // mirrors eelCentre() in the scene shader
    const anchors = [0.03, 0.2, 0.4, 0.6, 0.8, 0.97].map((s) => {
      const amp = 0.05 + 0.4 * Math.pow(s, 1.2);
      return world([
        amp * Math.sin(6.6 * s - t * 2.6),
        EEL_TOP - s * EEL_LEN,
        0.1 * s * Math.sin(5 * s - t * 1.9 + 1),
      ]);
    });
    return { rot, anchors };
  }

  private poseJelly(t: number) {
    const yaw = t * 0.14 + this.mouse.x * 0.35;
    const pitch = 0.16 + this.mouse.y * 0.2;
    const tilt = 0.08 * Math.sin(t * 0.5);
    const pos: V3 = [0, 0.15 + 0.06 * Math.sin(t * 0.8), 0];
    const world = (p: V3) => rotY(rotX(rotZ(p, tilt), pitch), yaw);
    // rows of local→world; uploaded as columns it becomes world→local
    const cx = world([1, 0, 0]), cy = world([0, 1, 0]), cz = world([0, 0, 1]);
    const rot = new Float32Array([cx[0], cy[0], cz[0], cx[1], cy[1], cz[1], cx[2], cy[2], cz[2]]);
    const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * 1.7), 2);
    const local: V3[] = [[0, 0.93, 0], [-0.7, 0.4, 0.1], [0.7, 0.42, -0.1], [0.05, -0.2, 0.1], [-0.05, -0.8, 0], [0.1, -1.3, 0.05]];
    const anchors = local.map((p) => world(p).map((v, k) => v + pos[k]) as V3);
    return { rot, pos, pulse, anchors };
  }

  private poseManta(t: number) {
    const yaw = 0.25 * Math.sin(t * 0.21) + this.mouse.x * 0.35;
    const pitch = 0.5 + 0.08 * Math.sin(t * 0.33) + this.mouse.y * 0.2;
    const tilt = 0.1 * Math.sin(t * 0.45);
    const pos: V3 = [0, 0.3 + 0.07 * Math.sin(t * 1.9 + 1), 0];
    const world = (p: V3) => rotY(rotX(rotZ(p, tilt), pitch), yaw);
    const cx = world([1, 0, 0]), cy = world([0, 1, 0]), cz = world([0, 0, 1]);
    const rot = new Float32Array([cx[0], cy[0], cz[0], cx[1], cy[1], cz[1], cx[2], cy[2], cz[2]]);
    const local: V3[] = [[0.2, 0.84, 0.05], [-1.1, -0.25, 0], [1.1, -0.25, 0], [0.15, 0.2, 0.12], [-0.3, -0.2, 0.05], [0, -1.1, 0]];
    const anchors = local.map((p) => world(p).map((v, k) => v + pos[k]) as V3);
    return { rot, pos, anchors };
  }

  // ---------- frame

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const gl = this.gl;
    const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 0.016);
    this.last = now;
    this.time += dt * (this.reduced ? 0.35 : 1);
    const t = this.time;

    // adaptive quality: drop the scene resolution if frames run long
    if (dt > 0.024) this.slow++; else this.slow = Math.max(0, this.slow - 1);
    if (this.slow > 45 && this.quality < QUALITY.length - 1) {
      this.quality++;
      this.slow = 0;
      this.resize();
    }

    const ease = 1 - Math.exp(-dt * 6);
    this.mouse.x += (this.mouse.tx - this.mouse.x) * ease * 0.6;
    this.mouse.y += (this.mouse.ty - this.mouse.y) * ease * 0.6;
    if (this.trans > 0) {
      this.trans += dt / 1.5;
      if (this.trans >= 1) { this.from = this.to; this.trans = 0; }
    }
    const morph = smooth(0.05, 0.95, this.trans);
    const w: V3 = [0, 0, 0];
    w[this.from] += 1 - morph;
    w[this.to] += morph;

    const proj = this.trans > 0.5 ? this.to : this.from;
    if (proj !== this.project) {
      this.project = proj;
      this.hud.setWords(PROJECTS[proj].words, t);
      this.events.onProject?.(proj);
    }

    if (this.modeMix > 0) {
      this.modeMix += dt / 0.85;
      if (this.modeMix >= 1) { this.modeA = this.modeB; this.modeMix = 0; }
    }

    const idle = this.reduced ? 0 : smooth(0.93, 1, Math.sin(t * 0.83) * Math.sin(t * 0.29 + 2)) * 0.5;
    let glitch = Math.max(Math.sin(Math.PI * this.modeMix) * 0.8, Math.sin(Math.PI * morph) * 0.95, idle);
    if (this.reduced) glitch *= 0.4;

    const eel = this.poseEel(t);
    const jelly = this.poseJelly(t);
    const manta = this.poseManta(t);
    const T = this.targets!;

    // 1. scene
    gl.useProgram(this.progs.scene);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.scene.fbo);
    gl.viewport(0, 0, T.scene.w, T.scene.h);
    gl.uniform2f(this.u("scene", "uRes"), T.scene.w, T.scene.h);
    gl.uniform1f(this.u("scene", "uTime"), t);
    gl.uniform3fv(this.u("scene", "uW"), w);
    gl.uniform1f(this.u("scene", "uFocal"), FOCAL);
    gl.uniform1f(this.u("scene", "uCamZ"), CAM_Z);
    gl.uniformMatrix3fv(this.u("scene", "uEelRot"), false, eel.rot);
    gl.uniformMatrix3fv(this.u("scene", "uJellyRot"), false, jelly.rot);
    gl.uniform3fv(this.u("scene", "uJellyPos"), jelly.pos);
    gl.uniform1f(this.u("scene", "uPulse"), jelly.pulse);
    gl.uniformMatrix3fv(this.u("scene", "uMantaRot"), false, manta.rot);
    gl.uniform3fv(this.u("scene", "uMantaPos"), manta.pos);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 2. bloom: a tight halo and a wide one
    gl.useProgram(this.progs.blur);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(this.u("blur", "uTex"), 0);
    const blur = (src: Target, dst: Target, dx: number, dy: number, thresh: number) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      gl.viewport(0, 0, dst.w, dst.h);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform2f(this.u("blur", "uOutRes"), dst.w, dst.h);
      gl.uniform2f(this.u("blur", "uDir"), dx / dst.w, dy / dst.h);
      gl.uniform1f(this.u("blur", "uThresh"), thresh);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    blur(T.scene, T.a1, 1.2, 0, 0.3);
    blur(T.a1, T.a2, 0, 1.2, 0);
    blur(T.a2, T.b1, 1.6, 0, 0);
    blur(T.b1, T.b2, 0, 1.6, 0);

    // 3. composite
    gl.useProgram(this.progs.comp);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const bind = (unit: number, tex: WebGLTexture, name: string) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(this.u("comp", name), unit);
    };
    bind(0, T.scene.tex, "uScene");
    bind(1, T.a2.tex, "uBloomA");
    bind(2, T.b2.tex, "uBloomB");
    bind(3, this.glyphTex, "uGlyphs");
    gl.uniform2f(this.u("comp", "uRes"), this.canvas.width, this.canvas.height);
    gl.uniform1f(this.u("comp", "uTime"), t);
    gl.uniform1i(this.u("comp", "uModeA"), this.modeA);
    gl.uniform1i(this.u("comp", "uModeB"), this.modeB);
    gl.uniform1f(this.u("comp", "uMix"), this.modeMix);
    gl.uniform1f(this.u("comp", "uSeed"), this.modeSeed);
    gl.uniform1f(this.u("comp", "uGlitch"), glitch);
    const cellW = Math.round((this.w < 700 ? 5 : 6) * this.dpr);
    gl.uniform2f(this.u("comp", "uCell"), cellW, Math.round(cellW * 1.6));
    gl.uniform1f(this.u("comp", "uGlyphCount"), GLYPHS.length);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 4. HUD rides the blended anchors; it steps aside for the ASCII style
    const anchors = eel.anchors.map((a, i) => {
      const b = jelly.anchors[i], c = manta.anchors[i];
      return this.project3([0, 1, 2].map((k) => a[k] * w[0] + b[k] * w[1] + c[k] * w[2]) as V3);
    });
    const ascii = (this.modeA === 1 ? 1 - this.modeMix : 0) + (this.modeB === 1 && this.modeMix > 0 ? this.modeMix : 0);
    this.hud.draw(anchors, t, 1 - Math.min(1, ascii * 1.6), this.w, this.h);
  };
}
