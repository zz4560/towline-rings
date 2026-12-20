// HUD: lit instruments — heading compass tape, speed tape, altitude tape,
// artificial horizon, throttle + cable gauges, hull, score/combo, zone/ring
// progress, weather label, boss HP bar, upcoming-rings minimap strip.
import { clamp } from './data.js';

function panel(ctx, x, y, w, h, r = 10) {
  ctx.fillStyle = 'rgba(8,14,28,.62)'; ctx.strokeStyle = 'rgba(120,220,255,.45)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}
const font = (w, s) => `${w} ${s}px system-ui,sans-serif`;

export function drawHUD(ctx, W, H, g) {
  ctx.save(); ctx.textBaseline = 'middle';
  // --- Heading compass tape (top centre) ---
  const cw = 340, cx = W / 2 - cw / 2;
  panel(ctx, cx, 12, cw, 40);
  ctx.save(); ctx.beginPath(); ctx.roundRect(cx, 12, cw, 40, 10); ctx.clip();
  ctx.fillStyle = '#bfe9ff'; ctx.font = font(700, 14); ctx.textAlign = 'center';
  for (let d = -90; d <= 90; d += 30) {
    const hd = ((Math.round((g.heading + d) / 30) * 30) % 360 + 360) % 360;
    const x = W / 2 + (hd - g.heading > 180 ? hd - g.heading - 360 : hd - g.heading < -180 ? hd - g.heading + 360 : hd - g.heading) * 2.6;
    const label = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[hd] || String(hd / 10).padStart(2, '0');
    ctx.fillText(label, x, 27);
    ctx.fillRect(x - 1, 38, 2, 8);
  }
  ctx.restore();
  ctx.fillStyle = '#ffe45e'; ctx.beginPath();
  ctx.moveTo(W / 2 - 7, 12); ctx.lineTo(W / 2 + 7, 12); ctx.lineTo(W / 2, 22); ctx.fill();
  ctx.font = font(800, 15); ctx.fillText(String(Math.round(g.heading)).padStart(3, '0') + '°', W / 2, 64);

  // --- Speed tape (left) + altitude tape (right) ---
  tape(ctx, 16, H * 0.3, 86, H * 0.4, g.speed, 20, 'KT', '#37e0c8', g.stall);
  tape(ctx, W - 102, H * 0.3, 86, H * 0.4, g.altitude, 200, 'FT', '#7ac7ff', g.altitude < 420);
  if (g.stall) warn(ctx, W, '⚠ STALL — ADD THROTTLE (W)');
  else if (g.altitude < 420 && g.phase === 'fly') warn(ctx, W, '⚠ TERRAIN — CLIMB');

  // --- Score / zone / weather (top corners) ---
  panel(ctx, 16, 12, 238, 86);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffe45e'; ctx.font = font(800, 24);
  ctx.fillText('★ ' + g.score, 30, 36);
  ctx.fillStyle = '#fff'; ctx.font = font(700, 15);
  ctx.fillText(`Zone ${g.zoneIndex + 1}/12 · ${g.zone.name}`, 30, 62);
  ctx.fillStyle = '#bfe9ff'; ctx.font = font(600, 14);
  ctx.fillText(g.phase === 'runway' ? 'FINAL APPROACH — RUNWAY 27' :
    `Rings ${g.ringsDone}/72 · this zone ${g.zoneRings}/6`, 30, 84);
  if (g.combo > 1) { ctx.fillStyle = '#ff9f1c'; ctx.font = font(800, 20);
    ctx.fillText('COMBO ×' + g.combo, 30, 118); }

  panel(ctx, W - 254, 12, 238, 86);
  ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.font = font(800, 19);
  ctx.fillText('☁ ' + g.weather.name, W - 30, 36);
  ctx.fillStyle = '#bfe9ff'; ctx.font = font(600, 14);
  ctx.fillText(g.aircraft.name + ' · cable ' + g.cable.toFixed(2) + '×', W - 30, 62);
  ctx.fillText('Points ' + g.points + ' · upgrades ' + g.upgrades.reduce((a, b) => a + b, 0) + '/24', W - 30, 84);

  // --- Boss HP bar ---
  if (g.boss) {
    const bw = 420, bx = W / 2 - bw / 2;
    panel(ctx, bx, 84, bw, 40);
    ctx.fillStyle = '#ff8fa3'; ctx.font = font(800, 15); ctx.textAlign = 'center';
    ctx.fillText(`★ STORM BOSS — ${g.boss.name} · pod passes ${g.boss.hp - g.bossLeft}/${g.boss.hp}`, W / 2, 98);
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.roundRect(bx + 14, 110, bw - 28, 8, 4); ctx.fill();
    ctx.fillStyle = '#ff4757'; ctx.beginPath();
    ctx.roundRect(bx + 14, 110, (bw - 28) * (g.bossLeft / g.boss.hp), 8, 4); ctx.fill();
  }

  // --- Artificial horizon + throttle (bottom left) ---
  const hx = 74, hy = H - 86, hr = 52;
  ctx.save(); ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(-g.bank * 0.55); ctx.translate(0, g.pitch * 26);
  ctx.fillStyle = '#2e7fd9'; ctx.fillRect(-hr - 20, -hr - 40, (hr + 20) * 2, hr + 40);
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-hr - 20, 0, (hr + 20) * 2, hr + 40);
  ctx.fillStyle = '#fff'; ctx.fillRect(-hr - 20, -1.5, (hr + 20) * 2, 3);
  ctx.restore();
  ctx.strokeStyle = 'rgba(120,220,255,.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 3; ctx.beginPath();
  ctx.moveTo(hx - 30, hy); ctx.lineTo(hx - 10, hy); ctx.lineTo(hx, hy + 7); ctx.lineTo(hx + 10, hy); ctx.lineTo(hx + 30, hy); ctx.stroke();
  ctx.fillStyle = '#bfe9ff'; ctx.font = font(700, 11); ctx.textAlign = 'center';
  ctx.fillText('HORIZON', hx, hy + hr + 13);
  gauge(ctx, 150, H - 138, 20, 104, g.throttle, '#ff9f1c', 'THR');
  gauge(ctx, 182, H - 138, 20, 104, (g.cable - 0.45) / 1.25, '#37e0c8', 'CABLE');

  // --- Hull (bottom right) ---
  const hull01 = clamp(g.hull / g.maxHull, 0, 1);
  panel(ctx, W - 254, H - 76, 238, 60);
  ctx.fillStyle = '#fff'; ctx.font = font(800, 15); ctx.textAlign = 'left';
  ctx.fillText('HULL ' + Math.max(0, Math.ceil(g.hull)) + ' / ' + g.maxHull, W - 238, H - 58);
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.roundRect(W - 238, H - 46, 206, 14, 7); ctx.fill();
  ctx.fillStyle = hull01 > 0.45 ? '#2eff7a' : hull01 > 0.22 ? '#ffe45e' : '#ff4757';
  ctx.beginPath(); ctx.roundRect(W - 238, H - 46, 206 * hull01, 14, 7); ctx.fill();

  // --- Minimap strip: upcoming rings as dots (bottom centre) ---
  const mw = 380, mx = W / 2 - mw / 2, my = H - 52;
  panel(ctx, mx, my, mw, 40);
  ctx.fillStyle = '#bfe9ff'; ctx.font = font(700, 11); ctx.textAlign = 'left';
  if (g.phase !== 'runway') ctx.fillText('NEXT RINGS →', mx + 12, my + 20);
  const upcoming = g.rings.filter(r => !r.done).sort((a, b) => a.z - b.z).slice(0, 8);
  upcoming.forEach((r, i) => {
    const x = mx + 118 + i * 32, y = my + 20 - clamp(r.y, -0.8, 0.8) * 13;
    ctx.strokeStyle = r.boss ? '#ff4757' : i === 0 ? '#ffe45e' : '#37e0c8'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x, y, r.boss ? 9 : 7, 0, 7); ctx.stroke();
  });
  if (g.phase === 'runway') { ctx.fillStyle = '#ffe45e'; ctx.font = font(800, 15);
    ctx.textAlign = 'center'; ctx.fillText('✈ RUNWAY 27 — LINE UP · SLOW · DESCEND', W / 2, my + 20); }

  // --- Centre message (ring result / zone intro) ---
  if (g.message && g.messageT > 0) {
    ctx.globalAlpha = clamp(g.messageT, 0, 1);
    ctx.fillStyle = g.messageColor || '#fff'; ctx.font = font(800, 34); ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 10;
    ctx.fillText(g.message, W / 2, H * 0.24);
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function tape(ctx, x, y, w, h, value, step, unit, color, danger) {
  panel(ctx, x, y, w, h);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.clip();
  ctx.fillStyle = '#bfe9ff'; ctx.font = font(600, 13); ctx.textAlign = 'center';
  const base = Math.round(value / step) * step;
  for (let i = -4; i <= 4; i++) {
    const v = base + i * step, yy = y + h / 2 - (v - value) / step * 34;
    if (v < 0) continue;
    ctx.fillText(String(v), x + w / 2, yy);
    ctx.fillRect(x + 6, yy - 1, 12, 2); ctx.fillRect(x + w - 18, yy - 1, 12, 2);
  }
  ctx.restore();
  ctx.fillStyle = danger ? '#ff4757' : color;
  ctx.beginPath(); ctx.roundRect(x + 8, y + h / 2 - 17, w - 16, 34, 7); ctx.fill();
  ctx.fillStyle = '#081426'; ctx.font = font(800, 19); ctx.textAlign = 'center';
  ctx.fillText(Math.round(value) + '', x + w / 2, y + h / 2 - 1);
  ctx.fillStyle = '#bfe9ff'; ctx.font = font(700, 11);
  ctx.fillText(unit, x + w / 2, y + h + 14);
}
function gauge(ctx, x, y, w, h, frac, color, label) {
  panel(ctx, x, y, w, h, 6);
  ctx.fillStyle = color;
  const fh = (h - 8) * clamp(frac, 0, 1);
  ctx.beginPath(); ctx.roundRect(x + 4, y + h - 4 - fh, w - 8, fh, 4); ctx.fill();
  ctx.fillStyle = '#bfe9ff'; ctx.font = font(700, 10); ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h + 13);
}
function warn(ctx, W, text) {
  if (Math.floor(performance.now() / 420) % 2) return;
  ctx.fillStyle = 'rgba(200,20,40,.88)'; ctx.beginPath(); ctx.roundRect(W / 2 - 190, 128, 380, 34, 9); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = font(800, 17); ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, 146);
}
export { panel, font };
