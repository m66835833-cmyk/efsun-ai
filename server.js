const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 3000);
const OLLAMA_URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434";
const MODEL = process.env.OLLAMA_MODEL || "llama3.2:3b";
const ROOT = path.join(__dirname, "public");

const SYSTEM_PROMPT = `Sen Efsun AI'sın. Kullanıcının kişisel yapay zekâ asistanısın.
Türkçe konuş; nazik, doğal, samimi ve açık ol. Bilmediğin şeyleri uydurma.
Kullanıcının verdiği bilgileri yalnızca sohbet bağlamında kullan. Kalıcı hafıza bu ilk sürümde tarayıcıda kullanıcı tarafından saklanır.
Tıbbi, hukuki veya finansal konularda kesin uzman tavsiyesi verme; riskleri açıkça belirt.`;

function send(res, status, data, type = "application/json; charset=utf-8") {
  res.writeHead(status, {
    "Content-Type": type,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store"
  });
  res.end(type.startsWith("application/json") ? JSON.stringify(data) : data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error("İstek çok büyük"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try { resolve(JSON.parse(body || "{}")); }
      catch { reject(new Error("Geçersiz JSON")); }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && url.pathname === "/api/status") {
    try {
      const r = await fetch(`${OLLAMA_URL}/api/tags`);
      if (!r.ok) throw new Error("Ollama yanıt vermedi");
      const data = await r.json();
      const models = (data.models || []).map(m => m.name);
      return send(res, 200, { ok: true, model: MODEL, installed: models.some(m => m === MODEL || m.startsWith(MODEL + ":")), models });
    } catch {
      return send(res, 200, { ok: false, model: MODEL, installed: false, message: "Ollama bağlantısı kurulamadı." });
    }
  }

  if (req.method === "POST" && url.pathname === "/api/chat") {
    try {
      const body = await readBody(req);
      if (!Array.isArray(body.messages)) return send(res, 400, { error: "Mesaj geçmişi gerekli." });
      const messages = body.messages
        .filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
        .slice(-24)
        .map(m => ({ role: m.role, content: m.content.slice(0, 12000) }));
      if (!messages.length || messages[messages.length - 1].role !== "user") {
        return send(res, 400, { error: "Son mesaj kullanıcı mesajı olmalı." });
      }

      const upstream = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: MODEL,
          stream: false,
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
          options: { temperature: 0.7 }
        })
      });
      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        return send(res, 502, { error: data.error || "Model yanıt veremedi. Modelin kurulu olduğundan emin ol." });
      }
      return send(res, 200, { reply: data.message?.content || "Yanıt alınamadı." });
    } catch (e) {
      return send(res, 500, { error: e.message || "Sunucu hatası." });
    }
  }

  if (req.method === "GET") {
    const requested = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname).replace(/^\/+/, "");
    const file = path.resolve(ROOT, requested);
    if (!file.startsWith(ROOT + path.sep) && file !== path.join(ROOT, "index.html")) {
      return send(res, 403, "Erişim reddedildi", "text/plain; charset=utf-8");
    }
    fs.readFile(file, (err, data) => {
      if (err) return send(res, 404, "Dosya bulunamadı", "text/plain; charset=utf-8");
      const ext = path.extname(file);
      const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml" };
      send(res, 200, data, types[ext] || "application/octet-stream");
    });
    return;
  }

  send(res, 405, { error: "Yöntem desteklenmiyor." });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Efsun AI hazır: http://localhost:${PORT}`);
  console.log(`Model: ${MODEL} | Ollama: ${OLLAMA_URL}`);
});
