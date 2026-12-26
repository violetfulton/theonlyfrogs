// Moves a card to a new code (or swaps two codes), and clears wrong artwork.
// Notes, tags, favourites and artwork follow the character, not the code.
import { codeKey, validateCard } from './cards.mjs';

const byName = (a, b) => a.character.localeCompare(b.character) || a.code.localeCompare(b.code);
const readCode = value => {
  const code = codeKey(value ?? '');
  if (!/^[a-z\d]{1,32}$/.test(code)) throw new Error('Card codes must be 1–32 letters or numbers.');
  return code;
};
// imageAutoMatch: false stops a picture saved under the old code from attaching itself
const withoutArt = card => ({ ...card, image: '', imageAutoMatch: false });

export function tradeCardCodes(cards, from, to, { clearArtwork = false } = {}) {
  if (!Array.isArray(cards)) throw new Error('Load or import your cards first.');
  const oldCode = readCode(from), newCode = readCode(to);
  if (oldCode === newCode) throw new Error('Those are the same code.');
  const all = cards.map(validateCard);
  const moving = all.find(card => card.code === oldCode);
  if (!moving) throw new Error(`No card with the code ${oldCode}.`);
  const other = all.find(card => card.code === newCode);
  const move = (card, code) => clearArtwork || !card.image ? withoutArt({ ...card, code }) : { ...card, code };
  const result = all.map(card => card === moving ? move(card, newCode) : card === other ? move(card, oldCode) : card).sort(byName);
  return {
    cards: result,
    retired: other ? [] : [oldCode],
    message: other ? `Swapped codes: ${moving.character} is now ${newCode} and ${other.character} is now ${oldCode}.` : `${moving.character} is now ${newCode}.`,
  };
}

export function clearCardArtwork(cards, value) {
  if (!Array.isArray(cards)) throw new Error('Load or import your cards first.');
  const code = readCode(value);
  const all = cards.map(validateCard);
  const card = all.find(item => item.code === code);
  if (!card) throw new Error(`No card with the code ${code}.`);
  return { cards: all.map(item => item === card ? withoutArt(item) : item), message: `Cleared the artwork on ${card.character} (${code}).` };
}
