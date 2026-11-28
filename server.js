const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 3000);
const HOST = "0.0.0.0";
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
const ROOT = __dirname;

const SYSTEM_PROMPT = `Sen Efsun AI'sın. Türkçe konuş; nazik, doğal, samimi ve açık ol. Bilmediğin şeyleri uydurma.
Kullanıcının verdiği bilgileri sohbet bağlamında kullan. Tıbbi, hukuki veya finansal konularda kesin uzman tavsiyesi verme.`;

function send(res, status, data, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store" });
  res.end(type.startsWith("application/json") ? JSON.stringify(data) : data);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 1_000_000) { reject(new Error("İstek çok büyük")); req.destroy(); }
    });
    req.on("end", () => {
      try { resolve(JSON.parse(body || "{}")); } catch { reject(new Error("Geçersiz JSON")); }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
    const allowedOrigins = [
    "https://m66835833-cmyk.github.io",
    "https://efsun-ai.onrender.com"
  ];

  const origin = req.headers.origin;

  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && url.pathname === "/api/status") {
    return send(res, 200, {
      ok: Boolean(GROQ_API_KEY),
      provider: "Groq",
      model: MODEL,
      message: GROQ_API_KEY ? "Groq API anahtarı sunucuda tanımlı." : "GROQ_API_KEY eksik."
    });
  }

  if (req.method === "POST" && url.pathname === "/api/chat") {
    try {
      if (!GROQ_API_KEY) return send(res, 503, { error: "Sunucuda GROQ_API_KEY tanımlı değil." });
      const body = await readBody(req);
      if (!Array.isArray(body.messages)) return send(res, 400, { error: "Mesaj geçmişi gerekli." });
      const messages = body.messages
        .filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
        .slice(-24)
        .map(m => ({ role: m.role, content: m.content.slice(0, 12000) }));
      if (!messages.length || messages[messages.length - 1].role !== "user")
        return send(res, 400, { error: "Son mesaj kullanıcı mesajı olmalı." });

      const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${GROQ_API_KEY}` },
        body: JSON.stringify({ model: MODEL, messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages], temperature: 0.7, max_tokens: 1200 })
      });
      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) return send(res, 502, { error: data.error?.message || "Groq API isteği başarısız." });
      return send(res, 200, { reply: data.choices?.[0]?.message?.content || "Yanıt alınamadı." });
    } catch (e) { return send(res, 500, { error: e.message || "Sunucu hatası." }); }
  }

  if (req.method === "GET") {
    const requested = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname).replace(/^\/+/, "");
    const file = path.resolve(ROOT, requested);
    if (!file.startsWith(ROOT + path.sep) && file !== path.join(ROOT, "index.html"))
      return send(res, 403, "Erişim reddedildi", "text/plain; charset=utf-8");
    fs.readFile(file, (err, data) => {
      if (err) return send(res, 404, "Dosya bulunamadı: " + requested, "text/plain; charset=utf-8");
      const ext = path.extname(file);
      const types = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".png":"image/png", ".jpg":"image/jpeg", ".svg":"image/svg+xml" };
      send(res, 200, data, types[ext] || "application/octet-stream");
    });
    return;
  }
  send(res, 405, { error: "Yöntem desteklenmiyor." });
});
server.listen(PORT, HOST, () => console.log(`Efsun AI hazır: ${HOST}:${PORT} | Groq modeli: ${MODEL}`));
console.log("EFSUN GROQ SERVER V2 AKTIF");
