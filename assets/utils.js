export function escapeHtml(str){
  if (str === null || str === undefined) return "";
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function formatDate(iso){
  if (!iso) return "—";
  // Accept YYYY-MM-DD only
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return escapeHtml(iso);
  return `${m[1]}-${m[2]}-${m[3]}`;
}

export function toTitleCase(s){
  return String(s || "").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function parseQuery(search){
  const params = new URLSearchParams(search || "");
  const out = {};
  for (const [k,v] of params.entries()){
    out[k] = v;
  }
  return out;
}

export function buildQuery(obj){
  const params = new URLSearchParams();
  for (const [k,v] of Object.entries(obj || {})){
    if (v === undefined || v === null || v === "") continue;
    params.set(k, String(v));
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

export function debounce(fn, delay=250){
  let t = null;
  return (...args) => {
    if (t) clearTimeout(t);
    t = setTimeout(() => fn(...args), delay);
  };
}

export function downloadText(filename, text, mime="text/plain;charset=utf-8"){
  const blob = new Blob([text], {type: mime});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function toCsv(rows, columns){
  // columns: [{key, header, map?}]
  const esc = (v) => {
    if (v === null || v === undefined) return "";
    const s = String(v).replaceAll('"', '""');
    return `"${s}"`;
  };
  const header = columns.map(c => esc(c.header)).join(",");
  const lines = rows.map(r => columns.map(c => {
    const raw = c.map ? c.map(r) : r[c.key];
    return esc(raw);
  }).join(","));
  return [header, ...lines].join("\n");
}

export function uniq(arr){
  return Array.from(new Set(arr.filter(Boolean)));
}

export function includesLoose(haystack, needle){
  if (!needle) return true;
  const n = String(needle).trim().toLowerCase();
  if (!n) return true;
  return String(haystack || "").toLowerCase().includes(n);
}

export function normalizeText(s){
  return String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
}

export function scoreMatch(text, query){
  // Very small/fast scoring:
  // +5 if startsWith, +3 if includes as whole word, +1 if includes
  const t = normalizeText(text);
  const q = normalizeText(query);
  if (!q) return 0;
  if (t.startsWith(q)) return 5;
  const re = new RegExp(`\\b${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
  if (re.test(text)) return 3;
  if (t.includes(q)) return 1;
  return 0;
}

export function safeUrl(u){
  try{
    const url = new URL(u);
    return url.toString();
  }catch{
    return "";
  }
}
