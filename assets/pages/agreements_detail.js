import { store } from "../store.js";
import { escapeHtml, formatDate } from "../utils.js";
import { renderBadges, renderKv, renderLinkList } from "./_shared.js";

export async function render({ params }){
  const items = await store.get("agreements");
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
          <div><a class="btn" data-link="1" href="/agreements">返回列表</a></div>
        </div>
      `
    };
  }

  const kvLeft = [
    ["文件类型", escapeHtml(rec.type || "—")],
    ["签署方", escapeHtml((rec.parties || []).join("; ") || "—")],
    ["签署日期", formatDate(rec.signedDate)],
    ["生效日期", formatDate(rec.effectiveDate)],
    ["状态", escapeHtml(rec.status || "—")],
    ["原文语言", escapeHtml(rec.languageOriginal || "—")],
  ];

  const kvRight = [
    ["来源链接", rec.sourceUrl ? `<a href="${escapeHtml(rec.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(rec.sourceUrl)}</a>` : "—"],
    ["附件/补充链接", renderLinkList(rec.attachments)],
    ["标签", `<div class="tags">${renderBadges(rec.tags)}</div>`],
    ["更新时间", formatDate(rec.updatedAt)],
  ];

  const html = `
    <div class="page-header">
      <div>
        <h1 class="page-title">${escapeHtml(rec.titleZh || rec.title)}</h1>
        <p class="page-subtitle">${escapeHtml(rec.title)}</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a class="btn" data-link="1" href="/agreements">返回列表</a>
        ${rec.sourceUrl ? `<a class="btn primary" href="${escapeHtml(rec.sourceUrl)}" target="_blank" rel="noopener noreferrer">打开来源</a>` : ""}
      </div>
    </div>

    <div class="detail-grid">
      <div class="detail-section">
        <h3>内容摘要</h3>
        <div class="notice">${escapeHtml(rec.summaryZh || "—")}</div>
        <hr class="sep" />
        <h3>重点条款要点（示例）</h3>
        <ul style="margin:0;padding-left:18px;">
          ${(rec.keyProvisionsZh || []).map(x => `<li>${escapeHtml(x)}</li>`).join("") || "<li>—</li>"}
        </ul>
      </div>

      <div class="detail-section">
        <h3>元数据</h3>
        ${renderKv(kvLeft)}
        <hr class="sep" />
        ${renderKv(kvRight)}
      </div>
    </div>

    <div class="footer-note">
      说明：本演示仅存储元数据与摘要，全文请以来源链接为准。对外发布需开展规范性审校与权限控制。
    </div>
  `;

  return { title: rec.titleZh || rec.title, html };
}
