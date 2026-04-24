import express from "express";

const app = express();
app.use(express.json({ limit: "1mb" }));

const PORT = Number.parseInt(process.env.PORT || "3000", 10);
const UPSTREAM_URL = process.env.UPSTREAM_URL || "https://open.bigmodel.cn/api/paas/v4/chat/completions";
const UPSTREAM_API_KEY = process.env.UPSTREAM_API_KEY || "";
const REQUEST_TIMEOUT_MS = Number.parseInt(process.env.REQUEST_TIMEOUT_MS || "30000", 10);

if (!UPSTREAM_API_KEY) {
  console.error("[Proxy] Missing UPSTREAM_API_KEY");
  process.exit(1);
}

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "snaplingo-proxy" });
});

app.post("/translate", async (req, res) => {
  const requestStart = Date.now();
  const requestId = `${requestStart}-${Math.random().toString(36).slice(2, 8)}`;
  console.log(`[Proxy][${requestId}] Incoming /translate request`);

  try {
    const { model, temperature, messages } = req.body || {};
    if (!model || !Array.isArray(messages) || messages.length === 0) {
      const totalMs = Date.now() - requestStart;
      console.warn(`[Proxy][${requestId}] Invalid request body in ${totalMs}ms`);
      return res.status(400).json({ error: { message: "Invalid request body" } });
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const upstreamStart = Date.now();

    const upstreamResponse = await fetch(UPSTREAM_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${UPSTREAM_API_KEY}`
      },
      body: JSON.stringify({
        model,
        temperature,
        messages
      }),
      signal: controller.signal
    });

    const upstreamMs = Date.now() - upstreamStart;
    console.log(`[Proxy][${requestId}] Upstream responded in ${upstreamMs}ms with status ${upstreamResponse.status}`);

    clearTimeout(timeoutId);
    const text = await upstreamResponse.text();

    if (!upstreamResponse.ok) {
      const message = text || `HTTP ${upstreamResponse.status}`;
      const totalMs = Date.now() - requestStart;
      console.warn(`[Proxy][${requestId}] Failed in ${totalMs}ms: ${message}`);
      return res.status(upstreamResponse.status).json({ error: { message } });
    }

    try {
      const payload = JSON.parse(text);
      const totalMs = Date.now() - requestStart;
      console.log(`[Proxy][${requestId}] Success in ${totalMs}ms`);
      return res.status(200).json(payload);
    } catch {
      const totalMs = Date.now() - requestStart;
      console.warn(`[Proxy][${requestId}] Invalid upstream JSON in ${totalMs}ms`);
      return res.status(502).json({ error: { message: "Invalid upstream response" } });
    }
  } catch (error) {
    if (error?.name === "AbortError") {
      const totalMs = Date.now() - requestStart;
      console.warn(`[Proxy][${requestId}] Upstream timeout in ${totalMs}ms`);
      return res.status(504).json({ error: { message: "Upstream timeout" } });
    }
    const totalMs = Date.now() - requestStart;
    console.error(`[Proxy][${requestId}] Request failed in ${totalMs}ms:`, error);
    return res.status(500).json({ error: { message: "Proxy internal error" } });
  }
});

app.listen(PORT, () => {
  console.log(`[Proxy] Listening on :${PORT}`);
});
