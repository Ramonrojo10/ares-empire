export interface Pieza {
  id: string;
  name: string;
  size: string;
  price: number | null;
  alt: string;
  width: number;
  height: number;
}

export const MATERIAL = "Laminado oro 18k";

export const piezas: Pieza[] = [
  {
    id: "torzal-grueso",
    name: "Cadena torzal gruesa",
    size: "60 cm",
    price: null,
    alt: "Cadena torzal gruesa de laminado oro 18k sobre fondo negro",
    width: 426,
    height: 1800,
  },
  {
    id: "torzal-delgado",
    name: "Cadena torzal delgada",
    size: "60 cm",
    price: null,
    alt: "Cadena torzal delgada de laminado oro 18k sobre fondo negro",
    width: 281,
    height: 1800,
  },
  {
    id: "decorada",
    name: "Cadena de eslabón decorado",
    size: "60 cm · 5 mm",
    price: null,
    alt: "Cadena de eslabón decorado de laminado oro 18k sobre fondo negro",
    width: 326,
    height: 1800,
  },
  {
    id: "pulsera-torzal",
    name: "Pulsera torzal",
    size: "19 cm · 5 mm",
    price: null,
    alt: "Pulsera torzal de laminado oro 18k sobre fondo negro",
    width: 167,
    height: 1800,
  },
];

export const pedidoTexto = (p: Pieza) =>
  `Hola, me interesa la ${p.name} (${p.size}) de Ares Empire.`;
