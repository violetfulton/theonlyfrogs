// Fills the game shelf from the Google Sheet (through /api/games) and matches up the covers.
(async () => {
  const shelf = document.querySelector("[data-games]");
  const list = shelf.querySelector("[data-shelf-items]");
  const note = shelf.querySelector("[data-games-note]");
  const total = document.querySelector("[data-games-total]");
  const make = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  // same naming as content/_scripts/fetchGameCovers.mjs
  const slug = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  // so "Legend of Zelda: X [Nintendo Selects]" still finds "The Legend of Zelda: X"
  const loose = (title) => slug(title.replace(/\[.*?\]/g, "")).replace(/-(s|t|re|ll)(?=-|$)/g, "$1").replace(/^the-/, "");

  try {
    const [shelfRes, coverRes] = await Promise.all([fetch(`/api/games?shelf=${shelf.dataset.games}`), fetch("/games/covers.json")]);
    if (!shelfRes.ok) throw new Error(`shelf ${shelfRes.status}`);
    const { games } = await shelfRes.json();
    const covers = coverRes.ok ? await coverRes.json() : {};
    const byTitle = new Map(); // any console will do if there's no cover for the right one
    for (const [key, file] of Object.entries(covers)) {
      const [platform, title] = key.split(/--(.*)/);
      byTitle.set(loose(title), file);
      byTitle.set(`${platform}--${loose(title)}`, file);
    }
    const coverFor = ({ title, platform }) => covers[`${slug(platform)}--${slug(title)}`] || byTitle.get(`${slug(platform)}--${loose(title)}`) || byTitle.get(loose(title));

    // a game on several consoles ("PC / PlayStation 5") shows under each one, but doesn't add its own entry to the list
    const on = (game) => game.platform.split(" / ");
    const consoles = [...new Set(games.filter((game) => on(game).length === 1).map((game) => game.platform))].sort();
    shelf.querySelector("[data-shelf-filter=platform]").append(...consoles.map((name) => new Option(name)));
    list.append(...games.map((game) => {
      const item = document.createElement("li");
      Object.assign(item.dataset, { title: game.title, sub: game.platform, platform: on(game).join("|"), status: game.status, heart: game.favourite ? "yes" : "" });
      const card = make("div", "", "card");
      const file = coverFor(game);
      const image = make("img", "", file ? "" : "blank px");
      image.src = file ? `/assets/imgs/games/covers/${encodeURIComponent(file)}` : "/assets/imgs/graphics/gba.png";
      image.alt = "";
      image.loading = "lazy";
      image.width = 150;
      image.height = 225;
      card.append(image, make("b", game.title), make("span", game.platform));
      if (game.favourite) {
        const heart = make("i", "♥", "heart");
        heart.title = "a favourite";
        card.append(heart);
      }
      if (game.status) card.append(make("em", game.status, `status ${slug(game.status)}`));
      item.append(card);
      return item;
    }));

    if (games.length) {
      const done = games.filter((game) => game.status === "Completed").length;
      const text = (value) => make("b", String(value), "lit");
      total.replaceChildren(text(games.length), games.length === 1 ? " game" : " games", " on ", text(consoles.length), consoles.length === 1 ? " console" : " consoles", ...(done ? [", ", text(done), " completed"] : []));
      note.remove();
    } else {
      total.textContent = "restacking the whole thing from scratch!";
      note.textContent = "the shelf is empty right now. games are coming back one at a time.";
    }
    window.pondShelf(shelf);
  } catch {
    total.textContent = "";
    note.textContent = "the shelf fell over, try again in a bit!";
  }
})();
