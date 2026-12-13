// combat.js — the turn engine: energy, draw/discard/exhaust piles, Block,
// statuses (Exposed / Sapped / Brine), enemy intents, win and lose checks.
// It mutates the run state and reports events; render.js draws the result.
import { cardDef } from './cards.js';
import { currentIntent } from './enemies.js';
import { shuffle } from './rng.js';

export const BASE_ENERGY = 3;
export const BASE_DRAW = 5;
export const MAX_HAND = 10;

export function startCombat(run, enemies, kind) {
  run.combat = {
    kind,
    enemies,
    drawPile: shuffle(run.deck),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: BASE_ENERGY,
    maxEnergy: BASE_ENERGY,
    turn: 0,
    selected: -1,
    over: false,
    goldOnKill: 0,
    log: [],
  };
  run.player.block = 0;
  run.player.strength = run.relics.includes('rusty_crown') ? 1 : 0;
  run.player.vulnerable = 0;
  run.player.weak = 0;
  run.player.blockPerTurn = 0;
  if (run.relics.includes('barnacle_charm')) run.player.block += 8;
  if (run.relics.includes('storm_bottle')) {
    for (const e of enemies) e.poison += 2;
  }
  log(run, kind === 'boss'
    ? 'The Mother of Anchors rises. <b>End the run.</b>'
    : kind === 'elite'
      ? 'An elite guards something worth taking.'
      : 'Something in the dark wants its debt paid.');
  beginPlayerTurn(run, true);
}

export function log(run, html) {
  run.combat.log.unshift(html);
  run.combat.log = run.combat.log.slice(0, 6);
}

function beginPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn += 1;
  c.selected = -1;
  // Block from last turn washes away, then powers/relics refresh it.
  if (!first) run.player.block = 0;
  if (run.player.blockPerTurn > 0) run.player.block += run.player.blockPerTurn;
  c.energy = c.maxEnergy + (first && run.relics.includes('captains_lung') ? 1 : 0);
  const drawCount = BASE_DRAW + (run.relics.includes('brass_compass') ? 1 : 0);
  drawCards(run, drawCount);
}

export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= MAX_HAND) return;
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) return;
      c.drawPile = shuffle(c.discardPile);
      c.discardPile = [];
      log(run, 'Discard pile shuffled back into the deck.');
    }
    c.hand.push(c.drawPile.pop());
  }
}

export function needsTarget(def) {
  return Boolean(def.dmg || def.vulnerable || def.weak || def.poison) && !def.all
    && !def.poisonAll && !def.weakAll && !def.vulnerableAll;
}

export function canPlay(run, handIndex) {
  const c = run.combat;
  const inst = c.hand[handIndex];
  if (!inst || c.over) return false;
  const def = cardDef(inst);
  return !def.unplayable && def.cost <= c.energy;
}

// Damage after Strength, Sapped (weak attacker) and Exposed (vulnerable foe).
export function attackDamage(base, attacker, defender) {
  let dmg = base + (attacker.strength || 0);
  if (attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (defender.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function dealDamage(run, target, amount, events, label) {
  const blocked = Math.min(target.block || 0, amount);
  target.block = (target.block || 0) - blocked;
  const through = amount - blocked;
  target.hp -= through;
  events.push({ type: 'damage', target, amount: through, blocked, label });
  return through;
}

export function playCard(run, handIndex, targetIndex) {
  const c = run.combat;
  const events = [];
  if (!canPlay(run, handIndex)) return events;
  const [inst] = c.hand.splice(handIndex, 1);
  const def = cardDef(inst);
  c.energy -= def.cost;
  c.selected = -1;
  const alive = c.enemies.filter((e) => e.hp > 0);
  let targets = [];
  if (def.all || def.poisonAll || def.weakAll || def.vulnerableAll) targets = alive;
  else if (needsTarget(def)) {
    const chosen = c.enemies[targetIndex];
    targets = chosen && chosen.hp > 0 ? [chosen] : alive.slice(0, 1);
  }

  const hits = def.hits && def.hits > 1 ? def.hits : 1;
  for (const foe of targets) {
    if (def.dmg) {
      for (let h = 0; h < hits; h++) {
        if (foe.hp <= 0) break;
        dealDamage(run, foe, attackDamage(def.dmg, run.player, foe), events, def.name);
      }
    }
    if (def.vulnerable) foe.vulnerable += def.vulnerable;
    if (def.vulnerableAll) foe.vulnerable += def.vulnerableAll;
    if (def.weak) foe.weak += def.weak;
    if (def.weakAll) foe.weak += def.weakAll;
    if (def.poison) foe.poison += def.poison;
    if (def.poisonAll) foe.poison += def.poisonAll;
  }
  if (def.block) { run.player.block += def.block; events.push({ type: 'block', amount: def.block }); }
  if (def.blockPerTurn) run.player.blockPerTurn += def.blockPerTurn;
  if (def.strength) run.player.strength += def.strength;
  if (def.energy) c.energy += def.energy;
  if (def.draw) drawCards(run, def.draw);
  if (def.heal) {
    const healed = Math.min(run.player.maxHp - run.player.hp, def.heal);
    run.player.hp += healed;
    events.push({ type: 'heal', amount: healed });
  }
  if (def.selfDamage) run.player.hp -= def.selfDamage;
  if (def.goldOnKill) c.goldOnKill += def.goldOnKill;

  if (def.exhaust || def.type === 'power') c.exhaustPile.push(inst);
  else c.discardPile.push(inst);
  log(run, `Played <b>${def.name}</b>.`);
  events.push({ type: 'played', def });
  checkCombatEnd(run, events);
  return events;
}

export function endPlayerTurn(run) {
  const c = run.combat;
  const events = [];
  if (c.over) return events;
  c.discardPile.push(...c.hand);
  c.hand = [];
  c.selected = -1;
  // Player statuses tick down at the end of their turn.
  if (run.player.vulnerable > 0) run.player.vulnerable -= 1;
  if (run.player.weak > 0) run.player.weak -= 1;

  for (const foe of c.enemies) {
    if (foe.hp <= 0) continue;
    // Brine (poison) bites before the enemy acts, ignoring Block.
    if (foe.poison > 0) {
      foe.hp -= foe.poison;
      events.push({ type: 'poison', target: foe, amount: foe.poison });
      log(run, `Brine eats <b>${foe.name}</b> for ${foe.poison}.`);
      foe.poison -= 1;
      if (foe.hp <= 0) { checkCombatEnd(run, events); if (c.over) return events; continue; }
    }
    foe.block = 0; // enemy Block lasts until its own next turn
    const intent = currentIntent(foe);
    foe.intentIndex += 1;
    if (intent.kind === 'attack') {
      const hits = intent.hits && intent.hits > 1 ? intent.hits : 1;
      for (let h = 0; h < hits; h++) {
        const dmg = attackDamage(intent.value, foe, run.player);
        dealDamage(run, run.player, dmg, events, intent.label);
        if (run.player.hp <= 0) break;
      }
      log(run, `<b>${foe.name}</b> uses ${intent.label}.`);
    } else if (intent.kind === 'defend') {
      foe.block += intent.value;
      log(run, `<b>${foe.name}</b> gains ${intent.value} Block.`);
    } else if (intent.kind === 'buff') {
      foe.strength += intent.value;
      log(run, `<b>${foe.name}</b> grows stronger (+${intent.value} Strength).`);
    } else if (intent.kind === 'debuff') {
      if (intent.status === 'weak') run.player.weak += intent.value;
      else run.player.vulnerable += intent.value;
      log(run, `<b>${foe.name}</b> applies ${intent.value} ${intent.status === 'weak' ? 'Sapped' : 'Exposed'}.`);
    } else {
      log(run, `<b>${foe.name}</b> ${intent.label}`);
    }
    if (foe.vulnerable > 0) foe.vulnerable -= 1;
    if (foe.weak > 0) foe.weak -= 1;
    if (run.player.hp <= 0) { checkCombatEnd(run, events); return events; }
  }
  checkCombatEnd(run, events);
  if (!c.over) beginPlayerTurn(run);
  return events;
}

function checkCombatEnd(run, events) {
  const c = run.combat;
  if (c.over) return;
  if (run.player.hp <= 0) {
    run.player.hp = 0;
    c.over = true;
    c.result = 'defeat';
    events.push({ type: 'defeat' });
    return;
  }
  if (c.enemies.every((e) => e.hp <= 0)) {
    c.over = true;
    c.result = 'victory';
    run.kills += c.enemies.length;
    events.push({ type: 'victory', kind: c.kind });
  }
}

export function combatGold(run, randInt) {
  const c = run.combat;
  let gold = c.kind === 'elite' ? randInt(38, 55) : c.kind === 'boss' ? 0 : randInt(14, 26);
  if (run.relics.includes('gilded_net')) gold = Math.round(gold * 1.4);
  return gold + c.goldOnKill;
}
