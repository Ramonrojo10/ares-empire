import { reducedMotion } from "./scroll";

import { createSprings } from "./springs";

export function initRiel() {
  const section = document.querySelector<HTMLElement>("#coleccion");
  const track = document.querySelector<HTMLElement>("#riel-track");
  if (!section || !track) return;
  const reduce = reducedMotion();
  const pieces = [...track.querySelectorAll<HTMLButtonElement>(".piece")];
  const slots = [...track.querySelectorAll<HTMLElement>(".slot")];
  const body = document.getElementById("panel-body")!;
  const nameEl = document.getElementById("p-name")!;
  const sizeEl = document.getElementById("p-size")!;
  const priceEl = document.getElementById("p-price")!;
  const cta = document.getElementById("p-cta") as HTMLAnchorElement;

  const sp = createSprings(pieces.length, (i, a) => pieces[i].style.setProperty("--r", a.toFixed(3)));
  const kick = (i: number, a: number, v: number) => {
    if (!reduce) sp.kick(i, a, v);
  };

  // ---- selección ----
  let current = 0;
  let swapTimer = 0;
  const select = (i: number, opts: { swing?: boolean } = {}) => {
    if (i === current) return;
    const dir = i > current ? 1 : -1;
    current = i;
    pieces.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    if (opts.swing !== false) kick(i, 0, dir * 63);
    const b = pieces[i];
    const apply = () => {
      nameEl.textContent = b.dataset.name!;
      sizeEl.textContent = b.dataset.size!;
      const price = b.dataset.price!;
      priceEl.textContent = price;
      priceEl.hidden = !price;
      cta.href = b.dataset.href!;
      body.classList.remove("out");
    };
    window.clearTimeout(swapTimer);
    if (reduce) apply();
    else {
      body.classList.add("out");
      swapTimer = window.setTimeout(apply, 120);
    }
  };

  const scrollable = () => track.scrollWidth > track.clientWidth + 2;
  // Solo mueve el carril en horizontal; nunca la página.
  const centreOn = (i: number) => {
    const slot = slots[i];
    const left = slot.offsetLeft + slot.offsetWidth / 2 - track.clientWidth / 2;
    track.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
  };

  pieces.forEach((b, i) => {
    b.addEventListener("click", () => {
      select(i);
      if (scrollable()) centreOn(i);
    });
    b.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse" && !scrollable()) select(i);
    });
    b.addEventListener("focus", () => { if (!scrollable()) select(i); });
  });

  track.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = Math.max(0, Math.min(pieces.length - 1, current + (e.key === "ArrowRight" ? 1 : -1)));
    pieces[n].focus({ preventScroll: true });
    select(n);
    if (scrollable()) centreOn(n);
  });

  // En el teléfono (carril con scroll) la pieza centrada es la seleccionada.
  const centre = new IntersectionObserver(
    (entries) => {
      if (!scrollable()) return;
      for (const e of entries) if (e.isIntersecting) select(pieces.indexOf(e.target.querySelector(".piece") as HTMLButtonElement));
    },
    { root: track, rootMargin: "0px -45% 0px -45%", threshold: 0 },
  );
  slots.forEach((s) => centre.observe(s));

  // ---- entrada: las piezas ya están colgando (vienen del final de la película); solo se asientan ----
  if (!reduce) {
    const entry = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        entry.disconnect();
        pieces.forEach((_, i) => {
          const left = slots[i].dataset.side === "l";
          window.setTimeout(() => kick(i, (left ? 1 : -1) * 6, 0), i * 90);
        });
      },
      { threshold: 0.3 },
    );
    entry.observe(track);
  }
}
