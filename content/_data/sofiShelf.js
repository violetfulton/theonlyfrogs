import fs from "node:fs";

// Which cards go where on /sofi/. A card lands in the first group that matches.
const leaveOut = ["fsft", "burn", "collection"]; // these tags never show up on the page
const selling = ["ag6oaw", "a63mqt", "a68jn4", "bhj22d", "a89e80"]; // up for sale, so left out too
const listOnly = ["bhdfpz"]; // in the list, but not on show
const groups = [
  { key: "show", title: "The show-offs", about: "my favourites, and the ones I love showing people.", match: (card, has) => card.favourite || has("showoff") },
  { key: "frogs", title: "The frog pond", about: "every frog is a good frog.", match: (card, has) => has("frog", "acfroggy") },
  { key: "low", title: "Low gens", about: "gen 10 and under.", match: (card, has) => has("g10") || (card.gen && card.gen <= 10) },
  { key: "three", title: "3D event cards", about: "", match: (card, has) => has("ev3d") },
];
const FRESH = 15; // how many new arrivals to show, once they have a picture

const plain = (text) => text.replace(/^(the|a|an) /i, "");
const byName = (a, b) => plain(a).localeCompare(plain(b));

export default function () {
  const read = (name) => JSON.parse(fs.readFileSync(`content/_data/${name}.json`, "utf8"));
  const events = new Map(read("sofiEvents").map((event) => [event.id, `${event.name} ${event.year}`]));
  const owned = read("sofiCards").filter((card) => !selling.includes(card.code) && !card.tags.some((tag) => leaveOut.includes(tag)));

  // one of each frog, my lowest gen. Animal Crossing frogs are all welcome
  const best = new Map();
  const frogName = (card) => `${card.character}|${card.series}`;
  const isSpare = (card) => card.tags.includes("frog") && best.get(frogName(card)) !== card;
  for (const card of owned) {
    const current = best.get(frogName(card));
    if (!current || (card.gen || 1e9) < (current.gen || 1e9)) best.set(frogName(card), card);
  }
  const cards = owned.filter((card) => !isSpare(card));

  const shelves = groups.map((group) => ({ ...group, cards: [] }));
  const special = [];
  const series = new Map();
  for (const card of cards) {
    const shelf = !listOnly.includes(card.code) && shelves.find((group) => group.match(card, (...tags) => tags.some((tag) => card.tags.includes(tag))));
    if (shelf) {
      const eventName = card.event ? events.get(card.event) || card.event : card.isEvent ? "yes" : "";
      const shown = {
        ...card,
        glow: /^#[a-f\d]{6}$/i.test(card.glow) ? card.glow : "",
        facts: [["Gen", card.gen ? String(card.gen) : ""], ["Code", card.code], ["Type", card.type], ["Element", card.element], ["Event", eventName], ["Frame", card.frame]],
      };
      shelf.cards.push(shown);
      special.push(shown);
    }
    const name = card.series || "No series";
    if (!series.has(name)) series.set(name, []);
    series.get(name).push([card.character, card.gen || 0, card.code, shelf ? 1 : 0]);
  }
  // cards with pictures first, then the lowest gens
  for (const shelf of shelves) shelf.cards.sort((a, b) => Boolean(b.image) - Boolean(a.image) || (a.gen || 1e9) - (b.gen || 1e9));

  return {
    shelves: shelves.filter((shelf) => shelf.cards.length),
    fresh: special.filter((card) => card.added && card.image).sort((a, b) => b.added.localeCompare(a.added) || (a.gen || 1e9) - (b.gen || 1e9)).slice(0, FRESH),
    list: [...series].sort(([a], [b]) => byName(a, b)).map(([name, owned]) => [name, owned.sort((a, b) => byName(a[0], b[0]) || a[1] - b[1])]),
    total: cards.length,
  };
}
