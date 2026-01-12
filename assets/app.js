import { renderLayout } from "./components/layout.js";
import { router } from "./router.js";

function init(){
  const root = document.getElementById("app");
  root.innerHTML = renderLayout();

  // Global search
  const form = document.getElementById("globalSearchForm");
  const input = document.getElementById("globalSearchInput");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = (input.value || "").trim();
    router.navigate(`/search?q=${encodeURIComponent(q)}`);
  });

  // Docs quick access
  const docsBtn = document.getElementById("openDocsBtn");
  docsBtn.addEventListener("click", () => {
    router.navigate("/about?tab=docs");
  });

  router.init();
}

document.addEventListener("DOMContentLoaded", init);
