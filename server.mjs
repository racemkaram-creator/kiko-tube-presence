import http from "node:http";

const PORT = process.env.PORT || 8787;
const TTL_MS = 90_000; // session active if heartbeat within 90s
const sessions = new Map(); // id -> lastSeenMs

function prune(now) {
  for (const [id, ts] of sessions) if (now - ts > TTL_MS) sessions.delete(id);
}

function readJson(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => {
      try { resolve(JSON.parse(data || "{}")); } catch { resolve({}); }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const now = Date.now();
  prune(now);
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/health")) {
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify({ ok: true, service: "kiko-tube-presence", active: sessions.size, ttlMs: TTL_MS }));
    return;
  }

  if (req.method === "POST" && url.pathname === "/heartbeat") {
    const body = await readJson(req);
    const id = String(body.id || "").slice(0, 128);
    if (id) sessions.set(id, now);
    prune(now);
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify({ active: sessions.size, ttlMs: TTL_MS }));
    return;
  }

  if (req.method === "GET" && url.pathname === "/count") {
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify({ active: sessions.size, ttlMs: TTL_MS }));
    return;
  }

  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "not_found" }));
});

server.listen(PORT, () => console.log(`presence backend on :${PORT}`));
