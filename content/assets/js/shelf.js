// Search, filter, sort and "take it off the shelf" for the CD, DVD and game shelves.
// Each <li> carries: data-title, data-sub, data-find (extra search words), data-facts ([[name, value]]),
// data-rating, data-text, data-link, plus anything a sort or filter needs.
window.pondShelf = (shelf) => {
  const dialog = document.querySelector("[data-shelf-dialog]");
  const list = shelf.querySelector("[data-shelf-items]");
  const find = shelf.querySelector("[data-shelf-find]");
  const sort = shelf.querySelector("[data-shelf-sort]");
  const filters = [...shelf.querySelectorAll("[data-shelf-filter]")];
  const count = shelf.querySelector("[data-shelf-count]");
  const items = [...list.children];
  let open = null;

  const plain = (text = "") => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const byText = (key) => (a, b) => a.dataset[key].replace(/^(the|a) /i, "").localeCompare(b.dataset[key].replace(/^(the|a) /i, ""));
  const year = (item) => Number(item.dataset.year) || 0;
  const orders = {
    shelf: (a, b) => items.indexOf(a) - items.indexOf(b),
    added: (a, b) => new Date(b.dataset.added) - new Date(a.dataset.added),
    sub: (a, b) => byText("sub")(a, b) || year(a) - year(b) || byText("title")(a, b),
    title: byText("title"),
    new: (a, b) => year(b) - year(a),
    old: (a, b) => (year(a) || 9999) - (year(b) || 9999),
    rating: (a, b) => (Number(b.dataset.rating) || 0) - (Number(a.dataset.rating) || 0) || byText("title")(a, b),
  };

  const visible = () => [...list.children].filter((item) => !item.hidden);
  function search() {
    const words = plain(find.value).split(/\s+/).filter(Boolean);
    const active = filters.filter((filter) => filter.value);
    for (const item of items) {
      const text = plain(`${item.dataset.title} ${item.dataset.sub} ${item.dataset.find || ""}`);
      item.hidden = !words.every((word) => text.includes(word)) || !active.every((filter) => item.dataset[filter.dataset.shelfFilter].split("|").includes(filter.value));
    }
    const shown = visible().length;
    count.textContent = words.length || active.length ? (shown ? `${shown} of ${items.length} found` : "nothing like that on the shelf!") : "";
  }

  function show(item) {
    open = item;
    const { title, sub, rating, facts, text, link } = item.dataset;
    const slot = (name) => dialog.querySelector(`[data-case="${name}"]`);
    slot("image").src = item.querySelector("img").src;
    slot("title").textContent = title;
    slot("sub").textContent = sub;
    slot("rating").textContent = Number(rating) ? "★".repeat(rating) + "☆".repeat(5 - rating) : "";
    slot("facts").replaceChildren(...JSON.parse(facts || "[]").filter(([, value]) => value && value !== "N/A").map(([name, value]) => {
      const row = document.createElement("tr");
      const head = document.createElement("th");
      head.scope = "row";
      head.textContent = name;
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(head, cell);
      return row;
    }));
    if (slot("text")) slot("text").textContent = text || "";
    if (slot("link")) { slot("link").hidden = !link; slot("link").href = link || "#"; }
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function step(by) {
    const shown = visible();
    show(shown[(shown.indexOf(open) + by + shown.length) % shown.length]);
  }

  find.addEventListener("input", search);
  find.form.addEventListener("submit", (event) => event.preventDefault());
  filters.forEach((filter) => filter.addEventListener("change", search));
  const arrange = () => list.append(...[...items].sort(orders[sort.value]));
  sort?.addEventListener("change", arrange);
  if (sort) arrange();
  search();
  if (!dialog) return;

  list.addEventListener("click", (event) => {
    if (event.target.closest("[data-shelf-open]")) show(event.target.closest("li"));
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog || event.target.closest("[data-shelf-close]")) dialog.close();
    const button = event.target.closest("[data-shelf-step]");
    if (button) step(Number(button.dataset.shelfStep));
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "ArrowRight") step(1);
  });
  dialog.addEventListener("close", () => open?.querySelector("button").focus({ preventScroll: true }));
};
document.querySelectorAll("[data-shelf]:not([data-shelf-wait])").forEach(window.pondShelf);
