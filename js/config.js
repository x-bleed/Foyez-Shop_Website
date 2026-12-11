// Shop configuration — items marked "owner confirms" must be verified by the shop owner before launch.
export const SHOP_CONFIG = {
  shopName: "Shop Name", // Owner confirms
  address: "Dhaka Regency, Khilkhet, Dhaka",
  openingHours: "Sat to Thu, times from owner", // Owner confirms
  whatsappNumber: "8801XXXXXXXXX", // Owner confirms (country code + number, no + or spaces)
  whatsappDisplay: "+880 1XXX XXXXXX", // Owner confirms
  facebookUrl: "https://facebook.com", // Owner confirms
  googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Dhaka+Regency+Khilkhet+Dhaka",
  googleMapsEmbedUrl: "https://www.google.com/maps?q=Dhaka+Regency+Khilkhet+Dhaka&output=embed",
  trustClaims: [
    "100% original products", // Owner confirms
    "Dhaka Regency, Khilkhet",
    "Order fast on WhatsApp"
  ],
  year: new Date().getFullYear()
};

// Supabase configuration — leave empty until you are ready to connect your Supabase project.
// Only use your public Project URL and public anon key here. Never put a private/admin key in frontend code.
export const SUPABASE_URL = "";
export const SUPABASE_ANON_KEY = "";
export const STORAGE_BUCKET = "product-images";
