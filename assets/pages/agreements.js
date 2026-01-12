import { store } from "../store.js";
import { escapeHtml, formatDate, debounce } from "../utils.js";
import { buildSelectOptions, extractUnique, renderBadges, renderTable, renderPager, attachPagerHandlers, exportCsv, smartIncludes } from "./_shared.js";

export async function render({ query }){
  const items = await store.get("agreements");

  const types = extractUnique(items, r => r.type);
  const pageSize = Number(query.ps || 10) || 10;

  const html = `
    <div class="page-header">
      <div>
        <h1 class="page-title">国际合作文件 Cooperation Instruments</h1>
        <p class="page-subtitle">双边备忘录、合作协定、自贸协定竞争政策章节及工作指南等（演示数据）。</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn" id="exportCsvBtn" type="button">导出CSV</button>
        <a class="btn primary" data-link="1" href="/search?q=cooperation">全库检索</a>
      </div>
    </div>

    <div class="table-wrap">
      <div class="table-tools">
        <div class="left">
          <input id="q" class="input" placeholder="关键词（标题/摘要/标签）" value="${escapeHtml(query.q || "")}" />
          <select id="type" class="select">${buildSelectOptions(types, "全部类型 / All types")}</select>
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

  return {
    title: "Cooperation Instruments",
    html,
    afterRender: () => mount(items)
  };
}

function mount(items){
  const elQ = document.getElementById("q");
  const elType = document.getElementById("type");
  const elPs = document.getElementById("ps");
  const btnExport = document.getElementById("exportCsvBtn");

  // Apply initial select value
  const initType = new URLSearchParams(location.search).get("type") || "";
  elType.value = initType;

  const state = {
    q: elQ.value.trim(),
    type: elType.value,
    page: Number(new URLSearchParams(location.search).get("p") || 1) || 1,
    pageSize: Number(elPs.value || 10) || 10,
    total: items.length
  };

  const columns = [
    {
      header: "标题 Title",
      key: "title",
      render: (r) => `
        <div><strong>${escapeHtml(r.titleZh || r.title)}</strong></div>
        <div class="small">${escapeHtml(r.title)}</div>
      `,
      csvMap: (r) => `${r.titleZh || ""} / ${r.title || ""}`
    },
    { header: "类型 Type", key: "type", render: (r) => escapeHtml(r.type || "—") },
    {
      header: "签署方 Parties",
      key: "parties",
      render: (r) => escapeHtml((r.parties || []).join("; ")),
      csvMap: (r) => (r.parties || []).join("; ")
    },
    { header: "签署日期", key: "signedDate", render: (r) => formatDate(r.signedDate) },
    { header: "生效日期", key: "effectiveDate", render: (r) => formatDate(r.effectiveDate) },
    { header: "标签", key: "tags", render: (r) => `<div class="tags">${renderBadges(r.tags)}</div>`, csvMap: (r) => (r.tags||[]).join("; ") },
  ];

  function compute(){
    let rows = items;

    if (state.type){
      rows = rows.filter(r => (r.type || "") === state.type);
    }
    if (state.q){
      rows = rows.filter(r => smartIncludes(r, state.q, [
        x => x.title, x => x.titleZh, x => x.summaryZh, x => (x.tags||[]).join(" ")
      ]));
    }

    // Default: sort by signedDate desc (empty dates last)
    rows = [...rows].sort((a,b) => String(b.signedDate||"").localeCompare(String(a.signedDate||"")));

    state.total = rows.length;
    const totalPages = Math.max(1, Math.ceil(rows.length / state.pageSize));
    state.page = Math.min(Math.max(1, state.page), totalPages);

    const from = (state.page - 1) * state.pageSize;
    const pageRows = rows.slice(from, from + state.pageSize);

    const host = document.getElementById("tableHost");
    host.innerHTML = renderTable({
      columns,
      rows: pageRows,
      rowLink: (r) => `/agreements/${encodeURIComponent(r.id)}`
    });

    const pager = document.getElementById("pagerHost");
    pager.innerHTML = renderPager({ page: state.page, pageSize: state.pageSize, total: state.total });
    attachPagerHandlers(pager, state, () => {
      updateUrl();
      compute();
    });

    btnExport.onclick = () => exportCsv({
      filename: `cooperation_instruments_${new Date().toISOString().slice(0,10)}.csv`,
      rows,
      columns
    });
  }

  function updateUrl(){
    const params = new URLSearchParams();
    if (state.q) params.set("q", state.q);
    if (state.type) params.set("type", state.type);
    if (state.page !== 1) params.set("p", String(state.page));
    if (state.pageSize !== 10) params.set("ps", String(state.pageSize));
    history.replaceState({}, "", `/agreements?${params.toString()}`);
  }

  const onInput = debounce(() => {
    state.q = elQ.value.trim();
    state.page = 1;
    updateUrl();
    compute();
  }, 200);

  elQ.addEventListener("input", onInput);
  elType.addEventListener("change", () => {
    state.type = elType.value;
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
