import { store } from "../store.js";
import { escapeHtml, debounce } from "../utils.js";
import { renderTable, renderPager, attachPagerHandlers, exportCsv, smartIncludes } from "./_shared.js";

export async function render({ query }){
  const items = await store.get("organizations");
  const pageSize = Number(query.ps || 10) || 10;

  const html = `
    <div class="page-header">
      <div>
        <h1 class="page-title">国际组织 International Organizations</h1>
        <p class="page-subtitle">OECD、APEC、UNCTAD、ICN 等在竞争领域合作机制概览（演示数据）。</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn" id="exportCsvBtn" type="button">导出CSV</button>
      </div>
    </div>

    <div class="table-wrap">
      <div class="table-tools">
        <div class="left">
          <input id="q" class="input" placeholder="关键词（名称/职能/合作机制）" value="${escapeHtml(query.q || "")}" />
        </div>
        <div class="right">
          <select id="ps" class="select">
            ${[10,20,50].map(n => `<option value="${n}" ${pageSize===n?"selected":""}>每页 ${n}</option>`).join("")}
          </select>
        </div>
      </div>
      <div id="tableHost" style="max-height: 62vh; overflow:auto;"></div>
      <div id="pagerHost"></div>
    </div>
  `;

  return { title: "International Organizations", html, afterRender: () => mount(items) };
}

function mount(items){
  const elQ = document.getElementById("q");
  const elPs = document.getElementById("ps");
  const btnExport = document.getElementById("exportCsvBtn");

  const params0 = new URLSearchParams(location.search);

  const state = {
    q: elQ.value.trim(),
    page: Number(params0.get("p") || 1) || 1,
    pageSize: Number(elPs.value || 10) || 10,
    total: items.length
  };

  const columns = [
    {
      header: "组织",
      key: "name",
      render: (r) => `
        <div><strong>${escapeHtml(r.nameZh || r.name)}</strong></div>
        <div class="small">${escapeHtml(r.abbreviation || "")}</div>
      `,
      csvMap: (r) => `${r.nameZh || ""} / ${r.name || ""}`
    },
    { header: "类型", key: "type", render: (r) => escapeHtml(r.type || "—") },
    {
      header: "官网",
      key: "website",
      render: (r) => r.website ? `<a href="${escapeHtml(r.website)}" target="_blank" rel="noopener noreferrer">访问</a>` : "—",
      csvMap: (r) => r.website || ""
    },
  ];

  function compute(){
    let rows = items;

    if (state.q){
      rows = rows.filter(r => smartIncludes(r, state.q, [
        x => x.name, x => x.nameZh, x => x.abbreviation, x => x.mandateZh, x => (x.cooperationZh||[]).join(" ")
      ]));
    }

    rows = [...rows].sort((a,b) => String(a.name||"").localeCompare(String(b.name||"")));

    state.total = rows.length;
    const totalPages = Math.max(1, Math.ceil(rows.length / state.pageSize));
    state.page = Math.min(Math.max(1, state.page), totalPages);

    const from = (state.page - 1) * state.pageSize;
    const pageRows = rows.slice(from, from + state.pageSize);

    const host = document.getElementById("tableHost");
    host.innerHTML = renderTable({
      columns,
      rows: pageRows,
      rowLink: (r) => `/organizations/${encodeURIComponent(r.id)}`
    });

    const pager = document.getElementById("pagerHost");
    pager.innerHTML = renderPager({ page: state.page, pageSize: state.pageSize, total: state.total });
    attachPagerHandlers(pager, state, () => {
      updateUrl();
      compute();
    });

    btnExport.onclick = () => exportCsv({
      filename: `international_organizations_${new Date().toISOString().slice(0,10)}.csv`,
      rows,
      columns
    });
  }

  function updateUrl(){
    const params = new URLSearchParams();
    if (state.q) params.set("q", state.q);
    if (state.page !== 1) params.set("p", String(state.page));
    if (state.pageSize !== 10) params.set("ps", String(state.pageSize));
    history.replaceState({}, "", `/organizations?${params.toString()}`);
  }

  const onInput = debounce(() => {
    state.q = elQ.value.trim();
    state.page = 1;
    updateUrl();
    compute();
  }, 200);

  elQ.addEventListener("input", onInput);
  elPs.addEventListener("change", () => {
    state.pageSize = Number(elPs.value || 10) || 10;
    state.page = 1;
    updateUrl();
    compute();
  });

  compute();
}
