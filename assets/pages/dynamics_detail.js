import { store } from "../store.js";
import { escapeHtml, formatDate } from "../utils.js";
import { renderBadges, renderKv, renderLinkList } from "./_shared.js";

export async function render({ params }){
  const [items, laws, cases, orgs] = await Promise.all([
    store.get("dynamics"),
    store.get("laws"),
    store.get("cases"),
    store.get("organizations"),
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
          <div><a class="btn" data-link="1" href="/dynamics">返回列表</a></div>
        </div>
      `
    };
  }

  const relLawIds = rec.related?.laws || [];
  const relCaseIds = rec.related?.cases || [];
  const relOrgIds = rec.related?.organizations || [];

  const relLaws = laws.filter(l => relLawIds.includes(l.id));
  const relCases = cases.filter(c => relCaseIds.includes(c.id));
  const relOrgs = orgs.filter(o => relOrgIds.includes(o.id));

  const kv = [
    ["日期", formatDate(rec.date)],
    ["类型", escapeHtml(rec.type || "—")],
    ["发布方", escapeHtml(rec.publisher || "—")],
    ["归属", escapeHtml(rec.jurisdictionOrOrg || "—")],
    ["来源链接", rec.sourceUrl ? `<a href="${escapeHtml(rec.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(rec.sourceUrl)}</a>` : "—"],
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
        <a class="btn" data-link="1" href="/dynamics">返回列表</a>
        ${rec.sourceUrl ? `<a class="btn primary" href="${escapeHtml(rec.sourceUrl)}" target="_blank" rel="noopener noreferrer">打开来源</a>` : ""}
      </div>
    </div>

    <div class="detail-grid">
      <div class="detail-section">
        <h3>摘要</h3>
        <div class="notice">${escapeHtml(rec.summaryZh || "—")}</div>

        <hr class="sep" />

        <div class="grid2">
          <div class="panel" style="padding:10px;">
            <h3 style="margin-bottom:8px;">关联法律</h3>
            ${relLaws.length ? `
              <ul style="margin:0;padding-left:18px;">
                ${relLaws.map(l => `<li><a data-link="1" href="/laws/${escapeHtml(l.id)}">${escapeHtml(l.titleZh || l.title)}</a></li>`).join("")}
              </ul>
            ` : `<div style="color:#475569;">—</div>`}
          </div>

          <div class="panel" style="padding:10px;">
            <h3 style="margin-bottom:8px;">关联案例</h3>
            ${relCases.length ? `
              <ul style="margin:0;padding-left:18px;">
                ${relCases.map(c => `<li><a data-link="1" href="/cases/${escapeHtml(c.id)}">${escapeHtml(c.titleZh || c.title)}</a></li>`).join("")}
              </ul>
            ` : `<div style="color:#475569;">—</div>`}
          </div>
        </div>

        <div class="panel" style="padding:10px;margin-top:12px;">
          <h3 style="margin-bottom:8px;">关联国际组织</h3>
          ${relOrgs.length ? `
            <ul style="margin:0;padding-left:18px;">
              ${relOrgs.map(o => `<li><a data-link="1" href="/organizations/${escapeHtml(o.id)}">${escapeHtml(o.nameZh || o.name)}</a></li>`).join("")}
            </ul>
          ` : `<div style="color:#475569;">—</div>`}
        </div>
      </div>

      <div class="detail-section">
        <h3>元数据</h3>
        ${renderKv(kv)}
      </div>
    </div>
  `;

  return { title: rec.titleZh || rec.title, html };
}
