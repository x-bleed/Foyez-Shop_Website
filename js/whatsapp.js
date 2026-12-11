import { SHOP_CONFIG } from "./config.js";

/**
 * Build a WhatsApp link for ordering or asking about a specific product.
 */
export function buildWhatsAppLink(product, pageUrl = "") {
  const effectivePrice = product.sale_price && product.sale_price < product.price
    ? product.sale_price
    : product.price;

  const formattedPrice = `Tk ${Number(effectivePrice).toLocaleString("en-US")}`;
  const linkPart = pageUrl ? `\nLink: ${pageUrl}` : "";

  const message = product.in_stock
    ? `Hi! I want to order:\n*${product.name}*\nPrice: ${formattedPrice}${linkPart}`
    : `Hi! Is this product back in stock?\n*${product.name}*\nPrice: ${formattedPrice}${linkPart}`;

  return `https://wa.me/${SHOP_CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

/**
 * Build a general WhatsApp chat link.
 */
export function buildGeneralWhatsAppLink(customMessage = "Hi! I would like to ask about your cosmetics products.") {
  return `https://wa.me/${SHOP_CONFIG.whatsappNumber}?text=${encodeURIComponent(customMessage)}`;
}
