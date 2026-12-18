// Emberfall Duel engine: pure state + rules, no DOM. The renderer animates the
// event list each action returns, so combat reads step by step on the table.
import { CARDS, byId, buildDeck, advantage } from './cards.js';

export const LANES = 3;
export const HERO_HP = 30;
let uid = 1;

function shuffled(ids, rng) {
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeSide(rng) {
  return {
    hp: HERO_HP, maxHp: HERO_HP, energy: 0, maxEnergy: 0,
    deck: shuffled(buildDeck(), rng), hand: [], board: [null, null, null], fatigue: 0,
  };
}

export function newGame(seed = Date.now()) {
  let s = seed >>> 0 || 1;
  const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const g = { turn: 1, phase: 'title', winner: null, you: makeSide(rng), foe: makeSide(rng), log: [] };
  for (let i = 0; i < 4; i++) { draw(g.you); draw(g.foe); }
  startTurn(g, 'you');
  g.phase = 'title';
  return g;
}

export function draw(side) {
  if (side.hand.length >= 8) return null;
  if (!side.deck.length) { side.fatigue += 1; side.hp -= side.fatigue; return 'fatigue'; }
  const id = side.deck.pop();
  side.hand.push(id);
  return id;
}

export function startTurn(g, who) {
  const side = g[who];
  side.maxEnergy = Math.min(8, side.maxEnergy + 1);
  side.energy = side.maxEnergy;
  for (const m of side.board) if (m) m.ready = true;
  draw(side);
}

export function summon(side, cardId, lane) {
  const c = byId[cardId];
  const m = {
    uid: uid++, cardId, name: c.name, el: c.el, art: c.art,
    atk: c.atk, hp: c.hp, maxHp: c.hp, kw: [...(c.kw || [])],
    ready: c.kw?.includes('rush') || false, shieldUp: c.kw?.includes('shield') || false,
    frozen: false, justPlayed: true,
  };
  side.board[lane] = m;
  return m;
}

// Play a hand card. Returns {ok, events} — events drive animation + log lines.
export function playCard(g, who, handIndex, lane) {
  const side = g[who], other = g[who === 'you' ? 'foe' : 'you'];
  const cardId = side.hand[handIndex];
  const c = byId[cardId];
  if (!c || side.energy < c.cost) return { ok: false, why: 'Not enough energy' };
  const events = [];
  if (c.kind === 'spell') {
    const sp = c.spell;
    if (sp.buff && !side.board[lane]) return { ok: false, why: 'Pick a lane with your minion' };
    if (sp.freeze && !other.board[lane]) return { ok: false, why: 'Pick a lane with an enemy minion' };
    side.energy -= c.cost;
    side.hand.splice(handIndex, 1);
    events.push({ t: 'spell', who, card: c, lane });
    if (sp.dmg) hitLane(g, who, lane, sp.dmg, c.el, events);
    if (sp.dmgAll) for (let l = 0; l < LANES; l++) hitLane(g, who, l, sp.dmgAll, c.el, events);
    if (sp.buff) {
      const m = side.board[lane];
      m.atk += sp.buff[0]; m.hp += sp.buff[1]; m.maxHp += sp.buff[1];
      events.push({ t: 'buff', who, lane, text: `+${sp.buff[0]}/+${sp.buff[1]}` });
    }
    if (sp.heal) { side.hp = Math.min(side.maxHp, side.hp + sp.heal); events.push({ t: 'heal', who, amount: sp.heal }); }
    if (sp.draw) for (let i = 0; i < sp.draw; i++) draw(side);
    if (sp.freeze) { other.board[lane].frozen = true; events.push({ t: 'freeze', who, lane }); }
  } else {
    if (side.board[lane]) return { ok: false, why: 'That lane is occupied' };
    side.energy -= c.cost;
    side.hand.splice(handIndex, 1);
    const m = summon(side, cardId, lane);
    events.push({ t: 'summon', who, lane, minion: m });
  }
  checkEnd(g, events);
  return { ok: true, events };
}

function hitLane(g, who, lane, dmg, el, events) {
  const other = g[who === 'you' ? 'foe' : 'you'];
  const target = other.board[lane];
  if (target) damageMinion(g, who === 'you' ? 'foe' : 'you', lane, dmg + (advantage(el, target.el) ? 2 : 0), events, el);
  else { other.hp -= dmg; events.push({ t: 'face', who: who === 'you' ? 'foe' : 'you', amount: dmg, lane }); }
}

export function damageMinion(g, owner, lane, dmg, events, el) {
  const m = g[owner].board[lane];
  if (!m || dmg <= 0) return;
  if (m.shieldUp) {
    m.shieldUp = false;
    events.push({ t: 'shield', who: owner, lane, text: 'SHIELD!' });
    return;
  }
  m.hp -= dmg;
  events.push({ t: 'hit', who: owner, lane, amount: dmg, advantaged: el ? advantage(el, m.el) : false });
  if (m.hp <= 0) {
    g[owner].board[lane] = null;
    events.push({ t: 'death', who: owner, lane, name: m.name, art: m.art });
  }
}

// One side's ready minions attack across their lanes, left to right.
export function combatPhase(g, who) {
  const side = g[who], foeName = who === 'you' ? 'foe' : 'you', other = g[foeName];
  const events = [];
  for (let lane = 0; lane < LANES; lane++) {
    const m = side.board[lane];
    if (!m || !m.ready) continue;
    if (m.frozen) {
      m.frozen = false; m.ready = false;
      events.push({ t: 'thaw', who, lane, name: m.name });
      continue;
    }
    m.ready = false;
    // A Guard anywhere pulls this attack into its lane.
    let targetLane = lane;
    const guardLane = other.board.findIndex((x) => x && x.kw.includes('guard'));
    if (guardLane >= 0 && guardLane !== lane) targetLane = guardLane;
    const target = other.board[targetLane];
    events.push({ t: 'attack', who, lane, targetLane, name: m.name });
    if (target) {
      const bonus = advantage(m.el, target.el) ? 2 : 0;
      const dealt = m.atk + bonus;
      const retaliate = target.atk + (advantage(target.el, m.el) ? 2 : 0);
      damageMinion(g, foeName, targetLane, dealt, events, m.el);
      if (m.kw.includes('lifesteal')) healHero(side, dealt, events, who);
      if (target.kw.includes('thorns')) damageMinion(g, who, lane, 1, events, target.el);
      if (side.board[lane]) damageMinion(g, who, lane, retaliate, events, target.el);
    } else {
      other.hp -= m.atk;
      events.push({ t: 'face', who: foeName, amount: m.atk, lane: targetLane });
      if (m.kw.includes('lifesteal')) healHero(side, m.atk, events, who);
    }
    if (m.kw.includes('splash')) {
      for (const l of [lane - 1, lane + 1]) {
        if (l >= 0 && l < LANES && other.board[l]) damageMinion(g, foeName, l, 1, events, m.el);
      }
    }
    if (checkEnd(g, events)) break;
  }
  for (const m of side.board) if (m) m.justPlayed = false;
  return events;
}

function healHero(side, amount, events, who) {
  const healed = Math.min(amount, side.maxHp - side.hp);
  if (healed > 0) { side.hp += healed; events.push({ t: 'heal', who, amount: healed }); }
}

export function checkEnd(g, events = []) {
  if (g.winner) return true;
  if (g.foe.hp <= 0 && g.you.hp <= 0) g.winner = 'draw';
  else if (g.foe.hp <= 0) g.winner = 'you';
  else if (g.you.hp <= 0) g.winner = 'foe';
  if (g.winner) { g.phase = 'over'; events.push({ t: 'end', winner: g.winner }); }
  return !!g.winner;
}

// The rival: readable, counter-picking AI. It favours lanes where its element
// beats yours, guards when behind, and saves EMBERFALL for a full board.
export function aiTakeTurn(g) {
  const events = [];
  const foe = g.foe, you = g.you;
  let guard = 0;
  while (guard++ < 8 && !g.winner) {
    let best = null;
    foe.hand.forEach((id, i) => {
      const c = byId[id];
      if (c.cost > foe.energy) return;
      for (let lane = 0; lane < LANES; lane++) {
        let score = -1;
        if (c.kind === 'spell') {
          if (c.spell.dmgAll) score = you.board.filter(Boolean).length * 3 + (c.spell.dmgAll >= 4 ? 2 : 0);
          else if (c.spell.dmg) score = you.board[lane] ? c.spell.dmg + (advantage(c.el, you.board[lane].el) ? 2 : 0) : (you.hp <= 6 ? 9 : 1);
          else if (c.spell.buff) score = foe.board[lane] ? 5 : -1;
          else if (c.spell.freeze) score = you.board[lane] && you.board[lane].atk >= 4 ? 6 : -1;
          else if (c.spell.heal) score = foe.hp <= 18 ? 6 : 2;
          if (lane > 0 && !c.spell.dmg && !c.spell.buff && !c.spell.freeze) score = -1;
        } else if (!foe.board[lane]) {
          score = c.atk + c.hp * 0.6;
          const opp = you.board[lane];
          if (opp && advantage(c.el, opp.el)) score += 3;
          if (opp && advantage(opp.el, c.el)) score -= 2;
          if (!opp) score += 1.5;
          if (c.kw.includes('guard') && foe.hp < you.hp) score += 2;
          if (c.kw.includes('rush') && !opp) score += 2;
        }
        if (score > (best?.score ?? 0.5)) best = { i, lane, score };
      }
    });
    if (!best) break;
    const r = playCard(g, 'foe', best.i, best.lane);
    if (!r.ok) break;
    events.push(...r.events);
  }
  return events;
}

export { CARDS, byId };
