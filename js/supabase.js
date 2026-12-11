import { SUPABASE_URL, SUPABASE_ANON_KEY, STORAGE_BUCKET } from "./config.js";

let supabaseClientPromise = null;

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

async function getClient() {
  if (!isSupabaseConfigured()) return null;
  if (!supabaseClientPromise) {
    supabaseClientPromise = import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm")
      .then(({ createClient }) => createClient(SUPABASE_URL, SUPABASE_ANON_KEY));
  }
  return supabaseClientPromise;
}

/* -------------------- Categories -------------------- */
export async function fetchCategories() {
  const client = await getClient();
  if (!client) return [];

  const { data, error } = await client
    .from("categories")
    .select("*")
    .order("id", { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function createCategory(payload) {
  const client = await getClient();
  if (!client) {
    throw new Error("Supabase is not configured.");
  }

  const { data, error } = await client
    .from("categories")
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateCategory(id, payload) {
  const client = await getClient();
  if (!client) {
    throw new Error("Supabase is not configured.");
  }

  const { data, error } = await client
    .from("categories")
    .update(payload)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCategory(id) {
  const client = await getClient();
  if (!client) {
    throw new Error("Supabase is not configured.");
  }

  const { error } = await client
    .from("categories")
    .delete()
    .eq("id", id);

  if (error) throw error;
}

/* -------------------- Products (Public Read) -------------------- */
export async function fetchProducts() {
  const client = await getClient();
  if (!client) return [];

  const { data, error } = await client
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function fetchProductById(id) {
  const client = await getClient();
  if (!client) return null;

  const { data, error } = await client
    .from("products")
    .select("*")
    .eq("id", id)
    .single();

  if (error) return null;
  return data;
}

/* -------------------- Auth -------------------- */
const ADMIN_SESSION_KEY = "foyez_admin_username";
const ADMIN_USERNAME = "foyez1234";
const ADMIN_PASSWORD = "!foyez1234";

export async function signInAdmin(username, password) {
  const client = await getClient();
  if (!client) {
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, username);
      return { user: { email: username } };
    }
    throw new Error("Wrong username or password");
  }

  const email = username.includes("@") ? username : `${username}@admin.local`;
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function getAdminSession() {
  const client = await getClient();
  if (!client) {
    const username = sessionStorage.getItem(ADMIN_SESSION_KEY);
    return username ? { user: { email: username } } : null;
  }

  const { data, error } = await client.auth.getSession();
  if (error) return null;
  return data.session;
}

export async function signOutAdmin() {
  const client = await getClient();
  if (!client) {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    return;
  }

  await client.auth.signOut();
}

/* -------------------- Products (Admin Write) -------------------- */
export async function createProduct(payload) {
  const client = await getClient();
  if (!client) {
    throw new Error("Supabase is not configured.");
  }

  const { data, error } = await client
    .from("products")
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateProduct(id, payload) {
  const client = await getClient();
  if (!client) {
    throw new Error("Supabase is not configured.");
  }

  const { data, error } = await client
    .from("products")
    .update(payload)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteProduct(product) {
  const client = await getClient();
  if (!client) {
    throw new Error("Supabase is not configured.");
  }

  const urls = Array.isArray(product.image_urls) ? product.image_urls : [];
  const filePaths = urls
    .map((url) => {
      const marker = `/object/public/${STORAGE_BUCKET}/`;
      const idx = url.indexOf(marker);
      return idx !== -1 ? decodeURIComponent(url.slice(idx + marker.length)) : null;
    })
    .filter(Boolean);

  if (filePaths.length > 0) {
    await client.storage.from(STORAGE_BUCKET).remove(filePaths);
  }

  const { error } = await client
    .from("products")
    .delete()
    .eq("id", product.id);

  if (error) throw error;
}

/* -------------------- Storage Upload -------------------- */
export async function uploadProductImages(files) {
  const client = await getClient();
  if (!client) {
    throw new Error("Supabase is not configured.");
  }

  const uploadedUrls = [];
  for (const file of files) {
    const ext = file.name.split(".").pop().toLowerCase();
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await client.storage
      .from(STORAGE_BUCKET)
      .upload(fileName, file, { contentType: file.type });

    if (error) throw error;

    const { data } = client.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(fileName);

    uploadedUrls.push(data.publicUrl);
  }
  return uploadedUrls;
}
