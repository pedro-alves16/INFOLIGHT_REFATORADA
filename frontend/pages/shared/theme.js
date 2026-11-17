const THEME_KEY = "infolight-theme";

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  document.body.dataset.theme = isDark ? "dark" : "light";

  const toggle = document.querySelector(".theme-toggle");
  if (toggle) {
    toggle.setAttribute("aria-pressed", String(isDark));
    toggle.textContent = isDark ? "☀️ Tema claro" : "🌙 Modo escuro";
  }
}

function initializeTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  const theme = savedTheme === "dark" ? "dark" : "light";
  const toggle = document.createElement("button");
  toggle.className = "theme-toggle";
  toggle.type = "button";
  toggle.addEventListener("click", () => {
    const nextTheme = document.body.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem(THEME_KEY, nextTheme);
    applyTheme(nextTheme);
    document.dispatchEvent(new CustomEvent("infolight:themechange", { detail: { theme: nextTheme } }));
  });
  document.body.append(toggle);
  applyTheme(theme);
  document.dispatchEvent(new CustomEvent("infolight:themechange", { detail: { theme } }));
}

const savedTheme = localStorage.getItem(THEME_KEY);
document.documentElement.dataset.theme = savedTheme === "dark" ? "dark" : "light";

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeTheme, { once: true });
} else {
  initializeTheme();
}
