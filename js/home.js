import { SHOP_CONFIG } from "./config.js";
import { fetchCategories, fetchProducts } from "./supabase.js";
import { initSharedChrome, createProductCard, escapeHtml } from "./render.js";

initSharedChrome();

const TRUST_ICONS = [
  `<svg class="trust-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>`,
  `<svg class="trust-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
  `<svg class="trust-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`
];

const trustGrid = document.getElementById("trust-grid");
if (trustGrid && Array.isArray(SHOP_CONFIG.trustClaims)) {
  trustGrid.innerHTML = SHOP_CONFIG.trustClaims
    .map((claim, i) => `<div class="trust-item">${TRUST_ICONS[i % TRUST_ICONS.length]}<span>${escapeHtml(claim)}</span></div>`)
    .join("");
}

const addressEl = document.getElementById("home-address");
const hoursEl = document.getElementById("home-hours");
const mapFrame = document.getElementById("home-map-embed");
const directionsLink = document.getElementById("home-directions-link");

if (addressEl) addressEl.textContent = SHOP_CONFIG.address;
if (hoursEl) hoursEl.textContent = SHOP_CONFIG.openingHours;
if (mapFrame) mapFrame.src = SHOP_CONFIG.googleMapsEmbedUrl;
if (directionsLink) directionsLink.href = SHOP_CONFIG.googleMapsUrl;

document.querySelectorAll("[data-opening-hours]").forEach((el) => {
  el.textContent = SHOP_CONFIG.openingHours;
});

async function loadHomeData() {
  const categoriesSection = document.getElementById("categories-section");
  const categoryList = document.getElementById("category-list");
  const featuredGrid = document.getElementById("featured-grid");
  const saleSection = document.getElementById("sale-section");
  const saleSubtext = document.getElementById("sale-subtext");
  const brandsSection = document.getElementById("brands-section");
  const brandStrip = document.getElementById("brand-strip");

  try {
    const [categories, products] = await Promise.all([
      fetchCategories(),
      fetchProducts()
    ]);

    // Featured products (featured === true, max 8)
    if (featuredGrid) {
      featuredGrid.innerHTML = "";
      const featured = products.filter((p) => Boolean(p.featured)).slice(0, 8);
      if (featured.length === 0) {
        featuredGrid.innerHTML = `<p class="small-text">No featured products yet.</p>`;
      } else {
        featured.forEach((p) => featuredGrid.appendChild(createProductCard(p)));
      }
    }

    // On sale banner (hide whole section when there are none)
    const onSaleProducts = products.filter(
      (p) => p.sale_price && Number(p.sale_price) < Number(p.price)
    );
    if (saleSection) {
      if (onSaleProducts.length > 0) {
        saleSection.hidden = false;
        if (saleSubtext) {
          saleSubtext.textContent = `${onSaleProducts.length} product${onSaleProducts.length === 1 ? "" : "s"} on sale right now.`;
        }
      } else {
        saleSection.hidden = true;
      }
    }

    // Categories (hide when empty)
    if (categoryList && categoriesSection) {
      if (categories.length > 0) {
        categoriesSection.hidden = false;
        categoryList.innerHTML = "";
        categories.forEach((cat) => {
          const link = document.createElement("a");
          link.className = "category-item";
          link.href = `shop.html?category=${encodeURIComponent(cat.name)}`;
          link.innerHTML = `
            <div class="category-circle" aria-hidden="true">${escapeHtml(cat.icon || "✨")}</div>
            <span class="category-label">${escapeHtml(cat.name)}</span>
          `;
          categoryList.appendChild(link);
        });
      } else {
        categoriesSection.hidden = true;
      }
    }

    // Shop by Brand (derived strictly from loaded products; hidden when empty)
    if (brandsSection && brandStrip) {
      const uniqueBrands = Array.from(new Set(products.map((p) => p.brand).filter(Boolean)));
      if (uniqueBrands.length > 0) {
        brandsSection.hidden = false;
        brandStrip.innerHTML = uniqueBrands
          .slice(0, 6)
          .map(
            (b) =>
              `<a href="shop.html?brand=${encodeURIComponent(b)}" class="brand-pill">${escapeHtml(b)}</a>`
          )
          .join("");
      } else {
        brandsSection.hidden = true;
      }
    }
  } catch (err) {
    console.error("Error loading home data:", err);
  }
}

loadHomeData();
