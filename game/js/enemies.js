// enemies.js — the vault's tenants. Each has an intent pattern it cycles
// through, telegraphed a turn ahead so the player can plan around it.
// Intent kinds: attack (value = damage, hits), defend (value = Block),
// buff (value = Strength gained), debuff (status applied to the diver),
// summon-free "charge" turns that warn of a heavier hit next turn.

export const ENEMIES = {
  glass_eel: { name: 'Glass Eel', glyph: '🐍', kind: 'vault vermin', hp: [24, 30],
    pattern: [
      { kind: 'attack', value: 7, label: 'Bite' },
      { kind: 'attack', value: 5, hits: 2, label: 'Double Snap' },
      { kind: 'debuff', status: 'weak', value: 1, label: 'Static Hiss' },
    ] },
  rust_crab: { name: 'Rust Crab', glyph: '🦀', kind: 'armoured scavenger', hp: [34, 42],
    pattern: [
      { kind: 'defend', value: 9, label: 'Shell Up' },
      { kind: 'attack', value: 9, label: 'Claw Shear' },
      { kind: 'attack', value: 6, label: 'Pincer Jab' },
    ] },
  choir_jelly: { name: 'Choir Jelly', glyph: '🪼', kind: 'singing hazard', hp: [26, 33],
    pattern: [
      { kind: 'debuff', status: 'vulnerable', value: 1, label: 'Drowning Hymn' },
      { kind: 'attack', value: 8, label: 'Sting Verse' },
      { kind: 'buff', value: 2, label: 'Swell Chorus' },
    ] },
  ledger_wraith: { name: 'Ledger Wraith', glyph: '👻', kind: 'unpaid account', hp: [30, 38],
    pattern: [
      { kind: 'attack', value: 10, label: 'Collect' },
      { kind: 'debuff', status: 'weak', value: 2, label: 'Audit' },
      { kind: 'attack', value: 6, hits: 2, label: 'Double Entry' },
    ] },
  barnacle_brute: { name: 'Barnacle Brute', glyph: '🦪', kind: 'living reef', hp: [48, 58],
    pattern: [
      { kind: 'charge', label: 'Gathering the tide…' },
      { kind: 'attack', value: 17, label: 'Reef Slam' },
      { kind: 'defend', value: 12, label: 'Calcify' },
    ] },
  ink_squid: { name: 'Ink Squid', glyph: '🦑', kind: 'blot on the books', hp: [28, 36],
    pattern: [
      { kind: 'attack', value: 6, hits: 3, label: 'Tentacle Flurry' },
      { kind: 'debuff', status: 'vulnerable', value: 2, label: 'Ink Blast' },
      { kind: 'attack', value: 11, label: 'Beak Drill' },
    ] },
  // --- elites ---
  drowned_captain: { name: 'Drowned Captain', glyph: '☠️', kind: 'elite · still on duty', hp: [78, 88],
    pattern: [
      { kind: 'buff', value: 2, label: 'Rally the Drowned' },
      { kind: 'attack', value: 13, label: 'Cutlass Arc' },
      { kind: 'attack', value: 7, hits: 2, label: 'Boarding Party' },
      { kind: 'defend', value: 14, label: 'Ghost Guard' },
    ] },
  vault_sentinel: { name: 'Vault Sentinel', glyph: '🗿', kind: 'elite · stone auditor', hp: [92, 104],
    pattern: [
      { kind: 'defend', value: 16, label: 'Seal the Door' },
      { kind: 'charge', label: 'Counting your sins…' },
      { kind: 'attack', value: 21, label: 'Final Reckoning' },
      { kind: 'attack', value: 12, label: 'Stone Fist' },
    ] },
  // --- boss ---
  mother_of_anchors: { name: 'Mother of Anchors', glyph: '🐙', kind: 'boss · keeper of the vault', hp: [168, 168],
    pattern: [
      { kind: 'attack', value: 14, label: 'Anchor Swing' },
      { kind: 'debuff', status: 'weak', value: 2, label: 'Cold Current' },
      { kind: 'attack', value: 8, hits: 3, label: 'Chain Lash' },
      { kind: 'buff', value: 3, label: 'The Deep Provides' },
      { kind: 'charge', label: 'She raises every anchor…' },
      { kind: 'attack', value: 26, label: 'ALL ANCHORS FALL' },
    ] },
};

export const NORMAL_POOL = [
  'glass_eel', 'rust_crab', 'choir_jelly', 'ledger_wraith', 'ink_squid', 'barnacle_brute',
];
export const ELITE_POOL = ['drowned_captain', 'vault_sentinel'];
export const BOSS_ID = 'mother_of_anchors';

export function makeEnemy(id, randInt, depthScale = 0) {
  const def = ENEMIES[id];
  const hp = randInt(def.hp[0], def.hp[1]) + depthScale;
  return {
    id, name: def.name, glyph: def.glyph, kind: def.kind,
    hp, maxHp: hp, block: 0, strength: 0,
    vulnerable: 0, weak: 0, poison: 0,
    pattern: def.pattern, intentIndex: 0,
  };
}

export function currentIntent(enemy) {
  return enemy.pattern[enemy.intentIndex % enemy.pattern.length];
}

// What the intent badge shows: icon, headline number, plain-English label.
export function intentDisplay(enemy) {
  const intent = currentIntent(enemy);
  if (intent.kind === 'attack') {
    const per = Math.max(0, intent.value + enemy.strength);
    const weakened = enemy.weak > 0 ? Math.floor(per * 0.75) : per;
    const hits = intent.hits && intent.hits > 1 ? `×${intent.hits}` : '';
    return { icon: '⚔️', headline: `${weakened}${hits}`, label: intent.label, tone: 'attack' };
  }
  if (intent.kind === 'defend') {
    return { icon: '🛡️', headline: `${intent.value}`, label: intent.label, tone: 'calm' };
  }
  if (intent.kind === 'buff') {
    return { icon: '⬆️', headline: `+${intent.value} Str`, label: intent.label, tone: 'buff' };
  }
  if (intent.kind === 'debuff') {
    const statusName = intent.status === 'weak' ? 'Sapped' : 'Exposed';
    return { icon: '🌀', headline: `${intent.value} ${statusName}`, label: intent.label, tone: 'buff' };
  }
  return { icon: '⏳', headline: '…', label: intent.label, tone: 'buff' };
}

// Encounter tables by room kind and how deep the run has gone.
export function encounterFor(kind, depth, pickFn, randInt) {
  if (kind === 'boss') return [makeEnemy(BOSS_ID, randInt, 0)];
  if (kind === 'elite') {
    const elite = makeEnemy(pickFn(ELITE_POOL), randInt, depth);
    return depth >= 5 ? [elite, makeEnemy(pickFn(NORMAL_POOL), randInt, depth)] : [elite];
  }
  const count = depth <= 1 ? (randInt(1, 10) <= 6 ? 1 : 2) : (randInt(1, 10) <= 4 ? 2 : 3);
  const foes = [];
  for (let i = 0; i < count; i++) {
    foes.push(makeEnemy(pickFn(NORMAL_POOL), randInt, Math.floor(depth / 2)));
  }
  return foes;
}
