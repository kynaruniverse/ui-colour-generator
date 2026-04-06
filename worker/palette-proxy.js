export default {
  async fetch(request) {
    const url = new URL(request.url);
    const target = url.searchParams.get("url");

    if (!target) {
      return json({ error: "Missing url query parameter" }, 400);
    }

    let targetUrl;
    try {
      targetUrl = new URL(target);
    } catch {
      return json({ error: "Invalid target URL" }, 400);
    }

    try {
      const response = await fetch(targetUrl.toString(), {
        headers: {
          "User-Agent": "PaletteForgeBot/1.0"
        }
      });

      const html = await response.text();

      const colors = extractHexColors(html);
      const deduped = [...new Set(colors)].slice(0, 8);

      return json({
        ok: true,
        colors: deduped.length ? deduped : ["#4f46e5", "#14b8a6", "#f97316", "#0f172a", "#f8fafc"]
      });
    } catch (error) {
      return json({ error: "Failed to fetch target site" }, 500);
    }
  }
};

function extractHexColors(html) {
  const matches = html.match(/#([0-9a-fA-F]{6})\b/g) || [];
  const scored = matches
    .map(hex => hex.toLowerCase())
    .filter(hex => !["#000000", "#ffffff"].includes(hex));

  const counts = new Map();
  for (const hex of scored) {
    counts.set(hex, (counts.get(hex) || 0) + 1);
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([hex]) => hex);
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "Content-Type"
    }
  });
}
