// Rendering: chase view over layered island terrain. Gradient sky per zone,
// parallax ridges/islands/coastline, water, clouds, detailed aircraft with
// nav lights, catenary tow cable to a glowing pod, big approaching rings,
// boss drones/spokes, runway finale, rain/fog/lightning weather overlays.
import { clamp, lerp } from './data.js';

// Project normalized sky coords (x,y in -1..1, z ahead) to screen pixels.
// Camera follows the plane partially so the world slides past it.
export function project(g, W, H, x, y, z = 0) {
  const camX = g.plane.x * 0.55, camY = g.plane.y * 0.5;
  const p = 16 / (16 + Math.max(0, z));            // perspective shrink
  return {
    x: W / 2 + (x - camX) * W * 0.46 * p,
    y: H * 0.46 + (y - camY) * H * 0.52 * p,
    p,
  };
}
const ridge = (x, seed) => Math.sin(x * 0.011 + seed) * 0.55 + Math.sin(x * 0.027 + seed * 2.7) * 0.3 + Math.sin(x * 0.061 + seed * 5.1) * 0.15;

function layer(ctx, W, baseY, amp, offset, seed, color, jag = 14) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-20, baseY + amp * 2);
  for (let x = -20; x <= W + 20; x += jag) ctx.lineTo(x, baseY + ridge(x + offset, seed) * amp);
  ctx.lineTo(W + 20, baseY + amp * 2); ctx.closePath(); ctx.fill();
}

function features(ctx, W, H, g, horizon) {
  const z = g.zone, off = g.distance * 6, kind = z.kind;
  ctx.save();
  if (kind === 'volcano') { // cone with glowing lava cap, left of centre
    const vx = W * 0.24 - (off % 900) * 0.1, vy = horizon + 6;
    ctx.fillStyle = z.mid; ctx.beginPath(); ctx.moveTo(vx - 230, vy); ctx.lineTo(vx, vy - 210); ctx.lineTo(vx + 230, vy); ctx.fill();
    ctx.fillStyle = '#ff6b35'; ctx.beginPath(); ctx.ellipse(vx, vy - 205, 34, 10, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffb36b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(vx, vy - 200);
    ctx.quadraticCurveTo(vx + 26, vy - 120, vx + 8, vy - 30); ctx.stroke();
    ctx.fillStyle = 'rgba(255,150,80,.5)';
    for (let i = 0; i < 22; i++) { const px = vx + Math.sin(i * 7.3 + g.time) * 60, py = vy - 215 - ((i * 37 + g.time * 26) % 110);
      ctx.beginPath(); ctx.arc(px, py, 2.4, 0, 7); ctx.fill(); }
  }
  if (kind === 'city' || kind === 'harbour') { // skyline / harbour with lit windows
    for (let i = 0; i < 26; i++) {
      const bw = 34 + ((i * 53) % 40), bh = 60 + ((i * 97) % 150);
      const bx = ((i * 113 - off * 1.6) % (W + 160) + W + 160) % (W + 160) - 80;
      ctx.fillStyle = z.near; ctx.fillRect(bx, horizon + 8 - bh, bw, bh);
      ctx.fillStyle = kind === 'city' ? '#ffd166' : '#ffe9b3';
      for (let wy = 0; wy < bh - 14; wy += 15) for (let wx = 5; wx < bw - 6; wx += 11)
        if ((i * 31 + wy * 7 + wx * 13) % 3) ctx.fillRect(bx + wx, horizon - bh + 8 + wy, 5, 7);
    }
    if (kind === 'harbour') { // lighthouse beam
      const lx = W * 0.82, ly = horizon;
      ctx.fillStyle = '#e8eef4'; ctx.fillRect(lx - 9, ly - 92, 18, 92);
      ctx.fillStyle = '#e63946'; ctx.fillRect(lx - 9, ly - 92, 18, 16); ctx.fillRect(lx - 9, ly - 56, 18, 14);
      const grad = ctx.createLinearGradient(lx, ly - 96, lx - 340, ly - 150);
      grad.addColorStop(0, 'rgba(255,240,180,.55)'); grad.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.moveTo(lx, ly - 96); ctx.lineTo(lx - 340, ly - 180); ctx.lineTo(lx - 340, ly - 110); ctx.fill();
    }
  }
  if (kind === 'jungle' || kind === 'autumn' || kind === 'coast') { // tree line
    for (let i = 0; i < 40; i++) {
      const tx = ((i * 79 - off * 2.2) % (W + 80) + W + 80) % (W + 80) - 40;
      const th = 26 + ((i * 41) % 34), ty = horizon + 14 + ((i * 29) % 22);
      ctx.fillStyle = kind === 'autumn' ? ['#c46a35', '#e08a3c', '#a85f2e'][i % 3] : z.near;
      ctx.beginPath(); ctx.moveTo(tx, ty - th); ctx.lineTo(tx - th * 0.42, ty); ctx.lineTo(tx + th * 0.42, ty); ctx.fill();
    }
  }
  if (kind === 'canyon' || kind === 'desert') { // mesas / dune crests
    for (let i = 0; i < 7; i++) {
      const mx = ((i * 263 - off * 1.2) % (W + 420) + W + 420) % (W + 420) - 210;
      const mh = 70 + ((i * 61) % 90);
      ctx.fillStyle = i % 2 ? z.mid : z.far;
      ctx.beginPath(); ctx.moveTo(mx - 150, horizon + 10); ctx.lineTo(mx - 95, horizon + 10 - mh);
      ctx.lineTo(mx + 95, horizon + 10 - mh); ctx.lineTo(mx + 150, horizon + 10); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,170,.35)'; ctx.fillRect(mx - 95, horizon + 10 - mh, 190, 7);
    }
  }
  if (kind === 'ice' || kind === 'snow') { // white caps + ice floes
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 16; i++) {
      const fx = ((i * 149 - off * 3) % (W + 120) + W + 120) % (W + 120) - 60;
      const fy = horizon + 26 + ((i * 47) % 90);
      ctx.beginPath(); ctx.ellipse(fx, fy, 26 + (i % 4) * 12, 6 + (i % 3) * 3, 0, 0, 7); ctx.fill();
    }
  }
  if (kind === 'reef') { // coral shallows in the water
    for (let i = 0; i < 18; i++) {
      const fx = ((i * 131 - off * 3) % (W + 120) + W + 120) % (W + 120) - 60;
      const fy = horizon + 30 + ((i * 53) % 100);
      ctx.fillStyle = i % 2 ? 'rgba(255,158,207,.5)' : 'rgba(140,255,220,.45)';
      ctx.beginPath(); ctx.ellipse(fx, fy, 34 + (i % 4) * 14, 7, 0, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

function clouds(ctx, W, H, g) {
  const night = g.zone.kind === 'city';
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const speed = 6 + (i % 4) * 5;
    const cx = ((i * 197 - g.distance * speed - g.time * 4) % (W + 360) + W + 360) % (W + 360) - 180;
    const cy = 40 + ((i * 83) % Math.floor(H * 0.34));
    const s = 0.6 + (i % 5) * 0.22;
    ctx.fillStyle = night ? 'rgba(40,50,90,.55)' : g.weather.id === 'lightning' || g.weather.id === 'rain' ? 'rgba(70,80,100,.75)' : 'rgba(255,255,255,.82)';
    for (const [dx, dy, r] of [[0, 0, 40], [-36, 10, 28], [38, 11, 30], [-14, -15, 30], [16, -12, 26], [0, 12, 34]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.35, r * s * 0.72, 0, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawRing(ctx, W, H, g, ring, isNext) {
  const c = project(g, W, H, ring.x, ring.y, ring.z);
  const R = ring.r * W * 0.46 * c.p;
  if (R < 3 || c.x < -R * 2 || c.x > W + R * 2) return;
  const col = ring.boss ? '#ff4757' : isNext ? '#ffe45e' : '#37e0c8';
  ctx.save();
  ctx.shadowColor = col; ctx.shadowBlur = isNext || ring.boss ? 26 : 12;
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, R * 0.09);
  ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(1, R * 0.028);
  ctx.beginPath(); ctx.arc(c.x, c.y, R * 0.88, 0, 7); ctx.stroke();
  // Rotating chevron markers around the rim show spin / boss spokes.
  ctx.fillStyle = col;
  const marks = ring.boss ? 16 : 10;
  for (let i = 0; i < marks; i++) {
    const a = ring.spin + (i / marks) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(c.x + Math.cos(a) * R, c.y + Math.sin(a) * R, Math.max(1.6, R * 0.045), 0, 7); ctx.fill();
  }
  if (ring.boss) {
    ctx.strokeStyle = 'rgba(255,71,87,.85)'; ctx.lineWidth = Math.max(2, R * 0.05);
    for (let i = 0; i < ring.spokes; i++) {
      const a = -ring.spin * 0.7 + (i / ring.spokes) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(c.x + Math.cos(a) * R * 0.3, c.y + Math.sin(a) * R * 0.3);
      ctx.lineTo(c.x + Math.cos(a) * R, c.y + Math.sin(a) * R); ctx.stroke();
    }
    for (let i = 0; i < ring.drones; i++) { // orbiting blocker drones
      const a = ring.spin + (i / ring.drones) * Math.PI * 2;
      const dx = c.x + Math.cos(a) * R * 0.72, dy = c.y + Math.sin(a) * R * 0.72, dr = Math.max(5, R * 0.11);
      ctx.fillStyle = '#2b2f3a'; ctx.beginPath(); ctx.arc(dx, dy, dr, 0, 7); ctx.fill();
      ctx.strokeStyle = '#ff4757'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = (g.time * 3 + i) % 1 < 0.5 ? '#ff4757' : '#ffe45e';
      ctx.beginPath(); ctx.arc(dx, dy, dr * 0.36, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(dx - dr * 1.5, dy - dr * 0.9); ctx.lineTo(dx + dr * 1.5, dy - dr * 0.9); ctx.stroke();
    }
  } else if (isNext && ring.z > 4) {
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.font = '700 13px system-ui,sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(Math.round(ring.z * 18) + ' m', c.x, c.y - R - 10);
  }
  // Guide dots from pod toward the next ring: lead-the-swing helper.
  if (isNext) {
    const pod = project(g, W, H, g.pod.x, g.pod.y, 0);
    ctx.fillStyle = 'rgba(255,228,94,.75)';
    for (let i = 1; i <= 5; i++) {
      const t = i / 6;
      ctx.beginPath(); ctx.arc(lerp(pod.x, c.x, t), lerp(pod.y, c.y, t) - Math.sin(t * Math.PI) * 14, 3, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

function drawRunway(ctx, W, H, g) {
  const horizon = H * 0.62, cx = W / 2 - g.plane.x * W * 0.2;
  const nearW = W * 0.34, farW = W * 0.035, nearY = H * 1.02;
  ctx.save();
  ctx.fillStyle = '#3a4152'; ctx.beginPath();
  ctx.moveTo(cx - farW, horizon); ctx.lineTo(cx + farW, horizon);
  ctx.lineTo(cx + nearW, nearY); ctx.lineTo(cx - nearW, nearY); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * farW, horizon); ctx.lineTo(cx + s * nearW, nearY); ctx.stroke(); }
  ctx.fillStyle = '#fff'; // centreline dashes rushing toward camera
  for (let i = 0; i < 9; i++) {
    const t = ((i / 9 + (g.distance * 0.02) % (1 / 9)) % 1);
    const y = lerp(horizon, nearY, t * t), w = lerp(2, 16, t), len = lerp(3, 42, t);
    ctx.fillRect(cx - w / 2, y, w, len);
  }
  for (let i = 0; i < 14; i++) { // edge lights
    const t = i / 13, y = lerp(horizon, nearY, t * t), hw = lerp(farW, nearW, t * t);
    ctx.fillStyle = i % 2 ? '#ffe45e' : '#37e0c8'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 12;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * hw, y, lerp(2, 6, t), 0, 7); ctx.fill(); }
  }
  ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.font = '800 30px system-ui,sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('27', cx, lerp(horizon, nearY, 0.55));
  ctx.restore();
}

export function drawAircraft(ctx, W, H, g) {
  const c = project(g, W, H, g.plane.x, g.plane.y, 0);
  const s = W / 1280, ac = g.aircraft;
  ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(g.bank * 0.55); ctx.scale(s, s);
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 10;
  // Main wing (chase view) with trim tips and aileron lines.
  const wing = ctx.createLinearGradient(-190, 0, 190, 0);
  wing.addColorStop(0, ac.color); wing.addColorStop(0.5, '#ffffff'); wing.addColorStop(1, ac.color);
  ctx.fillStyle = wing; ctx.beginPath();
  ctx.moveTo(-196, 26); ctx.lineTo(-58, -6); ctx.lineTo(58, -6); ctx.lineTo(196, 26);
  ctx.lineTo(182, 44); ctx.lineTo(52, 22); ctx.lineTo(-52, 22); ctx.lineTo(-182, 44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = ac.trim;
  ctx.fillRect(-196, 24, 30, 16); ctx.fillRect(166, 24, 30, 16);
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-150, 14); ctx.lineTo(-150, 38); ctx.moveTo(150, 14); ctx.lineTo(150, 38); ctx.stroke();
  // Engine nacelles + exhaust glow.
  for (const sx of [-92, 92]) {
    ctx.fillStyle = '#2b2f3a'; ctx.beginPath(); ctx.ellipse(sx, 26, 17, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = `rgba(255,${140 + Math.floor(g.throttle * 80)},60,${0.35 + g.throttle * 0.5})`;
    ctx.beginPath(); ctx.ellipse(sx, 40, 8, 6 + g.throttle * 8, 0, 0, 7); ctx.fill();
  }
  // Fuselage, canopy, tail fin + elevators.
  const fus = ctx.createLinearGradient(0, -58, 0, 46);
  fus.addColorStop(0, '#ffffff'); fus.addColorStop(0.55, ac.color); fus.addColorStop(1, '#22283a');
  ctx.fillStyle = fus; ctx.beginPath(); ctx.ellipse(0, -2, 34, 56, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(120,220,255,.92)'; ctx.beginPath(); ctx.ellipse(0, -30, 19, 26, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(-7, -40, 7, 13, -0.4, 0, 7); ctx.fill();
  ctx.fillStyle = ac.color; ctx.beginPath();
  ctx.moveTo(-7, 44); ctx.lineTo(0, 2); ctx.lineTo(9, 44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = ac.trim; ctx.beginPath(); ctx.ellipse(0, 14, 4.5, 10, 0, 0, 7); ctx.fill();
  ctx.fillStyle = wing; ctx.beginPath();
  ctx.moveTo(-78, 52); ctx.lineTo(-16, 38); ctx.lineTo(16, 38); ctx.lineTo(78, 52);
  ctx.lineTo(70, 63); ctx.lineTo(-70, 63); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  // Nav lights: red port, green starboard, white strobe.
  const blink = (g.time * 1.6) % 1 < 0.12;
  for (const [x, col] of [[-196, '#ff2e4d'], [196, '#2eff7a']]) {
    ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(x, 32, 6, 0, 7); ctx.fill();
  }
  if (blink) { ctx.fillStyle = '#fff'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 22;
    ctx.beginPath(); ctx.arc(0, 58, 5, 0, 7); ctx.fill(); }
  ctx.restore();
  return c;
}

export function drawPodAndCable(ctx, W, H, g, planeC) {
  const pod = project(g, W, H, g.pod.x, g.pod.y, 0);
  const s = W / 1280;
  ctx.save();
  // Pod trail (fading glow dots show the swing path).
  g.pod.trail.forEach((t, i) => {
    const p = project(g, W, H, t.x, t.y, 0), a = i / g.pod.trail.length;
    ctx.fillStyle = `rgba(55,224,200,${a * 0.35})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3 + a * 9 * s, 0, 7); ctx.fill();
  });
  // Tow cable: sagging quadratic curve from belly hook to pod.
  const hookX = planeC.x, hookY = planeC.y + 52 * s;
  const sag = 26 * s + g.cable * 22 * s;
  ctx.strokeStyle = 'rgba(20,24,36,.9)'; ctx.lineWidth = 4.5 * s + 1;
  ctx.beginPath(); ctx.moveTo(hookX, hookY);
  ctx.quadraticCurveTo((hookX + pod.x) / 2, Math.max(hookY, pod.y) + sag, pod.x, pod.y - 20 * s); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,228,94,.85)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(hookX, hookY);
  ctx.quadraticCurveTo((hookX + pod.x) / 2, Math.max(hookY, pod.y) + sag, pod.x, pod.y - 20 * s); ctx.stroke();
  // Glowing cargo pod: capsule, fins, beacon, cargo window.
  ctx.translate(pod.x, pod.y); ctx.rotate(clamp(g.pod.vx * 0.35, -0.6, 0.6)); ctx.scale(s, s);
  ctx.shadowColor = '#37e0c8'; ctx.shadowBlur = 30;
  const body = ctx.createLinearGradient(0, -24, 0, 24);
  body.addColorStop(0, '#eafffb'); body.addColorStop(0.45, '#37e0c8'); body.addColorStop(1, '#0e7d8c');
  ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, 0, 40, 24, 0, 0, 7); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.ellipse(0, -4, 20, 11, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#173a4d'; ctx.font = '800 13px system-ui,sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('POD', 0, 1);
  ctx.fillStyle = '#0e7d8c';
  ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(-58, -18); ctx.lineTo(-52, 6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-36, 4); ctx.lineTo(-58, 20); ctx.lineTo(-50, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = (g.time * 2.4) % 1 < 0.5 ? '#ffe45e' : '#ff9f1c';
  ctx.shadowColor = '#ffe45e'; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.arc(0, -25, 6, 0, 7); ctx.fill();
  ctx.restore();
  return pod;
}

function weatherOverlay(ctx, W, H, g) {
  const id = g.weather.id;
  ctx.save();
  if (id === 'rain' || id === 'lightning') {
    ctx.strokeStyle = 'rgba(190,220,255,.55)'; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = ((i * 173 + g.time * 620) % (W + 80)) - 40;
      const y = ((i * 271 + g.time * 980) % (H + 60)) - 30;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 24);
    }
    ctx.stroke();
  }
  if (id === 'fog' || id === 'rain') {
    const a = id === 'fog' ? 0.5 : 0.22;
    const grad = ctx.createLinearGradient(0, H * 0.25, 0, H);
    grad.addColorStop(0, `rgba(225,235,245,${a * 0.4})`); grad.addColorStop(1, `rgba(225,235,245,${a})`);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  }
  if (id === 'lightning' && g.flash > 0) {
    ctx.fillStyle = `rgba(240,246,255,${g.flash * 0.55})`; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,220,.95)'; ctx.lineWidth = 3; ctx.shadowColor = '#ffe45e'; ctx.shadowBlur = 18;
    ctx.beginPath(); let x = W * 0.78, y = 0; ctx.moveTo(x, y);
    for (let i = 0; i < 7; i++) { x += Math.sin(i * 12.9 + Math.floor(g.time * 2)) * 46; y += H * 0.075; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  if (id === 'thermal') { // rising shimmer motes
    ctx.fillStyle = 'rgba(255,240,180,.6)';
    for (let i = 0; i < 36; i++) {
      const x = ((i * 211) % W), y = H - ((i * 97 + g.time * 130) % H);
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawScene(ctx, W, H, g) {
  const z = g.zone, horizon = H * 0.62;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, z.sky[0]); sky.addColorStop(0.62, z.sky[1]); sky.addColorStop(1, z.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const night = z.kind === 'city';
  if (night || z.kind === 'storm') { // stars
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 110; i++) {
      const x = (i * 337) % W, y = (i * 191) % Math.floor(H * 0.5);
      ctx.globalAlpha = 0.3 + ((i * 7) % 10) / 14;
      ctx.fillRect(x, y, i % 5 ? 1.6 : 2.6, i % 5 ? 1.6 : 2.6);
    }
    ctx.globalAlpha = 1;
  }
  // Sun / moon with glow.
  const sunX = W * 0.78, sunY = H * (night ? 0.16 : 0.2);
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, night ? 'rgba(220,230,255,.8)' : 'rgba(255,240,180,.9)');
  glow.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = z.sun; ctx.beginPath(); ctx.arc(sunX, sunY, night ? 30 : 38, 0, 7); ctx.fill();
  if (night) { ctx.fillStyle = 'rgba(160,175,205,.55)'; for (const [mx,my,mr] of [[-10,-6,7],[9,8,5],[4,-14,4]]) { ctx.beginPath(); ctx.arc(sunX+mx, sunY+my, mr, 0, 7); ctx.fill(); } }
  clouds(ctx, W, H, g);
  // Parallax terrain layers scrolling with distance + heading.
  const headOff = g.heading * 2.2;
  layer(ctx, W, horizon - H * 0.16, H * 0.085, g.distance * 2 + headOff, 3.1, z.far, 18);
  layer(ctx, W, horizon - H * 0.055, H * 0.07, g.distance * 5 + headOff * 1.6, 7.7, z.mid, 14);
  features(ctx, W, H, g, horizon);
  // Water with sun glitter path.
  const water = ctx.createLinearGradient(0, horizon, 0, H);
  water.addColorStop(0, z.water); water.addColorStop(1, '#0b2c44');
  ctx.fillStyle = water; ctx.fillRect(0, horizon + H * 0.045, W, H);
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  for (let i = 0; i < 70; i++) {
    const y = horizon + H * 0.06 + ((i * 61 + g.distance * 14) % (H * 0.3));
    const spread = 30 + (y - horizon) * 0.55;
    const x = sunX + Math.sin(i * 39.7) * spread;
    ctx.globalAlpha = 0.16 + ((i * 13) % 10) / 22;
    ctx.fillRect(x, y, 12 + (i % 5) * 7, 2);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) { const y = horizon + H * 0.09 + i * H * 0.024;
    ctx.beginPath(); for (let x = 0; x <= W; x += 46) ctx.lineTo(x, y + Math.sin(x * 0.02 + i * 2 + g.distance * 0.4) * 2.5); ctx.stroke(); }
  ctx.fillStyle = z.near;
  for (let i = 0; i < 5; i++) { const ix = ((i * 347 - g.distance * 9) % (W + 300) + W + 300) % (W + 300) - 150;
    const iy = horizon + H * 0.1 + (i % 3) * H * 0.055;
    ctx.beginPath(); ctx.ellipse(ix, iy, 78 + (i % 3) * 26, 13 + (i % 2) * 6, 0, Math.PI, 0); ctx.fill(); }
  layer(ctx, W, H * 0.97, H * 0.035, g.distance * 11, 12.3, z.near, 16); // near coast strip
  if (g.phase === 'runway') drawRunway(ctx, W, H, g);
  // Rings far-to-near so the next ring reads biggest.
  const sorted = [...g.rings].filter(r => !r.done).sort((a, b) => b.z - a.z);
  const next = sorted[sorted.length - 1];
  for (const ring of sorted) drawRing(ctx, W, H, g, ring, ring === next);
  const planeC = drawAircraft(ctx, W, H, g);
  drawPodAndCable(ctx, W, H, g, planeC);
  weatherOverlay(ctx, W, H, g);
  // Speed streaks at high throttle.
  if (g.speed > 140) {
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, r0 = 240 + ((i * 97 + g.distance * 30) % 260);
      const x = W / 2 + Math.cos(a) * r0 * 1.5, y = H / 2 + Math.sin(a) * r0 * 0.75;
      ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 44, y + Math.sin(a) * 22);
    }
    ctx.stroke();
  }
  // Vignette.
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,8,20,.38)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  if (g.hurtFlash > 0) { ctx.fillStyle = `rgba(255,40,60,${g.hurtFlash * 0.28})`; ctx.fillRect(0, 0, W, H); }
}
