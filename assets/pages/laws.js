import { store } from "../store.js";
import { escapeHtml, formatDate, debounce } from "../utils.js";
import { buildSelectOptions, extractUnique, renderBadges, renderTable, renderPager, attachPagerHandlers, exportCsv, smartIncludes } from "./_shared.js";
import { router } from "../router.js";

export async function render({ query }){
  const items = await store.get("laws");
  const jurisdictions = extractUnique(items, r => r.jurisdiction);

  const pageSize = Number(query.ps || 10) || 10;

  const html = `
    <div class="page-header">
      <div>
        <h1 class="page-title">域外法律法规 Laws & Regulations</h1>
        <p class="page-subtitle">主要司法辖区反垄断法律法规（演示数据）。支持检索、筛选、导出与对比。</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn" id="compareBtn" type="button" disabled>对比已选（2-3条）</button>
        <button class="btn" id="exportCsvBtn" type="button">导出CSV</button>
      </div>
    </div>

    <div class="table-wrap">
      <div class="table-tools">
        <div class="left">
          <input id="q" class="input" placeholder="关键词（标题/摘要/主题）" value="${escapeHtml(query.q || "")}" />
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

    <div class="footer-note">提示：勾选2-3条法律后可进入对比页（侧重摘要与关键要素，不展示全文）。</div>
  `;

  return {
    title: "Laws & Regulations",
    html,
    afterRender: () => mount(items)
  };
}

function mount(items){
  const elQ = document.getElementById("q");
  const elJur = document.getElementById("jur");
  const elPs = document.getElementById("ps");
  const btnExport = document.getElementById("exportCsvBtn");
  const btnCompare = document.getElementById("compareBtn");

  const params0 = new URLSearchParams(location.search);
  elJur.value = params0.get("jur") || "";

  const selected = new Set((params0.get("sel") || "").split(",").filter(Boolean));

  const state = {
    q: elQ.value.trim(),
    jur: elJur.value,
    page: Number(params0.get("p") || 1) || 1,
    pageSize: Number(elPs.value || 10) || 10,
    total: items.length
  };

  const columns = [
    {
      header: "法律名称",
      key: "title",
      render: (r) => `
        <div><strong>${escapeHtml(r.titleZh || r.title)}</strong></div>
        <div class="small">${escapeHtml(r.citation || "")}</div>
      `,
      csvMap: (r) => `${r.titleZh || ""} (${r.citation || ""})`
    },
    { header: "辖区", key: "jurisdiction", render: (r) => escapeHtml(r.jurisdiction || "—") },
    { header: "颁布日期", key: "enactedDate", render: (r) => formatDate(r.enactedDate) },
    { header: "主题", key: "keyTopics", render: (r) => `<div class="tags">${renderBadges(r.keyTopics)}</div>`, csvMap: (r) => (r.keyTopics||[]).join("; ") },
    { header: "译文状态", key: "translationStatus", render: (r) => escapeHtml(r.translationStatus || "—") },
  ];

  function compute(){
    let rows = items;

    if (state.jur){
      rows = rows.filter(r => (r.jurisdiction || "") === state.jur);
    }

    if (state.q){
      rows = rows.filter(r => smartIncludes(r, state.q, [
        x => x.title, x => x.titleZh, x => x.citation, x => x.scopeZh, x => x.summaryZh, x => (x.keyTopics||[]).join(" ")
      ]));
    }

    // Sort: jurisdiction, then enacted date desc
    rows = [...rows].sort((a,b) => {
      const ja = String(a.jurisdiction||"");
      const jb = String(b.jurisdiction||"");
      if (ja !== jb) return ja.localeCompare(jb);
      return String(b.enactedDate||"").localeCompare(String(a.enactedDate||""));
    });

    state.total = rows.length;
    const totalPages = Math.max(1, Math.ceil(rows.length / state.pageSize));
    state.page = Math.min(Math.max(1, state.page), totalPages);

    const from = (state.page - 1) * state.pageSize;
    const pageRows = rows.slice(from, from + state.pageSize);

    const host = document.getElementById("tableHost");
    host.innerHTML = renderTable({
      columns,
      rows: pageRows,
      rowLink: (r) => `/laws/${encodeURIComponent(r.id)}`,
      selectable: true,
      selectedIds: selected
    });

    // Selection
    host.querySelectorAll("input[data-select-id]").forEach(cb => {
      cb.addEventListener("change", () => {
        const id = cb.getAttribute("data-select-id");
        if (cb.checked) selected.add(id);
        else selected.delete(id);
        updateCompareBtn();
        updateUrl();
      });
    });

    const pager = document.getElementById("pagerHost");
    pager.innerHTML = renderPager({ page: state.page, pageSize: state.pageSize, total: state.total });
    attachPagerHandlers(pager, state, () => {
      updateUrl();
      compute();
    });

    btnExport.onclick = () => exportCsv({
      filename: `laws_${new Date().toISOString().slice(0,10)}.csv`,
      rows,
      columns
    });

    updateCompareBtn();
  }

  function updateCompareBtn(){
    const n = selected.size;
    btnCompare.disabled = !(n >= 2 && n <= 3);
    btnCompare.textContent = n ? `对比已选（${n}）` : "对比已选（2-3条）";
    btnCompare.onclick = () => {
      const ids = Array.from(selected).slice(0, 3);
      router.navigate(`/compare/laws?ids=${encodeURIComponent(ids.join(","))}`);
    };
  }

  function updateUrl(){
    const params = new URLSearchParams();
    if (state.q) params.set("q", state.q);
    if (state.jur) params.set("jur", state.jur);
    if (state.page !== 1) params.set("p", String(state.page));
    if (state.pageSize !== 10) params.set("ps", String(state.pageSize));
    if (selected.size) params.set("sel", Array.from(selected).join(","));
    history.replaceState({}, "", `/laws?${params.toString()}`);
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
