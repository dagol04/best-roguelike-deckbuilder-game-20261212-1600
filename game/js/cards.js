// cards.js — every card a salvage diver can draft, plus the relic shelf.
// Effects are data; combat.js interprets them. Text is derived from the
// numbers so an upgraded card never lies about what it does.

export const CARDS = {
  // --- starter deck ---
  harpoon: { name: 'Harpoon Jab', cost: 1, type: 'attack', rarity: 'starter', glyph: '🔱',
    dmg: 6, flavor: 'aim for the soft ledger-lines' },
  bulkhead: { name: 'Bulkhead', cost: 1, type: 'skill', rarity: 'starter', glyph: '🛡️',
    block: 5, flavor: 'a door that remembers being a wall' },
  // --- common attacks ---
  pressure_surge: { name: 'Pressure Surge', cost: 2, type: 'attack', rarity: 'common', glyph: '🌊',
    dmg: 13, flavor: 'the deep pushes back' },
  twin_hooks: { name: 'Twin Hooks', cost: 1, type: 'attack', rarity: 'common', glyph: '🪝',
    dmg: 4, hits: 2, flavor: 'one for the debt, one for the interest' },
  lantern_flare: { name: 'Lantern Flare', cost: 1, type: 'attack', rarity: 'common', glyph: '🏮',
    dmg: 5, vulnerable: 2, flavor: 'everything flinches from honest light' },
  brine_rot: { name: 'Brine Rot', cost: 1, type: 'attack', rarity: 'common', glyph: '🧪',
    dmg: 3, poison: 4, flavor: 'it keeps eating after you leave' },
  anchor_drop: { name: 'Anchor Drop', cost: 2, type: 'attack', rarity: 'common', glyph: '⚓',
    dmg: 10, weak: 2, flavor: 'gravity, delivered by chain' },
  rip_current: { name: 'Rip Current', cost: 1, type: 'attack', rarity: 'common', glyph: '🌀',
    dmg: 5, all: true, flavor: 'the whole room owes you' },
  gaff_hook: { name: 'Gaff Hook', cost: 0, type: 'attack', rarity: 'common', glyph: '🎣',
    dmg: 4, flavor: 'quick hands, quicker hook' },
  // --- common skills ---
  patched_suit: { name: 'Patched Suit', cost: 1, type: 'skill', rarity: 'common', glyph: '🧵',
    block: 8, flavor: 'every stitch is a small promise' },
  sonar_ping: { name: 'Sonar Ping', cost: 0, type: 'skill', rarity: 'common', glyph: '📡',
    draw: 2, exhaust: true, flavor: 'hear the vault breathe' },
  spare_tank: { name: 'Spare Tank', cost: 0, type: 'skill', rarity: 'common', glyph: '🫧',
    energy: 1, exhaust: true, flavor: 'one more breath than planned' },
  ballast_shift: { name: 'Ballast Shift', cost: 1, type: 'skill', rarity: 'common', glyph: '⚖️',
    block: 6, draw: 1, flavor: 'heavy is just slow falling' },
  ink_cloud: { name: 'Ink Cloud', cost: 1, type: 'skill', rarity: 'common', glyph: '🦑',
    weakAll: 2, block: 4, flavor: 'become a rumour' },
  cauterize: { name: 'Cauterize', cost: 1, type: 'skill', rarity: 'common', glyph: '🔥',
    heal: 6, exhaust: true, flavor: 'it hurts in the useful direction' },
  // --- uncommon ---
  riptide_combo: { name: 'Riptide Combo', cost: 2, type: 'attack', rarity: 'uncommon', glyph: '🌪️',
    dmg: 5, hits: 3, flavor: 'the third hit is punctuation' },
  harpoon_volley: { name: 'Harpoon Volley', cost: 2, type: 'attack', rarity: 'uncommon', glyph: '🏹',
    dmg: 8, all: true, flavor: 'one harpoon per creditor' },
  corrosive_bloom: { name: 'Corrosive Bloom', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '🪸',
    poisonAll: 5, flavor: 'pretty, patient, poisonous' },
  deep_breath: { name: 'Deep Breath', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '🐚',
    draw: 3, flavor: 'inhale the whole library' },
  iron_hull: { name: 'Iron Hull', cost: 2, type: 'skill', rarity: 'uncommon', glyph: '🚢',
    block: 14, flavor: 'borrowed from a prouder ship' },
  winch_crank: { name: 'Winch Crank', cost: 1, type: 'power', rarity: 'uncommon', glyph: '⚙️',
    strength: 2, flavor: 'every turn, one notch tighter' },
  pressure_valve: { name: 'Pressure Valve', cost: 1, type: 'power', rarity: 'uncommon', glyph: '🔩',
    blockPerTurn: 3, flavor: 'hiss. hold. hiss. hold.' },
  salvage_rush: { name: 'Salvage Rush', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '💰',
    goldOnKill: 18, draw: 1, exhaust: true, flavor: 'grab first, appraise later' },
  // --- rare ---
  leviathan_spear: { name: 'Leviathan Spear', cost: 3, type: 'attack', rarity: 'rare', glyph: '🗡️',
    dmg: 24, flavor: 'forged from a tooth that missed' },
  maelstrom: { name: 'Maelstrom', cost: 3, type: 'attack', rarity: 'rare', glyph: '🕳️',
    dmg: 11, all: true, vulnerableAll: 2, flavor: 'the sea opens its ledger' },
  second_wind: { name: 'Second Wind', cost: 0, type: 'skill', rarity: 'rare', glyph: '🍃',
    energy: 2, draw: 2, exhaust: true, flavor: 'the surface sends regards' },
  kraken_grip: { name: 'Kraken Grip', cost: 2, type: 'attack', rarity: 'rare', glyph: '🐙',
    dmg: 7, hits: 2, weak: 2, vulnerable: 1, flavor: 'eight arguments at once' },
  abyssal_pact: { name: 'Abyssal Pact', cost: 1, type: 'power', rarity: 'rare', glyph: '📜',
    strength: 3, selfDamage: 4, flavor: 'sign in brine' },
  // --- curse (events can saddle you with it) ---
  waterlogged: { name: 'Waterlogged', cost: 1, type: 'curse', rarity: 'curse', glyph: '💧',
    unplayable: true, flavor: 'it only weighs you down' },
};

export const STARTER_DECK = [
  'harpoon', 'harpoon', 'harpoon', 'harpoon', 'harpoon',
  'bulkhead', 'bulkhead', 'bulkhead', 'bulkhead', 'lantern_flare',
];

export const RELICS = {
  brass_compass: { name: 'Brass Compass', glyph: '🧭',
    text: 'Draw 1 extra card each turn.' },
  barnacle_charm: { name: 'Barnacle Charm', glyph: '🐌',
    text: 'Start each combat with 8 Block.' },
  captains_lung: { name: "Captain's Lung", glyph: '🫁',
    text: 'Gain 1 extra Energy on your first turn of combat.' },
  gilded_net: { name: 'Gilded Net', glyph: '🕸️',
    text: 'Gain 40% more gold from victories.' },
  mermaid_scale: { name: 'Mermaid Scale', glyph: '🧜',
    text: 'Heal 6 HP after each combat.' },
  rusty_crown: { name: 'Rusty Crown', glyph: '👑',
    text: 'Start each combat with 1 Strength.' },
  storm_bottle: { name: 'Storm Bottle', glyph: '🍾',
    text: 'All enemies start combat with 2 Brine (poison).' },
  divers_heart: { name: "Diver's Heart", glyph: '🫀',
    text: 'Max HP +14, and heal 14 now.' },
};

// A card instance in a deck: { id, up } where up marks an upgraded copy.
export function makeCard(id, up = false) {
  return { id, up };
}

export function cardDef(instance) {
  const base = CARDS[instance.id];
  if (!instance.up) return { ...base, id: instance.id, up: false };
  const d = { ...base, id: instance.id, up: true, name: base.name + '+' };
  if (d.dmg) d.dmg += 3;
  if (d.block) d.block += 3;
  if (d.poison) d.poison += 2;
  if (d.poisonAll) d.poisonAll += 2;
  if (d.draw) d.draw += 1;
  if (d.heal) d.heal += 3;
  if (d.strength) d.strength += 1;
  if (d.blockPerTurn) d.blockPerTurn += 2;
  if (d.vulnerable) d.vulnerable += 1;
  if (d.weak) d.weak += 1;
  return d;
}

export function cardText(d) {
  const parts = [];
  if (d.unplayable) return 'Unplayable. It only weighs you down.';
  if (d.dmg) {
    const hits = d.hits && d.hits > 1 ? ` <b>${d.hits} times</b>` : '';
    const scope = d.all ? ' to <b>ALL</b> enemies' : '';
    parts.push(`Deal <b>${d.dmg}</b> damage${hits}${scope}.`);
  }
  if (d.block) parts.push(`Gain <b>${d.block}</b> Block.`);
  if (d.blockPerTurn) parts.push(`At the start of your turn, gain <b>${d.blockPerTurn}</b> Block.`);
  if (d.strength) parts.push(`Gain <b>${d.strength}</b> Strength.`);
  if (d.vulnerable) parts.push(`Apply <b>${d.vulnerable}</b> Exposed.`);
  if (d.vulnerableAll) parts.push(`Apply <b>${d.vulnerableAll}</b> Exposed to ALL.`);
  if (d.weak) parts.push(`Apply <b>${d.weak}</b> Sapped.`);
  if (d.weakAll) parts.push(`Apply <b>${d.weakAll}</b> Sapped to ALL.`);
  if (d.poison) parts.push(`Apply <b>${d.poison}</b> Brine.`);
  if (d.poisonAll) parts.push(`Apply <b>${d.poisonAll}</b> Brine to ALL.`);
  if (d.draw) parts.push(`Draw <b>${d.draw}</b> card${d.draw > 1 ? 's' : ''}.`);
  if (d.energy) parts.push(`Gain <b>${d.energy}</b> Energy.`);
  if (d.heal) parts.push(`Heal <b>${d.heal}</b> HP.`);
  if (d.goldOnKill) parts.push(`If an enemy dies this turn, gain <b>${d.goldOnKill}</b> gold.`);
  if (d.selfDamage) parts.push(`Lose <b>${d.selfDamage}</b> HP.`);
  if (d.exhaust) parts.push('<i>Exhaust.</i>');
  return parts.join(' ');
}

export function rewardPool() {
  return Object.keys(CARDS).filter((id) => {
    const r = CARDS[id].rarity;
    return r === 'common' || r === 'uncommon' || r === 'rare';
  });
}

export function rollRewardCard(rngPick) {
  // Rarity odds: 62% common, 30% uncommon, 8% rare.
  const roll = rngPick();
  const want = roll < 0.62 ? 'common' : roll < 0.92 ? 'uncommon' : 'rare';
  const pool = rewardPool().filter((id) => CARDS[id].rarity === want);
  return pool[Math.floor(rngPick() * pool.length)];
}
