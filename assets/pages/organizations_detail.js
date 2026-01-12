import { store } from "../store.js";
import { escapeHtml, formatDate } from "../utils.js";
import { renderKv, renderLinkList } from "./_shared.js";

export async function render({ params }){
  const [orgs, dynamics] = await Promise.all([
    store.get("organizations"),
    store.get("dynamics"),
  ]);

  const rec = orgs.find(x => x.id === params.id);

  if (!rec){
    return {
      title: "Not found",
      html: `
        <div class="page-header">
          <div>
            <h1 class="page-title">未找到记录</h1>
            <p class="page-subtitle">该ID不存在：${escapeHtml(params.id)}</p>
          </div>
          <div><a class="btn" data-link="1" href="/organizations">返回列表</a></div>
        </div>
      `
    };
  }

  const relatedDyn = dynamics.filter(d => (d.related?.organizations || []).includes(rec.id)).slice(0, 8);

  const kv = [
    ["组织类型", escapeHtml(rec.type || "—")],
    ["缩写", escapeHtml(rec.abbreviation || "—")],
    ["官网", rec.website ? `<a href="${escapeHtml(rec.website)}" target="_blank" rel="noopener noreferrer">${escapeHtml(rec.website)}</a>` : "—"],
    ["来源链接", rec.sourceUrl ? `<a href="${escapeHtml(rec.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(rec.sourceUrl)}</a>` : "—"],
    ["更新时间", formatDate(rec.updatedAt)],
  ];

  const html = `
    <div class="page-header">
      <div>
        <h1 class="page-title">${escapeHtml(rec.nameZh || rec.name)}</h1>
        <p class="page-subtitle">${escapeHtml(rec.name)}</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a class="btn" data-link="1" href="/organizations">返回列表</a>
        ${rec.website ? `<a class="btn primary" href="${escapeHtml(rec.website)}" target="_blank" rel="noopener noreferrer">访问官网</a>` : ""}
      </div>
    </div>

    <div class="detail-grid">
      <div class="detail-section">
        <h3>职责/定位</h3>
        <div class="notice">${escapeHtml(rec.mandateZh || "—")}</div>

        <hr class="sep" />
        <h3>合作机制（摘要）</h3>
        <ul style="margin:0;padding-left:18px;">
          ${(rec.cooperationZh || []).map(x => `<li>${escapeHtml(x)}</li>`).join("") || "<li>—</li>"}
        </ul>

        <hr class="sep" />
        <h3>关键文件 / 入口</h3>
        ${renderLinkList(rec.keyDocuments || [])}

        <hr class="sep" />
        <h3>关联动态（示例）</h3>
        ${relatedDyn.length ? `
          <ul style="margin:0;padding-left:18px;">
            ${relatedDyn.map(d => `<li><a data-link="1" href="/dynamics/${escapeHtml(d.id)}">${escapeHtml(d.titleZh || d.title)}</a>（${escapeHtml(d.date)}）</li>`).join("")}
          </ul>
        ` : `<div style="color:#475569;">—</div>`}
      </div>

      <div class="detail-section">
        <h3>元数据</h3>
        ${renderKv(kv)}
      </div>
    </div>
  `;

  return { title: rec.nameZh || rec.name, html };
}
