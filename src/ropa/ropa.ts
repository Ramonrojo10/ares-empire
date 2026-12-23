import {
  PRENDAS, TALLAS, TALLA_INICIAL, ENVIO_ZONAS, MONEDA,
  porId, nombreDe, precioDe, formatoPrecio, img, tema, type Prenda,
} from "./data";
import { whatsappUrl } from "../config";

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const $$ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));

const root = document.documentElement;
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE_IO = "cubic-bezier(.7,0,.2,1)";
const EASE_OUT = "cubic-bezier(.16,1,.3,1)";

const hero = $("[data-hero]");
const panels = $$(".panel", hero);
const nav = $("#nav");
const main = $("#top");

let cur = 0;
let talla: string = TALLA_INICIAL;

/* ============ Ajuste de texto al ancho ============ */
function fit(el: HTMLElement, targetW: number, maxH = Infinity) {
  const span = el.firstElementChild as HTMLElement;
  if (!span || targetW <= 0) return;
  el.style.fontSize = "200px";
  const w = span.offsetWidth;
  const h = span.offsetHeight;
  if (!w) return;
  let fs = (200 * targetW) / w;
  if (h * (fs / 200) > maxH) fs = (200 * maxH) / h;
  el.style.fontSize = `${fs}px`;
}
function fitAll() {
  panels.forEach((p) => {
    const w = $(".word", p);
    fit(w, p.clientWidth * 0.9, p.clientHeight * 0.62);
  });
  const big = $(".big");
  fit(big, big.clientWidth);
}
let fitRaf = 0;
addEventListener("resize", () => {
  cancelAnimationFrame(fitRaf);
  fitRaf = requestAnimationFrame(fitAll);
});
fitAll();
document.fonts?.ready.then(fitAll);

/* ============ Stickers ============ */
function popStickers() {
  hero.classList.remove("stk-pop");
  void hero.offsetWidth;
  hero.classList.add("stk-pop");
}

/* ============ Intro ============ */
function runIntro() {
  if (!root.classList.contains("intro")) {
    requestAnimationFrame(popStickers);
    return;
  }
  const layer = $(".intro-layer");
  const num = $(".intro-num");
  const timers: number[] = [];
  let curtainStarted = false;
  let done = false;

  const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
  const show = (txt: string, ya = false) => {
    num.textContent = txt;
    num.classList.toggle("ya", ya);
    num.animate(
      [{ transform: "scale(1.25)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }],
      { duration: 380, easing: EASE_OUT, fill: "forwards" },
    );
  };
  const hide = () =>
    num.animate(
      [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(.86)", opacity: 0 }],
      { duration: 140, easing: "ease-in", fill: "forwards" },
    );

  const finish = () => {
    if (done) return;
    done = true;
    removeEventListener("pointerdown", skip);
    removeEventListener("wheel", skip);
    removeEventListener("touchstart", skip);
    removeEventListener("keydown", skip);
    root.classList.remove("intro", "reveal");
    popStickers();
  };

  const curtain = (ms: number) => {
    if (curtainStarted) return;
    curtainStarted = true;
    timers.forEach(clearTimeout);
    root.classList.add("reveal");
    const a = layer.animate(
      [{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }],
      { duration: ms, easing: EASE_IO, fill: "forwards" },
    );
    a.onfinish = finish;
    a.oncancel = finish;
    // pase lo que pase, el scroll se libera
    window.setTimeout(finish, ms + 400);
  };

  const skip = () => curtain(420);
  addEventListener("pointerdown", skip, { passive: true });
  addEventListener("wheel", skip, { passive: true });
  addEventListener("touchstart", skip, { passive: true });
  addEventListener("keydown", skip);

  at(250, () => show("3"));
  at(1050, hide);
  at(1200, () => show("2"));
  at(2000, hide);
  at(2150, () => show("1"));
  at(2950, hide);
  at(3100, () => show("YA.", true));
  at(3900, () => curtain(900));
}

/* ============ Cambio de color ============ */
let pending: (() => void) | null = null;

function applyTheme(p: Prenda) {
  const t = tema(p);
  const s = root.style;
  s.setProperty("--bg", t.bg);
  s.setProperty("--bgd", t.bgd);
  s.setProperty("--ink", t.ink);
  s.setProperty("--onink", t.onink);
  $("[data-color-name]").textContent = p.color;
  $$(".swatch").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.color === p.id)));
}

function setColor(id: string) {
  const idx = panels.findIndex((p) => p.dataset.id === id);
  if (idx < 0 || idx === cur) return;
  pending?.();
  const prev = panels[cur];
  const next = panels[idx];
  const prenda = porId(id)!;
  cur = idx;

  if (RM) {
    prev.classList.remove("is-active");
    next.classList.add("is-active");
    applyTheme(prenda);
    return;
  }

  next.classList.add("is-in");
  next.style.zIndex = "2";
  prev.style.zIndex = "1";
  const a1 = next.animate(
    [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }],
    { duration: 750, easing: EASE_IO, fill: "both" },
  );
  const a2 = prev.animate(
    [{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-30%)", opacity: 0 }],
    { duration: 750, easing: EASE_IO, fill: "both" },
  );
  const t1 = window.setTimeout(() => applyTheme(prenda), 300);
  const t2 = window.setTimeout(popStickers, 430);
  const cleanup = () => {
    clearTimeout(t1);
    clearTimeout(t2);
    applyTheme(prenda);
    prev.classList.remove("is-active", "is-in");
    next.classList.remove("is-in");
    next.classList.add("is-active");
    a1.cancel();
    a2.cancel();
    next.style.zIndex = prev.style.zIndex = "";
    pending = null;
  };
  pending = cleanup;
  a1.onfinish = () => pending === cleanup && cleanup();
}

$$(".swatch").forEach((b) => b.addEventListener("click", () => setColor(b.dataset.color!)));

$$(".size").forEach((b) =>
  b.addEventListener("click", () => {
    talla = b.dataset.size!;
    $$(".size").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
  }),
);

/* ============ Ver de cerca ============ */
const zoomClose = $("[data-zoom-close]");
function zoom(open: boolean) {
  hero.classList.toggle("zoomed", open);
  zoomClose.tabIndex = open ? 0 : -1;
  if (open) setTimeout(() => zoomClose.focus({ preventScroll: true }), 650);
  else ($("[data-zoom-open]") as HTMLElement).focus({ preventScroll: true });
}
$("[data-zoom-open]").addEventListener("click", () => zoom(true));
zoomClose.addEventListener("click", () => zoom(false));

/* ============ Carrito ============ */
interface Linea { id: string; talla: string; qty: number }
const KEY = "ares-ropa-cart";

function cargar(): Linea[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (l) => l && porId(l.id) && (TALLAS as readonly string[]).includes(l.talla) && Number.isInteger(l.qty) && l.qty > 0 && l.qty < 100,
    );
  } catch {
    return [];
  }
}
let cart: Linea[] = cargar();

const cartEl = $("#cart");
const backdrop = $("[data-cart-backdrop]");
const linesEl = $("[data-lines]");
const comboEl = $("[data-combo]");
const comboCard = $("[data-combo-card]");
const countEls = $$("[data-cart-count]");
const checkout = $<HTMLAnchorElement>("[data-checkout]");

const total = () => cart.reduce((s, l) => s + precioDe(porId(l.id)!) * l.qty, 0);

function mensaje() {
  const filas = cart.map((l) => {
    const p = porId(l.id)!;
    return `- ${l.qty} x ${nombreDe(p)}, ${p.color}, talla ${l.talla} (${formatoPrecio(precioDe(p) * l.qty)})`;
  });
  return `Hola, quiero hacer este pedido en Ares Empire:\n\n${filas.join("\n")}\n\nTotal: ${formatoPrecio(total())} ${MONEDA.codigo}\nEntrega en ${ENVIO_ZONAS}.`;
}

function renderCart() {
  localStorage.setItem(KEY, JSON.stringify(cart));
  const n = cart.reduce((s, l) => s + l.qty, 0);
  countEls.forEach((c) => (c.textContent = String(n)));

  linesEl.innerHTML = cart.length
    ? cart
        .map((l, i) => {
          const p = porId(l.id)!;
          return `<div class="line" data-i="${i}">
            <span class="thumb" style="--c:${p.fondo}"><img src="${img(p, 800)}" alt="" width="78" height="78" /></span>
            <div>
              <p class="line-name">${nombreDe(p)}</p>
              <p class="line-sub">${p.color} · Talla ${l.talla}</p>
              <div class="stepper"><button type="button" data-dec aria-label="Quitar una">−</button><span>${l.qty}</span><button type="button" data-inc aria-label="Agregar una">+</button></div>
            </div>
            <p class="line-price">${formatoPrecio(precioDe(p) * l.qty)}</p>
          </div>`;
        })
        .join("")
    : `<p class="cart-empty">Tu carrito está vacío.</p>`;

  $("[data-subtotal]").textContent = formatoPrecio(total());

  // sugerencia: chamarra marcada como sugerida que aún no está en el carrito
  const enCarrito = new Set(cart.map((l) => l.id));
  const sug =
    PRENDAS.find((p) => p.tipo === "chamarra" && p.sugerida && !enCarrito.has(p.id)) ||
    PRENDAS.find((p) => p.tipo === "chamarra" && !enCarrito.has(p.id));
  comboEl.hidden = !sug;
  if (sug) {
    comboCard.innerHTML = `<span class="thumb" style="--c:${sug.fondo}"><img src="${img(sug, 800)}" alt="" width="54" height="54" /></span>
      <div class="combo-info"><b>${nombreDe(sug)}</b><span>${formatoPrecio(precioDe(sug))}</span></div>
      <button type="button" class="combo-add" data-sum="${sug.id}">Sumar</button>`;
  }

  const vacio = cart.length === 0;
  checkout.setAttribute("aria-disabled", String(vacio));
  checkout.href = vacio ? "#" : whatsappUrl(mensaje());
}

function bump() {
  countEls.forEach((c) => {
    c.classList.remove("bump");
    void c.offsetWidth;
    c.classList.add("bump");
  });
}

function add(id: string, t: string = talla) {
  const l = cart.find((x) => x.id === id && x.talla === t);
  if (l) l.qty = Math.min(99, l.qty + 1);
  else cart.push({ id, talla: t, qty: 1 });
  renderCart();
  bump();
}

let lastFocus: HTMLElement | null = null;
let cartOpen = false;
function openCart() {
  if (cartOpen) return;
  cartOpen = true;
  lastFocus = document.activeElement as HTMLElement;
  cartEl.inert = false;
  cartEl.setAttribute("aria-hidden", "false");
  main.inert = true;
  nav.inert = true;
  root.classList.add("cart-open");
  setTimeout(() => $("[data-close-cart]", cartEl).focus({ preventScroll: true }), 60);
}
function closeCart() {
  if (!cartOpen) return;
  cartOpen = false;
  root.classList.remove("cart-open");
  main.inert = false;
  nav.inert = false;
  cartEl.inert = true;
  cartEl.setAttribute("aria-hidden", "true");
  (lastFocus?.isConnected ? lastFocus : $("[data-open-cart]")).focus({ preventScroll: true });
}

$$("[data-open-cart]").forEach((b) => b.addEventListener("click", openCart));
$$("[data-close-cart]").forEach((b) => b.addEventListener("click", closeCart));
backdrop.addEventListener("click", closeCart);

linesEl.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest("button");
  const row = (e.target as HTMLElement).closest<HTMLElement>(".line");
  if (!btn || !row) return;
  const l = cart[Number(row.dataset.i)];
  if (!l) return;
  if (btn.hasAttribute("data-inc")) l.qty = Math.min(99, l.qty + 1);
  if (btn.hasAttribute("data-dec")) l.qty -= 1;
  cart = cart.filter((x) => x.qty > 0);
  renderCart();
});
comboCard.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-sum]");
  if (b) add(b.dataset.sum!);
});

$("[data-add-hero]").addEventListener("click", () => {
  add(panels[cur].dataset.id!);
  openCart();
});

addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (cartOpen) closeCart();
    else if (hero.classList.contains("zoomed")) zoom(false);
    return;
  }
  if (e.key === "Tab" && cartOpen) {
    const f = $$<HTMLElement>("button, a[href]", cartEl).filter((x) => !x.hidden && x.offsetParent !== null && x.getAttribute("aria-disabled") !== "true");
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    const a = document.activeElement;
    if (e.shiftKey && (a === first || !cartEl.contains(a))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (a === last || !cartEl.contains(a))) { e.preventDefault(); first.focus(); }
  }
});

renderCart();

/* ============ Catálogo ============ */
const cards = $$(".card");
const countEl = $("[data-count]");
const emptyEl = $("[data-empty]");
let filtro = "todo";

function stagger(list: HTMLElement[]) {
  list.forEach((c) => c.classList.remove("in"));
  void document.body.offsetWidth;
  requestAnimationFrame(() =>
    list.forEach((c, i) => {
      c.style.setProperty("--dl", `${Math.min(i, 8) * 0.07}s`);
      c.classList.add("in");
    }),
  );
}

function setFilter(f: string, animate = true) {
  filtro = f;
  $$(".pill").forEach((p) => {
    const on = p.dataset.f === f;
    p.classList.toggle("is-on", on);
    p.setAttribute("aria-pressed", String(on));
  });
  const visibles: HTMLElement[] = [];
  cards.forEach((c) => {
    const ok = f === "todo" || (f === "oferta" ? c.dataset.oferta === "1" : c.dataset.tipo === f);
    c.hidden = !ok;
    if (ok) visibles.push(c);
  });
  countEl.textContent = `${visibles.length} ${visibles.length === 1 ? "prenda" : "prendas"}`;
  emptyEl.hidden = visibles.length > 0;
  if (animate) stagger(visibles);
}
$$(".pill").forEach((p) => p.addEventListener("click", () => setFilter(p.dataset.f!)));
$$("[data-filtro]").forEach((a) => a.addEventListener("click", () => setFilter(a.dataset.filtro!)));

const io = new IntersectionObserver(
  (entries) => {
    let i = 0;
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const c = en.target as HTMLElement;
      c.style.setProperty("--dl", `${i++ * 0.09}s`);
      c.classList.add("in");
      io.unobserve(c);
    });
  },
  { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
);
cards.forEach((c) => io.observe(c));

function subirYElegir(id: string) {
  const go = () => setColor(id);
  if (scrollY < 4) return go();
  scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" });
  let t = 0;
  const check = () => {
    if (scrollY < 4 || ++t > 40) go();
    else setTimeout(check, 50);
  };
  check();
}

$$("[data-card]").forEach((b) =>
  b.addEventListener("click", () => {
    const p = porId(b.dataset.card!)!;
    if (p.tipo === "sudadera") subirYElegir(p.id);
    else {
      add(p.id);
      openCart();
    }
  }),
);

/* ============ Barra y botón fijo según el scroll ============ */
const card = $(".hero-card");
new IntersectionObserver(
  ([e]) => nav.toggleAttribute("data-solid", !e.isIntersecting),
  { rootMargin: "-70px 0px 0px 0px" },
).observe(card);
new IntersectionObserver(
  ([e]) => { document.body.dataset.hero = e.isIntersecting ? "on" : "off"; },
  { threshold: 0.35 },
).observe(card);

/* ============ Arranque ============ */
runIntro();
