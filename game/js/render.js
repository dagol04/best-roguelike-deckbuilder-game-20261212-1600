// render.js — draws every screen (title, map, combat, reward, shop, rest,
// event, cache, victory, defeat) from run state. No game rules live here;
// buttons call back into main.js through the handlers object.
import { cardDef, cardText, RELICS } from './cards.js';
import { intentDisplay } from './enemies.js';
import { NODE_TYPES, nodePosition, availableNodes } from './map.js';
import { canPlay, needsTarget } from './combat.js';

const stage = document.getElementById('stage');

export function el(tag, cls, html) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

export function renderHud(run) {
  document.getElementById('hud-hp').textContent = `${run.player.hp}/${run.player.maxHp}`;
  document.getElementById('hud-gold').textContent = run.gold;
  document.getElementById('hud-deck').textContent = run.deck.length;
  document.getElementById('hud-depth').textContent = run.depth;
  const relics = document.getElementById('hud-relics');
  relics.textContent = run.relics.length
    ? '✦ ' + run.relics.map((id) => `${RELICS[id].glyph} ${RELICS[id].name}`).join(' · ')
    : '✦ no relics yet';
  relics.title = run.relics.length
    ? run.relics.map((id) => `${RELICS[id].name}: ${RELICS[id].text}`).join('\n')
    : 'Relics: beat elites and open caches to find them.';
}

export function cardElement(inst, opts = {}) {
  const def = cardDef(inst);
  const card = el('div', `card ${def.type}${opts.static ? ' static' : ''}`);
  if (opts.unplayable) card.classList.add('unplayable');
  if (opts.selected) card.classList.add('selected');
  if (opts.tilt) card.style.transform = `rotate(${opts.tilt}deg) translateY(${Math.abs(opts.tilt) * 2.2}px)`;
  card.innerHTML = `
    <div class="cost">${def.cost}</div>
    <div class="cname">${def.name}</div>
    <div class="ctype">${def.type}</div>
    <div class="art">${def.glyph}</div>
    <div class="ctext">${cardText(def)}</div>
    <div class="crarity">${def.rarity}${def.exhaust ? ' · exhaust' : ''}</div>
    ${opts.keyHint ? `<div class="key-hint">[${opts.keyHint}]</div>` : ''}`;
  card.title = def.flavor || '';
  return card;
}

function statusChips(fighter, isHero) {
  const chips = [];
  if (fighter.block > 0) chips.push(`<span class="chip block">🛡️ ${fighter.block} Block</span>`);
  if (fighter.strength > 0) chips.push(`<span class="chip good">💪 ${fighter.strength} Strength</span>`);
  if (fighter.vulnerable > 0) chips.push(`<span class="chip bad">🎯 ${fighter.vulnerable} Exposed</span>`);
  if (fighter.weak > 0) chips.push(`<span class="chip bad">🥀 ${fighter.weak} Sapped</span>`);
  if (!isHero && fighter.poison > 0) chips.push(`<span class="chip poison">🧪 ${fighter.poison} Brine</span>`);
  if (isHero && fighter.blockPerTurn > 0) {
    chips.push(`<span class="chip good">🔩 +${fighter.blockPerTurn} Block/turn</span>`);
  }
  return chips.join('') || '<span class="chip" style="opacity:.45">no effects</span>';
}

function fighterElement(fighter, opts = {}) {
  const wrap = el('div', `fighter${opts.hero ? ' hero' : ''}${fighter.hp <= 0 ? ' dead' : ''}`);
  wrap.dataset.fighter = opts.key;
  const pct = Math.max(0, Math.round((fighter.hp / fighter.maxHp) * 100));
  let intentHtml = '';
  if (!opts.hero && fighter.hp > 0) {
    const d = intentDisplay(fighter);
    const tone = d.tone === 'attack' ? '' : d.tone;
    intentHtml = `<div><span class="intent ${tone}" title="Next move: ${d.label}">${d.icon} ${d.headline} <small>${d.label}</small></span></div>`;
  }
  wrap.innerHTML = `
    ${intentHtml}
    <span class="sprite">${opts.hero ? '🤿' : fighter.glyph}</span>
    <div class="name">${opts.hero ? 'You, the Salvager' : fighter.name}</div>
    <div class="kind">${opts.hero ? 'keeper of the ledger' : fighter.kind}</div>
    <div class="hpbar${opts.hero ? ' hero' : ''}"><i style="width:${pct}%"></i>
      <span>♥ ${Math.max(0, fighter.hp)} / ${fighter.maxHp}</span></div>
    <div class="status-row">${statusChips(fighter, opts.hero)}</div>`;
  if (opts.onClick) {
    wrap.classList.add('targetable');
    wrap.addEventListener('click', opts.onClick);
  }
  return wrap;
}

export function floatText(fighterKey, text, cls = '') {
  const host = stage.querySelector(`[data-fighter="${fighterKey}"]`);
  if (!host) return;
  const node = el('div', `float-num ${cls}`, text);
  node.style.left = `${38 + Math.random() * 24}%`;
  host.appendChild(node);
  setTimeout(() => node.remove(), 1200);
}

export function markHit(fighterKey) {
  const host = stage.querySelector(`[data-fighter="${fighterKey}"]`);
  if (!host) return;
  host.classList.remove('hit');
  void host.offsetWidth;
  host.classList.add('hit');
}

// ---------------- screens ----------------

export function renderTitle(run, h) {
  stage.innerHTML = '';
  const wrap = el('div', 'title-wrap');
  wrap.innerHTML = `
    <div class="title-glyph">🐙</div>
    <h1>ABYSS LEDGER</h1>
    <p class="title-tag">A roguelike deckbuilder. Dive the drowned vault with a deck of
      harpoons and bulkheads, read every enemy's intent, draft a stronger deck room by room —
      and settle accounts with the <b>Mother of Anchors</b>.</p>`;
  const showcase = el('div', 'title-cards');
  for (const id of ['lantern_flare', 'pressure_surge', 'winch_crank']) {
    showcase.appendChild(cardElement({ id, up: false }, { static: true }));
  }
  wrap.appendChild(showcase);
  const start = el('button', 'big-btn', '⚓ &nbsp;Begin the dive');
  start.addEventListener('click', h.onStartRun);
  wrap.appendChild(start);
  wrap.appendChild(el('div', 'howto', `
    <span>🖱️ <b>Click</b> a card, then its target</span>
    <span>⌨️ <b>1–9</b> play cards · <b>E</b> end turn</span>
    <span>⚡ <b>3 Energy</b> per turn · draw 5</span>
    <span>🗺️ Pick your path on the chart</span>`));
  stage.appendChild(wrap);
  renderHud(run);
}

export function renderMap(run, h) {
  stage.innerHTML = '';
  const wrap = el('div', 'map-wrap');
  wrap.appendChild(el('h1', 'screen-title', '🗺️ Chart of the Drowned Vault'));
  wrap.appendChild(el('p', 'screen-sub',
    run.current
      ? `Depth ${run.depth} cleared. Choose the next room — gold rings are reachable. The boss waits at the top.`
      : 'Choose your first room. Every path ends at the Mother of Anchors.'));
  const board = el('div', 'map-board');
  const available = availableNodes(run.map, run.current);
  const svgParts = ['<svg viewBox="0 0 100 100" preserveAspectRatio="none">'];
  const allRows = [...run.map.rows, [run.map.boss]];
  for (const row of allRows) {
    for (const node of row) {
      if (node.type === 'boss') continue;
      const from = nodePosition(run.map, node);
      const nextRow = node.row + 1 === run.map.rows.length ? [run.map.boss] : run.map.rows[node.row + 1];
      for (const c of node.next) {
        const toNode = nextRow[c];
        if (!toNode) continue;
        const to = nodePosition(run.map, toNode);
        const cls = node === run.current && available.includes(toNode) ? 'open'
          : node.visited && toNode.visited ? 'done' : '';
        svgParts.push(`<line class="map-edge ${cls}" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" vector-effect="non-scaling-stroke"/>`);
      }
    }
  }
  svgParts.push('</svg>');
  board.innerHTML = svgParts.join('');
  for (const row of allRows) {
    for (const node of row) {
      const pos = nodePosition(run.map, node);
      const meta = NODE_TYPES[node.type];
      const isAvailable = available.includes(node);
      const btn = el('button',
        `map-node${node.type === 'boss' ? ' boss' : ''}${isAvailable ? ' available' : ''}` +
        `${node.visited ? ' visited' : ''}${!isAvailable && !node.visited ? ' locked' : ''}`,
        `${node.visited && node !== run.current ? '✓' : meta.glyph}<small>${meta.label}</small>`);
      btn.style.left = `${pos.x}%`;
      btn.style.top = `${pos.y}%`;
      btn.title = `${meta.label} — ${meta.blurb}`;
      if (isAvailable) btn.addEventListener('click', () => h.onEnterNode(node));
      board.appendChild(btn);
    }
  }
  wrap.appendChild(board);
  wrap.appendChild(el('div', 'map-legend',
    Object.values(NODE_TYPES).map((t) => `<span><b>${t.glyph}</b> ${t.label}</span>`).join('')));
  stage.appendChild(wrap);
  renderHud(run);
}

export function renderCombat(run, h) {
  stage.innerHTML = '';
  const c = run.combat;
  const wrap = el('div', 'combat');
  const title = c.kind === 'boss' ? '🐙 BOSS — Mother of Anchors'
    : c.kind === 'elite' ? '☠️ Elite encounter' : `⚔️ Depth ${run.depth} — combat`;
  wrap.appendChild(el('h1', 'screen-title', title));
  const selectedDef = c.selected >= 0 ? cardDef(c.hand[c.selected]) : null;
  wrap.appendChild(el('p', 'screen-sub', selectedDef
    ? `🎯 Choose a target for <b>${selectedDef.name}</b> (click an enemy, Esc to cancel)`
    : `Turn ${c.turn} · read the intent badges, spend your Energy, then end the turn.`));

  const logBox = el('div', 'combat-log', c.log.map((line) => `<div>${line}</div>`).join(''));
  wrap.appendChild(logBox);

  const arena = el('div', 'arena');
  arena.appendChild(fighterElement(run.player, { hero: true, key: 'hero' }));
  const enemies = el('div', 'enemies');
  c.enemies.forEach((foe, i) => {
    enemies.appendChild(fighterElement(foe, {
      key: `enemy-${i}`,
      onClick: selectedDef && foe.hp > 0 ? () => h.onTargetEnemy(i) : null,
    }));
  });
  arena.appendChild(enemies);
  wrap.appendChild(arena);

  const handRow = el('div', 'hand-row');
  handRow.appendChild(pileElement('🂠', 'DRAW PILE', c.drawPile.length, ''));
  const orb = el('div', `energy-orb${c.energy === 0 ? ' empty' : ''}`,
    `<span class="bolt">⚡</span><span class="num">${c.energy}/${c.maxEnergy}</span><small>ENERGY</small>`);
  handRow.appendChild(orb);

  const hand = el('div', 'hand');
  const mid = (c.hand.length - 1) / 2;
  c.hand.forEach((inst, i) => {
    const def = cardDef(inst);
    const card = cardElement(inst, {
      tilt: (i - mid) * 3.2,
      selected: i === c.selected,
      unplayable: !canPlay(run, i),
      keyHint: i + 1,
    });
    card.addEventListener('click', () => h.onCardClick(i));
    hand.appendChild(card);
  });
  if (c.hand.length === 0) {
    hand.appendChild(el('p', 'screen-sub', 'Hand empty — end the turn to draw again.'));
  }
  handRow.appendChild(hand);

  const turnBox = el('div', 'turn-box');
  const endBtn = el('button', '', 'End Turn ⏭');
  endBtn.id = 'btn-endturn';
  endBtn.disabled = c.over;
  endBtn.addEventListener('click', h.onEndTurn);
  turnBox.appendChild(endBtn);
  turnBox.appendChild(el('div', 'turn-note',
    'Enemies act on their intent badges.<br>Block washes away each turn.'));
  handRow.appendChild(turnBox);
  handRow.appendChild(pileElement('♻️', 'DISCARD', c.discardPile.length, 'discard'));
  handRow.appendChild(pileElement('🔥', 'EXHAUST', c.exhaustPile.length, 'exhaust'));
  wrap.appendChild(handRow);
  stage.appendChild(wrap);
  renderHud(run);
}

function pileElement(glyph, label, count, cls) {
  return el('div', `pile ${cls}`,
    `<div class="stack">${glyph}</div><label>${label}<br><b>${count}</b> cards</label>`);
}

export function renderReward(run, h, reward) {
  stage.innerHTML = '';
  const wrap = el('div', 'panel-wrap');
  wrap.appendChild(el('h1', 'screen-title', reward.title));
  wrap.appendChild(el('p', 'screen-sub', reward.sub));
  if (reward.gold) wrap.appendChild(el('div', 'loot-line', `⬢ +${reward.gold} gold salvaged`));
  if (reward.relic) {
    const r = RELICS[reward.relic];
    wrap.appendChild(el('div', 'loot-line', `${r.glyph} Relic found: ${r.name} — ${r.text}`));
  }
  wrap.appendChild(el('p', 'screen-sub', 'Choose <b>1 card</b> to add to your deck:'));
  const row = el('div', 'card-row');
  reward.cards.forEach((inst) => {
    const card = cardElement(inst, { static: true });
    card.style.cursor = 'pointer';
    card.addEventListener('click', () => h.onPickReward(inst));
    row.appendChild(card);
  });
  wrap.appendChild(row);
  const skip = el('button', 'ghost-btn', 'Skip — keep the deck lean');
  skip.addEventListener('click', () => h.onPickReward(null));
  wrap.appendChild(skip);
  stage.appendChild(wrap);
  renderHud(run);
}

export function renderShop(run, h, stock) {
  stage.innerHTML = '';
  const wrap = el('div', 'panel-wrap');
  wrap.appendChild(el('h1', 'screen-title', '⬢ The Salvage Shop'));
  wrap.appendChild(el('p', 'screen-sub',
    `A crab in spectacles polishes a till. You hold <b>${run.gold} gold</b>.`));
  const row = el('div', 'card-row');
  stock.forEach((item, i) => {
    const cell = el('div', '');
    const card = cardElement(item.inst, { static: true, unplayable: item.sold || run.gold < item.price });
    if (!item.sold && run.gold >= item.price) {
      card.style.cursor = 'pointer';
      card.addEventListener('click', () => h.onBuy(i));
    }
    cell.appendChild(card);
    cell.appendChild(el('div', 'price-tag', item.sold ? 'SOLD' : `⬢ ${item.price} gold`));
    row.appendChild(cell);
  });
  wrap.appendChild(row);
  const choices = el('div', 'choice-row');
  const heal = el('button', 'choice',
    `<span class="glyph">🩹</span><h3>Patch the suit — 45 gold</h3><p>Heal 18 HP right now.</p>`);
  heal.disabled = run.gold < 45 || run.player.hp >= run.player.maxHp;
  heal.addEventListener('click', h.onShopHeal);
  const remove = el('button', 'choice',
    `<span class="glyph">✂️</span><h3>Cut a card — 60 gold</h3><p>Remove the weakest card from your deck for good.</p>`);
  remove.disabled = run.gold < 60;
  remove.addEventListener('click', h.onShopRemove);
  choices.append(heal, remove);
  wrap.appendChild(choices);
  const leave = el('button', 'big-btn', 'Back to the chart 🗺️');
  leave.style.marginTop = '16px';
  leave.addEventListener('click', h.onLeaveRoom);
  wrap.appendChild(leave);
  stage.appendChild(wrap);
  renderHud(run);
}

export function renderChoiceRoom(run, h, room) {
  // Shared layout for rest / event / cache rooms: flavour + choice buttons.
  stage.innerHTML = '';
  const wrap = el('div', 'panel-wrap');
  wrap.appendChild(el('div', 'end-glyph', room.glyph));
  wrap.appendChild(el('h1', 'screen-title', room.title));
  const panel = el('div', 'panel');
  panel.innerHTML = `<p class="flavor">${room.flavor}</p>`;
  if (room.body) panel.innerHTML += `<p style="margin-top:8px">${room.body}</p>`;
  wrap.appendChild(panel);
  const row = el('div', 'choice-row');
  room.choices.forEach((choice, i) => {
    const btn = el('button', 'choice',
      `<span class="glyph">${choice.glyph}</span><h3>${choice.title}</h3><p>${choice.text}</p>`);
    if (choice.disabled) btn.disabled = true;
    btn.addEventListener('click', () => h.onRoomChoice(i));
    row.appendChild(btn);
  });
  wrap.appendChild(row);
  stage.appendChild(wrap);
  renderHud(run);
}

export function renderEnd(run, h, victory) {
  stage.innerHTML = '';
  const wrap = el('div', 'panel-wrap');
  wrap.style.justifyContent = 'center';
  wrap.appendChild(el('div', 'end-glyph', victory ? '🏆' : '⚰️'));
  wrap.appendChild(el('h1', 'screen-title',
    victory ? 'THE LEDGER IS SETTLED' : 'THE VAULT KEEPS YOU'));
  wrap.appendChild(el('p', 'screen-sub', victory
    ? 'The Mother of Anchors lets go. You surface with the vault\'s heart and a deck worth singing about.'
    : `Your lantern gutters out at depth ${run.depth}. The vault adds your name to its ledger.`));
  const stats = el('div', 'stat-grid', `
    <div class="stat"><b>${run.depth}</b><span>depth reached</span></div>
    <div class="stat"><b>${run.kills}</b><span>enemies settled</span></div>
    <div class="stat"><b>${run.deck.length}</b><span>cards drafted</span></div>
    <div class="stat"><b>${run.relics.length}</b><span>relics found</span></div>
    <div class="stat"><b>${run.gold}</b><span>gold salvaged</span></div>`);
  wrap.appendChild(stats);
  const again = el('button', 'big-btn', '⚓ &nbsp;Dive again (new run)');
  again.addEventListener('click', h.onStartRun);
  wrap.appendChild(again);
  stage.appendChild(wrap);
  renderHud(run);
}

export function showOverlay(html) {
  document.getElementById('overlay-body').innerHTML = html;
  document.getElementById('overlay').hidden = false;
}

export function hideOverlay() {
  document.getElementById('overlay').hidden = true;
}

export function deckOverlayHtml(run) {
  const sorted = run.deck.slice().sort((a, b) =>
    cardDef(a).name.localeCompare(cardDef(b).name));
  return `<h2>🂠 Your deck (${run.deck.length} cards)</h2>
    <p>Drafted cards join this deck for the rest of the run. Upgrades show as <b>+</b>.</p>
    <div class="deck-grid">${sorted.map((inst) => cardElement(inst, { static: true }).outerHTML).join('')}</div>`;
}

export function helpOverlayHtml() {
  return `<h2>🤿 How to play Abyss Ledger</h2>
  <ul>
    <li><b>Goal:</b> cross the chart room by room and defeat the <b>Mother of Anchors</b> (boss, top of the map).</li>
    <li><b>Combat:</b> you have <b>⚡ 3 Energy</b> each turn and draw <b>5 cards</b>. Click a card; attacks then ask for a target — click an enemy. Keys <b>1–9</b> select cards, <b>E</b> ends the turn.</li>
    <li><b>Intents:</b> the badge over each enemy is its next move — ⚔️ attack (with damage), 🛡️ Block, ⬆️ buff, 🌀 debuff, ⏳ a heavy hit is coming. Plan around them.</li>
    <li><b>Block</b> absorbs damage but washes away at the start of your next turn. <b>Exposed</b> foes take +50% damage, <b>Sapped</b> attackers deal 25% less, <b>Brine</b> poisons each turn ignoring Block.</li>
    <li><b>Deckbuilding:</b> after each fight pick 1 of 3 cards (or skip). Elites and caches grant <b>relics</b>; air pockets heal or upgrade; the shop sells cards, healing and card removal.</li>
    <li><b>Piles:</b> played cards go to the discard pile, which reshuffles into the draw pile. <i>Exhaust</i> cards and powers leave combat entirely.</li>
  </ul>
  <p>Tip: <b>Lantern Flare</b> (Exposed) before a big <b>Pressure Surge</b>, and save Block for the turn a ⏳ charge lands.</p>`;
}

let toastTimer = null;
export function toast(message) {
  const node = document.getElementById('toast');
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 2600);
}
