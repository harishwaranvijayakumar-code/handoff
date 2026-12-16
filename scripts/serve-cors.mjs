import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const rootDir = path.resolve("site");
const port = Number(process.env.PORT || 8090);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const clean = (req.url || "/").split("?")[0];
  let fp = path.join(rootDir, clean === "/" ? "index.html" : clean);
  if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) {
    fp = path.join(fp, "index.html");
  }
  if (!fs.existsSync(fp)) {
    res.writeHead(404);
    res.end("Not Found");
    return;
  }

  res.writeHead(200, {
    "Content-Type": mime[path.extname(fp).toLowerCase()] || "application/octet-stream"
  });
  fs.createReadStream(fp).pipe(res);
}).listen(port, "127.0.0.1", () => {
  console.log(`Handoff server running at http://127.0.0.1:${port}/`);
});