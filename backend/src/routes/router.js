import express from "express";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
const _filename = fileURLToPath(import.meta.url);
const _dirname = path.dirname(_filename);

const viewRouter = express.Router();

const pagesPath = path.resolve(_dirname, "../../../frontend/pages");

const legacyPaths = {
  "/html/index.html": "/pages/home/index.html",
  "/html/dicas.html": "/pages/tips/index.html",
  "/html/login.html": "/pages/auth/login.html",
  "/html/cadastro.html": "/pages/auth/register.html",
  "/html/calculadora.html": "/pages/calculator/index.html",
  "/html/dashboard.html": "/pages/dashboard/index.html",
  "/html/unidades de consumo.html": "/pages/dashboard/units.html",
  "/html/update_profile.html": "/pages/dashboard/profile.html",
  "/html/components/header.html": "/pages/shared/components/header.html",
  "/html/components/sidebar.html": "/pages/shared/components/sidebar.html",
  "/css/cadastro.css": "/pages/auth/register.css",
  "/css/calculadora.css": "/pages/calculator/calculator.css",
  "/css/dashboard.css": "/pages/dashboard/dashboard.css",
  "/css/login.css": "/pages/auth/login.css",
  "/css/novoCss.css": "/pages/home/home.css",
  "/css/novoCssDicas.css": "/pages/tips/tips.css",
  "/css/style.css": "/pages/home/legacy.css",
  "/css/update_profile.css": "/pages/dashboard/profile.css",
  "/js/calculadoraJS.js": "/pages/calculator/calculator.js",
  "/js/componentRender.js": "/pages/shared/componentRender.js",
  "/js/dashboard.js": "/pages/dashboard/dashboard.js",
  "/js/formActionCadastro.js": "/pages/auth/register.js",
  "/js/formActionLogin.js": "/pages/auth/login.js",
  "/js/update_profile.js": "/pages/dashboard/profile.js",
};

for (const [legacyPath, currentPath] of Object.entries(legacyPaths)) {
  viewRouter.get(legacyPath, (_req, res) => res.redirect(currentPath));
}

//renderizando index (homepage)
viewRouter.get("/", (req, res) => {
  res.sendFile(path.join(pagesPath, "home", "index.html"));
});

//render login
viewRouter.get("/users/login", (req, res) => {
  res.sendFile(path.join(pagesPath, "auth", "login.html"));
});

//render cadastro
viewRouter.get("/users/cadastro", (req, res) => {
  res.sendFile(path.join(pagesPath, "auth", "register.html"));
});

viewRouter.get("/users/dashboard", (req, res) => {
  res.sendFile(path.join(pagesPath, "dashboard", "index.html"));
});

viewRouter.get("/unidadesConsumo", (req, res) => {
  res.sendFile(path.join(pagesPath, "dashboard", "units.html"));
});

viewRouter.get("/users/perfil", (req, res) => {
  res.sendFile(path.join(pagesPath, "dashboard", "profile.html"));
});

export default viewRouter;
