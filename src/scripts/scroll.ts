// Estado de scroll compartido: el listener pasivo solo guarda un valor.
export const view = { y: window.scrollY };

const resizeFns = new Set<() => void>();
export function onResize(fn: () => void) {
  resizeFns.add(fn);
}

const scrollFns = new Set<() => void>();
export function onScroll(fn: () => void) {
  scrollFns.add(fn);
}

window.addEventListener(
  "scroll",
  () => {
    view.y = window.scrollY;
    scrollFns.forEach((f) => f());
    if (view.y > 8) document.documentElement.classList.add("scrolled");
  },
  { passive: true },
);

let timer = 0;
const fire = () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => resizeFns.forEach((f) => f()), 150);
};
window.addEventListener("resize", fire);
window.addEventListener("orientationchange", fire);
window.addEventListener("load", fire);
if ("ResizeObserver" in window) new ResizeObserver(fire).observe(document.body);

export const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

export function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
