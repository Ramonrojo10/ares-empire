// Fuente única de la tienda de ropa. Para sumar una prenda: agrega una línea a PRENDAS
// y corre `node scripts/ropa-img.mjs` con su PNG en higgsfield/ropa/<id>.png.

export const MARCA = "ARES EMPIRE";
export const MONEDA = { locale: "es-MX", simbolo: "$", codigo: "MXN" };
export const PRECIO_PROVISIONAL = true;

export const TALLAS = ["S", "M", "L", "XL"] as const;
export const TALLA_INICIAL = "L";

export type Tipo = "sudadera" | "chamarra";
export type Etiqueta = "NUEVO" | "MÁS VENDIDO" | "ÚLTIMOS";

export const FAMILIAS: Record<Tipo, { nombre: string; plural: string; precio: number }> = {
  sudadera: { nombre: "Sudadera Pesada", plural: "Sudaderas", precio: 899 },
  chamarra: { nombre: "Chamarra Titán", plural: "Chamarras", precio: 1499 },
};

export interface Prenda {
  id: string; // también es el nombre del archivo: /ropa/<id>-800.webp y -1600.webp
  tipo: Tipo;
  color: string; // nombre del color
  fondo: string; // fondo del hero (sudaderas) y de la tarjeta
  tinta: "oscura" | "clara"; // color del texto sobre ese fondo
  etiqueta: Etiqueta;
  palabra?: string; // palabra gigante del hero (solo sudaderas)
  muestra?: string; // círculo de color del selector (solo sudaderas)
  sugerida?: boolean; // aparece en "Combínalo con"
  oferta?: boolean;
}

export const PRENDAS: Prenda[] = [
  { id: "sudadera-negra", tipo: "sudadera", color: "Negro carbón", fondo: "#EE6A2C", tinta: "oscura", etiqueta: "NUEVO", palabra: "NEGRO", muestra: "#1B1B1B" },
  { id: "sudadera-arena", tipo: "sudadera", color: "Arena tostada", fondo: "#2F4A3A", tinta: "clara", etiqueta: "NUEVO", palabra: "ARENA", muestra: "#D3BC96" },
  { id: "chamarra-blanca", tipo: "chamarra", color: "Hielo", fondo: "#2F55E8", tinta: "clara", etiqueta: "NUEVO" },
  { id: "chamarra-naranja", tipo: "chamarra", color: "Naranja señal", fondo: "#F3EDE2", tinta: "oscura", etiqueta: "ÚLTIMOS", sugerida: true },
  // Mañana:
  // { id: "sudadera-azul", tipo: "sudadera", color: "Azul cobalto", fondo: "#D7E86A", tinta: "oscura", etiqueta: "MÁS VENDIDO", palabra: "COBALTO", muestra: "#2F55E8" },
  // { id: "chamarra-negra", tipo: "chamarra", color: "Negro", fondo: "#B9B4F5", tinta: "oscura", etiqueta: "NUEVO" },
];

export const DETALLES = ["Capucha doble", "Cordón plano", "Felpa 450 g", "Puños de rib"];

export const ENVIO_ZONAS = "Tijuana y Tecate";

// ---- helpers ----
export const precioDe = (p: Prenda) => FAMILIAS[p.tipo].precio;
export const nombreDe = (p: Prenda) => FAMILIAS[p.tipo].nombre;
export const img = (p: Prenda, w: 800 | 1600) => `/ropa/${p.id}-${w}.webp`;
export const formatoPrecio = (n: number) => `${MONEDA.simbolo} ${n.toLocaleString(MONEDA.locale)}`;
export const porId = (id: string) => PRENDAS.find((p) => p.id === id);

export const sudaderas = () => PRENDAS.filter((p) => p.tipo === "sudadera");
export const catalogo = () => [...sudaderas(), ...PRENDAS.filter((p) => p.tipo === "chamarra")];

const mezcla = (hex: string, con: [number, number, number], t: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v + (con[i] - v) * t));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
};

export const CREMA = "#F3EDE2";
export const NEGRO = "#0F0F0F";

// variables CSS de un color del hero (fondo, tonos y tintas que contrastan)
export function tema(p: Prenda) {
  const oscura = p.tinta === "oscura";
  return {
    bg: p.fondo,
    bgd: mezcla(p.fondo, [0, 0, 0], oscura ? 0.2 : 0.35),
    word: oscura ? mezcla(p.fondo, [0, 0, 0], 0.09) : mezcla(p.fondo, [255, 255, 255], 0.1),
    ink: oscura ? NEGRO : CREMA,
    onink: oscura ? CREMA : NEGRO,
  };
}
export const temaCss = (p: Prenda) => {
  const t = tema(p);
  return `--bg:${t.bg};--bgd:${t.bgd};--word:${t.word};--ink:${t.ink};--onink:${t.onink}`;
};
