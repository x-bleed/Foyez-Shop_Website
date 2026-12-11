import { SHOP_CONFIG } from "../js/config.js";
import {
  getAdminSession,
  signOutAdmin,
  fetchCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  fetchProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImages
} from "../js/supabase.js";
import {
  filterProducts,
  formatPrice,
  getPrimaryImage,
  escapeHtml
} from "../js/render.js";

document.querySelectorAll("[data-shop-name]").forEach((el) => {
  el.textContent = SHOP_CONFIG.shopName;
});

const ROWS_PER_PAGE = 8;
let allProducts = [];
let categories = [];
let currentPage = 1;
let editingProduct = null;
let deletingProduct = null;
let editingCategory = null;
let deletingCategory = null;

// Navigation & Views
const navProductsBtn = document.getElementById("nav-products");
const navCategoriesBtn = document.getElementById("nav-categories");
const productsView = document.getElementById("products-view");
const categoriesView = document.getElementById("categories-view");
const categoriesTbody = document.getElementById("categories-tbody");

const categoryModal = document.getElementById("category-modal");
const categoryModalTitle = document.getElementById("category-modal-title");
const categoryForm = document.getElementById("category-form");
const catNameInput = document.getElementById("cat-name");
const catIconInput = document.getElementById("cat-icon");
const catFormError = document.getElementById("cat-form-error");
const saveCatBtn = document.getElementById("save-cat-btn");

const deleteCategoryModal = document.getElementById("delete-category-modal");
const deleteCategoryName = document.getElementById("delete-category-name");
const confirmDeleteCatBtn = document.getElementById("confirm-delete-cat-btn");

// Track existing URLs and newly selected File objects for the modal
let existingImageUrls = [];
let pendingImageFiles = [];

const adminEmailEl = document.getElementById("admin-email");
const logoutBtn = document.getElementById("logout-btn");
const searchInput = document.getElementById("admin-search");
const categoryFilter = document.getElementById("admin-category-filter");
const stockFilter = document.getElementById("admin-stock-filter");
const tbody = document.getElementById("products-tbody");
const paginationInfo = document.getElementById("pagination-info");
const prevPageBtn = document.getElementById("prev-page-btn");
const nextPageBtn = document.getElementById("next-page-btn");

// Modals & Form
const productModal = document.getElementById("product-modal");
const modalTitle = document.getElementById("modal-title");
const productForm = document.getElementById("product-form");
const prodName = document.getElementById("prod-name");
const prodBrand = document.getElementById("prod-brand");
const prodCategory = document.getElementById("prod-category");
const prodPrice = document.getElementById("prod-price");
const prodSalePrice = document.getElementById("prod-sale-price");
const prodDescription = document.getElementById("prod-description");
const prodPhotos = document.getElementById("prod-photos");
const uploadPreviews = document.getElementById("upload-previews");
const prodInStock = document.getElementById("prod-in-stock");
const prodFeatured = document.getElementById("prod-featured");
const formErrorMsg = document.getElementById("form-error-msg");
const saveProductBtn = document.getElementById("save-product-btn");

const deleteModal = document.getElementById("delete-modal");
const deleteProductName = document.getElementById("delete-product-name");
const confirmDeleteBtn = document.getElementById("confirm-delete-btn");

// 6. Page guard: check session on load
async function initDashboard() {
  const session = await getAdminSession();
  if (!session) {
    window.location.replace("login.html");
    return;
  }

  adminEmailEl.textContent = session.user?.email || "";

  try {
    const [cats, prods] = await Promise.all([fetchCategories(), fetchProducts()]);
    categories = cats;
    allProducts = prods;

    populateCategorySelects();
    updateStats();
    renderTable();
    renderCategoriesTable();
  } catch (err) {
    console.error("Failed to load dashboard data:", err);
  }
}

function populateCategorySelects() {
  categoryFilter.innerHTML = `<option value="all">All categories</option>`;
  prodCategory.innerHTML = `<option value="">Choose category</option>`;

  categories.forEach((cat) => {
    const opt1 = document.createElement("option");
    opt1.value = cat.name;
    opt1.textContent = cat.name;
    categoryFilter.appendChild(opt1);

    const opt2 = document.createElement("option");
    opt2.value = cat.name;
    opt2.textContent = cat.name;
    prodCategory.appendChild(opt2);
  });
}

// 4. Quick stats counted from loaded array (no extra requests)
function updateStats() {
  const total = allProducts.length;
  const inStock = allProducts.filter((p) => Boolean(p.in_stock)).length;
  const outStock = total - inStock;
  const onSale = allProducts.filter((p) => p.sale_price && Number(p.sale_price) < Number(p.price)).length;

  document.getElementById("stat-total").textContent = total;
  document.getElementById("stat-in-stock").textContent = inStock;
  document.getElementById("stat-out-stock").textContent = outStock;
  document.getElementById("stat-on-sale").textContent = onSale;
}

function getFilteredProducts() {
  const baseFiltered = filterProducts(allProducts, {
    search: searchInput.value,
    category: categoryFilter.value
  });

  const stockMode = stockFilter.value;
  if (stockMode === "in") return baseFiltered.filter((p) => Boolean(p.in_stock));
  if (stockMode === "out") return baseFiltered.filter((p) => !p.in_stock);
  return baseFiltered;
}

function renderTable() {
  const filtered = getFilteredProducts();
  const totalPages = Math.max(1, Math.ceil(filtered.length / ROWS_PER_PAGE));
  if (currentPage > totalPages) currentPage = totalPages;

  const start = (currentPage - 1) * ROWS_PER_PAGE;
  const pageItems = filtered.slice(start, start + ROWS_PER_PAGE);

  paginationInfo.textContent = `Page ${currentPage} of ${totalPages}`;
  prevPageBtn.disabled = currentPage <= 1;
  nextPageBtn.disabled = currentPage >= totalPages;

  tbody.innerHTML = "";
  if (pageItems.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="small-text" style="text-align: center;">No products found.</td></tr>`;
    return;
  }

  pageItems.forEach((product) => {
    const tr = document.createElement("tr");
    const thumb = getPrimaryImage(product);
    const hasSale = Boolean(product.sale_price && Number(product.sale_price) < Number(product.price));
    const displayPrice = hasSale ? product.sale_price : product.price;

    tr.innerHTML = `
      <td><img class="table-thumb" src="${thumb}" alt="${escapeHtml(product.name)}" /></td>
      <td style="font-weight: 600;">${escapeHtml(product.name)}</td>
      <td>${escapeHtml(product.category)}</td>
      <td>${formatPrice(displayPrice)}</td>
      <td>
        <label class="toggle-switch" aria-label="Toggle in stock">
          <input type="checkbox" class="stock-toggle" ${product.in_stock ? "checked" : ""} />
          <span class="toggle-slider"></span>
        </label>
      </td>
      <td>
        <label class="toggle-switch" aria-label="Toggle featured">
          <input type="checkbox" class="featured-toggle" ${product.featured ? "checked" : ""} />
          <span class="toggle-slider"></span>
        </label>
      </td>
      <td>
        <div class="table-actions">
          <button type="button" class="action-link action-edit">Edit</button>
          <button type="button" class="action-link action-delete">Delete</button>
        </div>
      </td>
    `;

    // Instant toggle updates with a single update call
    tr.querySelector(".stock-toggle").addEventListener("change", async (e) => {
      const nextVal = e.target.checked;
      try {
        const updated = await updateProduct(product.id, { in_stock: nextVal });
        product.in_stock = updated.in_stock;
        updateStats();
      } catch {
        e.target.checked = !nextVal;
      }
    });

    tr.querySelector(".featured-toggle").addEventListener("change", async (e) => {
      const nextVal = e.target.checked;
      try {
        const updated = await updateProduct(product.id, { featured: nextVal });
        product.featured = updated.featured;
      } catch {
        e.target.checked = !nextVal;
      }
    });

    tr.querySelector(".action-edit").addEventListener("click", () => openProductModal(product));
    tr.querySelector(".action-delete").addEventListener("click", () => openDeleteModal(product));

    tbody.appendChild(tr);
  });
}

/* -------------------- Photo Preview Helpers -------------------- */
function renderPhotoPreviews() {
  uploadPreviews.innerHTML = "";

  existingImageUrls.forEach((url, idx) => {
    const item = document.createElement("div");
    item.className = "upload-preview-item";
    item.innerHTML = `
      <img src="${url}" alt="Product photo ${idx + 1}" />
      <button type="button" class="upload-remove-btn" aria-label="Remove photo">&times;</button>
    `;
    item.querySelector("button").addEventListener("click", () => {
      existingImageUrls.splice(idx, 1);
      renderPhotoPreviews();
    });
    uploadPreviews.appendChild(item);
  });

  pendingImageFiles.forEach((file, idx) => {
    const item = document.createElement("div");
    item.className = "upload-preview-item";
    const objUrl = URL.createObjectURL(file);
    item.innerHTML = `
      <img src="${objUrl}" alt="New photo ${idx + 1}" />
      <button type="button" class="upload-remove-btn" aria-label="Remove photo">&times;</button>
    `;
    item.querySelector("button").addEventListener("click", () => {
      URL.revokeObjectURL(objUrl);
      pendingImageFiles.splice(idx, 1);
      renderPhotoPreviews();
    });
    uploadPreviews.appendChild(item);
  });
}

prodPhotos.addEventListener("change", (e) => {
  formErrorMsg.classList.remove("visible");
  const files = Array.from(e.target.files || []);
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  const maxBytes = 2 * 1024 * 1024;

  for (const file of files) {
    if (existingImageUrls.length + pendingImageFiles.length >= 5) {
      showFormError("Maximum 5 photos allowed.");
      break;
    }
    if (!allowedTypes.includes(file.type)) {
      showFormError("Only jpg, png, or webp photos are allowed.");
      continue;
    }
    if (file.size > maxBytes) {
      showFormError(`"${file.name}" is larger than 2 MB.`);
      continue;
    }
    pendingImageFiles.push(file);
  }

  prodPhotos.value = "";
  renderPhotoPreviews();
});

function showFormError(msg) {
  formErrorMsg.textContent = msg;
  formErrorMsg.classList.add("visible");
}

/* -------------------- Add / Edit Modal -------------------- */
function openProductModal(product = null) {
  editingProduct = product;
  formErrorMsg.classList.remove("visible");
  pendingImageFiles = [];

  if (product) {
    modalTitle.textContent = "Edit product";
    prodName.value = product.name || "";
    prodBrand.value = product.brand || "";
    prodCategory.value = product.category || "";
    prodPrice.value = product.price ?? "";
    prodSalePrice.value = product.sale_price ?? "";
    prodDescription.value = product.description || "";
    prodInStock.checked = Boolean(product.in_stock);
    prodFeatured.checked = Boolean(product.featured);
    existingImageUrls = Array.isArray(product.image_urls) ? [...product.image_urls] : [];
  } else {
    modalTitle.textContent = "Add product";
    productForm.reset();
    prodInStock.checked = true;
    prodFeatured.checked = false;
    existingImageUrls = [];
  }

  renderPhotoPreviews();
  productModal.classList.add("open");
}

function closeProductModal() {
  productModal.classList.remove("open");
  editingProduct = null;
}

productForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  formErrorMsg.classList.remove("visible");

  const name = prodName.value.trim();
  const brand = prodBrand.value.trim();
  const category = prodCategory.value;
  const price = Number(prodPrice.value);
  const saleRaw = prodSalePrice.value.trim();
  const salePrice = saleRaw ? Number(saleRaw) : null;
  const description = prodDescription.value.trim();

  // Validation (Page 9)
  if (!name) return showFormError("Product name is required.");
  if (!category) return showFormError("Category is required.");
  if (!Number.isFinite(price) || price <= 0) return showFormError("Price must be a positive number.");
  if (salePrice !== null && (!Number.isFinite(salePrice) || salePrice <= 0 || salePrice >= price)) {
    return showFormError("Sale price must be a positive number lower than price.");
  }

  saveProductBtn.disabled = true;
  saveProductBtn.textContent = "Saving...";

  try {
    let uploadedUrls = [];
    if (pendingImageFiles.length > 0) {
      uploadedUrls = await uploadProductImages(pendingImageFiles);
    }

    const payload = {
      name,
      brand,
      category,
      price,
      sale_price: salePrice,
      description,
      image_urls: [...existingImageUrls, ...uploadedUrls].slice(0, 5),
      in_stock: prodInStock.checked,
      featured: prodFeatured.checked
    };

    if (editingProduct) {
      const updated = await updateProduct(editingProduct.id, payload);
      const idx = allProducts.findIndex((p) => String(p.id) === String(editingProduct.id));
      if (idx !== -1) allProducts[idx] = updated;
    } else {
      const created = await createProduct(payload);
      allProducts.unshift(created);
    }

    updateStats();
    renderTable();
    renderCategoriesTable();
    closeProductModal();
  } catch (err) {
    showFormError(err.message || "Could not save product.");
  } finally {
    saveProductBtn.disabled = false;
    saveProductBtn.textContent = "Save product";
  }
});

/* -------------------- Delete Confirmation Modal -------------------- */
function openDeleteModal(product) {
  deletingProduct = product;
  deleteProductName.textContent = product.name;
  deleteModal.classList.add("open");
}

function closeDeleteModal() {
  deleteModal.classList.remove("open");
  deletingProduct = null;
}

confirmDeleteBtn.addEventListener("click", async () => {
  if (!deletingProduct) return;
  confirmDeleteBtn.disabled = true;
  confirmDeleteBtn.textContent = "Deleting...";

  try {
    await deleteProduct(deletingProduct);
    allProducts = allProducts.filter((p) => String(p.id) !== String(deletingProduct.id));
    updateStats();
    renderTable();
    renderCategoriesTable();
    closeDeleteModal();
  } catch (err) {
    console.error("Failed to delete product:", err);
  } finally {
    confirmDeleteBtn.disabled = false;
    confirmDeleteBtn.textContent = "Delete";
  }
});

/* -------------------- Event Listeners -------------------- */
document.getElementById("add-product-btn").addEventListener("click", () => openProductModal());
document.getElementById("cancel-modal-btn").addEventListener("click", closeProductModal);
document.getElementById("cancel-delete-btn").addEventListener("click", closeDeleteModal);

logoutBtn.addEventListener("click", async () => {
  await signOutAdmin();
  window.location.replace("login.html");
});

searchInput.addEventListener("input", () => {
  currentPage = 1;
  renderTable();
});

categoryFilter.addEventListener("change", () => {
  currentPage = 1;
  renderTable();
});

stockFilter.addEventListener("change", () => {
  currentPage = 1;
  renderTable();
});

prevPageBtn.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage -= 1;
    renderTable();
  }
});

nextPageBtn.addEventListener("click", () => {
  currentPage += 1;
  renderTable();
});

/* -------------------- Categories Management -------------------- */
function switchTab(tab) {
  const showCategories = tab === "categories";
  productsView.hidden = showCategories;
  categoriesView.hidden = !showCategories;
  navProductsBtn.classList.toggle("active", !showCategories);
  navCategoriesBtn.classList.toggle("active", showCategories);
}

navProductsBtn.addEventListener("click", () => switchTab("products"));
navCategoriesBtn.addEventListener("click", () => switchTab("categories"));

function renderCategoriesTable() {
  categoriesTbody.innerHTML = "";
  if (categories.length === 0) {
    categoriesTbody.innerHTML = `<tr><td colspan="4" class="small-text" style="text-align: center;">No categories yet.</td></tr>`;
    return;
  }

  categories.forEach((cat) => {
    const productCount = allProducts.filter(
      (p) => p.category && p.category.toLowerCase() === cat.name.toLowerCase()
    ).length;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td style="font-size: 20px;">${escapeHtml(cat.icon || "✨")}</td>
      <td style="font-weight: 600;">${escapeHtml(cat.name)}</td>
      <td>${productCount}</td>
      <td>
        <div class="table-actions">
          <button type="button" class="action-link action-edit">Edit</button>
          <button type="button" class="action-link action-delete">Delete</button>
        </div>
      </td>
    `;

    tr.querySelector(".action-edit").addEventListener("click", () => openCategoryModal(cat));
    tr.querySelector(".action-delete").addEventListener("click", () => openDeleteCategoryModal(cat));
    categoriesTbody.appendChild(tr);
  });
}

function openCategoryModal(cat = null) {
  editingCategory = cat;
  catFormError.classList.remove("visible");

  if (cat) {
    categoryModalTitle.textContent = "Edit category";
    catNameInput.value = cat.name || "";
    catIconInput.value = cat.icon || "";
  } else {
    categoryModalTitle.textContent = "Add category";
    categoryForm.reset();
  }

  categoryModal.classList.add("open");
}

function closeCategoryModal() {
  categoryModal.classList.remove("open");
  editingCategory = null;
}

categoryForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  catFormError.classList.remove("visible");

  const name = catNameInput.value.trim();
  const icon = catIconInput.value.trim();

  if (!name) {
    catFormError.textContent = "Category name is required.";
    catFormError.classList.add("visible");
    return;
  }

  saveCatBtn.disabled = true;
  saveCatBtn.textContent = "Saving...";

  try {
    const payload = { name, icon: icon || "✨" };
    if (editingCategory) {
      const updated = await updateCategory(editingCategory.id, payload);
      const idx = categories.findIndex((c) => String(c.id) === String(editingCategory.id));
      if (idx !== -1) categories[idx] = updated;
    } else {
      const created = await createCategory(payload);
      categories.push(created);
    }

    populateCategorySelects();
    renderCategoriesTable();
    closeCategoryModal();
  } catch (err) {
    catFormError.textContent = err.message || "Could not save category.";
    catFormError.classList.add("visible");
  } finally {
    saveCatBtn.disabled = false;
    saveCatBtn.textContent = "Save category";
  }
});

function openDeleteCategoryModal(cat) {
  deletingCategory = cat;
  deleteCategoryName.textContent = cat.name;
  deleteCategoryModal.classList.add("open");
}

function closeDeleteCategoryModal() {
  deleteCategoryModal.classList.remove("open");
  deletingCategory = null;
}

confirmDeleteCatBtn.addEventListener("click", async () => {
  if (!deletingCategory) return;
  confirmDeleteCatBtn.disabled = true;
  confirmDeleteCatBtn.textContent = "Deleting...";

  try {
    await deleteCategory(deletingCategory.id);
    categories = categories.filter((c) => String(c.id) !== String(deletingCategory.id));
    populateCategorySelects();
    renderCategoriesTable();
    closeDeleteCategoryModal();
  } catch (err) {
    console.error("Failed to delete category:", err);
  } finally {
    confirmDeleteCatBtn.disabled = false;
    confirmDeleteCatBtn.textContent = "Delete";
  }
});

document.getElementById("add-category-btn").addEventListener("click", () => openCategoryModal());
document.getElementById("cancel-cat-modal-btn").addEventListener("click", closeCategoryModal);
document.getElementById("cancel-delete-cat-btn").addEventListener("click", closeDeleteCategoryModal);

initDashboard();
