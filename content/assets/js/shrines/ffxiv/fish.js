/* FroggyFish v1.0 • Collection-only tracker.
   One game sync supplies caught IDs and collection progress.
   Powers both the homepage card and full fishing page. */
(() => {
  const API_FALLBACK = "https://froggyfish-live.theonlyfrogs.workers.dev/api/fish";

  function percent(caught, total) {
    const c = Number(caught), t = Number(total);
    return Number.isFinite(c) && Number.isFinite(t) && t > 0
      ? Math.max(0, Math.min(100, (c / t) * 100))
      : null;
  }

  function timeText(iso) {
    const date = new Date(iso || "");
    return Number.isFinite(date.getTime())
      ? new Intl.DateTimeFormat("en-GB", {
          timeZone: "Europe/London",
          day: "numeric", month: "short",
          hour: "2-digit", minute: "2-digit", hour12: false,
        }).format(date)
      : "not yet";
  }

  function text(root, selector, value) {
    const el = root.querySelector(selector);
    if (el) el.textContent = String(value);
  }

  function setBar(root, fraction) {
    const bar = root.querySelector("[data-fish-bar]");
    const track = root.querySelector(".ff-fish__track");
    if (bar) bar.style.width = `${fraction ?? 0}%`;
    if (track) {
      track.setAttribute("aria-valuenow", String(Math.round(fraction ?? 0)));
      track.setAttribute(
        "aria-valuetext",
        fraction == null ? "Progress not loaded" : `${fraction.toFixed(1)} percent caught`
      );
    }
  }

  function initialise(root) {
    let data = null;
    let working = false;
    const mode = root.dataset.froggyfish;
    const api = root.dataset.api || API_FALLBACK;

    function paint() {
      if (!data) return;

      const fraction = percent(data.caughtCount, data.totalBigFish);
      const caught = Number.isFinite(Number(data.caughtCount))
        ? Number(data.caughtCount) : null;
      const total = Number.isFinite(Number(data.totalBigFish))
        ? Number(data.totalBigFish) : null;
      const missing = Number.isFinite(Number(data.missingCount))
        ? Number(data.missingCount) : null;

      text(root, "[data-fish-caught]", caught ?? "—");
      text(root, "[data-fish-total]", total ?? "—");
      text(root, "[data-fish-missing]", missing ?? "—");
      text(root, "[data-fish-percent]",
        fraction == null ? "Waiting for Aggro…" :
          `${fraction.toFixed(1)}% caught · ${missing ?? "?"} remaining`
      );
      text(root, "[data-fish-sync]",
        data.lastSyncAt ? `🐸 Last synced ${timeText(data.lastSyncAt)}` :
          "Waiting for Aggro's first in-game sync…"
      );

      setBar(root, fraction);

      if (mode === "mini") {
        text(root, "[data-fish-mini-status]",
          fraction == null ? "waiting ♡" : "collection live ♡"
        );
        return;
      }

      text(root, "[data-fish-updated]",
        data.generatedAt ? `☁ Collection updated ${timeText(data.generatedAt)}` :
          "Collection status"
      );

      const status = root.querySelector("[data-fish-status]");
      if (status) {
        status.dataset.level = "ok";
        status.textContent = fraction == null
          ? "☁ Waiting for Aggro's first fishing sync ♡"
          : `✿ ${caught} of ${total} big fish caught · ${missing} still swimming ♡`;
      }
    }

    async function load() {
      if (working) return;
      working = true;

      const refresh = root.querySelector("[data-fish-refresh]");
      if (refresh) refresh.disabled = true;

      try {
        const response = await fetch(api, {
          cache: "no-store",
          headers: { Accept: "application/json" },
        });

        if (!response.ok) throw new Error(`FroggyFish API HTTP ${response.status}`);

        const nextData = await response.json();

        if (
          !nextData ||
          typeof nextData !== "object" ||
          !Array.isArray(nextData.caughtFishIds) ||
          !Number.isFinite(Number(nextData.totalBigFish))
        ) {
          throw new Error("Invalid FroggyFish collection response");
        }

        data = nextData;
        paint();

        if (mode === "full") {
          root.dispatchEvent(new CustomEvent("froggyfish:update", {
            detail: { data },
          }));
        }
      } catch (error) {
        console.warn("FroggyFish:", error);

        if (mode === "mini") {
          text(root, "[data-fish-mini-status]", "offline");
          if (!data) {
            text(root, "[data-fish-next-name]", "Pond connection unavailable");
          }
        } else {
          const status = root.querySelector("[data-fish-status]");
          if (status) {
            status.dataset.level = "error";
            status.textContent =
              "💗 Couldn't refresh Aggro's fishing collection. Please try again in a moment.";
          }
        }
      } finally {
        working = false;
        if (refresh) refresh.disabled = false;
      }
    }

    root.querySelector("[data-fish-refresh]")?.addEventListener("click", load);
    load();
    window.setInterval(load, 5 * 60000);
  }

  if (typeof document !== "undefined") {
    document.querySelectorAll("[data-froggyfish]").forEach(initialise);
  }
})();
