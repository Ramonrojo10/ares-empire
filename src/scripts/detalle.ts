import { view, onResize, clamp01, reducedMotion } from "./scroll";

export function initDetalle() {
  const el = document.querySelector<HTMLElement>(".detalle");
  const fig = el?.querySelector<HTMLElement>(".macro");
  if (!el || !fig || reducedMotion()) return;
  let top = 0, h = 0, vh = 0, last = -1, active = false, raf = 0;
  const measure = () => {
    top = fig.getBoundingClientRect().top + window.scrollY;
    h = fig.offsetHeight;
    vh = window.innerHeight;
  };
  measure();
  onResize(measure);
  const tick = () => {
    raf = 0;
    // 0 cuando la figura asoma por abajo, 1 cuando sale por arriba
    const p = clamp01((view.y + vh - top) / (vh + h));
    if (Math.abs(p - last) > 0.0005) {
      last = p;
      fig.style.setProperty("--s", (1.08 - 0.08 * clamp01(p * 1.6)).toFixed(4));
      fig.style.setProperty("--m", (1 - clamp01((p - 0.15) / 0.6)).toFixed(4));
    }
    if (active) raf = requestAnimationFrame(tick);
  };
  new IntersectionObserver(
    ([e]) => {
      active = e.isIntersecting;
      if (active && !raf) raf = requestAnimationFrame(tick);
    },
    { rootMargin: "20% 0px" },
  ).observe(fig);
}
