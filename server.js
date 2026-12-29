const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const ENV_FILE = path.join(ROOT, ".env-API");

function readApiKey() {
  const envKey = (process.env.GROQ_API_KEY || "").trim();
  if (envKey) return envKey;
  if (fs.existsSync(ENV_FILE)) {
    const fileKey = fs.readFileSync(ENV_FILE, "utf8").trim();
    if (fileKey) return fileKey;
  }
  throw new Error("GROQ_API_KEY environment variable or .env-API file is missing");
}

function send(res, status, data, type = "application/json") {
  res.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": "no-store",
  });
  res.end(typeof data === "string" ? data : JSON.stringify(data));
}

async function generateCode(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  const prompt = String(body.prompt || "").trim();

  if (!prompt) throw new Error("Prompt is required");

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${readApiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content: "You are an expert frontend developer. Return one complete HTML document only. Include CSS in a style tag and JavaScript in a script tag. Do not use markdown fences or explanations. Make the result responsive and polished.",
        },
        { role: "user", content: prompt },
      ],
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || `Groq request failed (${response.status})`);
  }

  const code = data.choices?.[0]?.message?.content;
  if (!code) throw new Error("Groq returned no code");
  return code.replace(/^```(?:html)?\s*/i, "").replace(/```\s*$/, "").trim();
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  if (request.method === "POST" && url.pathname === "/api/generate") {
    try {
      const code = await generateCode(request);
      send(response, 200, { code });
    } catch (error) {
      send(response, 500, { error: error.message });
    }
    return;
  }

  if (request.method === "GET" && url.pathname === "/") {
    const html = fs.readFileSync(path.join(ROOT, "index.html"));
    send(response, 200, html, "text/html; charset=utf-8");
    return;
  }

  send(response, 404, { error: "Not found" });
});

server.listen(PORT, () => {
  console.log(`AI Code Editor running at http://localhost:${PORT}`);
});
