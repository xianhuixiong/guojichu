import { store } from "../store.js";
import { escapeHtml } from "../utils.js";

export async function render({ query }){
  const meta = await store.meta();
  const tab = query.tab || "intro";

  const html = `
    <div class="page-header">
      <div>
        <h1 class="page-title">关于与方法 About</h1>
        <p class="page-subtitle">说明本演示系统的数据口径、栏目映射与后续系统化建设建议。</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn ${tab==="intro"?"primary":""}" data-tab="intro" type="button">建设说明</button>
        <button class="btn ${tab==="docs"?"primary":""}" data-tab="docs" type="button">Docs</button>
      </div>
    </div>

    <div id="tabHost"></div>
  `;

  return {
    title: "About",
    html,
    afterRender: () => mount(tab, meta)
  };
}

function mount(tab, meta){
  const host = document.getElementById("tabHost");
  const buttons = document.querySelectorAll("button[data-tab]");
  buttons.forEach(b => b.addEventListener("click", () => {
    const t = b.getAttribute("data-tab");
    history.replaceState({}, "", `/about?tab=${encodeURIComponent(t)}`);
    // quick re-render in-place
    mount(t, meta);
  }));

  if (tab === "docs"){
    host.innerHTML = renderDocs(meta);
  } else {
    host.innerHTML = renderIntro(meta);
  }
}

function renderDocs(meta){
  return `
    <div class="notice">
      数据字段、数据源与UI风格说明文件在仓库中以Markdown形式提供（便于审阅与版本管理）。
    </div>

    <div class="detail-grid">
      <div class="detail-section">
        <h3>仓库内文档（建议领导/业务人员阅读）</h3>
        <ul style="margin:0;padding-left:18px;">
          <li><a href="/docs/data-dictionary.md" target="_blank" rel="noopener noreferrer">data-dictionary.md（数据字典）</a></li>
          <li><a href="/docs/data-sources.md" target="_blank" rel="noopener noreferrer">data-sources.md（公开来源清单）</a></li>
          <li><a href="/docs/governance-style-guide.md" target="_blank" rel="noopener noreferrer">governance-style-guide.md（界面风格/信息架构）</a></li>
        </ul>
        <div class="footer-note">说明：Vercel静态部署会直接以“原始Markdown文件”打开，方便领导快速查看。</div>
      </div>

      <div class="detail-section">
        <h3>数据与合规提示</h3>
        <ul style="margin:0;padding-left:18px;line-height:1.7;">
          <li>本演示库不存储受版权保护的全文，仅存储元数据与短摘要，并以外链方式引用原文。</li>
          <li>正式系统建设建议引入：版本控制、译审流程、权限与审计、来源校验、涉密与公开边界管理。</li>
          <li>对外展示建议增加：免责声明、引用规范（法源/判决/官方通告优先）。</li>
        </ul>
      </div>
    </div>
  `;
}

function renderIntro(meta){
  return `
    <div class="notice">
      <strong>${escapeHtml(meta.datasetNameZh)}</strong>（${escapeHtml(meta.datasetName)}）演示版：用于展示栏目架构、内容要素与检索/展示功能形态。
    </div>

    <div class="detail-grid">
      <div class="detail-section">
        <h3>领导需求映射（对应栏目）</h3>
        <ol style="margin:0;padding-left:18px;line-height:1.7;">
          <li><strong>数据库模块内容、架构和功能设计：</strong>本演示以“栏目 + 元数据字段 + 检索/筛选/导出/对比/关联”体现功能设计。</li>
          <li><strong>双边合作备忘录、自贸协定竞争章节：</strong>“国际合作文件”栏目（/agreements）。</li>
          <li><strong>域外主要法律法规：</strong>“法律法规”栏目（/laws）。</li>
          <li><strong>执法机构与国际组织合作情况：</strong>“执法机构”（/agencies）与“国际组织”（/organizations）。</li>
          <li><strong>政策动态、研究报告：</strong>“重要动态/报告”（/dynamics）。</li>
          <li><strong>重大案例与分析报告：</strong>“重大案例”（/cases），并支持与法律/动态的关联展示。</li>
          <li><strong>其他：</strong>可按专题扩展（如：数字经济、并购审查、劳动力市场等）。</li>
        </ol>
      </div>

      <div class="detail-section">
        <h3>建议的正式建设路径（简版）</h3>
        <ul style="margin:0;padding-left:18px;line-height:1.7;">
          <li>数据治理：字段字典、口径统一、版本/溯源、更新频率与责任分工。</li>
          <li>译审流程：机器预译 + 人工校对 + 复核；留痕与可回溯。</li>
          <li>权限审计：内外网分级、涉密/公开边界、下载与外链审计。</li>
          <li>检索能力：结构化字段检索 + 全文（如允许）+ 主题词表。</li>
          <li>展示能力：列表/详情/对比/专题聚合/关联网络（案件-法源-机构-组织-动态）。</li>
        </ul>
      </div>
    </div>

    <div class="footer-note">版本：${escapeHtml(meta.version)} · 生成日期：${escapeHtml(meta.generatedOn)}</div>
  `;
}
