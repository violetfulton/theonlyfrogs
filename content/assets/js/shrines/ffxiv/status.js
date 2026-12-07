/* Live FFXIV status card. Reads the froggy-status Worker; text only, no HTML injection. */
(() => {
  const ACTIVITY = {
    "in a duty": "⚔️ in a duty right now (I'll be out soon!)",
    "crafting": "🔨 crafting",
    "gathering": "🌿 gathering",
    "fishing": "🎣 fishing",
    "afk": "💤 away from keyboard",
  };

  function ago(iso, now = Date.now()) {
    const t = Date.parse(iso || "");
    if (!Number.isFinite(t)) return null;
    const m = Math.max(0, Math.round((now - t) / 60000));
    if (m < 1) return "just now";
    if (m < 60) return `${m} min ago`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
    const d = Math.round(h / 24);
    return `${d} day${d === 1 ? "" : "s"} ago`;
  }

  function describe(s, now = Date.now()) {
    if (!s || s.online !== true) {
      const seen = ago(s?.lastSeen, now);
      return { state: "offline", headline: "Not in Eorzea right now", detail: seen ? `Last seen ${seen}` : null, hello: false };
    }
    const where = [s.world && s.dataCenter ? `${s.world} (${s.dataCenter})` : s.world, s.activity === "in a duty" ? null : s.zone].filter(Boolean).join(" · ");
    const who = [s.job, s.level ? `Lv ${s.level}` : null].filter(Boolean).join(" ");
    const doing = s.activity === "in a duty" && s.duty ? `⚔️ in ${s.duty}` : ACTIVITY[s.activity];
    return {
      state: "online",
      headline: s.name ? `${s.name} is online!` : "I'm online in FFXIV!",
      detail: [where, who, doing].filter(Boolean).join(" · ") || null,
      hello: s.activity !== "in a duty" && s.activity !== "afk",
    };
  }

  function initialise(root) {
    const api = root.dataset.api;
    const headline = root.querySelector("[data-status-headline]");
    const detail = root.querySelector("[data-status-detail]");
    const hello = root.querySelector("[data-status-hello]");
    let last = null;

    const paint = () => {
      if (!last) return;
      const view = describe(last);
      root.dataset.state = view.state;
      headline.textContent = view.headline;
      detail.textContent = view.detail || "";
      detail.hidden = !view.detail;
      hello.hidden = !view.hello;
    };

    async function load() {
      try {
        const res = await fetch(api, { cache: "no-store", headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        last = await res.json();
        paint();
      } catch (error) {
        console.warn("FFXIV status:", error);
        if (!last) { root.dataset.state = "offline"; headline.textContent = "Couldn't check right now"; }
      }
    }

    load();
    setInterval(paint, 60000); // keeps "last seen" fresh
    setInterval(() => { if (!document.hidden) load(); }, 60000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { describe, ago };
  if (typeof document !== "undefined") document.querySelectorAll("[data-ff-status]").forEach(initialise);
})();
