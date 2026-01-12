import { escapeHtml, formatDate, includesLoose, uniq, downloadText, toCsv } from "../utils.js";
import { router } from "../router.js";

export function renderBadges(tags){
  const arr = (tags || []).slice(0, 6);
  return arr.map(t => `<span class="badge">${escapeHtml(t)}</span>`).join("");
}

export function buildSelectOptions(values, placeholder="全部 / All"){
  const opts = [`<option value="">${escapeHtml(placeholder)}</option>`];
  for (const v of values){
    opts.push(`<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`);
  }
  return opts.join("");
}

export function extractUnique(items, getter){
  return uniq(items.map(getter)).sort((a,b) => String(a).localeCompare(String(b)));
}

export function sortBy(items, accessor, dir="asc"){
  const mul = dir === "desc" ? -1 : 1;
  return [...items].sort((a,b) => {
    const av = accessor(a);
    const bv = accessor(b);
    if (av === bv) return 0;
    return (av > bv ? 1 : -1) * mul;
  });
}

export function renderTable({ columns, rows, rowLink, selectable=false, selectedIds = new Set() }){
  const th = columns.map(c => `<th>${escapeHtml(c.header)}</th>`).join("");
  const body = rows.map(r => {
    const cells = columns.map(c => `<td>${c.render ? c.render(r) : escapeHtml(r[c.key])}</td>`).join("");
    const checkbox = selectable ? `
      <td style="width:44px">
        <input type="checkbox" data-select-id="${escapeHtml(r.id)}" ${selectedIds.has(r.id) ? "checked" : ""} aria-label="Select" />
      </td>
    ` : "";
    return `
      <tr>
        ${selectable ? checkbox : ""}
        ${cells}
        <td style="width:110px">
          <a class="btn small" data-link="1" href="${rowLink(r)}">查看 / View</a>
        </td>
      </tr>
    `;
  }).join("");

  return `
    <div class="table-wrap">
      <table class="table">
        <thead>
          <tr>
            ${selectable ? `<th style="width:44px">选</th>` : ""}
            ${th}
            <th style="width:110px">操作</th>
          </tr>
        </thead>
        <tbody>
          ${body || `<tr><td colspan="${columns.length + (selectable?2:1)}" style="padding:14px;color:#475569;">无匹配数据 / No results</td></tr>`}
        </tbody>
      </table>
    </div>
  `;
}

export function renderPager({ page, pageSize, total }){
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const p = Math.min(Math.max(1, page), totalPages);
  const from = total === 0 ? 0 : (p-1) * pageSize + 1;
  const to = Math.min(total, p * pageSize);
  return `
    <div class="pager">
      <div class="info">显示 ${from}-${to} / ${total}（第 ${p}/${totalPages} 页）</div>
      <div class="buttons">
        <button class="btn small" data-pager="first" ${p===1?"disabled":""}>首页</button>
        <button class="btn small" data-pager="prev" ${p===1?"disabled":""}>上一页</button>
        <button class="btn small" data-pager="next" ${p===totalPages?"disabled":""}>下一页</button>
        <button class="btn small" data-pager="last" ${p===totalPages?"disabled":""}>末页</button>
      </div>
    </div>
  `;
}

export function attachPagerHandlers(rootEl, state, onChange){
  rootEl.querySelectorAll("button[data-pager]").forEach(btn => {
    btn.addEventListener("click", () => {
      const action = btn.getAttribute("data-pager");
      const totalPages = Math.max(1, Math.ceil(state.total / state.pageSize));
      if (action === "first") state.page = 1;
      if (action === "prev") state.page = Math.max(1, state.page - 1);
      if (action === "next") state.page = Math.min(totalPages, state.page + 1);
      if (action === "last") state.page = totalPages;
      onChange();
    });
  });
}

export function exportCsv({ filename, rows, columns }){
  const csv = toCsv(rows, columns.map(c => ({
    key: c.key,
    header: c.header,
    map: c.csvMap || (c.render ? (r) => stripHtml(c.render(r)) : (r) => r[c.key])
  })));
  downloadText(filename, csv, "text/csv;charset=utf-8");
}

function stripHtml(html){
  return String(html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export function renderLinkList(links){
  if (!links || links.length === 0) return "<div style='color:#475569'>—</div>";
  return `<ul style="margin:0;padding-left:18px;">${
    links.map(l => `<li><a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)}</a></li>`).join("")
  }</ul>`;
}

export function renderKv(kvPairs){
  return `
    <div class="kv">
      ${kvPairs.map(([k,v]) => `
        <div class="k">${escapeHtml(k)}</div>
        <div class="v">${v}</div>
      `).join("")}
    </div>
  `;
}

export function smartIncludes(record, query, getters){
  if (!query) return true;
  for (const g of getters){
    const v = g(record);
    if (includesLoose(v, query)) return true;
  }
  return false;
}

export function gotoSearch(prefill){
  router.navigate(`/search?q=${encodeURIComponent(prefill || "")}`);
}

export function fmtTags(tags){
  return renderBadges(tags);
}

export const fmt = { formatDate, escapeHtml };
