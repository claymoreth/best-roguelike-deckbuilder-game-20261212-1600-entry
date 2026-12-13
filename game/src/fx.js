// GILDED REQUIEM — living-scene FX: ambient dust/embers/mist canvas, combat
// bursts, slash arcs, flying cards, mouse parallax. Pure presentation;
// no gameplay state lives here. Respects prefers-reduced-motion.
const fxReduced = typeof matchMedia !== 'undefined'
  && matchMedia('(prefers-reduced-motion: reduce)').matches;
let fxCanvas = null, fxCtx = null, fxW = 0, fxH = 0;
const fxAmbient = [];   // drifting gold dust / embers
const fxParts = [];     // burst particles
const fxSlashes = [];   // slash arcs
let fxLast = 0, fxT = 0;

function fxResize() {
  if (!fxCanvas) return;
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  fxW = innerWidth; fxH = innerHeight;
  fxCanvas.width = Math.round(fxW * dpr);
  fxCanvas.height = Math.round(fxH * dpr);
  fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function fxSeedAmbient() {
  fxAmbient.length = 0;
  const n = fxReduced ? 0 : 90;
  for (let i = 0; i < n; i++) {
    fxAmbient.push({
      x: Math.random() * fxW, y: Math.random() * fxH,
      r: 0.6 + Math.random() * 1.7,
      vx: -6 + Math.random() * 12, vy: -14 + Math.random() * 18,
      ph: Math.random() * Math.PI * 2,
      ember: Math.random() < 0.3,
    });
  }
}

function fxFrame(now) {
  requestAnimationFrame(fxFrame);
  if (!fxCtx) return;
  const dt = Math.min(0.05, (now - fxLast) / 1000 || 0.016);
  fxLast = now; fxT += dt;
  const c = fxCtx;
  c.clearRect(0, 0, fxW, fxH);
  // ambient gold dust + embers, twinkling and drifting upward
  for (const p of fxAmbient) {
    p.x += (p.vx + Math.sin(fxT * 0.7 + p.ph) * 9) * dt;
    p.y += p.vy * dt;
    if (p.y < -8) { p.y = fxH + 8; p.x = Math.random() * fxW; }
    if (p.x < -8) p.x = fxW + 8; else if (p.x > fxW + 8) p.x = -8;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(fxT * 1.6 + p.ph));
    c.globalAlpha = (p.ember ? 0.55 : 0.34) * tw;
    c.fillStyle = p.ember ? '#ffb45e' : '#ecd9a8';
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.2832); c.fill();
    if (p.r > 1.9) { // halo on the big motes
      c.globalAlpha *= 0.16;
      c.beginPath(); c.arc(p.x, p.y, p.r * 2.6, 0, 6.2832); c.fill();
    }
  }
  // burst particles (sparks, poison drips, heal motes, ash)
  for (let i = fxParts.length - 1; i >= 0; i--) {
    const p = fxParts[i];
    p.life -= dt;
    if (p.life <= 0) { fxParts.splice(i, 1); continue; }
    p.vy += p.grav * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    const k = p.life / p.max;
    c.globalAlpha = Math.min(1, k * 1.6);
    c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.r * (0.4 + 0.6 * k), 0, 6.2832); c.fill();
  }
  // slash arcs: a bright crescent that sweeps and fades
  for (let i = fxSlashes.length - 1; i >= 0; i--) {
    const s = fxSlashes[i];
    s.life -= dt;
    if (s.life <= 0) { fxSlashes.splice(i, 1); continue; }
    const k = 1 - s.life / s.max;              // 0..1 progress
    const sweep = 2.1, start = s.ang - sweep / 2 + sweep * k * 0.55;
    c.globalAlpha = Math.sin(Math.min(1, k) * Math.PI) * 0.95;
    c.strokeStyle = s.color;
    c.lineCap = 'round';
    c.lineWidth = 13 * (1 - k * 0.55);
    c.shadowColor = s.color; c.shadowBlur = 22;
    c.beginPath(); c.arc(s.x, s.y, s.r, start, start + sweep * 0.62); c.stroke();
    c.lineWidth = 4; c.strokeStyle = '#fff8e7';
    c.beginPath(); c.arc(s.x, s.y, s.r, start + 0.12, start + sweep * 0.55); c.stroke();
    c.shadowBlur = 0;
  }
  c.globalAlpha = 1;
}

export function fxInit() {
  if (fxCanvas) return;
  fxCanvas = document.createElement('canvas');
  fxCanvas.id = 'fx-canvas';
  document.body.appendChild(fxCanvas);
  fxCtx = fxCanvas.getContext('2d');
  fxResize(); fxSeedAmbient();
  addEventListener('resize', () => { fxResize(); fxSeedAmbient(); });
  if (!fxReduced) {
    // subtle mouse parallax: background drifts opposite, stage follows less
    addEventListener('pointermove', (ev) => {
      const px = (ev.clientX / innerWidth - 0.5) * 2;
      const py = (ev.clientY / innerHeight - 0.5) * 2;
      document.documentElement.style.setProperty('--px', px.toFixed(3));
      document.documentElement.style.setProperty('--py', py.toFixed(3));
    }, { passive: true });
  }
  requestAnimationFrame(fxFrame);
}

const FX_COLORS = {
  gold: ['#ecd9a8', '#e3c27c', '#fff3cf', '#c9a45c'],
  hit: ['#ffd9a8', '#ff9a6a', '#fff3cf', '#e86a4a'],
  poison: ['#a8d98a', '#6fae4a', '#d8f2b8'],
  heal: ['#b6e39a', '#e8ffd8', '#ecd9a8'],
  ash: ['#9a8f74', '#6a5f4a', '#c9bda0', '#4a4234'],
  block: ['#b9cede', '#dfeaf5', '#8fb4cc'],
};
export function fxBurst(x, y, kind = 'gold', count = 26, power = 1) {
  if (fxReduced) return;
  const colors = FX_COLORS[kind] || FX_COLORS.gold;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (40 + Math.random() * 260) * power;
    const life = 0.45 + Math.random() * 0.75;
    fxParts.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - (kind === 'heal' || kind === 'ash' ? 90 : 30),
      grav: kind === 'poison' ? 520 : kind === 'ash' ? -26 : kind === 'heal' ? -70 : 300,
      r: 1.6 + Math.random() * 3.4,
      life, max: life,
      color: colors[(Math.random() * colors.length) | 0],
    });
  }
  if (fxParts.length > 700) fxParts.splice(0, fxParts.length - 700);
}

export function fxSlash(x, y, dir = 1, big = false) {
  if (fxReduced) return;
  fxSlashes.push({
    x, y, r: big ? 120 : 88,
    ang: dir > 0 ? -0.5 : Math.PI + 0.5,
    life: 0.34, max: 0.34,
    color: big ? '#ffd98a' : '#f2d492',
  });
}

export function fxCenter(el) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height * 0.42, rect: r };
}

// Clone a hand card and fly it in an arc to the target, trailing sparks.
export function fxFlyCard(cardEl, targetEl) {
  if (fxReduced || !cardEl || !targetEl) return;
  const a = cardEl.getBoundingClientRect();
  const b = fxCenter(targetEl);
  const clone = cardEl.cloneNode(true);
  clone.className = cardEl.className.replace(/\b(selected|unplayable)\b/g, '') + ' flying-card';
  clone.removeAttribute('data-action');
  Object.assign(clone.style, {
    position: 'fixed', left: `${a.left}px`, top: `${a.top}px`,
    width: `${a.width}px`, height: `${a.height}px`, margin: '0',
    zIndex: '65', pointerEvents: 'none',
  });
  document.body.appendChild(clone);
  const dx = b.x - (a.left + a.width / 2);
  const dy = b.y - (a.top + a.height / 2);
  const trail = setInterval(() => {
    const r = clone.getBoundingClientRect();
    fxBurst(r.left + r.width / 2, r.top + r.height / 2, 'gold', 3, 0.35);
  }, 34);
  const anim = clone.animate([
    { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
    { transform: `translate(${dx * 0.45}px,${dy * 0.55 - 130}px) rotate(${dx > 0 ? 14 : -14}deg) scale(1.12)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${dx}px,${dy}px) rotate(${dx > 0 ? 26 : -26}deg) scale(0.32)`, opacity: 0.15 },
  ], { duration: 460, easing: 'cubic-bezier(.3,.7,.4,1)' });
  anim.onfinish = () => { clearInterval(trail); clone.remove(); };
  setTimeout(() => { clearInterval(trail); clone.remove(); }, 700);
}
