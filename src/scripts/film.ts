import { view, onResize, onScroll, clamp01, reducedMotion } from "./scroll";
import { createSprings } from "./springs";

const TAU = 90; // ms, constante de tiempo del suavizado
const AHEAD = 32; // ventana de bitmaps decodificados (2:1 hacia la dirección del scroll)
const BEHIND = 16;
const MAX_DECODES = 3;
const MAX_FETCH = 6;

interface Win { el: HTMLElement; from: number; to: number }
type SetName = "d" | "m";
interface Mode { mode: "cover" | "contain"; zoom: number }

class Film {
  el: HTMLElement;
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  src: string;
  count: number;
  modes: Record<SetName, Mode>;
  set: SetName = "d";
  blobs: (Blob | undefined)[] = [];
  bitmaps = new Map<number, ImageBitmap>();
  pending = new Set<number>();
  loadStarted = false;
  // medidas en caché (solo cambian en resize)
  top = 0;
  range = 1;
  cw = 0;
  ch = 0;
  dpr = 1;
  rectKey = "";
  rx = 0; ry = 0; rw = 0; rh = 0;
  // estado de animación
  target = 0;
  shown = 0;
  lastTextP = -1;
  drawnF = -1;
  dir = 1;
  dirty = true;
  windowDirty = true;
  active = false;
  wins: Win[] = [];
  out: HTMLElement | null;
  outAt = 0.7;
  onProgress?: (p: number) => void;
  name = "";
  arr: HTMLElement | null = null;
  arrFrom = 0.8;
  arrTo = 0.96;
  landed = false;
  swings: HTMLElement[] = [];
  sp?: ReturnType<typeof createSprings>;
  wake: () => void = () => {};

  constructor(el: HTMLElement) {
    this.el = el;
    this.stage = el.querySelector(".stage") as HTMLElement;
    this.canvas = el.querySelector("canvas") as HTMLCanvasElement;
    const opts = { alpha: false, desynchronized: true } as CanvasRenderingContext2DSettings;
    this.ctx = this.canvas.getContext("2d", opts)!;
    this.name = el.dataset.film!;
    this.src = el.dataset.src!;
    this.arr = el.querySelector<HTMLElement>("[data-arrive]");
    if (this.arr) {
      this.arrFrom = Number(this.arr.dataset.arrFrom) / 100;
      this.arrTo = Number(this.arr.dataset.arrTo) / 100;
      this.swings = [...this.arr.querySelectorAll<HTMLElement>(".swing")];
      this.sp = createSprings(this.swings.length, (i, a) => this.swings[i].style.setProperty("--r", a.toFixed(3)));
    }
    this.count = Number(el.dataset.count);
    this.modes = {
      d: { mode: (el.dataset.modeD as Mode["mode"]) || "cover", zoom: Number(el.dataset.zoomD) || 1 },
      m: { mode: (el.dataset.modeM as Mode["mode"]) || "cover", zoom: Number(el.dataset.zoomM) || 1 },
    };
    this.wins = [...el.querySelectorAll<HTMLElement>("[data-from]")].map((e) => ({
      el: e,
      from: Number(e.dataset.from) / 100,
      to: Number(e.dataset.to) / 100,
    }));
    this.out = el.querySelector<HTMLElement>("[data-out]");
    if (this.out) this.outAt = Number(this.out.dataset.out) / 100;
    this.set = this.pickSet();
    this.blobs = new Array(this.count);
    this.measure();
    onResize(() => this.measure());
  }

  pickSet(): SetName {
    return window.innerWidth / window.innerHeight < 0.9 ? "m" : "d";
  }

  measure() {
    const next = this.pickSet();
    if (next !== this.set) {
      this.set = next;
      this.dropBitmaps();
      this.blobs = new Array(this.count);
      this.rectKey = "";
      if (this.loadStarted) { this.loadStarted = false; this.load(); }
    }
    const rect = this.el.getBoundingClientRect();
    this.top = rect.top + window.scrollY;
    const sh = this.stage.offsetHeight;
    this.range = Math.max(1, this.el.offsetHeight - sh);
    const w = this.stage.clientWidth;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    this.dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2);
    if (this.arr) {
      // escala para que la cadena de la película (~86% del alto) iguale la altura de las piezas del riel
      const ph = Math.min(0.58 * window.innerHeight, 560);
      this.stage.style.setProperty("--k", Math.min(1, ph / (0.86 * sh)).toFixed(3));
    }
    const bw = Math.round(w * this.dpr);
    if (w !== this.cw || sh !== this.ch || this.canvas.width !== bw) {
      this.cw = w;
      this.ch = sh;
      this.canvas.width = bw;
      this.canvas.height = Math.round(sh * this.dpr);
      this.ctx.imageSmoothingQuality = "high";
      this.rectKey = "";
      this.drawnF = -1;
      this.dirty = true;
      this.wake();
    }
  }

  // ---- carga: blobs por prioridad, bitmaps solo en ventana ----
  order(): number[] {
    const seen = new Set<number>();
    const out: number[] = [];
    const add = (i: number) => { if (i < this.count && !seen.has(i)) { seen.add(i); out.push(i); } };
    add(0);
    for (const step of [8, 4, 2, 1]) for (let i = 0; i < this.count; i += step) add(i);
    return out;
  }

  url(i: number) {
    return `${this.src}${this.set}/${String(i + 1).padStart(4, "0")}.webp`;
  }

  load() {
    if (this.loadStarted) return;
    this.loadStarted = true;
    const set = this.set;
    const queue = this.order();
    const one = async (i: number) => {
      try {
        const r = await fetch(this.url(i));
        if (!r.ok) return;
        const b = await r.blob();
        if (this.set !== set) return;
        this.blobs[i] = b;
        this.windowDirty = true;
        this.wake();
      } catch {
        /* se salta el cuadro; se usa el más cercano */
      }
    };
    const worker = async () => {
      let i: number | undefined;
      while ((i = queue.shift()) !== undefined && this.set === set) await one(i);
    };
    one(queue.shift()!).then(() => Promise.all(Array.from({ length: MAX_FETCH }, worker)));
  }

  winBounds(idx: number): [number, number] {
    const a = this.dir >= 0 ? AHEAD : BEHIND;
    const b = this.dir >= 0 ? BEHIND : AHEAD;
    return [Math.max(0, idx - b), Math.min(this.count - 1, idx + a)];
  }

  ensureWindow(idx: number) {
    this.windowDirty = false;
    const [lo, hi] = this.winBounds(idx);
    for (const [i, bmp] of this.bitmaps) {
      if (i < lo || i > hi) { bmp.close(); this.bitmaps.delete(i); }
    }
    // pedidos ordenados por cercanía, primero hacia la dirección del scroll
    const wanted: number[] = [];
    for (let d = 0; d <= Math.max(AHEAD, BEHIND); d++) {
      const fw = idx + d * this.dir;
      const bw = idx - d * this.dir;
      if (fw >= lo && fw <= hi) wanted.push(fw);
      if (d && bw >= lo && bw <= hi) wanted.push(bw);
    }
    for (const i of wanted) {
      if (this.pending.size >= MAX_DECODES) break;
      if (this.bitmaps.has(i) || this.pending.has(i) || !this.blobs[i]) continue;
      this.pending.add(i);
      const set = this.set;
      createImageBitmap(this.blobs[i]!)
        .then((bmp) => {
          this.pending.delete(i);
          const [l, h] = this.winBounds(this.curIdx);
          if (this.set !== set || !this.active || i < l || i > h) bmp.close();
          else this.bitmaps.set(i, bmp);
          this.dirty = true;
          this.windowDirty = true;
          this.wake();
        })
        .catch(() => {
          this.pending.delete(i);
          this.blobs[i] = undefined;
        });
    }
  }

  curIdx = 0;

  dropBitmaps() {
    this.bitmaps.forEach((b) => b.close());
    this.bitmaps.clear();
    this.drawnF = -1;
  }

  setActive(on: boolean) {
    this.active = on;
    if (on) { this.windowDirty = true; this.dirty = true; this.shown = this.shown; }
    else this.dropBitmaps(); // se sueltan los bitmaps, se conservan los blobs
  }

  nearest(i: number): ImageBitmap | null {
    const m = this.bitmaps;
    if (m.has(i)) return m.get(i)!;
    for (let d = 1; d <= AHEAD + BEHIND; d++) {
      const a = m.get(i - d);
      if (a) return a;
      const b = m.get(i + d);
      if (b) return b;
    }
    return null;
  }

  // rectángulo de dibujo y máscara de difuminado: se recalculan solo si cambian medidas
  layout(iw: number, ih: number) {
    const key = `${iw}x${ih}@${this.cw}x${this.ch}${this.set}`;
    if (key === this.rectKey) return;
    this.rectKey = key;
    const { cw, ch } = this;
    const m = this.modes[this.set];
    const s = m.mode === "contain" ? Math.min(cw / iw, ch / ih) * m.zoom : Math.max(cw / iw, ch / ih);
    this.rw = iw * s;
    this.rh = ih * s;
    this.rx = (cw - this.rw) / 2;
    this.ry = (ch - this.rh) / 2;
    const f = Math.min(this.rw, this.rh) * 0.25;
    const st = this.canvas.style;
    const top = this.ry > 1, bottom = this.ry + this.rh < ch - 1;
    const left = this.rx > 1, right = this.rx + this.rw < cw - 1;
    st.setProperty("--ty0", top ? `${this.ry + 1}px` : "0px");
    st.setProperty("--ty1", top ? `${this.ry + f}px` : "0px");
    st.setProperty("--by0", bottom ? `${this.ry + this.rh - 1}px` : "100%");
    st.setProperty("--by1", bottom ? `${this.ry + this.rh - f}px` : "100%");
    st.setProperty("--lx0", left ? `${this.rx + 1}px` : "0px");
    st.setProperty("--lx1", left ? `${this.rx + f}px` : "0px");
    st.setProperty("--rx0", right ? `${this.rx + this.rw - 1}px` : "100%");
    st.setProperty("--rx1", right ? `${this.rx + this.rw - f}px` : "100%");
  }

  draw(f: number): boolean {
    const i0 = Math.floor(f);
    const a = f - i0;
    const i1 = Math.min(this.count - 1, i0 + 1);
    const b0 = this.nearest(i0);
    if (!b0) return false; // nunca en blanco: queda el último cuadro dibujado
    this.layout(b0.width, b0.height);
    const b1 = a > 0.01 && i1 !== i0 && this.bitmaps.has(i0) ? this.bitmaps.get(i1) : undefined;
    const { ctx, dpr, rx, ry, rw, rh } = this;
    // fondo negro: el lienzo se funde con la escena por mix-blend-mode: lighten (CSS)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(b0, rx, ry, rw, rh);
    if (b1) {
      ctx.globalAlpha = a;
      ctx.drawImage(b1, rx, ry, rw, rh);
      ctx.globalAlpha = 1;
    }
    return true;
  }

  // devuelve true si sigue habiendo trabajo pendiente
  update(dt: number): boolean {
    this.target = clamp01((view.y - this.top) / this.range);
    const diff = this.target - this.shown;
    if (Math.abs(diff) < 0.0002) this.shown = this.target;
    else this.shown += diff * (1 - Math.exp(-dt / TAU));
    const p = this.shown;
    if (Math.abs(p - this.lastTextP) > 0.0001) {
      this.lastTextP = p;
      this.onProgress?.(this.target);
      this.applyText(p);
    }
    const f = p * (this.count - 1);
    const idx = Math.round(f);
    if (idx !== this.curIdx) {
      this.dir = idx > this.curIdx ? 1 : -1;
      this.curIdx = idx;
      this.windowDirty = true;
    }
    if (this.windowDirty) this.ensureWindow(idx);
    if (this.dirty || Math.abs(f - this.drawnF) > 0.01) {
      if (this.draw(f)) { this.drawnF = f; this.dirty = false; }
      else this.dirty = true;
    }
    return this.shown !== this.target || this.dirty || this.windowDirty || this.pending.size > 0;
  }

  applyText(p: number) {
    if (this.out) {
      const t = clamp01((p - this.outAt) / (1 - this.outAt));
      this.out.style.setProperty("--o", (1 - t).toFixed(3));
      this.out.style.setProperty("--y", (-t * 70).toFixed(1));
    }
    for (const w of this.wins) {
      const t = (p - w.from) / (w.to - w.from);
      let o = 0;
      let y = 0;
      let x = 0;
      if (t > 0 && t < 1) {
        o = Math.min(1, t / 0.25, (1 - t) / 0.25);
        y = t < 0.5 ? (1 - o) * 28 : -(1 - o) * 28;
        x = (0.5 - t) * 16; // vw: la palabra de fondo deriva en contra del avance
      }
      w.el.style.setProperty("--o", o.toFixed(3));
      w.el.style.setProperty("--y", y.toFixed(1));
      w.el.style.setProperty("--x", x.toFixed(2));
    }
    this.applyGlow(p);
    if (this.arr) {
      const t = clamp01((p - this.arrFrom) / (this.arrTo - this.arrFrom));
      const st = this.stage.style;
      st.setProperty("--s", (1 - Math.pow(1 - t, 3)).toFixed(4));
      st.setProperty("--hk", clamp01((t - 0.55) / 0.3).toFixed(3));
      st.setProperty("--c", clamp01((t - 0.92) / 0.08).toFixed(3)); // la cadena de la película cede su lugar a la pieza
      const landed = t >= 0.98;
      if (landed !== this.landed) {
        this.landed = landed;
        if (landed) this.swings.forEach((_, i) => window.setTimeout(() => this.sp!.kick(i, (i % 2 ? -1 : 1) * 9, 0), i * 90));
      }
    }
  }

  applyGlow(p: number) {
    const st = this.stage.style;
    const a = this.name === "a"
      ? { a: [[0, 0.1], [0.4, 0.28], [1, 0.14]], x: [[0, 6], [1, -4]], y: [[0, 10], [1, -5]], s: [[0, 1], [1, 1.25]], m: p }
      : { a: [[0, 0.22], [0.35, 0.2], [0.7, 0.15], [0.9, 0.08], [1, 0.08]], x: [[0, 0], [0.2, -10], [0.46, 8], [0.7, -6], [0.9, 0], [1, 0]], y: [[0, 6], [0.5, -4], [1, 0]], s: [[0, 1], [1, 0.9]], m: clamp01(p / 0.9) };
    const alpha = keys(a.a as K, p);
    st.setProperty("--ga1", (alpha * (1 - a.m)).toFixed(3));
    st.setProperty("--ga2", (alpha * a.m).toFixed(3));
    st.setProperty("--gx", keys(a.x as K, p).toFixed(2));
    st.setProperty("--gy", keys(a.y as K, p).toFixed(2));
    st.setProperty("--gs", keys(a.s as K, p).toFixed(3));
  }
}

type K = [number, number][];
function keys(k: K, p: number): number {
  if (p <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (p <= k[i][0]) {
      const t = (p - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
      const e = t * t * (3 - 2 * t);
      return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * e;
    }
  }
  return k[k.length - 1][1];
}

export function initFilms() {
  if (reducedMotion()) return;
  const els = document.querySelectorAll<HTMLElement>(".film[data-film]");
  const films = new Map<Element, Film>();
  els.forEach((el) => films.set(el, new Film(el)));
  const a = films.get(document.querySelector('[data-film="a"]')!)!;
  const b = films.get(document.querySelector('[data-film="b"]')!)!;

  a.load();
  a.onProgress = (p) => { if (p > 0.5) b.load(); };

  const active = new Set<Film>();
  let raf = 0;
  let last = 0;
  const tick = (now: number) => {
    raf = 0;
    const dt = Math.min(100, now - last || 16);
    last = now;
    let busy = false;
    active.forEach((f) => { if (f.update(dt)) busy = true; });
    if (busy) raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (!raf && active.size) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };
  films.forEach((f) => (f.wake = wake));
  onScroll(wake);

  const near = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const f = films.get(e.target)!;
        if (e.isIntersecting) { active.add(f); f.setActive(true); }
        else { active.delete(f); f.setActive(false); }
      }
      wake();
    },
    { rootMargin: "30% 0px 30% 0px" },
  );
  const far = new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting) films.get(e.target)!.load();
    },
    { rootMargin: "150% 0px 150% 0px" },
  );
  films.forEach((_, el) => { near.observe(el); far.observe(el); });
}
