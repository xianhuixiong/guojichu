import { store } from "../store.js";
import { escapeHtml, formatDate } from "../utils.js";
import { renderBadges, renderKv, renderLinkList } from "./_shared.js";

export async function render({ params }){
  const [items, laws] = await Promise.all([
    store.get("cases"),
    store.get("laws"),
  ]);

  const rec = items.find(x => x.id === params.id);

  if (!rec){
    return {
      title: "Not found",
      html: `
        <div class="page-header">
          <div>
            <h1 class="page-title">未找到记录</h1>
            <p class="page-subtitle">该ID不存在：${escapeHtml(params.id)}</p>
          </div>
          <div><a class="btn" data-link="1" href="/cases">返回列表</a></div>
        </div>
      `
    };
  }

  const relLawIds = rec.related?.laws || [];
  const relLaws = laws.filter(l => relLawIds.includes(l.id));

  const kvLeft = [
    ["辖区", escapeHtml(rec.jurisdiction || "—")],
    ["执法机关/法院", escapeHtml(rec.authority || "—")],
    ["案号", escapeHtml(rec.caseNumber || "—")],
    ["决定日期", formatDate(rec.decisionDate)],
    ["类型", escapeHtml(rec.conductType || "—")],
    ["行业", escapeHtml(rec.industry || "—")],
  ];

  const kvRight = [
    ["当事方/相关方", escapeHtml((rec.parties || []).join("; ") || "—")],
    ["来源链接", rec.sourceUrl ? `<a href="${escapeHtml(rec.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(rec.sourceUrl)}</a>` : "—"],
    ["附件/补充链接", renderLinkList(rec.attachments)],
    ["标签", `<div class="tags">${renderBadges(rec.tags)}</div>`],
    ["更新时间", formatDate(rec.updatedAt)],
  ];

  const html = `
    <div class="page-header">
      <div>
        <h1 class="page-title">${escapeHtml(rec.titleZh || rec.title)}</h1>
        <p class="page-subtitle">${escapeHtml(rec.title || "")}</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a class="btn" data-link="1" href="/cases">返回列表</a>
        ${rec.sourceUrl ? `<a class="btn primary" href="${escapeHtml(rec.sourceUrl)}" target="_blank" rel="noopener noreferrer">打开来源</a>` : ""}
      </div>
    </div>

    <div class="detail-grid">
      <div class="detail-section">
        <h3>处理结果（摘要）</h3>
        <div class="notice">${escapeHtml(rec.outcomeZh || "—")}</div>

        <hr class="sep" />
        <h3>补救措施</h3>
        <div style="line-height:1.7;">${escapeHtml(rec.remediesZh || "—")}</div>

        <hr class="sep" />
        <h3>典型意义</h3>
        <div style="line-height:1.7;">${escapeHtml(rec.significanceZh || "—")}</div>

        <hr class="sep" />
        <h3>关联法律</h3>
        ${relLaws.length ? `
          <ul style="margin:0;padding-left:18px;">
            ${relLaws.map(l => `<li><a data-link="1" href="/laws/${escapeHtml(l.id)}">${escapeHtml(l.titleZh || l.title)}</a></li>`).join("")}
          </ul>
        ` : `<div style="color:#475569;">—</div>`}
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
