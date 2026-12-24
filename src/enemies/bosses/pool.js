// Which boss a boss wave brings, and the arena it is fought in. No imports, so the world and the waves can both ask.
// ?boss=<id> in the address goes straight to one of them (G.only), again and again, to try it out.
export const MYTHIC = { bajie: 'hollow', draugr: 'barrow' }; // the mythic bosses that can be fought so far, and each one's own ground
const TURNS = [...Object.keys(MYTHIC), 'knight', 'witch'];
/** { ids: who comes, arena } for the wave in G. The Golden Idol ends the first area; after it the others take turns, and from
    the fifth boss wave the knight and the witch share every other one */
export function bossOf(G) {
  if (G.only) return { ids: [G.only], arena: MYTHIC[G.only] || G.only };
  const n = G.round / 5 - 1;
  if (n < 1) return { ids: ['idol'], arena: 'idol' };
  if (n > TURNS.length && n % 2 === 0)
    return { ids: ['knight', 'witch'], arena: n % 4 ? 'witch' : 'knight' };
  const id = TURNS[(n - 1) % TURNS.length];
  return { ids: [id], arena: MYTHIC[id] || id };
}
