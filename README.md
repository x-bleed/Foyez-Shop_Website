# Cosmetics Shop Website (Dhaka Regency, Khilkhet)

A mobile-first cosmetics product catalog with WhatsApp ordering and an owner admin panel, built with plain HTML, CSS, and JavaScript (ES modules).

## Pages
- `index.html` — Home page (Hero, Trust strip, Categories, Featured products, On sale banner, Visit the shop, Footer)
- `shop.html` — All products with live search, category/brand/stock filters, sort, and 12-item Load more
- `product.html?id=...` — Product gallery, calculated discount %, WhatsApp order CTA, mobile sticky order bar, and related products
- `contact.html` — Address, opening hours, WhatsApp, Facebook, Google Maps embed, and WhatsApp help band
- `admin/login.html` — Owner sign-in (not linked from the public site)
- `admin/dashboard.html` — Product management (quick stats, search/filters, instant stock/featured toggles, add/edit modal, delete confirmation)

## Configuration (Before Launch)
1. Open `js/config.js` and update the `SHOP_CONFIG` values confirmed by the shop owner (`shopName`, `openingHours`, `whatsappNumber`, `whatsappDisplay`, `facebookUrl`, `trustClaims`).
2. When you are ready to connect Supabase, add your `SUPABASE_URL` and public `SUPABASE_ANON_KEY` in `js/config.js`.
