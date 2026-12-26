// Sofi: opening a card from the showcase, and the big list of everything I own.
const make = (tag, text) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
};
const plain = (text = "") => String(text).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// ---- the showcase ----
const box = document.querySelector("[data-case-box]");
const cards = [...document.querySelectorAll("[data-card]")];
const slot = (name) => box.querySelector(`[data-slot="${name}"]`);
let open = null;

function show(card) {
  open = card;
  const { name, series, facts, note, heart } = card.dataset;
  slot("art").replaceChildren(card.firstElementChild.cloneNode(true));
  slot("art").querySelectorAll("img").forEach((image) => { image.loading = "eager"; });
  slot("name").textContent = heart ? `${name} ♥` : name;
  slot("series").textContent = series;
  slot("note").textContent = note ? `“${note}”` : "";
  slot("facts").replaceChildren(...JSON.parse(facts).filter(([, value]) => value).map(([label, value]) => {
    const row = make("tr");
    const head = make("th", label);
    head.scope = "row";
    row.append(head, make("td", value));
    return row;
  }));
  box.querySelector("[data-copied]").textContent = "";
  if (!box.open) box.showModal();
  box.scrollTop = 0;
}
const step = (by) => show(cards[(cards.indexOf(open) + by + cards.length) % cards.length]);

cards.forEach((card) => card.addEventListener("click", () => show(card)));
box.addEventListener("click", async (event) => {
  if (event.target === box || event.target.closest("[data-close]")) box.close();
  const arrow = event.target.closest("[data-step]");
  if (arrow) step(Number(arrow.dataset.step));
  if (event.target.closest("[data-copy]")) {
    const command = `sv ${open.dataset.code}`;
    const said = box.querySelector("[data-copied]");
    try {
      await navigator.clipboard.writeText(command);
      said.textContent = "copied!";
    } catch {
      said.textContent = command;
    }
  }
});
box.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") step(-1);
  if (event.key === "ArrowRight") step(1);
});
box.addEventListener("close", () => open?.focus({ preventScroll: true }));

const draw = document.querySelector("[data-draw]");
if (cards.length) {
  draw.hidden = false;
  draw.addEventListener("click", () => show(cards[Math.floor(Math.random() * cards.length)]));
}

// ---- everything I own ----
(async () => {
  const everything = document.querySelector("[data-everything]");
  const tools = everything.querySelector("[data-tools]");
  const find = everything.querySelector("#sofi-find");
  const letters = everything.querySelector(".letters");
  const count = everything.querySelector("[data-found]");
  const list = everything.querySelector("[data-list]");
  const MOST = 60; // series to draw at once while searching

  let all;
  try {
    const res = await fetch("/sofi/list.json");
    if (!res.ok) throw new Error(res.status);
    all = (await res.json()).map(([name, owned]) => {
      const first = plain(name).replace(/^(the|a|an) /, "").charAt(0).toUpperCase();
      return { name, owned, letter: /[A-Z]/.test(first) ? first : "#", find: plain(name), finds: owned.map(([character, , code]) => `${plain(character)} ${code}`) };
    });
  } catch {
    count.textContent = "the box fell over! try refreshing.";
    return;
  }

  function table(owned) {
    const node = make("table");
    node.className = "owned";
    node.append(...owned.map(([character, gen, code, special]) => {
      const row = make("tr");
      const name = make("th", special ? `★ ${character}` : character);
      name.scope = "row";
      row.append(name, make("td", gen ? `gen ${gen}` : "gen ?"), make("td", code));
      return row;
    }));
    return node;
  }
  function shelf({ name, owned }, opened) {
    const node = make("details");
    const head = make("summary", `${name} `);
    head.append(make("span", `(${owned.length})`));
    node.append(head);
    // the rows are only made when a series is opened, so a long list doesn't slow the page down
    node.addEventListener("toggle", () => { if (node.open && !node.querySelector("table")) node.append(table(owned)); });
    if (opened) node.open = true;
    return node;
  }

  let letter = "top";
  function draw() {
    const words = plain(find.value).split(/\s+/).filter(Boolean);
    letters.querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", String(!words.length && button.dataset.letter === letter)));
    if (!words.length) {
      const shown = letter === "top" ? [...all].sort((a, b) => b.owned.length - a.owned.length).slice(0, 20) : all.filter((series) => series.letter === letter);
      count.textContent = letter === "top" ? "my 20 biggest series. pick a letter for the rest, ★ means it's on show up there." : `${shown.length} series under ${letter}`;
      list.replaceChildren(...shown.map((series) => shelf(series)));
      return;
    }
    const found = [];
    for (const series of all) {
      const owned = series.owned.filter((card, i) => words.every((word) => series.find.includes(word) || series.finds[i].includes(word)));
      if (owned.length) found.push({ name: series.name, owned });
    }
    const total = found.reduce((sum, series) => sum + series.owned.length, 0);
    count.textContent = total
      ? `yes! ${total.toLocaleString("en-GB")} ${total === 1 ? "card" : "cards"} in ${found.length} series${found.length > MOST ? ` (showing the first ${MOST})` : ""}`
      : "nothing like that on the list!";
    list.replaceChildren(...found.slice(0, MOST).map((series) => shelf(series, total <= 100)));
  }

  for (const name of ["top", ...new Set(all.map((series) => series.letter).sort())]) {
    const button = make("button", name === "top" ? "★ biggest" : name);
    button.type = "button";
    button.dataset.letter = name;
    button.addEventListener("click", () => { letter = name; find.value = ""; draw(); });
    letters.append(button);
  }
  let wait;
  find.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(draw, 120); });
  tools.addEventListener("submit", (event) => event.preventDefault());
  tools.hidden = false;
  draw();
})();
