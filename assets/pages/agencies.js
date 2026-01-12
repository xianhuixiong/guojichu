import { store } from "../store.js";
import { escapeHtml, debounce } from "../utils.js";
import { buildSelectOptions, extractUnique, renderTable, renderPager, attachPagerHandlers, exportCsv, smartIncludes } from "./_shared.js";

export async function render({ query }){
  const items = await store.get("agencies");
  const jurisdictions = extractUnique(items, r => r.jurisdiction);
  const pageSize = Number(query.ps || 10) || 10;

  const html = `
    <div class="page-header">
      <div>
        <h1 class="page-title">域外执法机构 Agencies</h1>
        <p class="page-subtitle">主要反垄断执法机构/竞争主管机关信息（演示数据）。</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn" id="exportCsvBtn" type="button">导出CSV</button>
      </div>
    </div>

    <div class="table-wrap">
      <div class="table-tools">
        <div class="left">
          <input id="q" class="input" placeholder="关键词（机构名/职能/合作）" value="${escapeHtml(query.q || "")}" />
          <select id="jur" class="select">${buildSelectOptions(jurisdictions, "全部辖区 / All jurisdictions")}</select>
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

  return { title: "Agencies", html, afterRender: () => mount(items) };
}

function mount(items){
  const elQ = document.getElementById("q");
  const elJur = document.getElementById("jur");
  const elPs = document.getElementById("ps");
  const btnExport = document.getElementById("exportCsvBtn");

  const params0 = new URLSearchParams(location.search);
  elJur.value = params0.get("jur") || "";

  const state = {
    q: elQ.value.trim(),
    jur: elJur.value,
    page: Number(params0.get("p") || 1) || 1,
    pageSize: Number(elPs.value || 10) || 10,
    total: items.length
  };

  const columns = [
    {
      header: "机构",
      key: "name",
      render: (r) => `
        <div><strong>${escapeHtml(r.nameZh || r.name)}</strong></div>
        <div class="small">${escapeHtml(r.abbreviation || "")}</div>
      `,
      csvMap: (r) => `${r.nameZh || ""} / ${r.name || ""}`
    },
    { header: "辖区", key: "jurisdiction", render: (r) => escapeHtml(r.jurisdiction || "—") },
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

    if (state.jur){
      rows = rows.filter(r => (r.jurisdiction || "") === state.jur);
    }

    if (state.q){
      rows = rows.filter(r => smartIncludes(r, state.q, [
        x => x.name, x => x.nameZh, x => x.abbreviation, x => (x.functionsZh||[]).join(" "), x => (x.cooperationZh||[]).join(" ")
      ]));
    }

    rows = [...rows].sort((a,b) => String(a.jurisdiction||"").localeCompare(String(b.jurisdiction||"")) || String(a.name||"").localeCompare(String(b.name||"")));

    state.total = rows.length;
    const totalPages = Math.max(1, Math.ceil(rows.length / state.pageSize));
    state.page = Math.min(Math.max(1, state.page), totalPages);

    const from = (state.page - 1) * state.pageSize;
    const pageRows = rows.slice(from, from + state.pageSize);

    const host = document.getElementById("tableHost");
    host.innerHTML = renderTable({
      columns,
      rows: pageRows,
      rowLink: (r) => `/agencies/${encodeURIComponent(r.id)}`
    });

    const pager = document.getElementById("pagerHost");
    pager.innerHTML = renderPager({ page: state.page, pageSize: state.pageSize, total: state.total });
    attachPagerHandlers(pager, state, () => {
      updateUrl();
      compute();
    });

    btnExport.onclick = () => exportCsv({
      filename: `agencies_${new Date().toISOString().slice(0,10)}.csv`,
      rows,
      columns
    });
  }

  function updateUrl(){
    const params = new URLSearchParams();
    if (state.q) params.set("q", state.q);
    if (state.jur) params.set("jur", state.jur);
    if (state.page !== 1) params.set("p", String(state.page));
    if (state.pageSize !== 10) params.set("ps", String(state.pageSize));
    history.replaceState({}, "", `/agencies?${params.toString()}`);
  }

  const onInput = debounce(() => {
    state.q = elQ.value.trim();
    state.page = 1;
    updateUrl();
    compute();
  }, 200);

  elQ.addEventListener("input", onInput);
  elJur.addEventListener("change", () => {
    state.jur = elJur.value;
    state.page = 1;
    updateUrl();
    compute();
  });
  elPs.addEventListener("change", () => {
    state.pageSize = Number(elPs.value || 10) || 10;
    state.page = 1;
    updateUrl();
    compute();
  });

  compute();
}
