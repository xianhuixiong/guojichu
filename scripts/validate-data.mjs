import fs from "node:fs";
import path from "node:path";
import url from "node:url";

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const dataDir = path.join(rootDir, "data");

const FILES = [
  "_meta.json",
  "agreements.json",
  "laws.json",
  "agencies.json",
  "organizations.json",
  "dynamics.json",
  "cases.json",
  "topics.json",
];

function readJson(p){
  const raw = fs.readFileSync(p, "utf-8");
  return JSON.parse(raw);
}

function isIsoDate(s){
  if (!s) return true;
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s));
}

function isUrl(s){
  if (!s) return false;
  try{
    new URL(String(s));
    return true;
  }catch{
    return false;
  }
}

function assert(cond, msg){
  if (!cond) throw new Error(msg);
}

function collectIds(arr){
  return new Set(arr.map(x => x.id));
}

function main(){
  console.log("Validating demo dataset…");
  for (const f of FILES){
    const p = path.join(dataDir, f);
    assert(fs.existsSync(p), `Missing file: data/${f}`);
  }

  const meta = readJson(path.join(dataDir, "_meta.json"));
  assert(meta.datasetName && meta.version, "meta must contain datasetName and version");
  assert(isIsoDate(meta.generatedOn), "meta.generatedOn must be YYYY-MM-DD");

  const agreements = readJson(path.join(dataDir, "agreements.json"));
  const laws = readJson(path.join(dataDir, "laws.json"));
  const agencies = readJson(path.join(dataDir, "agencies.json"));
  const orgs = readJson(path.join(dataDir, "organizations.json"));
  const dynamics = readJson(path.join(dataDir, "dynamics.json"));
  const cases = readJson(path.join(dataDir, "cases.json"));

  for (const [name, arr] of Object.entries({agreements, laws, agencies, orgs, dynamics, cases})){
    assert(Array.isArray(arr), `${name} must be an array`);
    const ids = new Set();
    for (const r of arr){
      assert(r && typeof r === "object", `${name} record must be an object`);
      assert(typeof r.id === "string" && r.id.length > 0, `${name} record missing id`);
      assert(!ids.has(r.id), `${name} duplicate id: ${r.id}`);
      ids.add(r.id);

      // Common checks
      assert(isIsoDate(r.updatedAt), `${name}:${r.id} updatedAt must be YYYY-MM-DD`);
      if (r.sourceUrl) assert(isUrl(r.sourceUrl), `${name}:${r.id} sourceUrl invalid URL`);
      for (const a of (r.attachments || [])){
        assert(a.label && a.url, `${name}:${r.id} attachment must include label and url`);
        assert(isUrl(a.url), `${name}:${r.id} attachment url invalid: ${a.url}`);
      }

      // Date fields by category
      if (name === "agreements"){
        assert(r.title || r.titleZh, `${name}:${r.id} must have title`);
        assert(isIsoDate(r.signedDate), `${name}:${r.id} signedDate must be YYYY-MM-DD`);
        assert(isIsoDate(r.effectiveDate), `${name}:${r.id} effectiveDate must be YYYY-MM-DD`);
      }
      if (name === "laws"){
        assert(r.title || r.titleZh, `${name}:${r.id} must have title`);
        assert(r.jurisdiction, `${name}:${r.id} must have jurisdiction`);
        assert(isIsoDate(r.enactedDate), `${name}:${r.id} enactedDate must be YYYY-MM-DD`);
      }
      if (name === "dynamics"){
        assert(r.title || r.titleZh, `${name}:${r.id} must have title`);
        assert(isIsoDate(r.date), `${name}:${r.id} date must be YYYY-MM-DD`);
      }
      if (name === "cases"){
        assert(r.title || r.titleZh, `${name}:${r.id} must have title`);
        assert(isIsoDate(r.decisionDate), `${name}:${r.id} decisionDate must be YYYY-MM-DD`);
      }
      if (name === "agencies"){
        assert(r.name || r.nameZh, `${name}:${r.id} must have name`);
        if (r.website) assert(isUrl(r.website), `${name}:${r.id} website invalid URL`);
      }
      if (name === "orgs"){
        assert(r.name || r.nameZh, `${name}:${r.id} must have name`);
        if (r.website) assert(isUrl(r.website), `${name}:${r.id} website invalid URL`);
      }
    }
  }

  // Global id uniqueness across core datasets (avoid routing confusion)
  const all = [...agreements, ...laws, ...agencies, ...orgs, ...dynamics, ...cases];
  const seen = new Set();
  for (const r of all){
    assert(!seen.has(r.id), `Global duplicate id across datasets: ${r.id}`);
    seen.add(r.id);
  }

  // Related references
  const lawIds = collectIds(laws);
  const caseIds = collectIds(cases);
  const orgIds = collectIds(orgs);

  for (const d of dynamics){
    for (const id of (d.related?.laws || [])) assert(lawIds.has(id), `dynamics:${d.id} references missing law id ${id}`);
    for (const id of (d.related?.cases || [])) assert(caseIds.has(id), `dynamics:${d.id} references missing case id ${id}`);
    for (const id of (d.related?.organizations || [])) assert(orgIds.has(id), `dynamics:${d.id} references missing org id ${id}`);
  }
  for (const c of cases){
    for (const id of (c.related?.laws || [])) assert(lawIds.has(id), `cases:${c.id} references missing law id ${id}`);
  }

  console.log("✅ Dataset validation passed.");
}

try{
  main();
}catch(err){
  console.error("❌ Validation failed:", err?.message || err);
  process.exit(1);
}
