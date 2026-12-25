// Old FFXIV shrine addresses → lalafell.co.uk
const old = "/shrines/finalfantasyxiv/";
const lala = "https://lalafell.co.uk/";

export default [
  { from: old, to: lala },
  { from: `${old}glams/`, to: `${lala}wardrobe/` },
  { from: `${old}glams/projects/`, to: lala }, // retired
  { from: `${old}long-haul/`, to: lala }, // retired
  { from: `${old}achievements/`, to: `${lala}achievements/` },
  { from: `${old}housing/`, to: `${lala}housing/` },
  { from: `${old}collections/`, to: `${lala}collections/` },
  { from: `${old}fishing/`, to: `${lala}fishing/` },
  { from: `${old}gil/`, to: `${lala}gil/` },
  { from: `${old}checklist/`, to: `${lala}checklist/` },
];
