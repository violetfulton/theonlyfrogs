// Approve or delete guestbook messages. The key is only kept in this tab's memory.
(() => {
  const form = document.querySelector("[data-admin-form]");
  const list = document.querySelector("[data-admin-list]");
  const note = document.querySelector("[data-admin-note]");
  let key = "";
  const call = async (method, path) => {
    const res = await fetch(path, { method, headers: { authorization: `Bearer ${key}` } });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  };
  const show = async () => {
    const { entries } = await call("GET", "/api/admin/guestbook");
    note.textContent = entries.length ? "" : "nothing waiting ♡";
    list.replaceChildren(...entries.map((item) => {
      const box = document.createElement("article");
      box.className = "entry";
      const head = document.createElement("header");
      head.textContent = `${item.name} · ${item.date}${item.site ? ` · ${item.site}` : ""}${item.approved ? " · showing" : " · WAITING"}`;
      const text = document.createElement("p");
      text.textContent = item.message;
      box.append(head, text);
      const add = (label, method) => {
        const button = document.createElement("button");
        button.className = "btn";
        button.textContent = label;
        button.onclick = async () => {
          if (method === "DELETE" && button.textContent !== "Really delete?") { button.textContent = "Really delete?"; return; }
          try { await call(method, `/api/admin/guestbook/${item.id}`); await show(); } catch (error) { note.textContent = error.message; }
        };
        box.append(button);
      };
      if (!item.approved) add("Approve", "POST");
      add("Delete", "DELETE");
      return box;
    }));
  };
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    key = form.key.value;
    list.replaceChildren();
    try { await show(); } catch (error) { note.textContent = error.message || "couldn't reach the guestbook"; }
  });
})();
