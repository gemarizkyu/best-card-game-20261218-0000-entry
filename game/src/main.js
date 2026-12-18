// Emberfall Duel renderer + input. The engine decides; this file shows it:
// cards slide, lunge and burst, damage numbers float, the log narrates.
import { ELEMENTS, byId, advantage } from './cards.js';
import { newGame, playCard, combatPhase, aiTakeTurn, startTurn, summon, LANES } from './engine.js';
import { sfx, setSound, soundOn } from './audio.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
let g = newGame(Number(params.get('seed')) || Date.now());
let selected = null;      // hand index of the chosen card
let busy = false;         // animating combat / rival turn
let sound = true;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function elStyle(el) {
  const e = ELEMENTS[el];
  return `--el:${e.color};--deep:${e.deep}`;
}

function cardHTML(c, { minion = null } = {}) {
  const e = ELEMENTS[c.el];
  const atk = minion ? minion.atk : c.atk;
  const hp = minion ? minion.hp : c.hp;
  const kw = (minion ? minion.kw : c.kw || []).map((k) => `<span class="kw">${k}</span>`).join('');
  const stats = c.kind === 'spell'
    ? `<div class="spell-tag">✦ SPELL ✦</div>`
    : `<div class="stats"><span class="badge atk" title="Attack">⚔ ${atk}</span>` +
      `<span class="badge hp ${minion && hp < minion.maxHp ? 'hurt' : ''}" title="Health">♥ ${hp}</span></div>`;
  return `
    ${minion ? '' : `<div class="cost" title="Energy cost">${c.cost}</div>`}
    <div class="art" data-shape="${e.shape}">${c.art}</div>
    <div class="cname">${c.name}</div>
    ${kw ? `<div class="kw-row">${kw}</div>` : ''}
    <div class="ctext">${minion ? `${e.shape} ${e.name}` : c.text}</div>
    ${stats}`;
}

function heroHTML(side, who) {
  const pct = Math.max(0, (side.hp / side.maxHp) * 100);
  const pips = '◆'.repeat(side.energy) + `<span class="off">${'◆'.repeat(Math.max(0, side.maxEnergy - side.energy))}</span>`;
  return `
    <div class="portrait">${who === 'you' ? '🧙' : '👹'}</div>
    <div>
      <div class="hero-name">${who === 'you' ? 'You, the Ember Caller' : 'Vex, Rival of the Ashen Court'}</div>
      <div class="hp-bar"><div class="hp-fill" style="width:${pct}%"></div>
        <div class="hp-num">♥ ${Math.max(0, side.hp)} / ${side.maxHp}</div></div>
      <div class="energy" title="Energy">${pips} ${side.energy}/${side.maxEnergy}</div>
    </div>`;
}

function laneTargetable(lane) {
  if (selected === null || busy || g.phase !== 'play') return false;
  const c = byId[g.you.hand[selected]];
  if (!c) return false;
  if (c.kind !== 'spell') return !g.you.board[lane];
  if (c.spell.buff) return !!g.you.board[lane];
  if (c.spell.freeze || c.spell.dmg) return true;
  return lane === 1; // board-wide / hero spells: click any lane, centre glows
}

function render() {
  $('foe-hero').innerHTML = heroHTML(g.foe, 'foe');
  $('you-hero').innerHTML = heroHTML(g.you, 'you');
  $('foe-deck').innerHTML = `◆<br>${g.foe.deck.length}`;
  $('you-deck').innerHTML = `◆<br>${g.you.deck.length}`;
  $('foe-hand').innerHTML = g.foe.hand.map(() => '<div class="card-back">◆</div>').join('');
  $('you-hand').innerHTML = g.you.hand.map((id, i) => {
    const c = byId[id];
    const cls = ['card', i === selected ? 'selected' : '', c.cost > g.you.energy ? 'unaffordable' : ''].join(' ');
    return `<div class="${cls}" style="${elStyle(c.el)}" data-hand="${i}" title="${c.name} — ${c.text}">${cardHTML(c)}</div>`;
  }).join('');
  for (const who of ['you', 'foe']) {
    $(`${who}-board`).innerHTML = g[who].board.map((m, lane) => {
      const sel = selected !== null ? byId[g.you.hand[selected]] : null;
      const adv = who === 'foe' && sel && m && advantage(sel.el, m.el);
      let inner = `<span class="lane-label">LANE ${['I', 'II', 'III'][lane]}</span>`;
      if (m) {
        const c = byId[m.cardId];
        const cls = ['card', 'minion', m.ready ? '' : 'exhausted', m.frozen ? 'frozen' : '',
          m.shieldUp ? 'shielded' : '', m.justPlayed ? 'summoned' : ''].join(' ');
        inner += `<div class="${cls}" style="${elStyle(m.el)}" data-minion="${who}-${lane}">${cardHTML(c, { minion: m })}</div>`;
      }
      const target = who === 'you' ? laneTargetable(lane) : (selected !== null && byId[g.you.hand[selected]]?.kind === 'spell' && laneTargetable(lane));
      return `<div class="lane ${target ? 'targetable' : ''} ${adv ? 'advantage' : ''}" data-lane="${who}-${lane}">${inner}</div>`;
    }).join('');
  }
  $('turn-banner').textContent = g.phase === 'over'
    ? 'The duel is decided'
    : `Turn ${g.turn} · ${busy ? "Vex is plotting…" : 'Your move — pick a card, then a glowing lane'}`;
  $('btn-end').disabled = busy || g.phase !== 'play';
  document.querySelectorAll('[data-hand]').forEach((n) => n.addEventListener('click', () => pickCard(Number(n.dataset.hand))));
  document.querySelectorAll('.lane.targetable').forEach((n) => n.addEventListener('click', () => {
    const lane = Number(n.dataset.lane.split('-')[1]);
    playSelected(lane);
  }));
}

function log(text) { $('log').textContent = text; }

function floatText(anchorSelector, text, color) {
  const anchor = document.querySelector(anchorSelector);
  if (!anchor) return;
  const r = anchor.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = 'float-num';
  d.textContent = text;
  d.style.left = `${r.left + r.width / 2}px`;
  d.style.top = `${r.top + r.height / 2}px`;
  d.style.color = color;
  $('fx-layer').appendChild(d);
  setTimeout(() => d.remove(), 1100);
}

async function animateEvents(events) {
  for (const ev of events) {
    if (ev.t === 'summon') { sfx.play(); log(`${ev.who === 'you' ? 'You play' : 'Vex plays'} ${ev.minion.name} in lane ${ev.lane + 1}.`); }
    if (ev.t === 'spell') { sfx.spell(); log(`${ev.who === 'you' ? 'You cast' : 'Vex casts'} ${ev.card.name}!`); }
    if (ev.t === 'attack') {
      sfx.attack();
      const node = document.querySelector(`[data-minion="${ev.who}-${ev.lane}"]`);
      node?.classList.add(ev.who === 'you' ? 'lunge-up' : 'lunge-down');
      log(`${ev.name} attacks lane ${ev.targetLane + 1}!`);
      await sleep(430);
      node?.classList.remove('lunge-up', 'lunge-down');
    }
    if (ev.t === 'hit') { sfx.hit(); floatText(`[data-minion="${ev.who}-${ev.lane}"]`, `-${ev.amount}${ev.advantaged ? ' ▲' : ''}`, ev.advantaged ? '#ffb03a' : '#ff8a8a'); }
    if (ev.t === 'face') { sfx.face(); floatText(`#${ev.who}-hero`, `-${ev.amount} ♥`, '#ff5d5d'); log(`Direct hit on ${ev.who === 'you' ? 'you' : 'Vex'} for ${ev.amount}!`); }
    if (ev.t === 'heal') { sfx.heal(); floatText(`#${ev.who}-hero`, `+${ev.amount} ♥`, '#7be495'); }
    if (ev.t === 'shield') { sfx.shield(); floatText(`[data-minion="${ev.who}-${ev.lane}"]`, 'SHIELD!', '#bfe9ff'); }
    if (ev.t === 'buff') floatText(`[data-minion="${ev.who}-${ev.lane}"]`, ev.text, '#7be495');
    if (ev.t === 'freeze') { sfx.freeze(); floatText(`[data-minion="${ev.who === 'you' ? 'foe' : 'you'}-${ev.lane}"]`, '❄ FROZEN', '#bfe9ff'); }
    if (ev.t === 'thaw') log(`${ev.name} thaws out and misses its attack.`);
    if (ev.t === 'death') { sfx.death(); log(`${ev.art} ${ev.name} falls!`); }
    render();
    await sleep(ev.t === 'attack' ? 120 : 340);
  }
}

function pickCard(i) {
  if (busy || g.phase !== 'play') return;
  const c = byId[g.you.hand[i]];
  if (c.cost > g.you.energy) { log(`Not enough energy for ${c.name} (needs ◆${c.cost}).`); return; }
  selected = selected === i ? null : i;
  sfx.select();
  if (selected !== null) log(`${c.name}: now click a glowing lane. ${c.text}`);
  render();
}

async function playSelected(lane) {
  if (selected === null || busy) return;
  const r = playCard(g, 'you', selected, lane);
  if (!r.ok) { log(r.why); return; }
  selected = null;
  busy = true; render();
  await animateEvents(r.events);
  busy = false;
  render();
  if (g.winner) showEnd();
}

async function endTurn() {
  if (busy || g.phase !== 'play') return;
  selected = null;
  busy = true; render();
  log('Your minions charge!');
  await animateEvents(combatPhase(g, 'you'));
  if (!g.winner) {
    g.turn += 1;
    startTurn(g, 'foe');
    render();
    await sleep(420);
    log('Vex plays…');
    await animateEvents(aiTakeTurn(g));
    if (!g.winner) {
      log("Vex's minions charge!");
      await animateEvents(combatPhase(g, 'foe'));
    }
  }
  if (!g.winner) {
    startTurn(g, 'you');
    sfx.turn();
    log(`Turn ${g.turn}. Energy ◆${g.you.energy}. Make it count.`);
  }
  busy = false;
  render();
  if (g.winner) showEnd();
}

function showOverlay(html) {
  const o = $('overlay');
  o.innerHTML = html;
  o.classList.add('show');
}
function hideOverlay() { $('overlay').classList.remove('show'); }

function showTitle() {
  const showcase = ['pyre-drake', 'elder-oak', 'storm-herald'].map((id, i) => {
    const c = byId[id];
    return `<div class="card" style="${elStyle(c.el)};--tilt:${(i - 1) * 5}deg">${cardHTML(c)}</div>`;
  }).join('');
  showOverlay(`
    <div class="panel">
      <h1><span class="flame">◆</span> EMBERFALL DUEL</h1>
      <p>A three-lane card duel against <b>Vex of the Ashen Court</b>.<br>
      Play creatures and spells, counter his elements, and burn his ♥ 30 to zero.</p>
      <div class="title-cards">${showcase}</div>
      <p><span class="el ember">▲ Ember</span> › <span class="el thorn">✿ Thorn</span> ›
         <span class="el storm">ϟ Storm</span> › <span class="el tide">≈ Tide</span> › <span class="el ember">▲</span>
         &nbsp;·&nbsp; advantaged hits deal <b>+2</b></p>
      <button class="big-btn" id="btn-start">▶ &nbsp;BEGIN THE DUEL</button>
      <p style="font-size:14px">Mouse: click a card, then a glowing lane · Keys 1–8 pick a card, Q/W/E choose a lane, Space ends the turn</p>
    </div>`);
  $('btn-start').addEventListener('click', () => {
    hideOverlay();
    g.phase = 'play';
    sfx.play();
    log('Turn 1. Play a card into a lane, then END TURN to charge.');
    render();
  });
}

function showHelp() {
  showOverlay(`
    <div class="panel">
      <h2>HOW TO PLAY</h2>
      <div class="rules">
        <p>◆ <b>Energy</b> grows by 1 each turn (max 8) and refills. Cards cost ◆ shown top-left.</p>
        <p>◆ Play minions into the <b>three lanes</b>. On END TURN each ready minion attacks the
           minion across its lane — or the hero if that lane is empty. A <b>Guard</b> anywhere pulls attacks to itself.</p>
        <p>◆ <b>Elements:</b> <span class="el ember">▲ Ember</span> beats <span class="el thorn">✿ Thorn</span> beats
           <span class="el storm">ϟ Storm</span> beats <span class="el tide">≈ Tide</span> beats <span class="el ember">▲ Ember</span>.
           Advantaged hits deal +2 — watch the lane glow before you commit.</p>
        <p>◆ <b>Keywords:</b> Rush attacks at once · Shield ignores the first hit · Thorns reflects 1 ·
           Lifesteal heals your hero · Splash singes neighbouring lanes.</p>
        <p>◆ Minions fight back when attacked, so trade up: a cheap counter-element card can fell a legend.</p>
      </div>
      <button class="big-btn" id="btn-close-help">BACK TO THE TABLE</button>
    </div>`);
  $('btn-close-help').addEventListener('click', hideOverlay);
}

function showEnd() {
  const won = g.winner === 'you';
  const drawGame = g.winner === 'draw';
  if (won) sfx.win(); else sfx.lose();
  showOverlay(`
    <div class="panel">
      <h2 class="${won ? 'win-glow' : 'lose-dim'}">${drawGame ? '⚖ MUTUAL RUIN' : won ? '🏆 VICTORY!' : '💀 DEFEAT'}</h2>
      <p>${drawGame ? 'Both heroes fall in the same breath of ash. The court calls it a draw.'
        : won ? 'Vex kneels in the cinders. The Ashen Court is yours, Ember Caller!'
        : 'Vex laughs from the smoke. Shuffle up and take your revenge.'}</p>
      <p class="score-line">Final life — You ♥ ${Math.max(0, g.you.hp)} &nbsp;·&nbsp; Vex ♥ ${Math.max(0, g.foe.hp)}
         &nbsp;·&nbsp; decided on turn ${g.turn}</p>
      <button class="big-btn" id="btn-again">↻ &nbsp;DUEL AGAIN</button>
    </div>`);
  $('btn-again').addEventListener('click', () => restart());
}

function restart() {
  g = newGame(Date.now());
  selected = null; busy = false;
  hideOverlay();
  g.phase = 'play';
  log('A fresh duel. Turn 1 — play a card, then END TURN.');
  render();
}

// Screenshot presets: ?shot=title|battle|win|loss stages a readable table.
function stageShot(kind) {
  if (kind === 'title') { render(); showTitle(); return; }
  g.phase = 'play';
  g.turn = 6;
  g.you.hp = 22; g.foe.hp = 17;
  g.you.maxEnergy = g.you.energy = 5;
  g.foe.maxEnergy = g.foe.energy = 5;
  g.you.hand = ['pyre-drake', 'flare-bolt', 'reef-knight', 'second-wind'];
  g.foe.hand = ['storm-herald', 'briar-sprite', 'frostbind'];
  const place = (side, id, lane, hurt = 0) => {
    const m = summon(g[side], id, lane);
    m.ready = true; m.justPlayed = false; m.hp -= hurt;
  };
  place('foe', 'magma-turtle', 0, 2);
  place('foe', 'gale-hawk', 1, 1);
  place('foe', 'mist-serpent', 2);
  place('you', 'moss-bear', 0, 1);
  place('you', 'volt-golem', 1);
  place('you', 'ash-fox', 2);
  log('Turn 6 · Your move — Pyre Drake is ready. Ember ▲ burns Thorn ✿ for +2.');
  if (kind === 'win') { g.foe.hp = 0; g.winner = 'you'; g.phase = 'over'; }
  if (kind === 'loss') { g.you.hp = 0; g.winner = 'foe'; g.phase = 'over'; }
  render();
  if (kind === 'win' || kind === 'loss') showEnd();
}

$('btn-end').addEventListener('click', endTurn);
$('btn-help').addEventListener('click', showHelp);
$('btn-restart').addEventListener('click', restart);
$('btn-sound').addEventListener('click', () => {
  sound = !sound;
  setSound(sound);
  $('btn-sound').textContent = sound ? '♪ Sound on' : '♪ Sound off';
});
document.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '8') pickCard(Number(e.key) - 1);
  else if (e.key === ' ') { e.preventDefault(); endTurn(); }
  else if (['q', 'w', 'e'].includes(e.key.toLowerCase()) && selected !== null) playSelected('qwe'.indexOf(e.key.toLowerCase()));
  else if (e.key.toLowerCase() === 'h') showHelp();
  else if (e.key.toLowerCase() === 'r') restart();
  else if (e.key.toLowerCase() === 'm') $('btn-sound').click();
  else if (e.key === 'Enter' && g.phase === 'title') $('btn-start')?.click();
});

const shot = params.get('shot');
if (shot) stageShot(shot);
else { render(); showTitle(); log('Welcome to the Ashen Court.'); }
