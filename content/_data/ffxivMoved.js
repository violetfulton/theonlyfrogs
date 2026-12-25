// Old FFXIV shrine addresses → lalafell.co.uk
// achievements isn't here yet: that page stays until lalafell.co.uk has its own.
const old = "/shrines/finalfantasyxiv/";
const lala = "https://lalafell.co.uk/";

export default [
  { from: old, to: lala },
  { from: `${old}glams/`, to: `${lala}wardrobe/` },
  { from: `${old}glams/projects/`, to: lala }, // retired
  { from: `${old}long-haul/`, to: lala }, // retired
  { from: `${old}housing/`, to: `${lala}housing/` },
  { from: `${old}collections/`, to: `${lala}collections/` },
  { from: `${old}fishing/`, to: `${lala}fishing/` },
  { from: `${old}gil/`, to: `${lala}gil/` },
  { from: `${old}checklist/`, to: `${lala}checklist/` },
];
