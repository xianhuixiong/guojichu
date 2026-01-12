import { escapeHtml } from "../utils.js";

export const NAV = [
  { path: "/dashboard", labelZh: "总览", labelEn: "Dashboard" },
  { path: "/agreements", labelZh: "国际合作文件", labelEn: "Cooperation Instruments" },
  { path: "/laws", labelZh: "域外法律法规", labelEn: "Laws & Regulations" },
  { path: "/agencies", labelZh: "域外执法机构", labelEn: "Agencies" },
  { path: "/organizations", labelZh: "国际组织", labelEn: "International Organizations" },
  { path: "/dynamics", labelZh: "重要动态/报告", labelEn: "Policy Dynamics & Reports" },
  { path: "/cases", labelZh: "国际重大案例", labelEn: "Major Cases" },
  { path: "/search", labelZh: "全库检索", labelEn: "Search" },
  { path: "/about", labelZh: "关于与方法", labelEn: "About" },
];

export function renderLayout(){
  return `
  <div class="app">
    <header class="header" role="banner">
      <div class="brand">
        <div class="brand-badge" aria-hidden="true">DB</div>
        <div class="brand-title">
          <div class="zh">反垄断国际交流合作数据库（演示版）</div>
          <div class="en">Antitrust International Cooperation Database (Demo)</div>
        </div>
      </div>

      <div class="header-actions">
        <form class="search" id="globalSearchForm" role="search" aria-label="Global search">
          <span aria-hidden="true">🔎</span>
          <input id="globalSearchInput" type="search" placeholder="输入关键词检索（标题/摘要/标签）…" autocomplete="off" />
        </form>
        <button class="btn ghost" id="openDocsBtn" type="button" title="Open documentation">Docs</button>
      </div>
    </header>

    <div class="main">
      <aside class="sidebar" role="navigation" aria-label="Main">
        <div class="nav-section">Modules</div>
        <nav class="nav" id="sidebarNav">
          ${NAV.map(n => `
            <a href="${n.path}" data-link="1" data-path="${n.path}">
              <div>
                <div>${escapeHtml(n.labelZh)}</div>
                <div class="sub">${escapeHtml(n.labelEn)}</div>
              </div>
              <span aria-hidden="true">›</span>
            </a>
          `).join("")}
        </nav>

        <div class="nav-section">Demo notes</div>
        <div class="notice">
          本演示系统仅用于汇报展示：数据为公开来源的<strong>元数据</strong>与简要摘要，全文以外链方式引用。
          <div class="footer-note">Deploy-ready for Vercel · Static SPA · No backend required</div>
        </div>
      </aside>

      <section class="content" aria-live="polite">
        <div id="appMain" class="page"></div>
      </section>
    </div>
  </div>
  `;
}

export function setActiveNav(pathname){
  const nav = document.getElementById("sidebarNav");
  if (!nav) return;
  for (const a of nav.querySelectorAll("a[data-path]")){
    const p = a.getAttribute("data-path");
    const isActive = pathname === p || (pathname.startsWith(p + "/") && p !== "/dashboard");
    a.classList.toggle("active", isActive);
  }
}
