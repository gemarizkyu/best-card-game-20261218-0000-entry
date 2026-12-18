// Card catalogue for Emberfall Duel. Four elements, told apart by colour AND shape:
// Ember ▲ (orange), Thorn ✿ (green), Storm ϟ (violet), Tide ≈ (blue).
// Advantage cycle: Ember > Thorn > Storm > Tide > Ember. Advantaged hits deal +2.

export const ELEMENTS = {
  ember: { name: 'Ember', shape: '▲', color: '#ff7a2f', deep: '#7a2c08', beats: 'thorn' },
  thorn: { name: 'Thorn', shape: '✿', color: '#58c96b', deep: '#174d24', beats: 'storm' },
  storm: { name: 'Storm', shape: 'ϟ', color: '#b78bff', deep: '#3d1e73', beats: 'tide' },
  tide:  { name: 'Tide',  shape: '≈', color: '#3fb6e8', deep: '#0d4461', beats: 'ember' },
};

// kind: 'minion' fights in a lane; 'spell' resolves at once on a chosen lane (or the hero).
// keywords: rush = attacks the turn it is played · shield = ignores the first hit ·
// thorns = reflects 1 · lifesteal = heals your hero for damage dealt ·
// splash = also singes neighbouring lanes for 1 · guard = must be attacked first in its lane.
export const CARDS = [
  { id: 'cinder-imp',   name: 'Cinder Imp',    el: 'ember', cost: 1, atk: 2, hp: 1, art: '👺', text: 'Rush. Small, loud, already on fire.', kw: ['rush'] },
  { id: 'ash-fox',      name: 'Ash Fox',       el: 'ember', cost: 2, atk: 3, hp: 2, art: '🦊', text: 'Leaves pawprints of smoke.', kw: [] },
  { id: 'magma-turtle', name: 'Magma Turtle',  el: 'ember', cost: 3, atk: 2, hp: 6, art: '🐢', text: 'Guard. Thorns 1. A walking hearth.', kw: ['guard', 'thorns'] },
  { id: 'pyre-drake',   name: 'Pyre Drake',    el: 'ember', cost: 5, atk: 6, hp: 5, art: '🐉', text: 'Splash 1. It rains cinders.', kw: ['splash'] },
  { id: 'ember-saint',  name: 'Ember Saint',   el: 'ember', cost: 4, atk: 4, hp: 4, art: '🕯️', text: 'Lifesteal. Burns so you do not.', kw: ['lifesteal'] },

  { id: 'briar-sprite', name: 'Briar Sprite',  el: 'thorn', cost: 1, atk: 1, hp: 3, art: '🧚', text: 'Thorns 1. Hug at your peril.', kw: ['thorns'] },
  { id: 'moss-bear',    name: 'Moss Bear',     el: 'thorn', cost: 3, atk: 4, hp: 5, art: '🐻', text: 'Guard. Older than the forest road.', kw: ['guard'] },
  { id: 'thorn-duelist',name: 'Thorn Duelist', el: 'thorn', cost: 2, atk: 3, hp: 3, art: '🌹', text: 'Every rose has a fencing coach.', kw: [] },
  { id: 'elder-oak',    name: 'Elder Oak',     el: 'thorn', cost: 6, atk: 5, hp: 9, art: '🌳', text: 'Guard. Thorns 1. It remembers.', kw: ['guard', 'thorns'] },
  { id: 'spore-witch',  name: 'Spore Witch',   el: 'thorn', cost: 4, atk: 3, hp: 5, art: '🍄', text: 'Lifesteal. Tea is served. Do not drink.', kw: ['lifesteal'] },

  { id: 'spark-rat',    name: 'Spark Rat',     el: 'storm', cost: 1, atk: 2, hp: 2, art: '🐀', text: 'Rush. Chews cables for breakfast.', kw: ['rush'] },
  { id: 'gale-hawk',    name: 'Gale Hawk',     el: 'storm', cost: 3, atk: 4, hp: 3, art: '🦅', text: 'Rush. Arrives before its thunder.', kw: ['rush'] },
  { id: 'volt-golem',   name: 'Volt Golem',    el: 'storm', cost: 4, atk: 4, hp: 6, art: '🤖', text: 'Shield. Hums in B-flat.', kw: ['shield'] },
  { id: 'storm-herald', name: 'Storm Herald',  el: 'storm', cost: 5, atk: 5, hp: 5, art: '🌩️', text: 'Splash 1. Announces itself.', kw: ['splash'] },
  { id: 'static-cat',   name: 'Static Cat',    el: 'storm', cost: 2, atk: 2, hp: 3, art: '🐈', text: 'Shield. Do not pet twice.', kw: ['shield'] },

  { id: 'pearl-eel',    name: 'Pearl Eel',     el: 'tide',  cost: 2, atk: 3, hp: 2, art: '🪱', text: 'Slippery, luminous, judgmental.', kw: [] },
  { id: 'reef-knight',  name: 'Reef Knight',   el: 'tide',  cost: 3, atk: 3, hp: 5, art: '🦀', text: 'Guard. Shield. Polished shell.', kw: ['guard', 'shield'] },
  { id: 'mist-serpent', name: 'Mist Serpent',  el: 'tide',  cost: 4, atk: 5, hp: 4, art: '🐍', text: 'Lifesteal. Drinks the fog.', kw: ['lifesteal'] },
  { id: 'abyss-whale',  name: 'Abyss Whale',   el: 'tide',  cost: 6, atk: 7, hp: 8, art: '🐋', text: 'Splash 1. The deep sends regards.', kw: ['splash'] },
  { id: 'tide-acolyte', name: 'Tide Acolyte',  el: 'tide',  cost: 1, atk: 1, hp: 2, art: '🐚', text: 'Lifesteal. Listens to shells.', kw: ['lifesteal'] },

  { id: 'flare-bolt',   name: 'Flare Bolt',    el: 'ember', cost: 2, kind: 'spell', art: '☄️', text: 'Deal 3 to a lane (minion there, else hero).', spell: { dmg: 3 } },
  { id: 'overgrowth',   name: 'Overgrowth',    el: 'thorn', cost: 2, kind: 'spell', art: '🌿', text: 'Your minion in a lane gains +2/+3.', spell: { buff: [2, 3] } },
  { id: 'chain-lightning', name: 'Chain Lightning', el: 'storm', cost: 3, kind: 'spell', art: '⚡', text: 'Deal 2 to every enemy lane.', spell: { dmgAll: 2 } },
  { id: 'second-wind',  name: 'Second Wind',   el: 'tide',  cost: 2, kind: 'spell', art: '🌀', text: 'Heal your hero 5 and draw a card.', spell: { heal: 5, draw: 1 } },
  { id: 'emberfall',    name: 'EMBERFALL',     el: 'ember', cost: 6, kind: 'spell', art: '🌋', text: 'Deal 4 to every enemy lane. The sky agrees.', spell: { dmgAll: 4 } },
  { id: 'frostbind',    name: 'Frostbind',     el: 'tide',  cost: 1, kind: 'spell', art: '❄️', text: 'Freeze a lane: its minion skips its next attack.', spell: { freeze: true } },
];

export const byId = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// A 24-card deck: two copies of the cheap core, one of the legends and spells.
export function buildDeck() {
  const ids = [];
  for (const c of CARDS) ids.push(c.id, ...(c.cost <= 3 ? [c.id] : []));
  return ids.slice(0, 30);
}

export function advantage(attackerEl, defenderEl) {
  return ELEMENTS[attackerEl]?.beats === defenderEl;
}
