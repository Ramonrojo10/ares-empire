export const SITE_URL = "https://aresempire.mx";
export const INSTAGRAM_URL = "https://instagram.com/ares.empire.mx";
export const INSTAGRAM_HANDLE = "@ares.empire.mx";

// TODO: número de WhatsApp
export const WHATSAPP_NUMBER = "";

export function whatsappUrl(text = "Hola, me interesa una cadena de Ares Empire."): string {
  if (!WHATSAPP_NUMBER) return INSTAGRAM_URL;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
