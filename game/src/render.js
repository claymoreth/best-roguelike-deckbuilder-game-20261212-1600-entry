// All HTML builders. Pure string templates; main.js owns state and events.
import { resolveCard } from './cards.js';
import { intentDisplay } from './combat.js';
import { NODE_META, ACT_NAMES } from './map.js';
import { RELIC_BY_ID } from './relics.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const img = (src, alt) => `<img src="${src}" alt="${esc(alt)}" onerror="this.remove()">`;

export function cardHTML(inst, opts = {}) {
  const c = resolveCard(inst);
  const style = opts.style ? ` style="${opts.style}"` : '';
  const cls = ['card', `rarity-${c.rarity}`, `type-${c.type}`, c.up ? 'upgraded' : '', opts.cls || ''].join(' ');
  const data = opts.data || '';
  return `<div class="${cls}"${style} ${data} title="${esc(c.name)} — ${esc(c.text)}">
    <div class="cost">${c.cost}</div>
    <div class="gem" title="${c.rarity}"></div>
    <div class="cname">${esc(c.name)}</div>
    <div class="cart"><div class="cg">${c.glyph}</div>${img(`assets/cards/${c.id}.jpg`, c.name)}<div class="cart-shine"></div></div>
    <div class="ctype"><span>${c.type}</span></div>
    <div class="ctext">${esc(c.text)}</div>
    ${opts.key ? `<div class="keyhint">${opts.key}</div>` : ''}
  </div>`;
}

export function topbarHTML(run, muted) {
  const relics = run.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return r ? `<div class="relic" data-tip="${esc(r.name)} — ${esc(r.text)}">${r.glyph}</div>` : '';
  }).join('');
  return `<div class="topbar">
    <div class="brand">Gilded Requiem</div>
    <div class="relic-row">${relics}</div>
    <div class="spacer"></div>
    <div class="stat"><span class="ic">✚</span>${run.hp}<small>/ ${run.maxHp} HP</small></div>
    <div class="stat"><span class="ic">◎</span>${run.gold}<small>Gold</small></div>
    <div class="stat"><span class="ic">♜</span><small>${ACT_NAMES[run.act].split(' — ')[0]} · Floor</small>${run.floor}</div>
    <button class="icon-btn" data-action="deck" title="View deck">▦</button>
    <button class="icon-btn" data-action="mute" title="Sound">${muted ? '✕' : '♪'}</button>
    <button class="icon-btn" data-action="menu" title="Menu">☰</button>
  </div>`;
}

const STATUS_META = {
  poison: ['☠', 'Poison'], weak: ['▼', 'Weak'], vuln: ['◎', 'Vulnerable'],
  str: ['▲', 'Strength'], frail: ['◇', 'Frail'],
};
export function statusHTML(status) {
  return Object.entries(STATUS_META)
    .filter(([k]) => status[k] > 0)
    .map(([k, [icon, name]]) => `<span class="status ${k}" title="${name}">${icon} ${status[k]}</span>`)
    .join('');
}

function fighterHTML(kind, f, extra = '') {
  const pct = Math.max(0, Math.round((f.hp / f.maxHp) * 100));
  const fb = f.art.replace(/^e-/, '');
  return `${extra}
    <div class="figure"><div class="fig-glow"></div>
      <div class="glyph-fallback">${f.glyph}</div>${img(`assets/stage/fb-${fb}.jpg`, f.name)}
      ${f.block > 0 ? `<div class="block-badge" title="Block">${f.block}</div>` : ''}
    </div>
    <div class="plate">
      <div class="fname">${esc(f.name)}</div>
      <div class="ftitle">${esc(f.title || '')}</div>
      <div class="hpbar"><div class="fill" style="width:${pct}%"></div><div class="hptxt">${f.hp} / ${f.maxHp}</div></div>
      <div class="status-row">${statusHTML(f.status)}</div>
    </div>`;
}

export function combatHTML(run, s, ui, muted) {
  const hero = { name: 'Liebe', title: 'Bearer of the Last Lantern', art: 'liebe', glyph: '✦', ...s.player };
  const enemies = s.enemies.map((e) => {
    const intent = e.hp > 0 ? intentDisplay(s, e) : null;
    const intentHTML = intent
      ? `<div class="intent ${intent.kind}" title="${esc(intent.label)}"><span class="ii">${intent.icon}</span><span class="it">${esc(intent.text)}</span><span class="il">${esc(intent.label)}</span></div>` : '';
    const cls = ['fighter', 'enemy', e.elite ? 'elite' : '', e.id === 'lucifero' || e.id === 'bishop' || e.id === 'seraph' ? 'boss' : '',
      e.hp <= 0 ? 'dead' : '', ui.targeting && e.hp > 0 ? 'targetable' : '', ui.hitUid === e.uid ? 'hit' : ''].join(' ');
    return `<div class="${cls}" data-action="enemy" data-uid="${e.uid}" id="fighter-${e.uid}">${fighterHTML('enemy', e, intentHTML)}</div>`;
  }).join('');
  const n = s.hand.length;
  const hand = s.hand.map((inst, i) => {
    const c = resolveCard(inst);
    const rot = n > 1 ? (i - (n - 1) / 2) * 4.2 : 0;
    const lift = n > 1 ? Math.abs(i - (n - 1) / 2) * 7 : 0;
    const playable = c.cost <= s.energy && !s.over;
    return cardHTML(inst, {
      style: `transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i + 1}`,
      cls: `${playable ? '' : 'unplayable'} ${ui.selected === i ? 'selected' : ''}`,
      data: `data-action="card" data-index="${i}"`,
      key: i < 9 ? i + 1 : '',
    });
  }).join('');
  const orbs = Array.from({ length: Math.max(s.maxEnergy, s.energy) }, (_, i) =>
    `<div class="orb ${i < s.energy ? '' : 'spent'}">${i < s.energy ? '✦' : ''}</div>`).join('');
  return `<div class="screen ${ui.shake ? 'screen-shake' : ''}">
    <div class="bg bg-battle"></div>
    ${topbarHTML({ ...run, hp: s.player.hp }, muted)}
    ${ui.banner ? `<div class="turn-banner">${esc(ui.banner)}</div>` : ''}
    <div class="stage count-${s.enemies.length}">
      <div class="stage-floor"></div>
      <div class="fighter hero ${ui.hitUid === 'player' ? 'hit' : ''}" id="fighter-player">${fighterHTML('hero', hero)}</div>
      <div class="enemies">${enemies}</div>
    </div>
    ${ui.targeting ? '<div class="target-hint">Choose a target — or press Esc to cancel</div>' : ''}
    <div class="combat-bottom">
      <div class="piles">
        <button class="pile" data-action="pile" data-pile="draw"><div class="stack">✦</div><div class="pcount">${s.drawPile.length}</div><div class="plabel">Draw</div></button>
        <button class="pile" data-action="pile" data-pile="discard"><div class="stack">☾</div><div class="pcount">${s.discardPile.length}</div><div class="plabel">Discard</div></button>
        <button class="pile" data-action="pile" data-pile="exhaust"><div class="stack">♨</div><div class="pcount">${s.exhaustPile.length}</div><div class="plabel">Exhaust</div></button>
      </div>
      <div class="hand">${hand}</div>
      <div class="energy-wrap">
        <div class="energy-orbs">${orbs}</div>
        <div class="energy-label">Energy ${s.energy}/${s.maxEnergy} · Turn ${s.turn}</div>
        <button class="btn primary end-turn" data-action="end-turn" ${s.over ? 'disabled' : ''}>End Turn ⏎</button>
      </div>
    </div>
  </div>`;
}

export function menuHTML(hasSaveGame, muted) {
  return `<div class="screen">
    <div class="bg bg-menu"></div>
    <div class="menu-wrap">
      <div class="menu-eyebrow">A Roguelike Deckbuilder</div>
      <h1 class="menu-title">GILDED<br>REQUIEM</h1>
      <div class="menu-sub">Liebe and the Last Lantern</div>
      <hr class="hairline menu-rule">
      <div class="menu-btns">
        ${hasSaveGame ? '<button class="btn primary" data-action="continue">Continue the Climb</button>' : ''}
        <button class="btn ${hasSaveGame ? '' : 'primary'}" data-action="new-run">New Run</button>
        <button class="btn" data-action="howto">How to Play</button>
        <button class="btn" data-action="mute">${muted ? 'Sound: Off' : 'Sound: On'}</button>
      </div>
    </div>
    <div class="menu-foot">Three acts · One lantern · No mercy from the Morning Star</div>
  </div>`;
}

export function howtoHTML() {
  return `<div class="modal-veil"><div class="modal">
    <h2>How to Play</h2><hr class="hairline" style="margin:16px 0">
    <p>Liebe climbs the gilded cathedral tower to face <b>Lucifero</b>, the fallen Morning Star. Each run is a new tower: choose your path on the map, build your deck, and survive three acts.</p>
    <ul>
      <li><b>Combat:</b> you draw 5 cards and gain 3 Energy each turn. Click a card to play it; attack cards then ask for a target. Keys <b>1–5</b> select, <b>Enter</b> ends the turn, <b>Esc</b> cancels.</li>
      <li><b>Intents:</b> the pill above each enemy shows exactly what it will do next — ⚔ attack, 🛡 block, ▲ buff, ▼ debuff, ☠ poison. Block absorbs damage and expires next turn.</li>
      <li><b>Statuses:</b> Poison ticks each turn, Weak cuts attack damage, Vulnerable amplifies it, Frail weakens Block, Strength adds damage.</li>
      <li><b>The map:</b> ⚔ battle, ♞ elite (relic!), ♨ rest (heal or upgrade), ◎ shop, ? event, ♛ treasure — and a boss at each act's summit.</li>
      <li><b>Rewards:</b> after battle choose 1 of 3 cards (or skip to stay lean). Relics are permanent blessings. Your run auto-saves; Continue resumes it.</li>
    </ul>
    <div class="close-row"><button class="btn primary" data-action="close-modal">Begin the Climb</button></div>
  </div></div>`;
}

export function mapHTML(run, availableIds, muted) {
  const map = run.map;
  const pos = (n) => ({ x: 6 + (n.col / 5) * 88, y: n.type === 'boss' ? 50 : 20 + n.row * 30 });
  let lines = '';
  for (const n of map.nodes) {
    for (const nextId of n.next) {
      const m = map.nodes.find((x) => x.id === nextId);
      if (!m) continue;
      const a = pos(n), b = pos(m);
      const lit = n.id === run.currentNode && availableIds.includes(nextId);
      lines += `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%" stroke="${lit ? '#ecd9a8' : 'rgba(201,164,92,.34)'}" stroke-width="${lit ? 2.4 : 1.4}" stroke-dasharray="${lit ? '0' : '5 6'}"/>`;
    }
  }
  const nodes = map.nodes.map((n) => {
    const p = pos(n);
    const meta = NODE_META[n.type];
    const state = n.id === run.currentNode ? 'current' : availableIds.includes(n.id) ? 'available' : n.visited ? 'visited' : 'locked';
    const label = n.type === 'boss' ? (run.act === 3 ? 'Lucifero' : 'Boss') : meta.label;
    return `<button class="map-node ${n.type} ${state}" style="left:${p.x}%;top:${p.y}%"
      ${state === 'available' ? `data-action="node" data-id="${n.id}"` : ''} title="${label}">
      ${meta.icon}<span class="nl">${label}</span></button>`;
  }).join('');
  return `<div class="screen">
    <div class="bg bg-map bg-dim"></div>
    ${topbarHTML(run, muted)}
    <div class="map-head"><h2>${ACT_NAMES[run.act]}</h2>
    <p>Choose Liebe’s path up the tower — every landing is a wager.</p></div>
    <div class="map-stage"><svg>${lines}</svg>${nodes}</div>
  </div>`;
}

export function rewardHTML(run, reward, muted) {
  const cards = reward.cards.map((inst, i) =>
    `<div class="choice-col">${cardHTML(inst, { cls: 'static', data: `data-action="reward-card" data-index="${i}"` })}</div>`).join('');
  const relic = reward.relic ? `<div class="choice-col"><div class="relic-big">${reward.relic.glyph}</div>
    <div class="price">${esc(reward.relic.name)}</div><p style="max-width:230px;text-align:center;font-style:italic">${esc(reward.relic.text)}</p></div>` : '';
  return `<div class="screen"><div class="bg bg-battle bg-dim"></div>${topbarHTML(run, muted)}
    <div class="center-stage"><h2>Victory</h2>
    <div class="sub">The court thins. Spoils: <b>${reward.gold} Gold</b>${reward.relic ? ' and a relic' : ''}. Choose one card for your deck.</div>
    <div class="choice-row">${cards}${relic}</div>
    <div style="margin-top:30px"><button class="btn" data-action="reward-skip">Skip — Stay Lean</button></div>
    </div></div>`;
}

export function shopHTML(run, shop, muted) {
  const cards = shop.cards.map((item, i) => item.sold
    ? '<div class="choice-col"><div class="price">Sold</div></div>'
    : `<div class="choice-col">${cardHTML(item.inst, { cls: 'static', data: `data-action="shop-card" data-index="${i}"` })}
       <div class="price">◎ ${item.price}</div></div>`).join('');
  const relic = shop.relic && !shop.relicSold
    ? `<div class="choice-col"><div class="relic-big" data-action="shop-relic" style="cursor:pointer">${shop.relic.glyph}</div>
       <div class="price">${esc(shop.relic.name)} · ◎ ${shop.relicPrice}</div>
       <p style="max-width:220px;text-align:center;font-style:italic">${esc(shop.relic.text)}</p></div>`
    : '<div class="choice-col"><div class="price">Relic sold</div></div>';
  return `<div class="screen"><div class="bg bg-map bg-dim"></div>${topbarHTML(run, muted)}
    <div class="center-stage"><h2>The Gilded Merchant</h2>
    <div class="sub">“Gold for grace, little lantern. No refunds in heaven.”</div>
    <div class="choice-row">${cards}${relic}</div>
    <div style="display:flex;gap:14px;margin-top:30px;flex-wrap:wrap;justify-content:center">
      <button class="btn small" data-action="shop-heal" ${shop.healed ? 'disabled' : ''}>Heal 25 HP · ◎ ${shop.healPrice}</button>
      <button class="btn small" data-action="shop-remove" ${shop.removed ? 'disabled' : ''}>Remove a Card · ◎ ${shop.removePrice}</button>
      <button class="btn small primary" data-action="leave">Leave Shop</button>
    </div></div></div>`;
}

export function restHTML(run, muted) {
  return `<div class="screen"><div class="bg bg-map bg-dim"></div>${topbarHTML(run, muted)}
    <div class="center-stage"><h2>A Candlelit Landing</h2>
    <div class="sub">For one breath, the tower is quiet. Liebe tends the lantern.</div>
    <div class="panel-box"><div class="relic-big">♨</div>
    <div class="btns">
      <button class="btn" data-action="rest-heal">Rest — Heal ${Math.round(run.maxHp * 0.35)} HP</button>
      <button class="btn" data-action="rest-upgrade">Forge — Upgrade a Card</button>
    </div></div></div></div>`;
}

export function eventHTML(run, ev, muted) {
  const choices = ev.choices.map((c, i) =>
    `<button class="btn" data-action="event-choice" data-index="${i}">${esc(c.label)}</button>`).join('');
  return `<div class="screen"><div class="bg bg-map bg-dim"></div>${topbarHTML(run, muted)}
    <div class="center-stage"><h2>${esc(ev.title)}</h2><div class="sub"></div>
    <div class="panel-box"><p>${esc(ev.text)}</p><div class="btns">${choices}</div></div>
    </div></div>`;
}

export function treasureHTML(run, reward, muted) {
  return `<div class="screen"><div class="bg bg-map bg-dim"></div>${topbarHTML(run, muted)}
    <div class="center-stage"><h2>A Gilded Reliquary</h2>
    <div class="sub">It opens like a held breath released.</div>
    <div class="panel-box"><div class="relic-big">${reward.relic ? reward.relic.glyph : '◎'}</div>
    <p>${reward.relic ? `<b>${esc(reward.relic.name)}</b> — ${esc(reward.relic.text)}` : 'A purse of old gold.'}<br>+${reward.gold} Gold</p>
    <div class="btns"><button class="btn primary" data-action="leave">Take and Climb</button></div></div>
    </div></div>`;
}

export function deckModalHTML(title, cards, action) {
  const grid = cards.map((inst, i) =>
    cardHTML(inst, { cls: 'static', data: action ? `data-action="${action}" data-index="${i}"` : '' })).join('');
  return `<div class="modal-veil"><div class="modal" style="max-width:1060px">
    <h2>${esc(title)} (${cards.length})</h2><hr class="hairline" style="margin:16px 0">
    <div class="deck-grid">${grid || '<p>Empty.</p>'}</div>
    <div class="close-row"><button class="btn" data-action="close-modal">Close</button></div>
  </div></div>`;
}

export function endHTML(run, won, score, minutes) {
  return `<div class="screen"><div class="bg ${won ? 'bg-menu' : 'bg-battle'} bg-dim"></div>
    <div class="center-stage">
    <div class="menu-eyebrow">${won ? 'The Tower Falls Silent' : 'The Lantern Goes Out'}</div>
    <h2 class="end-title">${won ? 'REQUIEM<br>COMPLETE' : 'THE CLIMB<br>ENDS'}</h2>
    <div class="sub">${won
      ? 'Lucifero kneels. Dawn, at last, is only dawn — and Liebe carries it home.'
      : `Liebe fell on floor ${run.floor} of ${ACT_NAMES[run.act]}. The court keeps its gold… this time.`}</div>
    <div class="panel-box"><div class="summary-grid">
      <span>Floors climbed</span><b>${run.floor}</b>
      <span>Act reached</span><b>${run.act} of 3</b>
      <span>Cards in deck</span><b>${run.deck.length}</b>
      <span>Relics gathered</span><b>${run.relics.length}</b>
      <span>Gold held</span><b>${run.gold}</b>
      <span>Time</span><b>${minutes} min</b>
      <span>Score</span><b>${score}</b>
    </div>
    <div class="btns"><button class="btn primary" data-action="new-run">New Run</button>
    <button class="btn" data-action="menu">Return to Menu</button></div></div>
    </div></div>`;
}
