// The live bits of theonlyfrogs.com: visitor counter, guestbook and game shelf.
// Every other address is served straight from public/.

const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

const hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
const sha = async (text) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));

async function isAdmin(request, env) {
  if (!env.GUESTBOOK_KEY) return false;
  const given = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
  // comparing hashes keeps the check the same length whatever is sent
  return (await sha(given)) === (await sha(env.GUESTBOOK_KEY));
}

function cleanSite(value) {
  const text = String(value ?? "").trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    return /^https?:$/.test(url.protocol) && url.href.length <= 200 ? url.href : undefined;
  } catch {
    return undefined;
  }
}

async function sign(request, env) {
  if (!env.GUESTBOOK_KEY) return json({ error: "the guestbook isn't open yet" }, 503);
  if (Number(request.headers.get("content-length")) > 10000) return json({ error: "that's a bit too long!" }, 413);

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return json({ error: "that didn't look right" }, 400);
  if (body.email) return json({ ok: true }); // only bots fill in the hidden box

  const name = String(body.name ?? "").trim();
  const message = String(body.message ?? "").trim();
  const site = cleanSite(body.site);
  if (!name || !message) return json({ error: "I need a name and a message!" }, 400);
  if (name.length > 40 || message.length > 1000) return json({ error: "that's a bit too long!" }, 400);
  if (site === undefined) return json({ error: "your website should start with https://" }, 400);

  const now = Date.now();
  const day = Math.floor(now / 86400000);
  const who = await sha(`${env.GUESTBOOK_KEY}:${day}:${request.headers.get("cf-connecting-ip") || "local"}`);
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM guestbook_limit WHERE who = ? AND at > ?")
    .bind(who, now - 3600000).first("n");
  if (recent >= 3) return json({ error: "slow down froggy! try again in an hour" }, 429);

  await env.DB.batch([
    env.DB.prepare("DELETE FROM guestbook_limit WHERE at < ?").bind(now - 86400000),
    env.DB.prepare("INSERT INTO guestbook_limit (who, at) VALUES (?, ?)").bind(who, now),
    env.DB.prepare("INSERT INTO guestbook (name, site, message) VALUES (?, ?, ?)").bind(name, site, message),
  ]);
  return json({ ok: true }, 201);
}

async function read(url, env) {
  const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit"), 10) || 20, 1), 50);
  const before = parseInt(url.searchParams.get("before"), 10) || Number.MAX_SAFE_INTEGER;
  const { results } = await env.DB.prepare(
    "SELECT id, name, site, message, date(created_at) AS date FROM guestbook WHERE approved = 1 AND id < ? ORDER BY id DESC LIMIT ?",
  ).bind(before, limit + 1).all();
  return json({ entries: results.slice(0, limit), more: results.length > limit });
}

async function admin(request, url, env) {
  if (!(await isAdmin(request, env))) return json({ error: "that key isn't right" }, 401);
  const id = url.pathname.match(/^\/api\/admin\/guestbook\/(\d+)$/)?.[1];
  if (!id && request.method === "GET") {
    const { results } = await env.DB.prepare(
      "SELECT id, name, site, message, approved, date(created_at) AS date FROM guestbook ORDER BY approved, id DESC LIMIT 100",
    ).all();
    return json({ entries: results });
  }
  if (id && request.method === "POST") {
    await env.DB.prepare("UPDATE guestbook SET approved = 1 WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }
  if (id && request.method === "DELETE") {
    await env.DB.prepare("DELETE FROM guestbook WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }
  return json({ error: "nope" }, 405);
}

// ---- game shelf: read straight from the Google Sheet, so new games show up by themselves ----
const SHELF_FOR = 300; // seconds before looking at the sheet again

function parseCsv(text) {
  const rows = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const row = rows[rows.length - 1];
    if (quoted) {
      if (char !== '"') row[row.length - 1] += char;
      else if (text[i + 1] === '"') { row[row.length - 1] += '"'; i += 1; }
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ",") row.push("");
    else if (char === "\n") rows.push([""]);
    else if (char !== "\r") row[row.length - 1] += char;
  }
  return rows;
}

async function games(url, env, ctx) {
  const cache = caches.default;
  const tab = url.searchParams.get("shelf") === "digital" ? "Digital" : "Physical"; // the two tabs in the sheet
  const freshKey = new URL(`/api/games?shelf=${tab}`, url).href;
  const savedKey = new URL(`/api/games?shelf=${tab}&last-good`, url).href;
  const fresh = await cache.match(freshKey);
  if (fresh) return json(await fresh.json());

  const sheet = `https://docs.google.com/spreadsheets/d/${env.GAMES_SHEET}/gviz/tq?tqx=out:csv&sheet=${tab}&headers=1`;
  try {
    const res = await fetch(sheet);
    if (!res.ok || !(res.headers.get("content-type") || "").includes("csv")) throw new Error(`sheet said ${res.status}`);
    const [head, ...rows] = parseCsv(await res.text());
    const column = (name) => head.findIndex((cell) => cell.trim().toLowerCase() === name);
    const [title, platform, status, favourite] = ["title", "console", "status", "favourite"].map(column);
    if (title < 0 || platform < 0) throw new Error("the sheet's headings have changed");
    const cell = (row, index) => (row[index] || "").trim();
    const list = rows
      .map((row) => ({ title: cell(row, title), platform: cell(row, platform) || "Other", status: cell(row, status), favourite: /^true$/i.test(cell(row, favourite)) }))
      .filter((game) => game.title)
      .sort((a, b) => a.title.replace(/^the /i, "").localeCompare(b.title.replace(/^the /i, "")));
    const answer = (seconds) => Response.json({ games: list }, { headers: { "cache-control": `public, max-age=${seconds}` } });
    ctx.waitUntil(Promise.all([cache.put(freshKey, answer(SHELF_FOR)), cache.put(savedKey, answer(30 * 86400))]));
    return json({ games: list });
  } catch (error) {
    console.error(error);
    const saved = await cache.match(savedKey); // the last list that worked
    return saved ? json(await saved.json()) : json({ error: "couldn't reach the shelf" }, 502);
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);

    // other websites can't post on a visitor's behalf
    const origin = request.headers.get("origin");
    if (request.method !== "GET" && origin && origin !== url.origin) return json({ error: "nope" }, 403);

    try {
      if (url.pathname === "/api/hits") {
        const sql = request.method === "POST"
          ? "UPDATE counter SET hits = hits + 1 WHERE id = 1 RETURNING hits"
          : "SELECT hits FROM counter WHERE id = 1";
        return json({ count: await env.DB.prepare(sql).first("hits") });
      }
      if (url.pathname === "/api/guestbook") {
        if (request.method === "GET") return await read(url, env);
        if (request.method === "POST") return await sign(request, env);
      }
      if (url.pathname === "/api/games" && request.method === "GET") return await games(url, env, ctx);
      if (url.pathname.startsWith("/api/admin/guestbook")) return await admin(request, url, env);
      return json({ error: "nothing here" }, 404);
    } catch (error) {
      console.error(error);
      return json({ error: "the pond is having a wobble, try again later" }, 500);
    }
  },
};
