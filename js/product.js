import { SHOP_CONFIG } from "./config.js";
import { fetchProductById, fetchProducts } from "./supabase.js";
import { buildWhatsAppLink } from "./whatsapp.js";
import {
  initSharedChrome,
  formatPrice,
  calcDiscountPercent,
  createProductCard
} from "./render.js";

initSharedChrome();

const params = new URLSearchParams(window.location.search);
const productId = params.get("id");

const notFoundEl = document.getElementById("product-not-found");
const detailEl = document.getElementById("product-detail");
const relatedSectionEl = document.getElementById("related-section");
const relatedGridEl = document.getElementById("related-grid");
const stickyBarEl = document.getElementById("sticky-mobile-order");

async function initProductPage() {
  if (!productId) {
    notFoundEl.hidden = false;
    return;
  }

  try {
    const product = await fetchProductById(productId);
    if (!product) {
      notFoundEl.hidden = false;
      return;
    }

    document.title = `${product.name} — ${SHOP_CONFIG.shopName}`;

    // Breadcrumb
    const bcCategory = document.getElementById("breadcrumb-category");
    const bcName = document.getElementById("breadcrumb-name");
    bcCategory.textContent = product.category || "Category";
    bcCategory.href = `shop.html?category=${encodeURIComponent(product.category || "")}`;
    bcName.textContent = product.name;

    // Gallery
    const images = Array.isArray(product.image_urls) ? product.image_urls : [];
    const mainPhoto = document.getElementById("main-photo");
    const thumbsContainer = document.getElementById("gallery-thumbs");

    if (images.length > 0) {
      mainPhoto.src = images[0];
      mainPhoto.alt = product.name;
    }

    thumbsContainer.innerHTML = "";
    images.forEach((url, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `gallery-thumb${index === 0 ? " active" : ""}`;
      btn.setAttribute("aria-label", `View photo ${index + 1}`);
      btn.innerHTML = `<img src="${url}" alt="${product.name} thumbnail ${index + 1}" />`;
      btn.addEventListener("click", () => {
        mainPhoto.src = url;
        thumbsContainer.querySelectorAll(".gallery-thumb").forEach((el) => el.classList.remove("active"));
        btn.classList.add("active");
      });
      thumbsContainer.appendChild(btn);
    });

    // Info
    const brandEl = document.getElementById("product-brand");
    brandEl.textContent = product.brand || "";
    brandEl.hidden = !product.brand;

    document.getElementById("product-title").textContent = product.name;

    const hasSale = Boolean(product.sale_price && Number(product.sale_price) < Number(product.price));
    const displayPrice = hasSale ? product.sale_price : product.price;
    document.getElementById("product-price").textContent = formatPrice(displayPrice);

    const originalPriceEl = document.getElementById("product-original-price");
    const discountBadgeEl = document.getElementById("product-discount-badge");
    if (hasSale) {
      originalPriceEl.textContent = formatPrice(product.price);
      originalPriceEl.hidden = false;
      const pct = calcDiscountPercent(product.price, product.sale_price);
      discountBadgeEl.textContent = `-${pct}%`;
      discountBadgeEl.hidden = false;
    }

    const stockBadge = document.getElementById("product-stock-badge");
    if (product.in_stock) {
      stockBadge.textContent = "In stock";
      stockBadge.className = "badge badge-stock";
    } else {
      stockBadge.textContent = "Out of stock";
      stockBadge.className = "badge badge-out";
    }

    const descEl = document.getElementById("product-description");
    descEl.textContent = product.description || "";
    descEl.hidden = !product.description;

    const categoryChip = document.getElementById("product-category-chip");
    categoryChip.textContent = product.category || "";
    categoryChip.href = `shop.html?category=${encodeURIComponent(product.category || "")}`;

    // WhatsApp Order buttons
    const waUrl = buildWhatsAppLink(product, window.location.href);
    const ctaText = product.in_stock ? "Order on WhatsApp" : "Ask on WhatsApp";
    const orderBtn = document.getElementById("order-whatsapp-btn");
    const stickyBtn = document.getElementById("sticky-whatsapp-btn");

    orderBtn.href = waUrl;
    orderBtn.textContent = ctaText;
    stickyBtn.href = waUrl;
    stickyBtn.textContent = ctaText;

    detailEl.hidden = false;
    stickyBarEl.hidden = false;

    // Related products (same category, current product excluded, max 4)
    const allProducts = await fetchProducts();
    const related = allProducts
      .filter((p) => p.category === product.category && String(p.id) !== String(product.id))
      .slice(0, 4);

    if (related.length > 0) {
      relatedGridEl.innerHTML = "";
      related.forEach((p) => relatedGridEl.appendChild(createProductCard(p)));
      relatedSectionEl.hidden = false;
    }
  } catch (err) {
    console.error("Error loading product:", err);
    notFoundEl.hidden = false;
  }
}

initProductPage();
