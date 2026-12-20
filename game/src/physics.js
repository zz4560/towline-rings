// Flight + towline physics. The core mechanic: the cargo pod hangs on a cable
// and swings like a pendulum with real lag — only the POD scores rings, so the
// pilot must lead the swing. Longer cable = slower, wider swing; shorter =
// snappier but the pod rides closer to the aircraft's own line.
import { clamp } from './data.js';

export function stepFlight(g, input, dt) {
  const ac = g.aircraft, up = g.upgrades;
  const wx = g.weather;
  // Throttle / airspeed (knots). Engine tiers raise the ceiling.
  g.throttle = clamp(g.throttle + input.throttle * 0.55 * dt, 0.08, 1);
  const topSpeed = 185 * ac.speed * (1 + up[0] * 0.08);
  const targetSpeed = 42 + g.throttle * (topSpeed - 42) - wx.drag * 55;
  g.speed += (targetSpeed - g.speed) * Math.min(1, dt * 0.7);
  g.stall = g.speed < 62;
  // Bank & pitch: plane position in normalized sky space (-1..1).
  const authority = ac.handling * (g.stall ? 0.45 : 1);
  g.bank += (input.bank * 0.95 - g.bank) * Math.min(1, dt * 5);
  g.pitch += (input.pitch * 0.7 - g.pitch) * Math.min(1, dt * 5);
  g.plane.vx += (g.bank * 1.15 * authority + wx.wind * 0.12 - g.plane.vx) * Math.min(1, dt * 2.2);
  g.plane.vy += (-g.pitch * 0.85 * authority - wx.lift * 0.22 + (g.stall ? 0.55 : 0) - g.plane.vy) * Math.min(1, dt * 2.2);
  g.plane.x = clamp(g.plane.x + g.plane.vx * dt, -0.92, 0.92);
  g.plane.y = clamp(g.plane.y + g.plane.vy * dt, -0.78, 0.72);
  // Instruments: heading turns with bank, altitude follows climb.
  g.heading = (g.heading + g.bank * 26 * dt + 360) % 360;
  g.altitude = clamp(g.altitude - g.plane.vy * 620 * dt + wx.lift * 90 * dt, 120, 9800);
  // Cable reel (Q/E / wheel): length 0.45..1.6, winch tiers reel faster/wider.
  const reelRate = 0.5 + up[1] * 0.14, maxCable = 1.6 + up[1] * 0.05;
  g.cable = clamp(g.cable + input.cable * reelRate * dt, 0.45, maxCable);
  stepPod(g, dt);
  // Distance travelled drives terrain scroll + ring approach.
  g.distance += g.speed * dt * 0.55;
}

export function stepPod(g, dt) {
  const pod = g.pod, wx = g.weather;
  // Pendulum: spring toward the hang point below/behind the plane. Spring
  // stiffness falls with cable length; stabiliser tiers add damping.
  const hangX = g.plane.x - g.plane.vx * 0.22 * g.cable;      // lag behind turns
  const hangY = g.plane.y + 0.30 + g.cable * 0.16;            // hangs below plane
  const k = 7.5 / (g.cable * g.cable) * (1 / g.aircraft.cable);
  const damp = 0.55 + g.upgrades[2] * 0.28;                   // stabiliser tiers
  pod.vx += ((hangX - pod.x) * k - pod.vx * damp + wx.wind * 0.85) * dt;
  pod.vy += ((hangY - pod.y) * k - pod.vy * damp - wx.lift * 0.5) * dt;
  pod.x = clamp(pod.x + pod.vx * dt, -1.15, 1.15);
  pod.y = clamp(pod.y + pod.vy * dt, -0.95, 1.0);
  // Trail for rendering.
  pod.trail.push({ x: pod.x, y: pod.y });
  if (pod.trail.length > 26) pod.trail.shift();
}

// Rings approach along z; when one crosses the pod plane (z<=0) only the pod's
// position counts. Returns 'clean' | 'edge' | 'miss' | null per crossed ring.
export function stepRings(g, dt) {
  const events = [];
  const closing = (g.speed / 60) * dt * 2.1; // z units per second ~ speed
  for (const ring of g.rings) {
    if (ring.done) continue;
    ring.z -= closing;
    ring.spin += dt * (ring.boss ? 0.9 : 0.25);
    if (ring.z <= 0 && !ring.judged) {
      ring.judged = true; ring.done = true;
      const dx = g.pod.x - ring.x, dy = g.pod.y - ring.y;
      const dist = Math.hypot(dx, dy);
      let result = dist <= ring.r * 0.62 ? 'clean' : dist <= ring.r ? 'score' : dist <= ring.r * 1.35 ? 'edge' : 'miss';
      // Boss guard: orbiting drones / rotating spokes can block the pod.
      if (ring.boss && (result === 'clean' || result === 'score')) {
        const ang = Math.atan2(dy, dx);
        for (let i = 0; i < ring.drones; i++) {
          const da = ring.spin + (i / ring.drones) * Math.PI * 2;
          let diff = Math.abs(((ang - da) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
          if (dist > ring.r * 0.45 && diff < 0.38) result = 'blocked';
        }
        for (let i = 0; i < ring.spokes; i++) {
          const sa = -ring.spin * 0.7 + (i / ring.spokes) * Math.PI * 2;
          let diff = Math.abs(((ang - sa) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
          if (dist > ring.r * 0.3 && diff < 0.16) result = 'blocked';
        }
      }
      events.push({ ring, result, dist });
    }
  }
  return events;
}
