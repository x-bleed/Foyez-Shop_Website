import { SHOP_CONFIG } from "../js/config.js";
import { getAdminSession, signInAdmin } from "../js/supabase.js";

document.querySelectorAll("[data-shop-name]").forEach((el) => {
  el.textContent = SHOP_CONFIG.shopName;
});

// Redirect to dashboard if already signed in
getAdminSession().then((session) => {
  if (session) {
    window.location.replace("dashboard.html");
  }
});

const form = document.getElementById("login-form");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const toggleBtn = document.getElementById("toggle-password");
const signInBtn = document.getElementById("signin-btn");
const errorBox = document.getElementById("login-error");

toggleBtn.addEventListener("click", () => {
  const isPassword = passwordInput.type === "password";
  passwordInput.type = isPassword ? "text" : "password";
  toggleBtn.textContent = isPassword ? "Hide" : "Show";
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorBox.classList.remove("visible");

  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  if (!username || !password) {
    errorBox.classList.add("visible");
    return;
  }

  signInBtn.disabled = true;
  signInBtn.textContent = "Signing in...";

  try {
    await signInAdmin(username, password);
    window.location.replace("dashboard.html");
  } catch {
    // Always show one generic error; never say which field was wrong
    errorBox.classList.add("visible");
    signInBtn.disabled = false;
    signInBtn.textContent = "Log In \u2192";
  }
});
