import { SHOP_CONFIG } from "./config.js";
import { buildWhatsAppLink, buildGeneralWhatsAppLink } from "./whatsapp.js";

export function formatPrice(amount) {
  return `Tk ${Number(amount).toLocaleString("en-US")}`;
}

export function calcDiscountPercent(price, salePrice) {
  if (!salePrice || salePrice >= price || price <= 0) return 0;
  return Math.round(((price - salePrice) / price) * 100);
}

export function getPrimaryImage(product) {
  if (Array.isArray(product.image_urls) && product.image_urls.length > 0) {
    return product.image_urls[0];
  }
  return "";
}

/**
 * Shared filter function used on both Shop page and Admin dashboard.
 */
export function filterProducts(products, { search = "", category = "all", brand = "all", inStockOnly = false, saleOnly = false } = {}) {
  const term = search.trim().toLowerCase();

  return products.filter((p) => {
    const matchesSearch =
      !term ||
      p.name.toLowerCase().includes(term) ||
      (p.brand && p.brand.toLowerCase().includes(term));

    const matchesCategory =
      category === "all" || (p.category && p.category.toLowerCase() === category.toLowerCase());

    const matchesBrand =
      brand === "all" || (p.brand && p.brand.toLowerCase() === brand.toLowerCase());

    const matchesStock = !inStockOnly || Boolean(p.in_stock);

    const hasSale = Boolean(p.sale_price && Number(p.sale_price) < Number(p.price));
    const matchesSale = !saleOnly || hasSale;

    return matchesSearch && matchesCategory && matchesBrand && matchesStock && matchesSale;
  });
}

/**
 * Sort products by newest, price-asc, or price-desc.
 */
export function sortProducts(products, sortBy = "newest") {
  const copy = [...products];
  const effectivePrice = (p) =>
    p.sale_price && Number(p.sale_price) < Number(p.price) ? Number(p.sale_price) : Number(p.price);

  if (sortBy === "price-asc") {
    return copy.sort((a, b) => effectivePrice(a) - effectivePrice(b));
  }
  if (sortBy === "price-desc") {
    return copy.sort((a, b) => effectivePrice(b) - effectivePrice(a));
  }
  return copy.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

/**
 * Render a single product card element.
 */
export function createProductCard(product) {
  const card = document.createElement("article");
  card.className = "product-card";
  card.dataset.id = product.id;

  const hasSale = Boolean(product.sale_price && Number(product.sale_price) < Number(product.price));
  const discount = hasSale ? calcDiscountPercent(product.price, product.sale_price) : 0;
  const displayPrice = hasSale ? product.sale_price : product.price;
  const imgSrc = getPrimaryImage(product);
  const productUrl = new URL(`product.html?id=${encodeURIComponent(product.id)}`, window.location.href).href;
  const waHref = buildWhatsAppLink(product, productUrl);
  const btnText = product.in_stock ? "Order on WhatsApp" : "Ask on WhatsApp";

  card.innerHTML = `
    <div class="product-card-img-wrap">
      <img src="${imgSrc}" alt="${escapeHtml(product.name)}" loading="lazy" />
      ${hasSale ? `<span class="badge badge-sale product-card-badge">-${discount}%</span>` : ""}
    </div>
    <div class="product-card-body">
      <h3 class="product-card-name">${escapeHtml(product.name)}</h3>
      <div class="product-prices">
        <span class="price-current">${formatPrice(displayPrice)}</span>
        ${hasSale ? `<span class="price-original">${formatPrice(product.price)}</span>` : ""}
      </div>
      <div class="product-card-action">
        <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp">${btnText}</a>
      </div>
    </div>
  `;

  // Clicking the card opens product.html?id=...; clicking the WhatsApp button opens WhatsApp only.
  card.addEventListener("click", (e) => {
    if (e.target.closest(".btn-whatsapp")) return;
    window.location.href = `product.html?id=${encodeURIComponent(product.id)}`;
  });

  return card;
}

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Initialize shared navbar (hamburger toggle, shop name, WhatsApp links) and footer.
 */
export function initSharedChrome() {
  document.querySelectorAll("[data-shop-name]").forEach((el) => {
    el.textContent = SHOP_CONFIG.shopName;
  });

  document.querySelectorAll("[data-whatsapp-general]").forEach((el) => {
    el.setAttribute("href", buildGeneralWhatsAppLink());
    el.setAttribute("target", "_blank");
    el.setAttribute("rel", "noopener noreferrer");
  });

  document.querySelectorAll("[data-facebook-link]").forEach((el) => {
    el.setAttribute("href", SHOP_CONFIG.facebookUrl);
    el.setAttribute("target", "_blank");
    el.setAttribute("rel", "noopener noreferrer");
  });

  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = SHOP_CONFIG.year;
  });

  const hamburger = document.getElementById("hamburger-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  if (hamburger && mobileMenu) {
    hamburger.addEventListener("click", () => {
      const isOpen = mobileMenu.classList.toggle("open");
      hamburger.setAttribute("aria-expanded", String(isOpen));
    });
  }
}
