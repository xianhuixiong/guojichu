import { escapeHtml } from "../utils.js";

export async function render({ pathname }){
  return {
    title: "Not Found",
    html: `
      <div class="page-header">
        <div>
          <h1 class="page-title">404 未找到页面</h1>
          <p class="page-subtitle">路径不存在：${escapeHtml(pathname)}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a class="btn primary" data-link="1" href="/dashboard">返回总览</a>
          <a class="btn" data-link="1" href="/search">全库检索</a>
        </div>
      </div>
      <div class="notice">请通过左侧导航访问各栏目页面。</div>
    `
  };
}
