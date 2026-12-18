# Emberfall Duel — best-card-game-20261218-0000-entry

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/gemarizkyu/best-card-game-20261218-0000-entry/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/gemarizkyu/best-card-game-20261218-0000-entry/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A three-lane card battler against Vex of the Ashen Court. Four elements — ▲ Ember,
✿ Thorn, ϟ Storm, ≈ Tide — counter each other in a cycle for +2 damage, so every
hand is a placement puzzle: Guard pulls attacks, Rush strikes at once, Shield eats
the first hit, Thorns reflects, Lifesteal heals, Splash singes neighbouring lanes.
26 original cards, spells from Frostbind to EMBERFALL, a counter-picking rival AI,
synthesized sound, keyboard + mouse, title / victory / defeat screens.

## Run it

```sh
python3 -m http.server 8000 --directory game
# then open http://localhost:8000 — click a card, click a glowing lane, END TURN to charge.
# Keys: 1-8 pick a card, Q/W/E choose a lane, Space ends the turn, H help, R restart, M mute.
```

Source layout: `game/src/cards.js` (catalogue + element cycle), `game/src/engine.js`
(pure rules, combat, rival AI), `game/src/main.js` (rendering, animation, input),
`game/src/audio.js` (WebAudio synth, no audio files), `game/style.css` (the table).
`main.ts` hands `game/` + `screenshots/` to the grader with the kit's dossier builder.

---

<sub>Entered on [make.fun](https://make.fun/?ref=yyra59b6&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
