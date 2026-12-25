// Search, sort and "take it out of its case" for the CD shelf.
(() => {
  const shelf = document.querySelector("[data-shelf]");
  const dialog = document.querySelector("[data-shelf-dialog]");
  if (!shelf || !dialog) return;

  const list = shelf.querySelector("[data-shelf-items]");
  const find = shelf.querySelector("[data-shelf-find]");
  const sort = shelf.querySelector("[data-shelf-sort]");
  const count = shelf.querySelector("[data-shelf-count]");
  const items = [...list.children];
  let open = null;

  const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const byText = (key) => (a, b) => a.dataset[key].replace(/^the /i, "").localeCompare(b.dataset[key].replace(/^the /i, ""));
  const year = (item) => Number(item.dataset.year) || 0;
  const orders = {
    shelf: (a, b) => items.indexOf(a) - items.indexOf(b),
    added: (a, b) => new Date(b.dataset.added) - new Date(a.dataset.added),
    artist: (a, b) => byText("artist")(a, b) || year(a) - year(b),
    title: byText("title"),
    new: (a, b) => year(b) - year(a),
    old: (a, b) => (year(a) || 9999) - (year(b) || 9999),
  };

  const visible = () => [...list.children].filter((item) => !item.hidden);
  function search() {
    const words = plain(find.value).split(/\s+/).filter(Boolean);
    for (const item of items) {
      const { title, artist, genre, year: released } = item.dataset;
      const text = plain(`${title} ${artist} ${genre} ${released}`);
      item.hidden = !words.every((word) => text.includes(word));
    }
    const shown = visible().length;
    count.textContent = words.length ? (shown ? `${shown} of ${items.length} found` : "nothing like that on the shelf!") : "";
  }

  function show(item) {
    open = item;
    const { title, artist, rating, year: released, genre, label, addedLabel } = item.dataset;
    const slot = (name) => dialog.querySelector(`[data-case="${name}"]`);
    slot("image").src = item.querySelector("img").src;
    slot("title").textContent = title;
    slot("artist").textContent = `by ${artist}`;
    slot("rating").textContent = rating ? "★".repeat(rating) + "☆".repeat(5 - rating) : "";
    const facts = [["Released", released], ["Genre", genre], ["Label", label], ["On my shelf", addedLabel && `since ${addedLabel}`]];
    slot("facts").replaceChildren(...facts.filter(([, value]) => value && value !== "N/A").map(([name, value]) => {
      const row = document.createElement("tr");
      const head = document.createElement("th");
      head.scope = "row";
      head.textContent = name;
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(head, cell);
      return row;
    }));
    if (!dialog.open) dialog.showModal();
  }
  function step(by) {
    const shown = visible();
    show(shown[(shown.indexOf(open) + by + shown.length) % shown.length]);
  }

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
  find.addEventListener("input", search);
  find.form.addEventListener("submit", (event) => event.preventDefault());
  sort.addEventListener("change", () => list.append(...[...items].sort(orders[sort.value])));
  search();
})();
