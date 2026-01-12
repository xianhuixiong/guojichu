import { store } from "../store.js";
import { escapeHtml, formatDate, debounce } from "../utils.js";
import { buildSelectOptions, extractUnique, renderBadges, renderTable, renderPager, attachPagerHandlers, exportCsv, smartIncludes } from "./_shared.js";

export async function render({ query }){
  const items = await store.get("cases");
  const jurisdictions = extractUnique(items, r => r.jurisdiction);
  const pageSize = Number(query.ps || 10) || 10;

  const html = `
    <div class="page-header">
      <div>
        <h1 class="page-title">国际重大案例 Major Cases</h1>
        <p class="page-subtitle">国际重大反垄断案例及相关分析要点（演示数据）。</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn" id="exportCsvBtn" type="button">导出CSV</button>
      </div>
    </div>

    <div class="table-wrap">
      <div class="table-tools">
        <div class="left">
          <input id="q" class="input" placeholder="关键词（标题/要点/行业/标签）" value="${escapeHtml(query.q || "")}" />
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

  return { title: "Major Cases", html, afterRender: () => mount(items) };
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
    { header: "日期", key: "decisionDate", render: (r) => formatDate(r.decisionDate) },
    {
      header: "案例",
      key: "title",
      render: (r) => `
        <div><strong>${escapeHtml(r.titleZh || r.title)}</strong></div>
        <div class="small">${escapeHtml(r.jurisdiction || "")} · ${escapeHtml(r.authority || "")}</div>
      `,
      csvMap: (r) => `${r.titleZh || ""} / ${r.title || ""}`
    },
    { header: "类型", key: "conductType", render: (r) => escapeHtml(r.conductType || "—") },
    { header: "行业", key: "industry", render: (r) => escapeHtml(r.industry || "—") },
    { header: "标签", key: "tags", render: (r) => `<div class="tags">${renderBadges(r.tags)}</div>`, csvMap: (r) => (r.tags||[]).join("; ") },
  ];

  function compute(){
    let rows = items;

    if (state.jur){
      rows = rows.filter(r => (r.jurisdiction || "") === state.jur);
    }

    if (state.q){
      rows = rows.filter(r => smartIncludes(r, state.q, [
        x => x.title, x => x.titleZh, x => x.caseNumber, x => x.industry, x => x.outcomeZh, x => x.significanceZh, x => (x.tags||[]).join(" ")
      ]));
    }

    rows = [...rows].sort((a,b) => String(b.decisionDate||"").localeCompare(String(a.decisionDate||"")));

    state.total = rows.length;
    const totalPages = Math.max(1, Math.ceil(rows.length / state.pageSize));
    state.page = Math.min(Math.max(1, state.page), totalPages);

    const from = (state.page - 1) * state.pageSize;
    const pageRows = rows.slice(from, from + state.pageSize);

    const host = document.getElementById("tableHost");
    host.innerHTML = renderTable({
      columns,
      rows: pageRows,
      rowLink: (r) => `/cases/${encodeURIComponent(r.id)}`
    });

    const pager = document.getElementById("pagerHost");
    pager.innerHTML = renderPager({ page: state.page, pageSize: state.pageSize, total: state.total });
    attachPagerHandlers(pager, state, () => {
      updateUrl();
      compute();
    });

    btnExport.onclick = () => exportCsv({
      filename: `major_cases_${new Date().toISOString().slice(0,10)}.csv`,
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
    history.replaceState({}, "", `/cases?${params.toString()}`);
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
