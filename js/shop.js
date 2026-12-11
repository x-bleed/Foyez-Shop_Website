import { fetchCategories, fetchProducts } from "./supabase.js";
import {
  initSharedChrome,
  createProductCard,
  filterProducts,
  sortProducts,
  escapeHtml
} from "./render.js";

initSharedChrome();

const PAGE_SIZE = 12;
let allProducts = [];
let visibleCount = PAGE_SIZE;

const state = {
  search: "",
  category: "all",
  brand: "all",
  inStockOnly: false,
  saleOnly: false,
  sort: "newest"
};

// Read URL query params (e.g. ?category=Skincare, ?brand=..., or ?sale=true)
const params = new URLSearchParams(window.location.search);
if (params.get("category")) {
  state.category = params.get("category");
}
if (params.get("brand")) {
  state.brand = params.get("brand");
}
if (params.get("sale") === "true") {
  state.saleOnly = true;
}

const searchInput = document.getElementById("search-input");
const sortSelect = document.getElementById("sort-select");
const inStockToggle = document.getElementById("in-stock-toggle");
const filtersPanel = document.getElementById("filters-panel");
const mobileFiltersBtn = document.getElementById("mobile-filters-btn");
const clearFiltersBtn = document.getElementById("clear-filters-btn");
const categoryFiltersEl = document.getElementById("category-filters");
const brandFiltersEl = document.getElementById("brand-filters");
const productGridEl = document.getElementById("product-grid");
const productCountEl = document.getElementById("product-count");
const emptyStateEl = document.getElementById("empty-state");
const loadMoreBtn = document.getElementById("load-more-btn");

function renderRadioGroup(container, name, options, selectedValue, onChange) {
  container.innerHTML = "";
  options.forEach((opt) => {
    const label = document.createElement("label");
    label.className = "filter-option";
    const checked = opt.value.toLowerCase() === selectedValue.toLowerCase() ? "checked" : "";
    label.innerHTML = `
      <input type="radio" name="${name}" value="${escapeHtml(opt.value)}" ${checked} />
      <span>${escapeHtml(opt.label)}</span>
    `;
    label.querySelector("input").addEventListener("change", (e) => {
      onChange(e.target.value);
    });
    container.appendChild(label);
  });
}

function applyFiltersAndRender(resetVisible = true) {
  if (resetVisible) {
    visibleCount = PAGE_SIZE;
  }

  const filtered = filterProducts(allProducts, {
    search: state.search,
    category: state.category,
    brand: state.brand,
    inStockOnly: state.inStockOnly,
    saleOnly: state.saleOnly
  });

  const sorted = sortProducts(filtered, state.sort);
  const toShow = sorted.slice(0, visibleCount);

  productCountEl.textContent = `${sorted.length} product${sorted.length === 1 ? "" : "s"}`;
  productGridEl.innerHTML = "";

  if (sorted.length === 0) {
    emptyStateEl.hidden = false;
    loadMoreBtn.hidden = true;
    return;
  }

  emptyStateEl.hidden = true;
  toShow.forEach((p) => productGridEl.appendChild(createProductCard(p)));
  loadMoreBtn.hidden = visibleCount >= sorted.length;
}

if (mobileFiltersBtn && filtersPanel) {
  mobileFiltersBtn.addEventListener("click", () => {
    const isOpen = filtersPanel.classList.toggle("open");
    mobileFiltersBtn.setAttribute("aria-expanded", String(isOpen));
  });
}

searchInput.addEventListener("input", (e) => {
  state.search = e.target.value;
  applyFiltersAndRender(true);
});

sortSelect.addEventListener("change", (e) => {
  state.sort = e.target.value;
  applyFiltersAndRender(true);
});

inStockToggle.addEventListener("change", (e) => {
  state.inStockOnly = e.target.checked;
  applyFiltersAndRender(true);
});

loadMoreBtn.addEventListener("click", () => {
  visibleCount += PAGE_SIZE;
  applyFiltersAndRender(false);
});

clearFiltersBtn.addEventListener("click", () => {
  state.search = "";
  state.category = "all";
  state.brand = "all";
  state.inStockOnly = false;
  state.saleOnly = false;
  state.sort = "newest";

  searchInput.value = "";
  sortSelect.value = "newest";
  inStockToggle.checked = false;

  const catAll = categoryFiltersEl.querySelector('input[value="all"]');
  if (catAll) catAll.checked = true;
  const brandAll = brandFiltersEl.querySelector('input[value="all"]');
  if (brandAll) brandAll.checked = true;

  applyFiltersAndRender(true);
});

async function initShop() {
  try {
    const [categories, products] = await Promise.all([
      fetchCategories(),
      fetchProducts()
    ]);
    allProducts = products;

    const categoryOptions = [
      { value: "all", label: "All" },
      ...categories.map((c) => ({ value: c.name, label: c.name }))
    ];
    renderRadioGroup(categoryFiltersEl, "category", categoryOptions, state.category, (val) => {
      state.category = val;
      applyFiltersAndRender(true);
    });

    const uniqueBrands = Array.from(
      new Set(products.map((p) => p.brand).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));

    const brandOptions = [
      { value: "all", label: "All brands" },
      ...uniqueBrands.map((b) => ({ value: b, label: b }))
    ];
    renderRadioGroup(brandFiltersEl, "brand", brandOptions, state.brand, (val) => {
      state.brand = val;
      applyFiltersAndRender(true);
    });

    applyFiltersAndRender(true);
  } catch (err) {
    console.error("Error loading shop:", err);
    productCountEl.textContent = "Could not load products.";
  }
}

initShop();
