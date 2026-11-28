// Tiny zero-dependency static server for local development.
// Usage: npm run dev   (optional: PORT=4000 npm run dev)
const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const port = Number(process.env.PORT) || 3000;

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  let file = path.normalize(path.join(root, urlPath));

  // Block path traversal outside the project folder
  if (!file.startsWith(root)) {
    res.writeHead(403).end("Forbidden");
    return;
  }

  fs.stat(file, (err, stat) => {
    if (!err && stat.isDirectory()) file = path.join(file, "index.html");
    fs.readFile(file, (readErr, data) => {
      if (readErr) {
        res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
        return;
      }
      res.writeHead(200, {
        "Content-Type": types[path.extname(file).toLowerCase()] || "application/octet-stream",
        "Cache-Control": "no-cache",
      });
      res.end(data);
    });
  });
});

// If the port is busy (e.g. a previous dev server is still running), try the next one
let current = port;
server.on("error", (err) => {
  if (err.code === "EADDRINUSE" && current < port + 20) {
    console.log(`  Port ${current} is in use, trying ${current + 1}…`);
    current += 1;
    server.listen(current);
  } else {
    throw err;
  }
});
server.on("listening", () => {
  console.log(`\n  Ascend Real Estate running at  http://localhost:${current}\n`);
});
server.listen(current);
