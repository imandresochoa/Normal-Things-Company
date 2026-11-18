// Tracking overlay: bracketed boxes, linked squares and readouts that
// ride on points of the creature. Drawn on a 2D canvas above the GL stage.

export type Pt = { x: number; y: number };
/** Screen rectangle the overlay must stay out of (the wordmark, the readouts). */
export type Rect = { x0: number; y0: number; x1: number; y1: number };

type Tracker = {
  anchor: number;
  word: string;
  id: number;
  born: number;
  life: number;
  box: number;
  lx: number;
  ly: number;
  filled: boolean;
  sats: { dx: number; dy: number; s: number }[];
  plus: Pt;
};

const SCRAMBLE = "#%0+-=/";
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class Hud {
  private ctx: CanvasRenderingContext2D;
  private trackers: Tracker[] = [];
  private counter = 11900 + Math.floor(Math.random() * 90);
  private words: string[] = [];
  private font = "monospace";
  private avoid: Rect[] = [];

  constructor(private canvas: HTMLCanvasElement, private count = 5) {
    this.ctx = canvas.getContext("2d")!;
  }

  setFont(family: string) {
    this.font = family;
  }

  setAvoid(rects: Rect[]) {
    this.avoid = rects;
  }

  /** Vertical nudge that takes a box out of every reserved rectangle. */
  private clear(x0: number, y0: number, x1: number, y1: number, h: number): number {
    let dy = 0;
    for (const r of this.avoid) {
      if (x1 < r.x0 || x0 > r.x1 || y1 + dy < r.y0 || y0 + dy > r.y1) continue;
      // reserved text sits on the top or bottom edge: move toward the middle
      dy = (r.y0 + r.y1) / 2 < h / 2 ? r.y1 - y0 : r.y0 - y1;
    }
    return dy;
  }

  /** Swap the vocabulary; live trackers die off quickly and respawn with it. */
  setWords(words: string[], now: number) {
    if (words === this.words) return;
    this.words = words;
    for (const t of this.trackers) t.life = Math.min(t.life, now - t.born + rnd(0.05, 0.5));
  }

  resize(w: number, h: number, dpr: number) {
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private spawn(now: number, anchorCount: number, delay = 0, replacing?: Tracker): Tracker {
    const used = new Set(this.trackers.filter((t) => t !== replacing).map((t) => t.anchor));
    let anchor = Math.floor(Math.random() * anchorCount);
    for (let i = 0; i < anchorCount && used.has(anchor); i++) anchor = (anchor + 1) % anchorCount;
    this.counter += 1 + Math.floor(Math.random() * 12);
    const n = 2 + Math.floor(Math.random() * 4);
    return {
      anchor,
      word: this.words[Math.floor(Math.random() * this.words.length)] ?? "",
      id: this.counter,
      born: now + delay,
      life: rnd(1.6, 5.5),
      box: rnd(26, 46),
      lx: rnd(-70, 20),
      ly: rnd(-58, -40),
      filled: Math.random() < 0.3,
      sats: Array.from({ length: n }, () => ({ dx: rnd(-70, 70), dy: rnd(-50, 60), s: rnd(4, 26) })),
      plus: { x: rnd(-18, 18), y: rnd(-18, 18) },
    };
  }

  draw(anchors: Pt[], now: number, alpha: number, w: number, h: number) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);
    if (alpha <= 0.01 || anchors.length === 0 || this.words.length === 0) return;

    while (this.trackers.length < this.count) {
      this.trackers.push(this.spawn(now, anchors.length, this.trackers.length * 0.18));
    }
    for (let i = 0; i < this.trackers.length; i++) {
      const t = this.trackers[i];
      if (now - t.born > t.life) this.trackers[i] = this.spawn(now, anchors.length, rnd(0, 0.3), t);
    }

    const scale = Math.min(1, Math.min(w, h) / 760);
    const fs = Math.max(9, Math.round(12 * Math.max(scale, 0.8)));
    ctx.lineWidth = 1;
    ctx.textBaseline = "alphabetic";

    for (const t of this.trackers) {
      const age = now - t.born;
      if (age < 0) continue;
      const left = t.life - age;
      // flicker on the way in and out
      let a = alpha;
      if (age < 0.18 || left < 0.14) a *= Math.random() < 0.5 ? 0.25 : 1;
      const p = anchors[t.anchor % anchors.length];
      const b = t.box * scale;
      const cx = p.x;
      const cy = p.y + this.clear(p.x - b, p.y - b, p.x + b, p.y + b, h);
      const sats = t.sats.map((s) => {
        const sx = cx + s.dx * scale, ss = s.s * scale, y = cy + s.dy * scale;
        return { sx, ss, sy: y + this.clear(sx - ss / 2, y - ss / 2, sx + ss / 2, y + ss / 2, h) };
      });

      // linked squares
      ctx.strokeStyle = `rgba(225,235,255,${0.5 * a})`;
      ctx.fillStyle = `rgba(235,242,255,${0.9 * a})`;
      ctx.beginPath();
      let prev: Pt | null = null;
      for (const { sx, sy, ss } of sats) {
        ctx.rect(Math.round(sx - ss / 2) + 0.5, Math.round(sy - ss / 2) + 0.5, Math.round(ss), Math.round(ss));
        if (prev) { ctx.moveTo(prev.x, prev.y); ctx.lineTo(sx, sy); }
        prev = { x: sx, y: sy };
      }
      if (prev) { ctx.moveTo(prev.x, prev.y); ctx.lineTo(cx, cy); }
      ctx.stroke();
      for (const { sx, sy } of sats) ctx.fillRect(sx - 1, sy - 1, 2, 2);

      // red cross
      ctx.strokeStyle = `rgba(255,60,90,${0.9 * a})`;
      ctx.beginPath();
      const px = Math.round(cx + t.plus.x * scale) + 0.5, py = Math.round(cy + t.plus.y * scale) + 0.5;
      ctx.moveTo(px - 3, py); ctx.lineTo(px + 3, py);
      ctx.moveTo(px, py - 3); ctx.lineTo(px, py + 3);
      ctx.stroke();

      // corner brackets
      ctx.save();
      ctx.shadowColor = `rgba(150,200,255,${0.9 * a})`;
      ctx.shadowBlur = 8;
      ctx.strokeStyle = `rgba(240,246,255,${0.95 * a})`;
      ctx.lineWidth = 1.5;
      const c = Math.max(5, b * 0.28);
      ctx.beginPath();
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
        const x = Math.round(cx + sx * b), y = Math.round(cy + sy * b);
        ctx.moveTo(x - sx * c, y); ctx.lineTo(x, y); ctx.lineTo(x, y - sy * c);
      }
      ctx.stroke();
      ctx.restore();
      ctx.lineWidth = 1;

      // readout
      const full = `${t.word}-${t.id}`;
      const shown = Math.min(full.length, Math.floor(age / 0.022));
      let label = full.slice(0, shown);
      if (shown < full.length) label += SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)];
      ctx.font = `500 ${fs}px ${this.font}`;
      if ("letterSpacing" in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = "0.06em";
      const tw = ctx.measureText(label).width;
      const fullW = Math.max(ctx.measureText(full).width, fs * 9);
      const tx = Math.round(cx + t.lx * scale);
      let ty = Math.round(cy + t.ly * scale);
      // label plus its coordinate line; if it lands on reserved text, hang it under the box
      if (this.clear(tx - 3, ty - fs, tx + fullW + 3, ty + fs + 2, h) !== 0) {
        ty = Math.round(cy + b + fs + 8);
        ty += Math.round(this.clear(tx - 3, ty - fs, tx + fullW + 3, ty + fs + 2, h));
      }
      if (t.filled) {
        ctx.fillStyle = `rgba(190,205,235,${0.26 * a})`;
        ctx.fillRect(tx - 3, ty - fs, tw + 6, fs + 4);
      }
      ctx.fillStyle = `rgba(240,245,255,${0.95 * a})`;
      ctx.fillText(label, tx, ty);
      if (age > 0.2) {
        ctx.font = `400 ${fs - 2}px ${this.font}`;
        ctx.fillStyle = `rgba(200,212,240,${0.5 * a})`;
        const xs = (cx / w).toFixed(3).slice(1), ys = (cy / h).toFixed(3).slice(1);
        ctx.fillText(`X0${xs} Y0${ys}`, tx, ty + fs);
      }
    }
  }
}
