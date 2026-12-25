// Pokémon shrine: flicking through the PC boxes, and the pokédex filters.
const plain = (text = "") => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const pc = document.querySelector("[data-pc]");
if (pc) {
  const find = pc.querySelector("#pc-find");
  const game = pc.querySelector("#pc-game");
  const summary = pc.querySelector("[data-pc-summary]");
  const results = pc.querySelector("[data-results]");
  const boxes = [...pc.querySelectorAll("[data-box]")];
  const mons = [...pc.querySelectorAll("[data-box] li button")];
  const homes = new Map(mons.map((mon) => [mon.parentElement, mon.closest("ul")]));
  let current = 0;

  function show(mon) {
    mons.forEach((other) => other.setAttribute("aria-pressed", other === mon));
    const slot = (name) => summary.querySelector(`[data-mon="${name}"]`);
    const { number, name, species, gender, notes, facts } = mon.dataset;
    slot("image").src = mon.querySelector("img").src;
    slot("number").textContent = number;
    slot("name").textContent = name;
    slot("species").textContent = species;
    slot("notes").textContent = notes ? `“${notes}”` : "";
    slot("gender").textContent = { Female: "♀", Male: "♂" }[gender] || "";
    slot("gender").className = gender.toLowerCase();
    slot("facts").replaceChildren(...JSON.parse(facts).filter(([, value]) => value).map(([label, value]) => {
      const row = document.createElement("tr");
      const head = document.createElement("th");
      head.scope = "row";
      head.textContent = label;
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(head, cell);
      return row;
    }));
    summary.hidden = false;
  }

  function open(index) {
    current = (index + boxes.length) % boxes.length;
    boxes.forEach((box, i) => { box.hidden = i !== current; });
  }

  function search() {
    const words = plain(find.value).split(/\s+/).filter(Boolean);
    for (const [item, home] of homes) home.append(item); // everyone back in their own box
    results.hidden = !words.length && !game.value;
    if (results.hidden) return open(current);
    const found = [...homes.keys()].filter((item) => {
      const mon = item.firstElementChild;
      const text = plain(`${mon.dataset.name} ${mon.dataset.species} ${mon.dataset.gender} ${mon.dataset.notes} ${JSON.parse(mon.dataset.facts).map(([, value]) => value).join(" ")}`);
      return words.every((word) => text.includes(word)) && (!game.value || mon.dataset.game === game.value);
    });
    boxes.forEach((box) => { box.hidden = true; });
    results.querySelector("ul").append(...found);
    results.querySelector("[data-results-title]").textContent = found.length ? `${found.length} found` : "no one in here!";
  }

  pc.querySelector("[data-pc-tools]").hidden = false;
  pc.querySelectorAll("[data-pc-step]").forEach((button) => {
    button.hidden = boxes.length < 2;
    button.addEventListener("click", () => {
      open(current + Number(button.dataset.pcStep));
      boxes[current].querySelector(`[data-pc-step="${button.dataset.pcStep}"]`).focus();
    });
  });
  mons.forEach((mon) => mon.addEventListener("click", () => show(mon)));
  find.addEventListener("input", search);
  find.form.addEventListener("submit", (event) => event.preventDefault());
  game.addEventListener("change", search);
  if (mons.length) show(mons[0]);
  search();
}

const dex = document.querySelector("[data-dex]");
if (dex) {
  const find = dex.querySelector("#dex-find");
  const gen = dex.querySelector("#dex-gen");
  const only = dex.querySelector("#dex-show");
  const gens = [...dex.querySelectorAll("[data-gen]")];
  const wanted = new URLSearchParams(location.search).get("list");

  function filter() {
    const word = plain(find.value).trim();
    let count = 0;
    let caught = 0;
    for (const group of gens) {
      let shown = 0;
      const open = word || !gen.value || group.dataset.gen === gen.value; // searching looks in every gen
      for (const mon of group.querySelectorAll("li")) {
        const match = open
          && plain(mon.dataset.find).includes(word)
          && (!only.value || mon.classList.contains(only.value) || mon.dataset.lists.split(" ").includes(only.value));
        mon.hidden = !match;
        if (match) shown += 1;
        if (match && mon.classList.contains("caught")) caught += 1;
      }
      group.hidden = !shown;
      count += shown;
    }
    dex.querySelector("[data-dex-count]").textContent = count ? `${caught} caught out of the ${count} shown` : "no Pokémon like that here!";
  }

  dex.querySelector("[data-dex-tools]").hidden = false;
  if (wanted && [...only.options].some((option) => option.value === wanted)) {
    only.value = wanted;
    gen.value = "";
  }
  only.addEventListener("change", () => { if (only.value && !["caught", "missing"].includes(only.value)) gen.value = ""; });
  find.addEventListener("input", filter);
  gen.addEventListener("change", filter);
  only.addEventListener("change", filter);
  filter();
}
