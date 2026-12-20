// Towline Rings — swing a cable-towed pod through 72 rings over 12 island
// zones: 6 aircraft, 9 weather fronts, 5 storm bosses, 24 upgrades.
// Only the pod scores. Lead the swing, reel the cable, thread the bosses,
// then land on runway 27. Keyboard + mouse, offline, no external assets.
import { ZONES, AIRCRAFT, WEATHER, ZONE_WEATHER, UPGRADE_TRACKS, RINGS_PER_ZONE,
  bossForZone, rng, clamp } from './data.js';
import { stepFlight, stepRings } from './physics.js';
import { drawScene, drawAircraft, drawPodAndCable } from './render.js';
import { drawHUD, panel, font } from './hud.js';
import { Input } from './input.js';
import { Sound } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '7', 10) || 7;
const shot = params.get('shot');
const sound = new Sound();

let W = 1280, H = 720;
function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (shot) draw();
}
addEventListener('resize', resize);

const g = {};
function reset(aircraftIndex = 0) {
  Object.assign(g, {
    state: 'title', phase: 'fly', time: 0, distance: 0,
    aircraftIndex, aircraft: AIRCRAFT[aircraftIndex],
    zoneIndex: 0, zone: ZONES[0], weather: WEATHER[ZONE_WEATHER[0]],
    plane: { x: -0.25, y: -0.05, vx: 0, vy: 0 },
    pod: { x: -0.55, y: 0.42, vx: 0, vy: 0, trail: [] },
    bank: 0.35, pitch: 0, throttle: 0.62, speed: 118, altitude: 2400,
    heading: 42, cable: 1.0, stall: false,
    hull: AIRCRAFT[aircraftIndex].hull, maxHull: AIRCRAFT[aircraftIndex].hull,
    score: 0, points: 40, combo: 0, bestCombo: 0,
    rings: [], ringsDone: 0, zoneRings: 0, boss: null, bossLeft: 0, bossSpawned: false,
    upgrades: [0, 0, 0, 0], message: '', messageT: 0, messageColor: '#fff',
    introT: 0, flash: 0, hurtFlash: 0, runwayZ: 100, grade: '', rand: rng(seed),
  });
  spawnZoneRings();
}
function spawnZoneRings() {
  g.rings = []; g.zoneRings = 0; g.bossSpawned = false;
  g.boss = bossForZone(g.zoneIndex); g.bossLeft = g.boss ? g.boss.hp : 0;
  let x = 0, y = 0;
  for (let i = 0; i < RINGS_PER_ZONE; i++) {
    x = clamp(x + (g.rand() * 2 - 1) * 0.75, -0.72, 0.72);
    y = clamp(y + (g.rand() * 2 - 1) * 0.55, -0.5, 0.42);
    g.rings.push({ x, y, z: 55 + i * 52, r: 0.34, spin: g.rand() * 6, done: false, judged: false, boss: false });
  }
}
function spawnBossRing(z = 78) {
  g.bossSpawned = true;
  g.rings.push({ x: clamp((g.rand() * 2 - 1) * 0.4, -0.45, 0.45),
    y: clamp((g.rand() * 2 - 1) * 0.3, -0.35, 0.3), z, r: 0.52,
    spin: 0, done: false, judged: false, boss: true,
    bossName: g.boss.name, drones: g.boss.drones, spokes: g.boss.spokes });
}
function say(text, color = '#fff', t = 2.2) { g.message = text; g.messageColor = color; g.messageT = t; }
function damage(amount, why) {
  g.hull -= amount; g.hurtFlash = 1; sound.thud();
  if (why) say(why, '#ff8fa3');
  if (g.hull <= 0) { g.hull = 0; g.state = 'gameover'; say('', '#fff', 0); }
}
function startZone(index) {
  g.zoneIndex = index; g.zone = ZONES[index];
  g.weather = WEATHER[ZONE_WEATHER[index]];
  spawnZoneRings(); g.introT = 3.2; g.phase = 'fly';
  say(`ZONE ${index + 1} — ${g.zone.name}`, '#ffe45e', 3);
  status.textContent = `Zone ${index + 1}: ${g.zone.name}. ${g.weather.name}.`;
}
function nextStage() {
  if (g.zoneIndex >= ZONES.length - 1) { // runway finale after zone 12
    g.phase = 'runway'; g.rings = []; g.runwayZ = 100; g.boss = null;
    g.altitude = Math.min(g.altitude, 1600);
    say('FINAL APPROACH — RUNWAY 27', '#ffe45e', 3.4);
  } else { g.state = 'upgrade'; }
}
function judgeRing({ ring, result }) {
  if (ring.boss) {
    if (result === 'clean' || result === 'score') {
      g.bossLeft--; g.combo++; g.bestCombo = Math.max(g.bestCombo, g.combo);
      const pts = (result === 'clean' ? 160 : 110) * Math.max(1, g.combo);
      g.score += pts; g.points += 45; sound.chime(g.combo + 3);
      if (g.bossLeft <= 0) { say(`★ ${g.boss.name} DEFEATED! +${pts}`, '#ffe45e', 3); sound.fanfare(); nextStage(); }
      else { say(`BOSS HIT! ${g.bossLeft} passes left  +${pts}`, '#ffe45e'); spawnBossRing(); }
    } else {
      g.combo = 0;
      damage(result === 'blocked' ? 13 : result === 'edge' ? 9 : 4,
        result === 'blocked' ? 'BLOCKED BY DRONE/SPOKE!' : result === 'edge' ? 'POD CLIPPED THE BOSS RING!' : 'BOSS RING MISSED');
      if (g.state === 'fly') spawnBossRing();
    }
    return;
  }
  g.zoneRings++; g.ringsDone++;
  if (result === 'clean' || result === 'score') {
    g.combo++; g.bestCombo = Math.max(g.bestCombo, g.combo);
    const pts = (result === 'clean' ? 100 : 60) * Math.max(1, g.combo);
    g.score += pts; g.points += result === 'clean' ? 30 : 20;
    say(result === 'clean' ? `CLEAN! +${pts}` : `THROUGH! +${pts}`, result === 'clean' ? '#37e0c8' : '#ffe45e');
    sound.chime(g.combo);
  } else if (result === 'edge') {
    g.combo = 0; damage(8, 'POD CLIPPED THE RING EDGE!');
  } else { g.combo = 0; say('MISSED — only the pod scores', '#ffb3c1'); }
  if (g.zoneRings >= RINGS_PER_ZONE && g.state === 'fly') {
    if (g.boss && g.bossLeft > 0) { say(`★ STORM BOSS — ${g.boss.name}`, '#ff8fa3', 3); spawnBossRing(85); }
    else nextStage();
  }
}

function update(dt) {
  g.time += dt;
  g.messageT = Math.max(0, g.messageT - dt);
  g.hurtFlash = Math.max(0, g.hurtFlash - dt * 2.4);
  g.introT = Math.max(0, g.introT - dt);
  // Lightning flashes (deterministic-ish cadence).
  if (g.weather.id === 'lightning') {
    const cyc = (g.time * 0.45) % 1;
    const was = g.flash;
    g.flash = cyc < 0.06 ? 1 - cyc / 0.06 : 0;
    if (g.flash > 0.9 && was <= 0.9 && !shot) sound.thunder();
  } else g.flash = 0;

  if (g.state !== 'fly') { sound.update(0, 0, false); return; }
  input.tick(dt);
  stepFlight(g, input.axis(), dt);
  if (g.altitude <= 135 && g.plane.vy > 0.25) damage(14 * dt, 'TERRAIN SCRAPE — CLIMB!');
  for (const ev of stepRings(g, dt)) judgeRing(ev);
  if (g.phase === 'runway' && g.state === 'fly') {
    g.runwayZ -= (g.speed / 60) * dt * 2.0;
    if (g.runwayZ <= 55 && g.runwayZ > 53) say('LINE UP · SLOW TO 70–110 KT · DESCEND', '#ffe45e', 2.6);
    if (g.runwayZ <= 0) finishLanding();
  }
  sound.update(g.throttle, clamp((g.speed - 40) / 160, 0, 1), true);
}
function finishLanding() {
  const centre = 1 - clamp(Math.abs(g.plane.x) / 0.7, 0, 1);
  const podAlign = 1 - clamp(Math.abs(g.pod.x) / 0.8, 0, 1);
  const speedOk = 1 - clamp(Math.abs(g.speed - 90) / 70, 0, 1);
  const altOk = 1 - clamp(Math.abs(g.altitude - 320) / 900, 0, 1);
  const total = centre * 35 + podAlign * 25 + speedOk * 20 + altOk * 20;
  g.grade = total >= 88 ? 'S — GREASED IT' : total >= 72 ? 'A — SILKY' : total >= 55 ? 'B — FIRM' : total >= 38 ? 'C — BOUNCY' : 'D — ANY LANDING…';
  g.score += Math.round(total * 10);
  g.state = 'victory'; sound.fanfare();
  status.textContent = 'Landed. Grade ' + g.grade;
}

// ---------- Screens ----------
function overlay(alpha = 0.55) { ctx.fillStyle = `rgba(5,10,24,${alpha})`; ctx.fillRect(0, 0, W, H); }
function centreText(text, y, size, color = '#fff', weight = 800) {
  ctx.fillStyle = color; ctx.font = font(weight, size); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, y);
}
function drawTitle() {
  overlay(0.42);
  centreText('TOWLINE RINGS', H * 0.13, Math.min(64, W * 0.055), '#ffe45e');
  centreText('Swing a cable-towed pod through 72 rings over 12 island zones', H * 0.13 + 48, 21, '#fff', 700);
  centreText('6 aircraft · 9 weather fronts · 5 storm bosses · 24 upgrades — only the POD scores!', H * 0.13 + 78, 17, '#bfe9ff', 600);
  // Hangar: 6 selectable aircraft cards.
  const cw = Math.min(178, (W - 90) / 6), x0 = W / 2 - cw * 3, y0 = H * 0.36;
  AIRCRAFT.forEach((ac, i) => {
    const x = x0 + i * cw;
    panel(ctx, x + 5, y0, cw - 10, 168, 12);
    if (i === g.aircraftIndex) { ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(x + 5, y0, cw - 10, 168, 12); ctx.stroke(); }
    ctx.save(); ctx.translate(x + cw / 2, y0 + 52); ctx.scale(0.34, 0.34);
    const keep = g.aircraft, keepBank = g.bank;
    g.aircraft = ac; g.bank = 0;
    // Draw mini aircraft by temporarily projecting to origin-ish coords.
    ctx.translate(-W / 2, -H * 0.46); drawAircraft(ctx, W, H, { ...g, plane: { x: 0, y: 0 } });
    g.aircraft = keep; g.bank = keepBank; ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = font(800, 15); ctx.textAlign = 'center';
    ctx.fillText(ac.name, x + cw / 2, y0 + 102);
    ctx.fillStyle = '#bfe9ff'; ctx.font = font(600, 12.5);
    ctx.fillText(ac.desc, x + cw / 2, y0 + 124);
    ctx.fillText(`SPD ${ac.speed} · HND ${ac.handling}`, x + cw / 2, y0 + 144);
    ctx.fillText(`CABLE ${ac.cable} · HULL ${ac.hull}`, x + cw / 2, y0 + 160);
  });
  centreText('← → choose aircraft · ENTER to fly', y0 + 202, 19, '#ffe45e', 700);
  centreText('Arrows / A D / mouse steer · W S throttle · Q E or wheel = cable length · P pause · M mute', y0 + 234, 16, '#fff', 600);
  centreText('Lead the swing: bank early, let the pod pendulum through the ring. Longer cable = wider, slower swing.', y0 + 262, 16, '#bfe9ff', 600);
}
function drawUpgrade() {
  overlay(0.6);
  centreText(`ZONE ${g.zoneIndex + 1} CLEAR — UPGRADE HANGAR`, H * 0.16, 36, '#ffe45e');
  centreText(`Ring points: ${g.points} · score ${g.score} · hull ${Math.ceil(g.hull)}/${g.maxHull}`, H * 0.16 + 42, 19, '#fff', 700);
  centreText('24 upgrades: 4 tracks × 6 tiers — press 1–4 or click to buy', H * 0.16 + 72, 16, '#bfe9ff', 600);
  UPGRADE_TRACKS.forEach((track, i) => {
    const y = H * 0.34 + i * 78, x = W / 2 - 330;
    panel(ctx, x, y, 660, 64, 12);
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = font(800, 20);
    ctx.fillText(`${i + 1}. ${track.name}`, x + 22, y + 24);
    ctx.fillStyle = '#bfe9ff'; ctx.font = font(600, 14);
    ctx.fillText(track.desc, x + 22, y + 47);
    for (let t = 0; t < 6; t++) { // tier pips
      ctx.fillStyle = t < g.upgrades[i] ? '#37e0c8' : 'rgba(255,255,255,.22)';
      ctx.beginPath(); ctx.roundRect(x + 400 + t * 30, y + 22, 22, 20, 5); ctx.fill();
    }
    ctx.textAlign = 'right'; ctx.font = font(800, 18);
    const tier = g.upgrades[i];
    ctx.fillStyle = tier >= 6 ? '#37e0c8' : g.points >= track.cost[tier] ? '#ffe45e' : '#ff8fa3';
    ctx.fillText(tier >= 6 ? 'MAX' : track.cost[tier] + ' pts', x + 638, y + 33);
  });
  centreText('ENTER — fly to next zone', H * 0.34 + 4 * 78 + 34, 21, '#ffe45e', 800);
}
function drawEnd() {
  overlay(0.62);
  if (g.state === 'victory') {
    centreText('🏆 CAMPAIGN COMPLETE!', H * 0.3, 48, '#ffe45e');
    centreText('72 rings · 12 zones · 5 storm bosses · runway 27', H * 0.3 + 52, 20, '#fff', 700);
    centreText('Touchdown grade: ' + g.grade, H * 0.3 + 96, 28, '#37e0c8');
  } else {
    centreText('💥 HULL BREACHED', H * 0.3, 48, '#ff8fa3');
    centreText(`The pod went down over ${g.zone.name} (zone ${g.zoneIndex + 1}/12)`, H * 0.3 + 52, 20, '#fff', 700);
  }
  centreText(`Score ${g.score} · rings ${g.ringsDone}/72 · best combo ×${Math.max(1, g.bestCombo)} · upgrades ${g.upgrades.reduce((a, b) => a + b, 0)}/24`,
    H * 0.3 + 142, 19, '#bfe9ff', 600);
  centreText('ENTER — fly again', H * 0.3 + 196, 22, '#ffe45e', 800);
}
function draw() {
  drawScene(ctx, W, H, g);
  if (g.state === 'title') drawTitle();
  else {
    drawHUD(ctx, W, H, g);
    if (g.state === 'upgrade') drawUpgrade();
    else if (g.state === 'gameover' || g.state === 'victory') drawEnd();
    else if (g.state === 'paused') {
      overlay(0.55); centreText('⏸ PAUSED', H * 0.4, 44, '#ffe45e');
      centreText('Arrows/mouse steer · W S throttle · Q E cable · P resume · M mute · R restart', H * 0.4 + 56, 18, '#fff', 600);
    }
  }
}

// ---------- Input actions ----------
function buyUpgrade(i) {
  const track = UPGRADE_TRACKS[i], tier = g.upgrades[i];
  if (tier >= 6 || g.points < track.cost[tier]) { sound.click(); return; }
  g.points -= track.cost[tier]; g.upgrades[i]++;
  if (track.id === 'hull') { g.maxHull += 18; g.hull = Math.min(g.maxHull, g.hull + 30); }
  sound.chime(2);
}
function onKey(key) {
  sound.ensure();
  const k = key.toLowerCase();
  if (k === 'm') { sound.muted = !sound.muted; say(sound.muted ? 'MUTED' : 'SOUND ON', '#bfe9ff', 1.2); return; }
  if (g.state === 'title') {
    if (key === 'ArrowLeft') g.aircraftIndex = (g.aircraftIndex + 5) % 6;
    else if (key === 'ArrowRight') g.aircraftIndex = (g.aircraftIndex + 1) % 6;
    else if (key === 'Enter' || key === ' ') { reset(g.aircraftIndex); g.state = 'fly'; startZone(0); }
    g.aircraft = AIRCRAFT[g.aircraftIndex];
    g.hull = g.maxHull = g.aircraft.hull;
  } else if (g.state === 'fly') {
    if (k === 'p' || key === 'Escape') g.state = 'paused';
    else if (k === 'r') { reset(g.aircraftIndex); g.state = 'fly'; startZone(0); }
  } else if (g.state === 'paused') {
    if (k === 'p' || key === 'Escape' || key === 'Enter') g.state = 'fly';
    else if (k === 'r') { reset(g.aircraftIndex); g.state = 'fly'; startZone(0); }
  } else if (g.state === 'upgrade') {
    if (['1', '2', '3', '4'].includes(k)) buyUpgrade(+k - 1);
    else if (key === 'Enter' || key === ' ') { g.state = 'fly'; startZone(g.zoneIndex + 1); }
  } else if (g.state === 'gameover' || g.state === 'victory') {
    if (key === 'Enter' || key === ' ') { reset(g.aircraftIndex); g.state = 'fly'; startZone(0); }
  }
}
function onClick(nx, ny) {
  sound.ensure();
  if (g.state === 'title') {
    const cw = Math.min(178, (W - 90) / 6), x0 = W / 2 - cw * 3, y0 = H * 0.36;
    const px = nx * W, py = ny * H;
    if (py > y0 && py < y0 + 168 && px > x0 && px < x0 + cw * 6) {
      const i = Math.floor((px - x0) / cw);
      if (i === g.aircraftIndex) { reset(i); g.state = 'fly'; startZone(0); }
      else { g.aircraftIndex = i; g.aircraft = AIRCRAFT[i]; g.hull = g.maxHull = g.aircraft.hull; }
    }
  } else if (g.state === 'upgrade') {
    const py = ny * H;
    for (let i = 0; i < 4; i++) { const y = H * 0.34 + i * 78; if (py > y && py < y + 64) buyUpgrade(i); }
    if (py > H * 0.34 + 4 * 78) { g.state = 'fly'; startZone(g.zoneIndex + 1); }
  } else if (g.state === 'gameover' || g.state === 'victory') {
    reset(g.aircraftIndex); g.state = 'fly'; startZone(0);
  }
}
const input = new Input(canvas, onKey, onClick);

// ---------- Deterministic screenshot staging (?shot=cover|boss|night|runway)
// Stages a real game state, simulates it with scripted inputs so the pod is
// mid-swing with a trail, then freezes on that frame. Real render, own code.
function stageShot(name) {
  reset(0); g.state = 'fly';
  const fly = (seconds, axis) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      g.time += 1 / 60;
      stepFlight(g, axis(t), 1 / 60);
    }
  };
  if (name === 'cover') {
    startZone(0); g.score = 1240; g.combo = 4; g.ringsDone = 3; g.zoneRings = 3; g.points = 130;
    g.rings = [
      { x: 0.42, y: 0.02, z: 17, r: 0.34, spin: 0.6, done: false, judged: false, boss: false },
      { x: -0.3, y: -0.22, z: 62, r: 0.34, spin: 1.4, done: false, judged: false, boss: false },
      { x: 0.42, y: -0.3, z: 112, r: 0.34, spin: 2.2, done: false, judged: false, boss: false },
    ];
    g.plane.x = -0.58; g.plane.y = -0.3; g.pod.x = -0.85; g.pod.y = 0.36; g.cable = 1.15;
    fly(0.95, t => ({ bank: 0.5, pitch: 0.1, throttle: 0.25, cable: 0 }));
    say('CLEAN! +400', '#37e0c8', 9);
  } else if (name === 'boss') {
    startZone(11); g.weather = WEATHER[6]; // lightning storm over Dawn Harbour
    g.boss = bossForZone(11); g.bossLeft = 3; g.score = 9860; g.combo = 6;
    g.ringsDone = 66; g.zoneRings = 6; g.points = 210; g.hull = 72;
    g.rings = [{ x: 0.4, y: -0.02, z: 16, r: 0.52, spin: 0.9, done: false, judged: false,
      boss: true, bossName: g.boss.name, drones: g.boss.drones, spokes: g.boss.spokes }];
    g.plane.x = -0.62; g.plane.y = -0.34; g.pod.x = -0.88; g.pod.y = 0.32; g.cable = 1.25;
    fly(0.95, t => ({ bank: 0.52, pitch: 0.08, throttle: 0.3, cable: 0 }));
    g.flash = 0.32; g.rings[0].spin = 0.9;
    say('THREAD THE POD PAST THE DRONES!', '#ff8fa3', 9);
  } else if (name === 'night') {
    startZone(5); g.weather = WEATHER[0]; g.boss = null;
    g.score = 4320; g.combo = 3; g.ringsDone = 32; g.zoneRings = 2; g.points = 160;
    g.rings = [
      { x: 0.42, y: 0.0, z: 18, r: 0.34, spin: 1.1, done: false, judged: false, boss: false },
      { x: -0.36, y: -0.26, z: 66, r: 0.34, spin: 2.0, done: false, judged: false, boss: false },
    ];
    g.plane.x = -0.58; g.plane.y = -0.32; g.pod.x = -0.84; g.pod.y = 0.34; g.cable = 1.05;
    fly(0.95, t => ({ bank: 0.5, pitch: 0.1, throttle: 0.2, cable: 0 }));
    say('THROUGH! +180', '#ffe45e', 9);
  } else if (name === 'runway') {
    startZone(11); g.phase = 'runway'; g.boss = null; g.rings = []; g.runwayZ = 34;
    g.score = 12480; g.ringsDone = 72; g.zoneRings = 6; g.points = 260;
    g.altitude = 640; g.speed = 96; g.throttle = 0.34; g.heading = 270;
    g.plane.x = -0.1; g.plane.y = -0.08; g.pod.x = -0.34; g.pod.y = 0.36; g.cable = 0.85;
    fly(0.9, t => ({ bank: 0.3, pitch: -0.08, throttle: -0.1, cable: 0 }));
    g.altitude = 640; g.speed = 96; g.heading = 270;
    say('FINAL APPROACH — RUNWAY 27', '#ffe45e', 9);
  }
  g.messageT = 9; g.introT = 0;
}

reset(0);
if (shot) { stageShot(shot); resize(); draw(); }
else {
  resize();
  let last = performance.now();
  const frame = now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
