// /sofi/list.json: everything I own, as [series, [[character, gen, code, on show?]]]
export default class {
  data() {
    return { permalink: "/sofi/list.json", eleventyExcludeFromCollections: true };
  }
  render({ sofiShelf }) {
    return JSON.stringify(sofiShelf.list);
  }
}
