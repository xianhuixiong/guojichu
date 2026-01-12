import { store } from "../store.js";
import { escapeHtml, formatDate } from "../utils.js";
import { renderBadges, renderKv, renderLinkList } from "./_shared.js";

export async function render({ params }){
  const [laws, cases, dynamics] = await Promise.all([
    store.get("laws"),
    store.get("cases"),
    store.get("dynamics"),
  ]);

  const rec = laws.find(x => x.id === params.id);

  if (!rec){
    return {
      title: "Not found",
      html: `
        <div class="page-header">
          <div>
            <h1 class="page-title">未找到记录</h1>
            <p class="page-subtitle">该ID不存在：${escapeHtml(params.id)}</p>
          </div>
          <div><a class="btn" data-link="1" href="/laws">返回列表</a></div>
        </div>
      `
    };
  }

  const relatedCases = cases.filter(c => (c.related?.laws || []).includes(rec.id)).slice(0, 6);
  const relatedDyn = dynamics.filter(d => (d.related?.laws || []).includes(rec.id)).slice(0, 6);

  const kvLeft = [
    ["辖区", escapeHtml(rec.jurisdiction || "—")],
    ["法源引用", escapeHtml(rec.citation || "—")],
    ["颁布日期", formatDate(rec.enactedDate)],
    ["译文状态", escapeHtml(rec.translationStatus || "—")],
  ];

  const kvRight = [
    ["来源链接", rec.sourceUrl ? `<a href="${escapeHtml(rec.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(rec.sourceUrl)}</a>` : "—"],
    ["附件/补充链接", renderLinkList(rec.attachments)],
    ["主题标签", `<div class="tags">${renderBadges(rec.keyTopics)}</div>`],
    ["更新时间", formatDate(rec.updatedAt)],
  ];

  const html = `
    <div class="page-header">
      <div>
        <h1 class="page-title">${escapeHtml(rec.titleZh || rec.title)}</h1>
        <p class="page-subtitle">${escapeHtml(rec.title)} · ${escapeHtml(rec.jurisdiction || "")}</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a class="btn" data-link="1" href="/laws">返回列表</a>
        ${rec.sourceUrl ? `<a class="btn primary" href="${escapeHtml(rec.sourceUrl)}" target="_blank" rel="noopener noreferrer">打开原文</a>` : ""}
      </div>
    </div>

    <div class="detail-grid">
      <div class="detail-section">
        <h3>适用范围/定位（摘要）</h3>
        <div class="notice">${escapeHtml(rec.scopeZh || "—")}</div>

        <hr class="sep" />
        <h3>内容摘要</h3>
        <div style="line-height:1.7;color:#0f172a;">${escapeHtml(rec.summaryZh || "—")}</div>

        <hr class="sep" />
        <h3>关联案例 / 动态</h3>

        <div class="grid2">
          <div class="panel" style="padding:10px;">
            <h3 style="margin-bottom:8px;">关联案例</h3>
            ${relatedCases.length ? `
              <ul style="margin:0;padding-left:18px;">
                ${relatedCases.map(c => `<li><a data-link="1" href="/cases/${escapeHtml(c.id)}">${escapeHtml(c.titleZh || c.title)}</a></li>`).join("")}
              </ul>
            ` : `<div style="color:#475569;">—</div>`}
          </div>
          <div class="panel" style="padding:10px;">
            <h3 style="margin-bottom:8px;">关联动态</h3>
            ${relatedDyn.length ? `
              <ul style="margin:0;padding-left:18px;">
                ${relatedDyn.map(d => `<li><a data-link="1" href="/dynamics/${escapeHtml(d.id)}">${escapeHtml(d.titleZh || d.title)}</a></li>`).join("")}
              </ul>
            ` : `<div style="color:#475569;">—</div>`}
          </div>
        </div>
      </div>

      <div class="detail-section">
        <h3>元数据</h3>
        ${renderKv(kvLeft)}
        <hr class="sep" />
        ${renderKv(kvRight)}
      </div>
    </div>
  `;

  return { title: rec.titleZh || rec.title, html };
}
