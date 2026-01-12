import { store } from "../store.js";
import { escapeHtml, formatDate } from "../utils.js";
import { renderBadges } from "./_shared.js";

function sortByDateDesc(items, field="date"){
  return [...items].sort((a,b) => String(b[field]||"").localeCompare(String(a[field]||"")));
}

export async function render(){
  const [meta, agreements, laws, agencies, orgs, dynamics, cases] = await Promise.all([
    store.meta(),
    store.get("agreements"),
    store.get("laws"),
    store.get("agencies"),
    store.get("organizations"),
    store.get("dynamics"),
    store.get("cases"),
  ]);

  const recentDynamics = sortByDateDesc(dynamics, "date").slice(0, 5);

  const html = `
    <div class="page-header">
      <div>
        <h1 class="page-title">总览 Dashboard</h1>
        <p class="page-subtitle">
          用于领导汇报演示：展示“反垄断国际交流合作数据库模块”在栏目架构、内容要素、检索与展示方面的整体效果（演示版）。
        </p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a class="btn primary" data-link="1" href="/search">全库检索</a>
        <a class="btn" data-link="1" href="/about">建设方法</a>
      </div>
    </div>

    <div class="notice">
      <strong>提示：</strong>本演示不含后台与权限，仅展示栏目与功能形态。数据来自公开渠道的元数据与摘要，全文请点击来源链接。
    </div>

    <div class="kpi-grid">
      ${kpi("国际合作文件", "Agreements", agreements.length, "MoU / FTA章节 / 工作指南")}
      ${kpi("法律法规", "Laws", laws.length, "主要域外司法辖区")}
      ${kpi("执法机构", "Agencies", agencies.length, "机构简介与对外合作信息")}
      ${kpi("重大案例", "Cases", cases.length, "典型案件+要点摘要")}
    </div>

    <div class="grid2">
      <div class="panel">
        <h3>最新动态（示例）</h3>
        <div class="list">
          ${recentDynamics.map(d => `
            <div class="list-item">
              <a class="title" data-link="1" href="/dynamics/${escapeHtml(d.id)}">${escapeHtml(d.titleZh || d.title)}</a>
              <div class="meta">${escapeHtml(d.publisher || "—")} · ${formatDate(d.date)} · ${escapeHtml(d.type || "")}</div>
              <div class="tags">${renderBadges(d.tags)}</div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="panel">
        <h3>模块建议的“栏目-数据要素”对照（摘要）</h3>
        <div class="list">
          ${bullet("合作文件", "文件类型、签署方、签署/生效时间、适用范围、重点条款摘要、来源链接、译文状态")}
          ${bullet("法律法规", "法源层级、条文结构摘要、关键词/主题、版本/修订信息、英文/中文译文状态、来源链接")}
          ${bullet("执法机构/国际组织", "职能职责、组织架构、联系渠道、合作机制、重要出版物/会议机制、来源链接")}
          ${bullet("动态/报告/案例", "时间、主题、摘要、关联法源/机构/案件、外部参考链接、译文状态")}
        </div>
        <div class="footer-note">元数据字段详见：/about?tab=docs</div>
      </div>
    </div>
  `;

  return { title: meta.datasetNameZh + " - Dashboard", html };
}

function kpi(zh, en, value, hint){
  return `
    <div class="kpi">
      <div class="label">${escapeHtml(zh)} · ${escapeHtml(en)}</div>
      <div class="value">${escapeHtml(value)}</div>
      <div class="hint">${escapeHtml(hint)}</div>
    </div>
  `;
}

function bullet(title, text){
  return `
    <div class="list-item">
      <div class="title">${escapeHtml(title)}</div>
      <div class="meta">${escapeHtml(text)}</div>
    </div>
  `;
}
