// main.js — run state and screen flow: title -> map -> rooms (combat,
// reward, shop, rest, event, cache) -> boss -> victory or defeat.
// Also hosts the deterministic ?shot= demo states used for screenshots.
import { STARTER_DECK, RELICS, makeCard, cardDef, rollRewardCard } from './cards.js';
import { encounterFor, makeEnemy } from './enemies.js';
import { generateMap } from './map.js';
import {
  startCombat, playCard, endPlayerTurn, canPlay, needsTarget, combatGold,
} from './combat.js';
import {
  renderTitle, renderMap, renderCombat, renderReward, renderShop,
  renderChoiceRoom, renderEnd, showOverlay, hideOverlay,
  deckOverlayHtml, helpOverlayHtml, toast, floatText, markHit,
} from './render.js';
import { seedRng, nextRandom, randInt, pick, weightedPick, shuffle } from './rng.js';
import { sfx, toggleSound } from './audio.js';

const params = new URLSearchParams(location.search);
let screen = 'title';
let run = freshRun();
let pendingReward = null;
let shopStock = [];
let currentRoom = null;

function freshRun() {
  return {
    player: {
      hp: 72, maxHp: 72, block: 0, strength: 0,
      vulnerable: 0, weak: 0, blockPerTurn: 0,
    },
    gold: 99,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [],
    map: null,
    current: null,
    depth: 0,
    kills: 0,
    combat: null,
  };
}

function startRun(seed) {
  seedRng(seed ?? (Date.now() % 2147483647));
  run = freshRun();
  run.map = generateMap(randInt, weightedPick);
  screen = 'map';
  sfx.click();
  renderMap(run, handlers);
}

function gainRelic(id) {
  if (!id || run.relics.includes(id)) return null;
  run.relics.push(id);
  if (id === 'divers_heart') {
    run.player.maxHp += 14;
    run.player.hp += 14;
  }
  return id;
}

function unownedRelic() {
  const pool = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  return pool.length ? pick(pool) : null;
}

function heal(amount) {
  const healed = Math.min(run.player.maxHp - run.player.hp, amount);
  run.player.hp += healed;
  return healed;
}

// ---------------- room entry ----------------

function enterNode(node) {
  node.visited = true;
  run.current = node;
  run.depth = node.row + 1;
  sfx.click();
  if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
    const foes = encounterFor(node.type, run.depth, pick, randInt);
    startCombat(run, foes, node.type);
    screen = 'combat';
    renderCombat(run, handlers);
  } else if (node.type === 'rest') {
    screen = 'room';
    currentRoom = restRoom();
    renderChoiceRoom(run, handlers, currentRoom);
  } else if (node.type === 'shop') {
    screen = 'shop';
    shopStock = [0, 1, 2].map(() => {
      const inst = makeCard(rollRewardCard(nextRandom));
      const rarity = cardDef(inst).rarity;
      const price = rarity === 'rare' ? randInt(140, 175)
        : rarity === 'uncommon' ? randInt(85, 115) : randInt(45, 70);
      return { inst, price, sold: false };
    });
    renderShop(run, handlers, shopStock);
  } else if (node.type === 'treasure') {
    screen = 'room';
    currentRoom = cacheRoom();
    renderChoiceRoom(run, handlers, currentRoom);
  } else {
    screen = 'room';
    currentRoom = eventRoom();
    renderChoiceRoom(run, handlers, currentRoom);
  }
}

function restRoom() {
  const healAmount = Math.round(run.player.maxHp * 0.3);
  const upgradable = run.deck.filter((c) => !c.up && cardDef(c).type !== 'curse');
  return {
    glyph: '🔥', title: 'Air Pocket',
    flavor: 'A dome of trapped air under a capsized hull. Something once cooked here; the coals remember.',
    body: `Hull at <b>${run.player.hp}/${run.player.maxHp} HP</b>. Rest, or tinker with a card by lantern-light.`,
    choices: [
      { glyph: '🛌', title: `Rest — heal ${healAmount} HP`, text: 'Sleep while the vault creaks around you.',
        apply: () => { sfx.heal(); toast(`Rested. +${heal(healAmount)} HP.`); } },
      { glyph: '🔧', title: 'Tinker — upgrade a card', text: 'Improve a random card in your deck (+damage / +Block / +effect).',
        disabled: upgradable.length === 0,
        apply: () => {
          const target = pick(upgradable);
          target.up = true;
          sfx.gold();
          toast(`Upgraded ${cardDef(target).name}!`);
        } },
    ],
  };
}

function cacheRoom() {
  const relic = unownedRelic();
  const gold = randInt(55, 90);
  return {
    glyph: '🎁', title: 'Sunken Cache',
    flavor: 'A brass-bound chest, chained to a rib of the wreck. The lock has long since given up.',
    body: 'Inside, wrapped in oilcloth, something still glitters.',
    choices: [
      { glyph: relic ? RELICS[relic].glyph : '⬢',
        title: relic ? `Take the ${RELICS[relic].name}` : `Take ${gold} gold`,
        text: relic ? RELICS[relic].text : 'No relics left unclaimed — gold will do.',
        apply: () => {
          if (relic) { gainRelic(relic); toast(`Relic: ${RELICS[relic].name}`); }
          else { run.gold += gold; toast(`+${gold} gold.`); }
          sfx.gold();
        } },
    ],
  };
}

const EVENTS = [
  () => ({
    glyph: '🪙', title: 'The Wishing Well',
    flavor: 'A fountain from some drowned plaza, still bubbling. Coins from a hundred pockets glint below.',
    choices: [
      { glyph: '🤿', title: 'Dive for the coins', text: 'Gain 70 gold, but the cold bites: lose 7 HP.',
        apply: () => { run.gold += 70; run.player.hp -= 7; sfx.gold(); toast('+70 gold, −7 HP.'); } },
      { glyph: '🙏', title: 'Make a wish', text: 'Heal 12 HP. The fountain approves of manners.',
        apply: () => { sfx.heal(); toast(`The water warms. +${heal(12)} HP.`); } },
    ],
  }),
  () => ({
    glyph: '📚', title: 'The Sunken Library',
    flavor: 'Shelves of ledgers, swollen but legible. One page describes a technique no living diver knows.',
    choices: [
      { glyph: '📖', title: 'Study the page', text: 'Add a random uncommon or rare card to your deck.',
        apply: () => {
          let inst = makeCard(rollRewardCard(nextRandom));
          while (cardDef(inst).rarity === 'common') inst = makeCard(rollRewardCard(nextRandom));
          run.deck.push(inst);
          sfx.card();
          toast(`Learned ${cardDef(inst).name}!`);
        } },
      { glyph: '💧', title: 'Drink the ink', text: 'Gain a relic, but a Waterlogged curse joins your deck.',
        apply: () => {
          const relic = unownedRelic();
          if (relic) { gainRelic(relic); toast(`Relic: ${RELICS[relic].name} (+ a curse)`); }
          run.deck.push(makeCard('waterlogged'));
          sfx.poison();
        } },
    ],
  }),
  () => ({
    glyph: '🦈', title: 'A Polite Shark',
    flavor: 'It circles once, then waits — a toll-collector with excellent posture.',
    choices: [
      { glyph: '⬢', title: 'Pay the toll — 40 gold', text: 'It nods, and shows you a shortcut past the pain.',
        disabled: run.gold < 40,
        apply: () => { run.gold -= 40; sfx.gold(); toast('Toll paid. The shark approves.'); } },
      { glyph: '🏊', title: 'Swim for it', text: 'Lose 10 HP, keep your gold and your dignity (mostly).',
        apply: () => { run.player.hp -= 10; sfx.hurt(); toast('−10 HP. Worth it. Probably.'); } },
    ],
  }),
];

function eventRoom() {
  return pick(EVENTS)();
}

// ---------------- combat flow ----------------

function applyEvents(events) {
  for (const ev of events) {
    if (ev.type === 'damage') {
      const key = ev.target === run.player ? 'hero'
        : `enemy-${run.combat.enemies.indexOf(ev.target)}`;
      markHit(key);
      if (ev.amount > 0) floatText(key, `−${ev.amount}`, ev.target === run.player ? 'hurt' : '');
      else if (ev.blocked > 0) floatText(key, `🛡️ blocked`, 'blocked');
    } else if (ev.type === 'block') {
      floatText('hero', `🛡️ +${ev.amount}`, 'blocked');
    } else if (ev.type === 'heal' && ev.amount > 0) {
      floatText('hero', `+${ev.amount} ♥`, 'heal');
    } else if (ev.type === 'poison') {
      floatText(`enemy-${run.combat.enemies.indexOf(ev.target)}`, `🧪 −${ev.amount}`, 'heal');
    }
  }
}

function afterCombatEvents(events) {
  const c = run.combat;
  renderCombat(run, handlers);
  applyEvents(events);
  if (!c.over) return;
  if (c.result === 'defeat') {
    sfx.lose();
    setTimeout(() => { screen = 'end'; renderEnd(run, handlers, false); }, 1100);
    return;
  }
  // Victory.
  sfx.win();
  const kind = c.kind;
  setTimeout(() => {
    if (kind === 'boss') {
      screen = 'end';
      renderEnd(run, handlers, true);
      return;
    }
    const gold = combatGold(run, randInt);
    run.gold += gold;
    if (run.relics.includes('mermaid_scale')) heal(6);
    const relic = kind === 'elite' ? gainRelic(unownedRelic()) : null;
    const seen = new Set();
    const cards = [];
    while (cards.length < 3) {
      const inst = makeCard(rollRewardCard(nextRandom));
      if (seen.has(inst.id)) continue;
      seen.add(inst.id);
      cards.push(inst);
    }
    pendingReward = {
      title: kind === 'elite' ? '☠️ Elite settled!' : '⚔️ Victory!',
      sub: 'The vault grudgingly pays out. Draft one card into your deck.',
      gold, relic, cards,
    };
    screen = 'reward';
    renderReward(run, handlers, pendingReward);
  }, 1100);
}

const handlers = {
  onStartRun: () => startRun(),
  onEnterNode: (node) => enterNode(node),
  onCardClick: (i) => {
    const c = run.combat;
    if (!c || c.over) return;
    if (!canPlay(run, i)) { toast('Not enough Energy for that card.'); return; }
    const def = cardDef(c.hand[i]);
    if (needsTarget(def) && c.enemies.filter((e) => e.hp > 0).length > 1) {
      c.selected = c.selected === i ? -1 : i;
      sfx.click();
      renderCombat(run, handlers);
      return;
    }
    const target = c.enemies.findIndex((e) => e.hp > 0);
    sfx.card();
    const events = playCard(run, i, target);
    if (events.some((e) => e.type === 'damage')) sfx.hit();
    afterCombatEvents(events);
  },
  onTargetEnemy: (i) => {
    const c = run.combat;
    if (c.selected < 0) return;
    sfx.card();
    const events = playCard(run, c.selected, i);
    if (events.some((e) => e.type === 'damage')) sfx.hit();
    afterCombatEvents(events);
  },
  onEndTurn: () => {
    const c = run.combat;
    if (!c || c.over) return;
    sfx.turn();
    const events = endPlayerTurn(run);
    if (events.some((e) => e.type === 'damage' && e.target === run.player && e.amount > 0)) sfx.hurt();
    if (events.some((e) => e.type === 'poison')) sfx.poison();
    afterCombatEvents(events);
  },
  onPickReward: (inst) => {
    if (inst) {
      run.deck.push(inst);
      sfx.card();
      toast(`${cardDef(inst).name} added to your deck (${run.deck.length} cards).`);
    } else {
      toast('Skipped. A lean deck draws its best cards more often.');
    }
    pendingReward = null;
    screen = 'map';
    renderMap(run, handlers);
  },
  onBuy: (i) => {
    const item = shopStock[i];
    if (item.sold || run.gold < item.price) return;
    run.gold -= item.price;
    item.sold = true;
    run.deck.push(item.inst);
    sfx.gold();
    toast(`Bought ${cardDef(item.inst).name}.`);
    renderShop(run, handlers, shopStock);
  },
  onShopHeal: () => {
    if (run.gold < 45) return;
    run.gold -= 45;
    sfx.heal();
    toast(`Patched up. +${heal(18)} HP.`);
    renderShop(run, handlers, shopStock);
  },
  onShopRemove: () => {
    if (run.gold < 60 || run.deck.length <= 5) return;
    run.gold -= 60;
    // Cut the weakest card: curses first, then unupgraded starters.
    let idx = run.deck.findIndex((c) => cardDef(c).type === 'curse');
    if (idx < 0) idx = run.deck.findIndex((c) => !c.up && cardDef(c).rarity === 'starter');
    if (idx < 0) idx = 0;
    const [removed] = run.deck.splice(idx, 1);
    sfx.card();
    toast(`Cut ${cardDef(removed).name} from your deck.`);
    renderShop(run, handlers, shopStock);
  },
  onLeaveRoom: () => { screen = 'map'; renderMap(run, handlers); },
  onRoomChoice: (i) => {
    const choice = currentRoom.choices[i];
    if (!choice || choice.disabled) return;
    choice.apply();
    if (run.player.hp <= 0) {
      run.player.hp = 0;
      screen = 'end';
      renderEnd(run, handlers, false);
      return;
    }
    screen = 'map';
    renderMap(run, handlers);
  },
};

// ---------------- chrome: HUD buttons, keys, bubbles ----------------

document.getElementById('btn-deck').addEventListener('click', () => {
  showOverlay(deckOverlayHtml(run));
});
document.getElementById('btn-help').addEventListener('click', () => {
  showOverlay(helpOverlayHtml());
});
document.getElementById('btn-sound').addEventListener('click', (e) => {
  e.target.textContent = toggleSound() ? '♪̸' : '♪';
  toast('Sound toggled.');
});
document.getElementById('overlay-close').addEventListener('click', hideOverlay);
document.getElementById('overlay').addEventListener('click', (e) => {
  if (e.target.id === 'overlay') hideOverlay();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    hideOverlay();
    if (screen === 'combat' && run.combat && run.combat.selected >= 0) {
      run.combat.selected = -1;
      renderCombat(run, handlers);
    }
    return;
  }
  if (e.key === 'd' || e.key === 'D') { showOverlay(deckOverlayHtml(run)); return; }
  if (e.key === 'h' || e.key === 'H') { showOverlay(helpOverlayHtml()); return; }
  if (screen !== 'combat') return;
  if (e.key === 'e' || e.key === 'E' || e.key === ' ') {
    e.preventDefault();
    handlers.onEndTurn();
  } else if (/^[1-9]$/.test(e.key)) {
    handlers.onCardClick(Number(e.key) - 1);
  }
});

function spawnBubbles() {
  const host = document.getElementById('bubbles');
  for (let i = 0; i < 26; i++) {
    const b = document.createElement('div');
    b.className = 'bubble';
    const size = 4 + Math.random() * 13;
    b.style.width = `${size}px`;
    b.style.height = `${size}px`;
    b.style.left = `${Math.random() * 100}%`;
    b.style.bottom = '-4vh';
    b.style.animationDuration = `${9 + Math.random() * 14}s`;
    b.style.animationDelay = `${-Math.random() * 18}s`;
    host.appendChild(b);
  }
}
spawnBubbles();

// ---------------- deterministic demo states for screenshots ----------------
// ?shot=combat|map|reward|boss builds a rich, fixed mid-run moment so a
// screenshot shows the game at its best. Normal play never uses these.
function shotState(kind) {
  seedRng(20261212);
  run = freshRun();
  run.map = generateMap(randInt, weightedPick);
  run.gold = 164;
  run.depth = 5;
  run.kills = 7;
  run.player.hp = 54;
  run.deck = [
    ...STARTER_DECK.map((id) => makeCard(id)),
    makeCard('pressure_surge', true), makeCard('twin_hooks'), makeCard('brine_rot'),
    makeCard('winch_crank'), makeCard('sonar_ping'), makeCard('iron_hull'),
    makeCard('rip_current'), makeCard('deep_breath'),
  ];
  run.relics = ['brass_compass', 'barnacle_charm', 'gilded_net'];

  if (kind === 'map') {
    // Walk a plausible path so visited/open edges read clearly.
    let node = run.map.rows[0][1];
    for (let r = 0; r < 4; r++) {
      node.visited = true;
      run.current = node;
      const nextRow = run.map.rows[r + 1];
      node = nextRow[node.next[Math.min(1, node.next.length - 1)]];
    }
    run.depth = 4;
    screen = 'map';
    renderMap(run, handlers);
    return;
  }

  if (kind === 'reward') {
    pendingReward = {
      title: '☠️ Elite settled!',
      sub: 'The vault grudgingly pays out. Draft one card into your deck.',
      gold: 63,
      relic: 'rusty_crown',
      cards: [makeCard('harpoon_volley'), makeCard('abyssal_pact'), makeCard('second_wind')],
    };
    run.relics.push('rusty_crown');
    screen = 'reward';
    renderReward(run, handlers, pendingReward);
    return;
  }

  // combat / boss: hand-picked foes, statuses and a hand full of plans.
  const foes = kind === 'boss'
    ? [makeEnemy('mother_of_anchors', () => 168, 0)]
    : [makeEnemy('rust_crab', () => 38, 0), makeEnemy('choir_jelly', () => 29, 0)];
  if (kind === 'boss') {
    foes[0].hp = 121;
    foes[0].intentIndex = 2; // Chain Lash 8×3 — a scary, readable intent
    foes[0].poison = 5;
    run.depth = 9;
  } else {
    foes[0].hp = 27; foes[0].intentIndex = 1; // Claw Shear 9
    foes[1].hp = 22; foes[1].intentIndex = 1; foes[1].vulnerable = 2; foes[1].poison = 3;
  }
  startCombat(run, foes, kind === 'boss' ? 'boss' : 'fight');
  const c = run.combat;
  c.hand = [
    makeCard('lantern_flare'), makeCard('pressure_surge', true),
    makeCard('bulkhead'), makeCard('twin_hooks'), makeCard('sonar_ping'),
  ];
  c.drawPile = shuffle(run.deck).slice(0, 8);
  c.discardPile = [makeCard('harpoon'), makeCard('bulkhead'), makeCard('brine_rot')];
  c.exhaustPile = [makeCard('spare_tank')];
  c.energy = 3;
  c.turn = 3;
  run.player.block = 8;
  run.player.strength = 2;
  c.log = kind === 'boss'
    ? [
      'Played <b>Winch Crank</b> — Strength rises.',
      'Brine eats the <b>Mother of Anchors</b> for 5.',
      'She used <b>Cold Current</b> last turn.',
      'Lantern Flare is ready: make her <b>Exposed</b>.',
    ]
    : [
      'Played <b>Winch Crank</b> — Strength rises.',
      'Brine eats <b>Choir Jelly</b> for 3.',
      '<b>Rust Crab</b> gains 9 Block.',
      'Lantern Flare: <b>Choir Jelly</b> is Exposed.',
    ];
  screen = 'combat';
  renderCombat(run, handlers);
  // A damage number mid-flight sells the feel in a still frame.
  setTimeout(() => {
    floatText('enemy-0', '−16', '');
    markHit('enemy-0');
  }, 60);
}

const shot = params.get('shot');
if (shot && ['combat', 'map', 'reward', 'boss'].includes(shot)) {
  shotState(shot);
} else if (params.get('seed')) {
  startRun(Number(params.get('seed')) || 1);
} else {
  renderTitle(run, handlers);
}
