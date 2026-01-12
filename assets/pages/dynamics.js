import { store } from "../store.js";
import { escapeHtml, formatDate, debounce } from "../utils.js";
import { buildSelectOptions, extractUnique, renderBadges, renderTable, renderPager, attachPagerHandlers, exportCsv, smartIncludes } from "./_shared.js";

export async function render({ query }){
  const items = await store.get("dynamics");
  const publishers = extractUnique(items, r => r.publisher);

  const pageSize = Number(query.ps || 10) || 10;

  const html = `
    <div class="page-header">
      <div>
        <h1 class="page-title">重要动态/报告 Policy Dynamics & Reports</h1>
        <p class="page-subtitle">域外司法辖区与国际组织竞争政策重要动态、研究报告等（演示数据）。</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn" id="exportCsvBtn" type="button">导出CSV</button>
      </div>
    </div>

    <div class="table-wrap">
      <div class="table-tools">
        <div class="left">
          <input id="q" class="input" placeholder="关键词（标题/摘要/标签）" value="${escapeHtml(query.q || "")}" />
          <select id="pub" class="select">${buildSelectOptions(publishers, "全部发布方 / All publishers")}</select>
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

  return { title: "Policy Dynamics", html, afterRender: () => mount(items) };
}

function mount(items){
  const elQ = document.getElementById("q");
  const elPub = document.getElementById("pub");
  const elPs = document.getElementById("ps");
  const btnExport = document.getElementById("exportCsvBtn");

  const params0 = new URLSearchParams(location.search);
  elPub.value = params0.get("pub") || "";

  const state = {
    q: elQ.value.trim(),
    pub: elPub.value,
    page: Number(params0.get("p") || 1) || 1,
    pageSize: Number(elPs.value || 10) || 10,
    total: items.length
  };

  const columns = [
    { header: "日期", key: "date", render: (r) => formatDate(r.date) },
    {
      header: "标题",
      key: "title",
      render: (r) => `
        <div><strong>${escapeHtml(r.titleZh || r.title)}</strong></div>
        <div class="small">${escapeHtml(r.type || "")} · ${escapeHtml(r.publisher || "")}</div>
      `,
      csvMap: (r) => `${r.titleZh || ""} / ${r.title || ""}`
    },
    { header: "发布方", key: "publisher", render: (r) => escapeHtml(r.publisher || "—") },
    { header: "归属", key: "jurisdictionOrOrg", render: (r) => escapeHtml(r.jurisdictionOrOrg || "—") },
    { header: "标签", key: "tags", render: (r) => `<div class="tags">${renderBadges(r.tags)}</div>`, csvMap: (r) => (r.tags||[]).join("; ") },
  ];

  function compute(){
    let rows = items;

    if (state.pub){
      rows = rows.filter(r => (r.publisher || "") === state.pub);
    }

    if (state.q){
      rows = rows.filter(r => smartIncludes(r, state.q, [
        x => x.title, x => x.titleZh, x => x.summaryZh, x => (x.tags||[]).join(" ")
      ]));
    }

    // Sort by date desc
    rows = [...rows].sort((a,b) => String(b.date||"").localeCompare(String(a.date||"")));

    state.total = rows.length;
    const totalPages = Math.max(1, Math.ceil(rows.length / state.pageSize));
    state.page = Math.min(Math.max(1, state.page), totalPages);

    const from = (state.page - 1) * state.pageSize;
    const pageRows = rows.slice(from, from + state.pageSize);

    const host = document.getElementById("tableHost");
    host.innerHTML = renderTable({
      columns,
      rows: pageRows,
      rowLink: (r) => `/dynamics/${encodeURIComponent(r.id)}`
    });

    const pager = document.getElementById("pagerHost");
    pager.innerHTML = renderPager({ page: state.page, pageSize: state.pageSize, total: state.total });
    attachPagerHandlers(pager, state, () => {
      updateUrl();
      compute();
    });

    btnExport.onclick = () => exportCsv({
      filename: `policy_dynamics_${new Date().toISOString().slice(0,10)}.csv`,
      rows,
      columns
    });
  }

  function updateUrl(){
    const params = new URLSearchParams();
    if (state.q) params.set("q", state.q);
    if (state.pub) params.set("pub", state.pub);
    if (state.page !== 1) params.set("p", String(state.page));
    if (state.pageSize !== 10) params.set("ps", String(state.pageSize));
    history.replaceState({}, "", `/dynamics?${params.toString()}`);
  }

  const onInput = debounce(() => {
    state.q = elQ.value.trim();
    state.page = 1;
    updateUrl();
    compute();
  }, 200);

  elQ.addEventListener("input", onInput);
  elPub.addEventListener("change", () => {
    state.pub = elPub.value;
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
