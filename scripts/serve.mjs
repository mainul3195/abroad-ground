// Serves out/ the way the live host does, including the BASE_PATH subfolder and 404.html.
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

const root = resolve(import.meta.dirname, "../out");
const base = process.env.BASE_PATH ?? "";
const port = Number(process.env.PORT ?? 3210);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2" };

if (!existsSync(root)) {
  console.error("Run `npm run build` first.");
  process.exit(1);
}

createServer((req, res) => {
  let path;
  try {
    path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch {
    return res.writeHead(400).end();
  }
  let file = path === base || path.startsWith(`${base}/`) ? resolve(join(root, path.slice(base.length))) : null;
  if (file && file !== root && !file.startsWith(root + sep)) file = null;
  if (file && existsSync(file) && statSync(file).isDirectory()) {
    if (!path.endsWith("/")) return res.writeHead(301, { Location: `${path}/` }).end();
    file = join(file, "index.html");
  }
  const found = file && existsSync(file);
  const target = found ? file : join(root, "404.html");
  res.writeHead(found ? 200 : 404, { "Content-Type": types[extname(target)] ?? "application/octet-stream" });
  createReadStream(target).pipe(res);
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}${base}/`));
