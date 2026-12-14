import { authState, logout } from "./firebase.js";

// simple toast popup
let toastTimer = null;

export function showToast(text) {
  let toast = document.getElementById("siteToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "siteToast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}

// light & dark mode switch
function drawThemeIcon(btn, dark) {
  btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  btn.innerHTML = dark
    ? '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>'
    : '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
}

function setupTheme() {
  const saved = localStorage.getItem("elyra-theme");
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = saved ? saved === "dark" : systemDark;
  document.documentElement.classList.toggle("dark", dark);

  const btn = document.getElementById("themeToggle");
  if (!btn) return;
  drawThemeIcon(btn, dark);

  btn.addEventListener("click", () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("elyra-theme", next ? "dark" : "light");
    drawThemeIcon(btn, next);
  });
}

// navbar links, dropdown & mobile drawer
function setupNav() {
  const current = (window.location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "");
  document.querySelectorAll(".site-header a[href], .mobile-drawer a[href]").forEach((a) => {
    const href = (a.getAttribute("href") || "").replace(/\.html$/, "");
    if (href === current) {
      a.classList.add("active");
    }
  });

  const dropdowns = document.querySelectorAll(".nav-dropdown");
  dropdowns.forEach((box) => {
    const btn = box.querySelector(".nav-drop-btn");
    if (!btn) return;

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const open = !box.classList.contains("open");
      dropdowns.forEach((x) => x.classList.remove("open"));
      box.classList.toggle("open", open);
    });
  });

  document.addEventListener("click", (e) => {
    dropdowns.forEach((box) => {
      if (!box.contains(e.target)) box.classList.remove("open");
    });
  });

  const menuBtn = document.getElementById("menuBtn");
  const drawer = document.getElementById("mobileMenu");
  if (menuBtn && drawer) {
    menuBtn.addEventListener("click", () => {
      drawer.classList.toggle("open");
    });

    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => drawer.classList.remove("open"));
    });
  }
}

// auth buttons & logout
function setupAuthNav() {
  const guestLinks = document.querySelectorAll(".auth-guest");
  const memberLinks = document.querySelectorAll(".auth-member");

  authState((user) => {
    guestLinks.forEach((el) => el.classList.toggle("hidden", !!user));
    memberLinks.forEach((el) => el.classList.toggle("hidden", !user));
  });

  document.querySelectorAll(".logout-trigger").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      try {
        await logout();
        window.location.href = "index.html";
      } catch (err) {
        showToast("Logout failed. Try again.");
      }
    });
  });
}

setupTheme();
setupNav();
setupAuthNav();
