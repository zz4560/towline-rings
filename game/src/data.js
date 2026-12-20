// Towline Rings — content data. Every count in the title lives here:
// 72 rings (12 island zones x 6 rings), 6 aircraft, 9 weather fronts,
// 5 storm bosses, 24 upgrades (4 tracks x 6 tiers).

export const ZONES = [
  { name:'Coral Coast', kind:'coast', sky:['#2e7fd9','#9fd8f2','#ffe9c4'], sun:'#fff3b0', far:'#5b8fc4', mid:'#3f7d5a', near:'#2c5f43', water:'#1b7fae', accent:'#ffd166' },
  { name:'Ember Volcano', kind:'volcano', sky:['#3a2b4f','#b8543f','#ffb36b'], sun:'#ffd9a0', far:'#6b4a5e', mid:'#4a3348', near:'#2e2233', water:'#274b63', accent:'#ff7b3f' },
  { name:'Glacier Sound', kind:'ice', sky:['#7fb6e8','#cfeaf7','#ffffff'], sun:'#ffffff', far:'#a8cbe8', mid:'#dceef7', near:'#b9d9ea', water:'#3d7ea6', accent:'#7fe7ff' },
  { name:'Saffron Dunes', kind:'desert', sky:['#4a90d9','#f2c879','#ffe6b3'], sun:'#fff0b3', far:'#d9a35f', mid:'#c98d45', near:'#a96f2e', water:'#7fb3c8', accent:'#ffdf8e' },
  { name:'Jade Jungle', kind:'jungle', sky:['#2f9e8f','#a8e6c9','#fff2c9'], sun:'#fff7ae', far:'#4a9e7a', mid:'#2f7d52', near:'#1e5c3a', water:'#1f8a70', accent:'#b6ff7a' },
  { name:'Neon Night City', kind:'city', sky:['#060a24','#14204d','#3a2a63'], sun:'#f4f6ff', far:'#1a2450', mid:'#121a3d', near:'#0a0f2a', water:'#0d2a4a', accent:'#ff5fa2' },
  { name:'Rust Canyon', kind:'canyon', sky:['#5a7fd6','#e8a56b','#ffd9a3'], sun:'#ffe9b0', far:'#b06a45', mid:'#8f4f30', near:'#6e3820', water:'#5a8a9e', accent:'#ffb36b' },
  { name:'Pearl Reef', kind:'reef', sky:['#2bb3c0','#a5ecdf','#fff6d8'], sun:'#fff3b0', far:'#57b8a2', mid:'#35a58c', near:'#1f7d6e', water:'#12a5b8', accent:'#ff9ecf' },
  { name:'Snow Peaks', kind:'snow', sky:['#6a9fd8','#c9def2','#ffe9d6'], sun:'#ffffff', far:'#8fb3d9', mid:'#c7dcee', near:'#e8f2fa', water:'#4a7fa5', accent:'#aee2ff' },
  { name:'Storm Sea', kind:'storm', sky:['#232c3d','#46536b','#7a8699'], sun:'#cfd8e6', far:'#39465c', mid:'#2b3648', near:'#1c2534', water:'#1d3d55', accent:'#ffe45e' },
  { name:'Autumn Hills', kind:'autumn', sky:['#7a6fd0','#f2a56b','#ffe3b3'], sun:'#ffd9a0', far:'#a85f45', mid:'#c46a35', near:'#8f4a24', water:'#4a7d9e', accent:'#ffc46b' },
  { name:'Dawn Harbour', kind:'harbour', sky:['#3a5a9e','#f28a6b','#ffe9b3'], sun:'#fff0b3', far:'#5a6a9e', mid:'#3f5a72', near:'#2c4457', water:'#2a6a8e', accent:'#ffd166' },
];
export const RINGS_PER_ZONE = 6;               // 12 x 6 = 72 rings
export const TOTAL_RINGS = ZONES.length * RINGS_PER_ZONE;

export const AIRCRAFT = [
  { name:'Kestrel K-1', desc:'Balanced trainer', speed:1.0, handling:1.0, cable:1.0, hull:100, color:'#e63946', trim:'#ffd166' },
  { name:'Albatross A-9', desc:'Fast, wide swings', speed:1.25, handling:0.82, cable:1.2, hull:90, color:'#2a9d8f', trim:'#e9f5ec' },
  { name:'Moth M-3', desc:'Nimble, short cable', speed:0.85, handling:1.3, cable:0.75, hull:85, color:'#f4a261', trim:'#264653' },
  { name:'Condor C-7', desc:'Heavy hauler, tough', speed:0.95, handling:0.9, cable:1.1, hull:140, color:'#4361ee', trim:'#ffd166' },
  { name:'Swift S-2', desc:'Racer, twitchy pod', speed:1.4, handling:1.15, cable:0.9, hull:75, color:'#9b5de5', trim:'#f1fa8c' },
  { name:'Pelican P-5', desc:'Steady pod, calm ride', speed:0.9, handling:1.05, cable:1.05, hull:115, color:'#00b4d8', trim:'#ffffff' },
];

// 9 weather fronts: wind = sideways force on pod+plane, lift = vertical force,
// drag slows the aircraft, vis = visibility 0..1 for fog/rain rendering.
export const WEATHER = [
  { id:'clear',     name:'Clear Skies',      wind:0,    lift:0,     drag:0,    vis:1 },
  { id:'crosswind', name:'Crosswind',        wind:0.55, lift:0,     drag:0,    vis:0.95 },
  { id:'rain',      name:'Rain Squall',      wind:0.2,  lift:-0.05, drag:0.08, vis:0.75 },
  { id:'fog',       name:'Sea Fog',          wind:0.05, lift:0,     drag:0,    vis:0.45 },
  { id:'thermal',   name:'Thermal Updrafts', wind:0,    lift:0.5,   drag:0,    vis:1 },
  { id:'downdraft', name:'Downdraft',        wind:0,    lift:-0.5,  drag:0,    vis:0.9 },
  { id:'lightning', name:'Lightning Storm',  wind:0.45, lift:-0.15, drag:0.1,  vis:0.65 },
  { id:'tailwind',  name:'Tailwind',         wind:0,    lift:0,     drag:-0.18,vis:1 },
  { id:'headwind',  name:'Headwind',         wind:0,    lift:0.05,  drag:0.2,  vis:0.95 },
];
// Weather front per zone (index into WEATHER), boss zones get lightning.
export const ZONE_WEATHER = [0, 4, 6, 8, 2, 3, 1, 7, 5, 6, 1, 0];

// 5 storm bosses: giant guardian rings at these zones (1-based). HP = clean
// pod passes needed; orbiting blocker drones + rotating spokes guard them.
export const BOSSES = [
  { zone:3,  name:'Glacier Warden',  hp:3, drones:3, spokes:2 },
  { zone:6,  name:'Neon Leviathan',  hp:3, drones:4, spokes:3 },
  { zone:9,  name:'Peak Sentinel',   hp:4, drones:4, spokes:3 },
  { zone:11, name:'Autumn Tempest',  hp:4, drones:5, spokes:4 },
  { zone:12, name:'Dawn Storm King', hp:5, drones:6, spokes:4 },
];
export const bossForZone = z => BOSSES.find(b => b.zone === z + 1) || null;

// 24 upgrades: 4 tracks x 6 tiers, bought with ring points between zones.
export const UPGRADE_TRACKS = [
  { id:'engine', name:'Engine',        desc:'+8% top speed / tier',      cost:[30,45,65,90,120,160] },
  { id:'winch',  name:'Cable Winch',   desc:'Faster reel, wider range',  cost:[25,40,55,75,100,135] },
  { id:'stab',   name:'Pod Stabiliser',desc:'Calmer pod swing / tier',   cost:[25,40,60,80,110,145] },
  { id:'hull',   name:'Hull Plating',  desc:'+18 max hull, repairs 30',  cost:[30,45,65,90,120,160] },
];
export const TOTAL_UPGRADES = UPGRADE_TRACKS.length * 6; // 24

// Deterministic seeded RNG (mulberry32) so terrain/rings are reproducible.
export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
export const lerp = (a, b, t) => a + (b - a) * t;
