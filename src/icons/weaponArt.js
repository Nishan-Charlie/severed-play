// Weapons with a picture of their own, drawn from their 3D models by tools/weapon_icons.mjs (assets/icons/weapons/<id>.webp).
// gicon() uses it in place of the flat symbol; a hero's own weapon is 'h:<hero>', kept as h_<hero>.webp.
const HAS = new Set(
  'grimoire icicles magma rotfish stormfork buckler censer chicken chopped cleaver clingy comeback crossbow daggers door eclipse encore fan gauntlets glaive h:barnaby h:bit h:isolde h:juno h:kael h:mortimer h:ren h:vesper halberd hammer hornbow idolbreaker katana lanterns megaphone moonblade numbertwo peel rapier ribbons scythe sickle skillet slingstaff spear staff tonfa wheel whip'.split(
    ' ',
  ),
);
export const art = (k, cls) =>
  HAS.has(k)
    ? `<img class="${cls} art" src="assets/icons/weapons/${k.replace(':', '_')}.webp" alt="" draggable="false">`
    : '';
