async function readRequestBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body.trim()) {
    return JSON.parse(req.body);
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const apiKey = (process.env.GROQ_API_KEY || "").trim();
    if (!apiKey) {
      return res.status(500).json({ error: "GROQ_API_KEY is not configured on the server" });
    }

    const body = await readRequestBody(req);
    const prompt = String(body.prompt || "").trim();
    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content:
              "You are an expert frontend developer. Return one complete HTML document only. Include CSS in a style tag and JavaScript in a script tag. Do not use markdown fences or explanations. Make the result responsive and polished.",
          },
          { role: "user", content: prompt },
        ],
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      return res
        .status(response.status)
        .json({ error: data.error?.message || `Groq request failed (${response.status})` });
    }

    const rawCode = data.choices?.[0]?.message?.content;
    if (!rawCode) {
      return res.status(500).json({ error: "Groq returned no code" });
    }

    const code = rawCode
      .replace(/^```(?:html)?\s*/i, "")
      .replace(/```\s*$/, "")
      .trim();

    return res.status(200).json({ code });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Generation failed" });
  }
};
