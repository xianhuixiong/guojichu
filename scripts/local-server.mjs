import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import url from "node:url";

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const port = Number(process.env.PORT || 4173);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".md": "text/markdown; charset=utf-8",
};

function safeJoin(base, target){
  const targetPath = path.normalize(path.join(base, target));
  if (!targetPath.startsWith(base)) return null;
  return targetPath;
}

const server = http.createServer((req, res) => {
  try{
    const parsed = new URL(req.url, `http://${req.headers.host}`);
    const pathname = decodeURIComponent(parsed.pathname);

    const filePath = pathname === "/" ? "/index.html" : pathname;
    let abs = safeJoin(rootDir, filePath);
    if (!abs){
      res.writeHead(400);
      res.end("Bad request");
      return;
    }

    if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()){
      abs = path.join(abs, "index.html");
    }

    if (!fs.existsSync(abs)){
      // SPA fallback
      abs = path.join(rootDir, "index.html");
    }

    const ext = path.extname(abs).toLowerCase();
    const type = MIME[ext] || "application/octet-stream";

    const buf = fs.readFileSync(abs);
    res.writeHead(200, {
      "Content-Type": type,
      "Cache-Control": "no-store",
    });
    res.end(buf);
  }catch(err){
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(String(err?.stack || err));
  }
});

server.listen(port, () => {
  console.log(`Static server running: http://localhost:${port}`);
  console.log(`Root: ${rootDir}`);
});
