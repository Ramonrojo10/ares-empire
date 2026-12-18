import { view, onResize, onScroll, clamp01, reducedMotion } from "./scroll";

// La franja dorada sube con un recorte (clip-path) atado al scroll; avanza una sola vez.
export function initOro() {
  const el = document.querySelector<HTMLElement>(".oro");
  if (!el || reducedMotion()) return;
  let top = 0, h = 0, vh = 0, best = 0, raf = 0, active = false;
  const measure = () => {
    top = el.getBoundingClientRect().top + window.scrollY;
    h = el.offsetHeight;
    vh = window.innerHeight;
  };
  const apply = (q: number) => {
    const e = 1 - Math.pow(1 - q, 4);
    el.style.setProperty("--c", `${((1 - e) * 100).toFixed(2)}%`);
    el.style.setProperty("--t", e.toFixed(3));
  };
  apply(0);
  measure();
  onResize(measure);
  const root = document.documentElement;
  const tick = () => {
    raf = 0;
    best = Math.max(best, clamp01((view.y + vh - top) / (vh * 0.75)));
    apply(best);
    // el encabezado fijo pasa a tinta oscura mientras cruza la franja dorada
    root.classList.toggle("on-gold", best > 0.5 && top - view.y < 24 && top + h - view.y > 40);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  onScroll(kick);
  kick();
}
