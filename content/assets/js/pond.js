// Visitor counter + guestbook. Both talk to worker/index.js.
(() => {
  const api = async (path, options) => {
    const res = await fetch(path, options);
    if (!(res.headers.get("content-type") || "").includes("json")) throw new Error("no api here");
    const data = await res.json();
    if (!res.ok) throw Object.assign(new Error(data.error), { friendly: data.error });
    return data;
  };
  const make = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };

  // ---- you are frog no. ----
  const counter = document.querySelector("[data-count]");
  if (counter) {
    let seen = false;
    try { seen = sessionStorage.getItem("counted") === "1"; } catch {}
    api("/api/hits", { method: seen ? "GET" : "POST" })
      .then(({ count }) => {
        counter.textContent = String(count).padStart(6, "0");
        try { sessionStorage.setItem("counted", "1"); } catch {}
      })
      .catch(() => {});
  }

  // ---- guestbook ----
  const entry = (item) => {
    const box = make("article", "", "entry");
    const head = make("header");
    const name = make(item.site ? "a" : "b", item.name);
    if (item.site) { name.href = item.site; name.rel = "nofollow ugc noopener"; }
    head.append(name, " ", make("time", item.date));
    box.append(head, make("p", item.message));
    return box;
  };
  document.querySelectorAll("[data-guestbook]").forEach((list) => {
    const limit = Number(list.dataset.guestbook);
    const load = async (before) => {
      const { entries, more } = await api(`/api/guestbook?limit=${limit}${before ? `&before=${before}` : ""}`);
      if (!before) list.replaceChildren();
      if (!before && !entries.length) list.append(make("p", "no croaks yet, be the first!"));
      list.append(...entries.map(entry));
      if (more && "more" in list.dataset) {
        const button = make("button", "Older croaks", "btn");
        button.style.marginTop = "10px";
        button.onclick = () => { button.disabled = true; load(entries.at(-1).id).then(() => button.remove(), () => { button.disabled = false; }); };
        list.append(button);
      }
    };
    load().catch(() => list.replaceChildren(make("p", "the guestbook is having a nap, try again later")));
  });

  const form = document.querySelector("[data-guestbook-form]");
  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const note = form.querySelector("[data-guestbook-note]");
    const button = form.querySelector("button");
    button.disabled = true;
    note.textContent = "sending...";
    try {
      await api("/api/guestbook", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      form.reset();
      note.textContent = "thank u!! your croak will show up once I've read it ♡";
    } catch (error) {
      note.textContent = error.friendly || "that didn't send, sorry! try again in a bit";
    }
    button.disabled = false;
  });
})();
