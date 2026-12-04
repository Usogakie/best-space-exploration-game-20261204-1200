// serve.ts — tiny static server for the game during local playtesting.
// Serves game/ on http://localhost:8080. Standard library only.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const rootDir = dirname(fileURLToPath(import.meta.url));
const gameDir = join(rootDir, "game");
const types: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

const server = createServer(async (req, res) => {
  const path = req.url === "/" ? "/index.html" : (req.url || "/index.html").split("?")[0];
  try {
    const data = await readFile(join(gameDir, decodeURIComponent(path)));
    res.writeHead(200, { "content-type": types[extname(path)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("not found");
  }
});

server.listen(8080, () => console.log("KESTREL REACH at http://localhost:8080"));
