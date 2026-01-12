import { store } from "../store.js";
import { escapeHtml, formatDate } from "../utils.js";
import { renderBadges, renderKv, renderLinkList } from "./_shared.js";

export async function render({ params }){
  const [agencies, laws, dynamics] = await Promise.all([
    store.get("agencies"),
    store.get("laws"),
    store.get("dynamics"),
  ]);

  const rec = agencies.find(x => x.id === params.id);

  if (!rec){
    return {
      title: "Not found",
      html: `
        <div class="page-header">
          <div>
            <h1 class="page-title">未找到记录</h1>
            <p class="page-subtitle">该ID不存在：${escapeHtml(params.id)}</p>
          </div>
          <div><a class="btn" data-link="1" href="/agencies">返回列表</a></div>
        </div>
      `
    };
  }

  const relatedLaws = laws.filter(l => l.jurisdiction === rec.jurisdiction).slice(0, 6);
  const relatedDyn = dynamics.filter(d => d.jurisdictionOrOrg === rec.jurisdiction).slice(0, 6);

  const kv = [
    ["辖区", escapeHtml(rec.jurisdiction || "—")],
    ["机构类型", escapeHtml(rec.type || "—")],
    ["缩写", escapeHtml(rec.abbreviation || "—")],
    ["官网", rec.website ? `<a href="${escapeHtml(rec.website)}" target="_blank" rel="noopener noreferrer">${escapeHtml(rec.website)}</a>` : "—"],
    ["来源链接", rec.sourceUrl ? `<a href="${escapeHtml(rec.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(rec.sourceUrl)}</a>` : "—"],
    ["更新时间", formatDate(rec.updatedAt)],
  ];

  const html = `
    <div class="page-header">
      <div>
        <h1 class="page-title">${escapeHtml(rec.nameZh || rec.name)}</h1>
        <p class="page-subtitle">${escapeHtml(rec.name)} · ${escapeHtml(rec.jurisdiction || "")}</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a class="btn" data-link="1" href="/agencies">返回列表</a>
        ${rec.website ? `<a class="btn primary" href="${escapeHtml(rec.website)}" target="_blank" rel="noopener noreferrer">访问官网</a>` : ""}
      </div>
    </div>

    <div class="detail-grid">
      <div class="detail-section">
        <h3>主要职能</h3>
        <ul style="margin:0;padding-left:18px;">
          ${(rec.functionsZh || []).map(x => `<li>${escapeHtml(x)}</li>`).join("") || "<li>—</li>"}
        </ul>

        <hr class="sep" />

        <h3>对外合作（摘要）</h3>
        <ul style="margin:0;padding-left:18px;">
          ${(rec.cooperationZh || []).map(x => `<li>${escapeHtml(x)}</li>`).join("") || "<li>—</li>"}
        </ul>

        <hr class="sep" />

        <div class="grid2">
          <div class="panel" style="padding:10px;">
            <h3 style="margin-bottom:8px;">同辖区相关法律</h3>
            ${relatedLaws.length ? `
              <ul style="margin:0;padding-left:18px;">
                ${relatedLaws.map(l => `<li><a data-link="1" href="/laws/${escapeHtml(l.id)}">${escapeHtml(l.titleZh || l.title)}</a></li>`).join("")}
              </ul>
            ` : `<div style="color:#475569;">—</div>`}
          </div>
          <div class="panel" style="padding:10px;">
            <h3 style="margin-bottom:8px;">相关动态（示例）</h3>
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
        ${renderKv(kv)}
      </div>
    </div>
  `;

  return { title: rec.nameZh || rec.name, html };
}
