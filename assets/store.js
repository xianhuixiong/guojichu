// Simple in-memory cache for loaded JSON files
const _cache = new Map();

/**
 * Fetch a JSON file from a URL and return the parsed body.
 * @param {string | URL} url - URL of the JSON resource. Relative URLs will be
 * resolved by the runtime against the current document.
 */
async function fetchJson(url){
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok){
    throw new Error(`Failed to load ${String(url)}: ${res.status}`);
  }
  return await res.json();
}

// Determine the base URL for the data folder relative to this module. When the
// site is hosted from a subpath (e.g. `/demo/`), using absolute URLs like
// `/data/foo.json` will break because the leading slash refers to the domain
// root. To make the site more portable, derive the data directory URL
// relative to the current module (`/assets/store.js`) so that it always
// resolves correctly regardless of where the application is mounted.
const _moduleUrl = import.meta.url;
// `../data/` resolves to `<site-root>/data/` when this file lives in
// `<site-root>/assets/`. See https://developer.mozilla.org/en-US/docs/Web/API/URL/URL#parameters for details.
const _dataBaseUrl = new URL('../data/', _moduleUrl);

export const store = {
  /**
   * Load metadata describing the dataset. Results are cached in memory.
   */
  async meta(){
    if (_cache.has("_meta")) return _cache.get("_meta");
    const url = new URL('_meta.json', _dataBaseUrl);
    const data = await fetchJson(url);
    _cache.set("_meta", data);
    return data;
  },

  /**
   * Load a collection of records by kind (e.g. "laws", "agreements").
   * Results are cached in memory. Throws an error if the file cannot be
   * downloaded or parsed.
   *
   * @param {string} kind - The name of the dataset file (without `.json`).
   */
  async get(kind){
    if (_cache.has(kind)) return _cache.get(kind);
    const url = new URL(`${kind}.json`, _dataBaseUrl);
    const data = await fetchJson(url);
    _cache.set(kind, data);
    return data;
  },

  /**
   * Clear the in-memory cache. Useful if you need to force refetching of
   * data (for example during development when underlying JSON files change).
   */
  clear(){
    _cache.clear();
  }
};

export const KINDS = [
  {kind: "agreements", labelZh: "合作文件", labelEn: "Cooperation Instruments"},
  {kind: "laws", labelZh: "法律法规", labelEn: "Laws & Regulations"},
  {kind: "agencies", labelZh: "执法机构", labelEn: "Agencies"},
  {kind: "organizations", labelZh: "国际组织", labelEn: "International Organizations"},
  {kind: "dynamics", labelZh: "重要动态", labelEn: "Policy Dynamics & Reports"},
  {kind: "cases", labelZh: "重大案例", labelEn: "Major Cases"},
];
