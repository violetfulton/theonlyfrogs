// /games/covers.json: which covers exist, so games.js can match them to the sheet
export default class {
  data() {
    return { permalink: "/games/covers.json", eleventyExcludeFromCollections: true };
  }
  render({ gameCovers }) {
    return JSON.stringify(Object.fromEntries(
      Object.entries(gameCovers).filter(([key]) => key !== "_meta").map(([key, cover]) => [key, cover.image.split("/").pop()]),
    ));
  }
}
