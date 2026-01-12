import { store } from "../store.js";
import { escapeHtml, formatDate, parseQuery } from "../utils.js";
import { renderBadges } from "./_shared.js";

export async function render({ query }){
  const ids = (query.ids || "").split(",").map(s => s.trim()).filter(Boolean).slice(0, 3);
  const laws = await store.get("laws");
  const selected = laws.filter(l => ids.includes(l.id));

  const html = `
    <div class="page-header">
      <div>
        <h1 class="page-title">法律对比 Compare Laws</h1>
        <p class="page-subtitle">用于领导快速把握不同司法辖区制度要点：对比展示元数据与摘要（不展示全文）。</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a class="btn" data-link="1" href="/laws">返回法律列表</a>
      </div>
    </div>

    ${ids.length < 2 ? `
      <div class="notice">请从法律列表勾选 2-3 条进入对比页。</div>
    ` : ""}

    ${selected.length ? renderCompare(selected) : `<div class="notice">未找到对比对象（ids=${escapeHtml(ids.join(","))}）。</div>`}
  `;

  return { title: "Compare Laws", html };
}

function renderCompare(items){
  const cols = items.map(l => `
    <div class="detail-section">
      <h3>${escapeHtml(l.titleZh || l.title)}</h3>
      <div class="kv">
        <div class="k">辖区</div><div class="v">${escapeHtml(l.jurisdiction || "—")}</div>
        <div class="k">法源引用</div><div class="v">${escapeHtml(l.citation || "—")}</div>
        <div class="k">颁布日期</div><div class="v">${formatDate(l.enactedDate)}</div>
        <div class="k">译文状态</div><div class="v">${escapeHtml(l.translationStatus || "—")}</div>
        <div class="k">主题</div><div class="v"><div class="tags">${renderBadges(l.keyTopics)}</div></div>
        <div class="k">来源</div><div class="v">${l.sourceUrl ? `<a href="${escapeHtml(l.sourceUrl)}" target="_blank" rel="noopener noreferrer">打开来源链接</a>` : "—"}</div>
      </div>
      <hr class="sep" />
      <div class="notice"><strong>适用范围/定位：</strong><br/>${escapeHtml(l.scopeZh || "—")}</div>
      <div style="margin-top:10px;line-height:1.7;"><strong>摘要：</strong><br/>${escapeHtml(l.summaryZh || "—")}</div>
    </div>
  `).join("");

  return `
    <div class="notice" style="margin-bottom:12px;">
      对比口径：以公开法源为准，本页面仅做结构化摘要展示；如需正式引用，请以原文与权威译文为准并完成审校。
    </div>
    <div class="detail-grid" style="grid-template-columns: repeat(${Math.min(3, items.length)}, minmax(0, 1fr));">
      ${cols}
    </div>
  `;
}
