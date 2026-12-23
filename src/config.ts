export const SITE_URL = "https://aresempire.mx";
export const INSTAGRAM_URL = "https://instagram.com/ares.empire.mx";
export const INSTAGRAM_HANDLE = "@ares.empire.mx";

export const WHATSAPP_NUMBER = "526651498133";

export function whatsappUrl(text = "Hola, me interesa una cadena de Ares Empire."): string {
  if (!WHATSAPP_NUMBER) return INSTAGRAM_URL;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
