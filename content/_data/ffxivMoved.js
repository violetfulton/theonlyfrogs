// Old FFXIV shrine addresses → aggrophobic.com
const old = "/shrines/finalfantasyxiv/";
const aggro = "https://aggrophobic.com/";

export default [
  { from: old, to: aggro },
  { from: `${old}glams/`, to: `${aggro}wardrobe/` },
  { from: `${old}glams/projects/`, to: aggro }, // retired
  { from: `${old}long-haul/`, to: aggro }, // retired
  { from: `${old}achievements/`, to: `${aggro}achievements/` },
  { from: `${old}housing/`, to: `${aggro}housing/` },
  { from: `${old}collections/`, to: `${aggro}collections/` },
  { from: `${old}fishing/`, to: `${aggro}fishing/` },
  { from: `${old}gil/`, to: `${aggro}gil/` },
  { from: `${old}checklist/`, to: `${aggro}checklist/` },
];
