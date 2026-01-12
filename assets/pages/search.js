import { store, KINDS } from "../store.js";
import { escapeHtml, debounce, buildQuery } from "../utils.js";
import { renderBadges, buildSelectOptions } from "./_shared.js";
import { router } from "../router.js";

function getTextFor(kind, r){
  if (kind === "agreements") return [r.titleZh, r.title, r.summaryZh, (r.tags||[]).join(" "), (r.parties||[]).join(" ")].join(" ");
  if (kind === "laws") return [r.titleZh, r.title, r.citation, r.scopeZh, r.summaryZh, (r.keyTopics||[]).join(" ")].join(" ");
  if (kind === "agencies") return [r.nameZh, r.name, r.abbreviation, (r.functionsZh||[]).join(" "), (r.cooperationZh||[]).join(" ")].join(" ");
  if (kind === "organizations") return [r.nameZh, r.name, r.abbreviation, r.mandateZh, (r.cooperationZh||[]).join(" ")].join(" ");
  if (kind === "dynamics") return [r.titleZh, r.title, r.summaryZh, (r.tags||[]).join(" "), r.publisher, r.jurisdictionOrOrg].join(" ");
  if (kind === "cases") return [r.titleZh, r.title, r.caseNumber, r.outcomeZh, r.significanceZh, (r.tags||[]).join(" "), (r.parties||[]).join(" ")].join(" ");
  return "";
}

function routeFor(kind, r){
  if (kind === "agreements") return `/agreements/${encodeURIComponent(r.id)}`;
  if (kind === "laws") return `/laws/${encodeURIComponent(r.id)}`;
  if (kind === "agencies") return `/agencies/${encodeURIComponent(r.id)}`;
  if (kind === "organizations") return `/organizations/${encodeURIComponent(r.id)}`;
  if (kind === "dynamics") return `/dynamics/${encodeURIComponent(r.id)}`;
  if (kind === "cases") return `/cases/${encodeURIComponent(r.id)}`;
  return "#";
}

function titleFor(kind, r){
  if (kind === "agencies" || kind === "organizations") return r.nameZh || r.name;
  return r.titleZh || r.title;
}

function subtitleFor(kind, r){
  if (kind === "laws") return `${r.jurisdiction || ""} · ${r.citation || ""}`.trim();
  if (kind === "agencies") return `${r.jurisdiction || ""} · ${r.abbreviation || ""}`.trim();
  if (kind === "organizations") return `${r.type || ""} · ${r.abbreviation || ""}`.trim();
  if (kind === "cases") return `${r.jurisdiction || ""} · ${r.conductType || ""}`.trim();
  if (kind === "dynamics") return `${r.publisher || ""} · ${r.date || ""}`.trim();
  if (kind === "agreements") return `${r.type || ""} · ${r.signedDate || ""}`.trim();
  return "";
}

function tagsFor(kind, r){
  if (kind === "laws") return r.keyTopics || [];
  return r.tags || [];
}

export async function render({ query }){
  const q0 = (query.q || "").trim();
  const kind0 = query.kind || "";

  const html = `
    <div class="page-header">
      <div>
        <h1 class="page-title">全库检索 Search</h1>
        <p class="page-subtitle">跨栏目统一检索：标题、摘要、标签、机构名等。适用于快速定位材料与线索。</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a class="btn" data-link="1" href="/about?tab=docs">数据字段</a>
      </div>
    </div>

    <div class="table-wrap">
      <div class="table-tools">
        <div class="left" style="flex:1;">
          <input id="q" class="input" style="min-width:320px; width: 520px; max-width: 100%;" placeholder="输入关键词，例如：cooperation / merger / OECD / 反垄断 / Google…" value="${escapeHtml(q0)}" />
          <select id="kind" class="select">
            ${buildSelectOptions(["", ...KINDS.map(k => k.kind)], "全部栏目 / All modules")}
          </select>
        </div>
        <div class="right">
          <button class="btn primary" id="doSearchBtn" type="button">检索</button>
        </div>
      </div>
      <div id="resultsHost" style="padding: 10px;"></div>
    </div>
  `;

  return {
    title: "Search",
    html,
    afterRender: () => mount(q0, kind0)
  };
}

async function mount(q0, kind0){
  const elQ = document.getElementById("q");
  const elKind = document.getElementById("kind");
  const btn = document.getElementById("doSearchBtn");
  const host = document.getElementById("resultsHost");

  elKind.value = kind0;

  const datasets = await Promise.all(KINDS.map(async k => [k.kind, await store.get(k.kind)]));
  const dataMap = Object.fromEntries(datasets);

  function run(){
    const q = (elQ.value || "").trim();
    const kind = elKind.value || "";

    const params = {};
    if (q) params.q = q;
    if (kind) params.kind = kind;
    history.replaceState({}, "", `/search${buildQuery(params)}`);

    if (!q){
      host.innerHTML = `<div class="notice">请输入关键词开始检索。</div>`;
      return;
    }

    const kindsToSearch = kind ? [kind] : KINDS.map(k => k.kind);

    const results = [];
    for (const k of kindsToSearch){
      for (const r of dataMap[k] || []){
        const text = getTextFor(k, r);
        const t = text.toLowerCase();
        const qq = q.toLowerCase();
        if (t.includes(qq)){
          results.push({ kind: k, record: r, score: score(t, qq) });
        }
      }
    }

    results.sort((a,b) => b.score - a.score);

    const groups = new Map();
    for (const r of results){
      if (!groups.has(r.kind)) groups.set(r.kind, []);
      groups.get(r.kind).push(r);
    }

    const total = results.length;

    host.innerHTML = `
      <div class="notice">检索词：<strong>${escapeHtml(q)}</strong> · 命中 <strong>${total}</strong> 条</div>
      ${Array.from(groups.entries()).map(([k, arr]) => renderGroup(k, arr.slice(0, 50))).join("")}
      ${total > 50 ? `<div class="footer-note">为保证性能，最多显示每类前50条结果。可使用“栏目筛选”缩小范围。</div>` : ""}
    `;
  }

  btn.addEventListener("click", run);
  elQ.addEventListener("keydown", (e) => {
    if (e.key === "Enter"){
      e.preventDefault();
      run();
    }
  });
  elKind.addEventListener("change", run);

  // Auto-search if q present
  if (q0) run();
  else host.innerHTML = `<div class="notice">请输入关键词开始检索。</div>`;
}

function score(text, q){
  // Slightly favor title hits by simple heuristics
  if (text.startsWith(q)) return 3;
  return 1;
}

function renderGroup(kind, items){
  const header = KINDS.find(k => k.kind === kind);
  const title = header ? `${header.labelZh} · ${header.labelEn}` : kind;

  return `
    <div class="panel" style="margin-top:12px;">
      <h3>${escapeHtml(title)}（${items.length}）</h3>
      <div class="list">
        ${items.map(it => {
          const r = it.record;
          const path = routeFor(kind, r);
          const tagHtml = renderBadges(tagsFor(kind, r));
          return `
            <div class="list-item">
              <a class="title" data-link="1" href="${path}">${escapeHtml(titleFor(kind, r))}</a>
              <div class="meta">${escapeHtml(subtitleFor(kind, r))}</div>
              <div class="tags">${tagHtml}</div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;
}
