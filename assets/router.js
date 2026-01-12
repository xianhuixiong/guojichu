import { parseQuery } from "./utils.js";
import { setActiveNav } from "./components/layout.js";

function pathToRegex(path){
  // Convert "/laws/:id" to regex and capture names.
  const keys = [];
  const pattern = path
    .replace(/\//g, "\\/")
    .replace(/:\w+/g, (m) => {
      keys.push(m.slice(1));
      return "([^\\/]+)";
    });
  const regex = new RegExp("^" + pattern + "$");
  return { regex, keys };
}

function matchRoute(pathname, routes){
  for (const r of routes){
    if (r.redirect && pathname === r.path){
      return { route: r, params: {} };
    }
    const { regex, keys } = r._compiled;
    const m = pathname.match(regex);
    if (!m) continue;
    const params = {};
    keys.forEach((k, i) => params[k] = decodeURIComponent(m[i+1]));
    return { route: r, params };
  }
  return null;
}

export const router = {
  routes: [],

  init(){
    this.routes = [
      { path: "/", redirect: "/dashboard", _compiled: pathToRegex("/") },

      { path: "/dashboard", load: () => import("./pages/dashboard.js"), _compiled: pathToRegex("/dashboard") },

      { path: "/agreements", load: () => import("./pages/agreements.js"), _compiled: pathToRegex("/agreements") },
      { path: "/agreements/:id", load: () => import("./pages/agreements_detail.js"), _compiled: pathToRegex("/agreements/:id") },

      { path: "/laws", load: () => import("./pages/laws.js"), _compiled: pathToRegex("/laws") },
      { path: "/laws/:id", load: () => import("./pages/laws_detail.js"), _compiled: pathToRegex("/laws/:id") },
      { path: "/compare/laws", load: () => import("./pages/compare_laws.js"), _compiled: pathToRegex("/compare/laws") },

      { path: "/agencies", load: () => import("./pages/agencies.js"), _compiled: pathToRegex("/agencies") },
      { path: "/agencies/:id", load: () => import("./pages/agencies_detail.js"), _compiled: pathToRegex("/agencies/:id") },

      { path: "/organizations", load: () => import("./pages/organizations.js"), _compiled: pathToRegex("/organizations") },
      { path: "/organizations/:id", load: () => import("./pages/organizations_detail.js"), _compiled: pathToRegex("/organizations/:id") },

      { path: "/dynamics", load: () => import("./pages/dynamics.js"), _compiled: pathToRegex("/dynamics") },
      { path: "/dynamics/:id", load: () => import("./pages/dynamics_detail.js"), _compiled: pathToRegex("/dynamics/:id") },

      { path: "/cases", load: () => import("./pages/cases.js"), _compiled: pathToRegex("/cases") },
      { path: "/cases/:id", load: () => import("./pages/cases_detail.js"), _compiled: pathToRegex("/cases/:id") },

      { path: "/search", load: () => import("./pages/search.js"), _compiled: pathToRegex("/search") },
      { path: "/about", load: () => import("./pages/about.js"), _compiled: pathToRegex("/about") },
    ];

    // Intercept internal navigation
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a[data-link]");
      if (!a) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("http")) return;
      e.preventDefault();
      this.navigate(href);
    });

    window.addEventListener("popstate", () => this.renderCurrent());

    this.renderCurrent();
  },

  navigate(path, {replace=false} = {}){
    if (replace) history.replaceState({}, "", path);
    else history.pushState({}, "", path);
    this.renderCurrent();
  },

  async renderCurrent(){
    const root = document.getElementById("appMain");
    if (!root) return;

    const url = new URL(window.location.href);
    const pathname = url.pathname.replace(/\/+$/, "") || "/";

    const m = matchRoute(pathname, this.routes);
    if (!m){
      const mod = await import("./pages/notfound.js");
      const page = await mod.render({ pathname, params: {}, query: parseQuery(url.search) });
      root.innerHTML = page.html;
      document.title = page.title || "Not Found";
      setActiveNav("/"); // none
      page.afterRender?.();
      return;
    }

    if (m.route.redirect){
      this.navigate(m.route.redirect, {replace: true});
      return;
    }

    const active = (m.route.path === "/compare/laws") ? "/laws" : (m.route.path === "/dashboard" ? "/dashboard" : m.route.path.replace(/\/:.*$/, ""));
    setActiveNav(active);
    root.innerHTML = `<div class="notice">加载中… Loading…</div>`;

    try{
      const mod = await m.route.load();
      const page = await mod.render({ pathname, params: m.params, query: parseQuery(url.search) });
      root.innerHTML = page.html;
      document.title = page.title || "Antitrust DB Demo";
      page.afterRender?.();
    }catch(err){
      root.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">页面加载失败</h1>
            <p class="page-subtitle">An error occurred while rendering this page.</p>
          </div>
        </div>
        <div class="notice"><strong>Error:</strong> ${String(err?.message || err)}</div>
      `;
      console.error(err);
    }
  }
};
