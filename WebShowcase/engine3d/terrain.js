// OFFROAD: EXPEDITION — Photorealistic 3D Highlands Terrain, Multi-Surface PBR Splatting,
// Fractured Granite Cliffs & Boulders, Planar-Reflected River Water, Timber Canyon Bridge,
// Cloud Plateau, Eagle's Peak Lookout Tower, Backlit 3-Species Forest & Volumetric God Rays.

import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';

const TEX_BASE = '../Assets/_Project/Art/Textures/';
const THREE_TEX_BASE = '../ThirdParty/ThreeJS/assets/textures/';

// Deterministic 2D hash & smooth value noise (matches Unity terrain concept, reproducible seed)
function hash2(ix, iz) {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + 1442695041;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise2(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2(x, z, octaves = 4) {
  let sum = 0, amp = 1, norm = 0, freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += noise2(x * freq, z * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / norm;
}

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

// Organic winding Western Ghats expedition trail centerline X(z) extending from Basecamp (z=0) to Eagle's Peak (z=326)!
export function trailCenterX(z) {
  return Math.sin(z * 0.032) * 11.5 + Math.sin(z * 0.075 + 0.9) * 3.8;
}

export function trailTangent(z) {
  const dz = 0.5;
  const dx = trailCenterX(z + dz) - trailCenterX(z - dz);
  const len = Math.hypot(dx, 2 * dz);
  return { x: dx / len, z: (2 * dz) / len };
}

export const WATER_LEVEL = 1.62;
export const MUD_Z_START = 38.0;
export const MUD_Z_END = 68.0;
export const ROCK_Z_START = 68.0;
export const ROCK_Z_END = 104.0;
export const RIVER_Z_START = 104.0;
export const RIVER_Z_END = 136.0;
export const BRIDGE_Z_START = 165.0;
export const BRIDGE_Z_END = 183.0;
export const PLATEAU_Z_START = 208.0;
export const PLATEAU_Z_END = 272.0;
export const SUMMIT_Z_CENTER = 308.0;

// Physics-matched 3D boulder obstacle registry (exact geometry = exact collision!)
export const ROCK_OBSTACLES = [
  // Rocky Pass climbing boulder field (z = 70 .. 102) — forces real 4-wheel suspension articulation!
  { z: 72, lat: -1.6, rx: 1.55, ry: 0.72, rz: 1.25, variant: 0, yaw: 0.4 },
  { z: 75, lat:  1.8, rx: 1.85, ry: 0.85, rz: 1.40, variant: 1, yaw: 1.2 },
  { z: 78, lat: -0.7, rx: 1.25, ry: 0.54, rz: 1.10, variant: 2, yaw: 2.1 },
  { z: 81, lat:  1.3, rx: 1.65, ry: 0.76, rz: 1.35, variant: 0, yaw: 0.9 },
  { z: 84, lat: -1.9, rx: 1.95, ry: 0.92, rz: 1.50, variant: 1, yaw: 2.8 },
  { z: 86.5, lat: 0.5, rx: 1.20, ry: 0.48, rz: 1.05, variant: 2, yaw: 1.7 },
  { z: 89.5, lat: -1.2, rx: 1.55, ry: 0.68, rz: 1.30, variant: 0, yaw: 0.2 },
  { z: 92.5, lat:  1.6, rx: 1.80, ry: 0.82, rz: 1.45, variant: 1, yaw: 3.1 },
  { z: 95.5, lat: -0.4, rx: 1.30, ry: 0.52, rz: 1.15, variant: 2, yaw: 1.1 },
  { z: 98.5, lat:  1.1, rx: 1.50, ry: 0.64, rz: 1.20, variant: 0, yaw: 2.4 },
  // Flanking cliff boulders along Rocky Pass & Riverbank
  { z: 74, lat: -6.2, rx: 3.2, ry: 2.4, rz: 2.8, variant: 1, yaw: 0.5 },
  { z: 82, lat:  6.5, rx: 3.6, ry: 2.8, rz: 3.0, variant: 0, yaw: 1.9 },
  { z: 91, lat: -6.8, rx: 3.8, ry: 2.9, rz: 3.2, variant: 1, yaw: 2.7 },
  { z: 99, lat:  6.4, rx: 3.4, ry: 2.6, rz: 2.9, variant: 0, yaw: 0.8 },
  // Riverbank & shallow river ford submerged stepping stones
  { z: 112, lat: -5.4, rx: 2.6, ry: 1.7, rz: 2.2, variant: 1, yaw: 1.3 },
  { z: 118, lat:  5.8, rx: 3.0, ry: 2.1, rz: 2.5, variant: 0, yaw: 2.2 },
  { z: 121, lat: -1.8, rx: 1.4, ry: 0.52, rz: 1.2, variant: 2, yaw: 0.7 },
  { z: 127, lat:  5.2, rx: 2.8, ry: 1.9, rz: 2.4, variant: 1, yaw: 1.8 },
  { z: 132, lat: -5.8, rx: 3.1, ry: 2.3, rz: 2.7, variant: 0, yaw: 0.3 },
  // Forest trail accent rocks along shoulders
  { z: 18, lat:  5.6, rx: 1.9, ry: 1.1, rz: 1.6, variant: 0, yaw: 1.0 },
  { z: 29, lat: -5.8, rx: 2.2, ry: 1.3, rz: 1.8, variant: 1, yaw: 2.1 },
  { z: 54, lat:  6.4, rx: 2.4, ry: 1.5, rz: 2.0, variant: 0, yaw: 0.6 },
  // Extended Highland Cloud Plateau & Eagle's Peak alpine rock crawl obstacles!
  { z: 196, lat: -5.9, rx: 2.8, ry: 1.8, rz: 2.4, variant: 1, yaw: 0.9 },
  { z: 218, lat: -1.4, rx: 1.55, ry: 0.64, rz: 1.28, variant: 0, yaw: 1.4 },
  { z: 224, lat:  1.6, rx: 1.70, ry: 0.72, rz: 1.36, variant: 1, yaw: 2.6 },
  { z: 231, lat: -1.1, rx: 1.38, ry: 0.54, rz: 1.18, variant: 2, yaw: 0.5 },
  { z: 238, lat:  1.4, rx: 1.62, ry: 0.68, rz: 1.30, variant: 0, yaw: 1.9 },
  { z: 248, lat: -6.8, rx: 3.5, ry: 2.6, rz: 2.9, variant: 1, yaw: 0.4 },
  { z: 262, lat:  6.9, rx: 3.8, ry: 2.9, rz: 3.2, variant: 0, yaw: 2.1 },
  { z: 282, lat: -6.2, rx: 3.2, ry: 2.4, rz: 2.7, variant: 1, yaw: 1.1 },
  { z: 294, lat:  6.6, rx: 3.4, ry: 2.5, rz: 2.8, variant: 0, yaw: 2.8 },
];

// Precompute world positions for each rock obstacle after base terrain height is defined
const RESOLVED_ROCKS = [];

function _unbridgedRidgeHeight(x, z) {
  const cx = trailCenterX(z);
  const distTrail = Math.abs(x - cx);

  const campDist = Math.hypot(x - trailCenterX(0), z - 0);
  const campFlat = smoothstep(5.5, 16.0, campDist);

  // Extended Summit Lookout pad flattening around (trailCenterX(308), 308)
  const sumDist = Math.hypot(x - trailCenterX(SUMMIT_Z_CENTER), z - SUMMIT_Z_CENTER);
  const sumFlat = smoothstep(9.5, 22.0, sumDist);

  // Macro Western Ghats valley walls rising organically on both flanks across full 420m trail!
  const valleyWall = Math.pow(Math.max(0, distTrail - 9.2) * 0.052, 1.38) * 11.2;
  const ridgeNoise = (fbm2(x * 0.020 + 12.3, z * 0.020 - 4.7, 5) - 0.36) * 15.5 * smoothstep(6.0, 26.0, distTrail);
  const microUndul = (fbm2(x * 0.085, z * 0.085, 3) - 0.5) * 0.72 * smoothstep(3.0, 9.0, distTrail);

  let trailElev = 2.2;
  trailElev += Math.sin(z * 0.08) * 0.55 + Math.cos(z * 0.19) * 0.16;

  // Mud Pit depression (z = 38..68) — IDENTICAL proven coordinates!
  const mudMask = smoothstep(MUD_Z_START - 4, MUD_Z_START + 6, z) * (1 - smoothstep(MUD_Z_END - 6, MUD_Z_END + 4, z));
  const rutWave = Math.sin((x - cx) * 2.4) * 0.18 * smoothstep(4.5, 1.0, distTrail);
  trailElev -= mudMask * (0.42 + rutWave);

  // Rocky Pass climb (z = 68..104) — IDENTICAL proven coordinates!
  const rockClimb = smoothstep(ROCK_Z_START, 92, z) * (1 - smoothstep(95, 108, z));
  trailElev += rockClimb * 3.8;
  const rockMask = smoothstep(ROCK_Z_START - 3, ROCK_Z_START + 5, z) * (1 - smoothstep(ROCK_Z_END - 5, ROCK_Z_END + 3, z));
  trailElev += rockMask * (fbm2(x * 0.25, z * 0.25, 3) - 0.5) * 0.65;

  // River Crossing carved channel (z = 104..136) — IDENTICAL proven coordinates!
  const riverBed = WATER_LEVEL - 0.68 + (fbm2(x * 0.18, z * 0.18, 2) - 0.5) * 0.22;
  let h = (trailElev + valleyWall * campFlat * sumFlat + ridgeNoise * campFlat * sumFlat + microUndul * campFlat * sumFlat);
  const crossRiverFactor = smoothstep(RIVER_Z_START - 8, RIVER_Z_START + 7, z) * (1 - smoothstep(RIVER_Z_END - 7, RIVER_Z_END + 8, z));
  h = h * (1 - crossRiverFactor * 0.88) + (riverBed + Math.max(0, distTrail - 12) * 0.18) * (crossRiverFactor * 0.88);

  // Extended Alpine Ascent: Cedar Ridge (z=136..208) -> Highland Cloud Plateau (z=208..272) -> Eagle's Peak Summit (z=272..326)!
  const ridgeAscent = smoothstep(134, 185, z) * 6.4;
  const plateauClimb = smoothstep(182, 232, z) * 7.8;
  const summitClimb = smoothstep(256, 304, z) * 7.6;
  h += ridgeAscent + plateauClimb + summitClimb;

  // Flatten Basecamp pad at y = 2.25
  if (campFlat < 1.0) {
    h = 2.25 * (1 - campFlat) + h * campFlat;
  }
  // Flatten Eagle's Peak Summit Lookout Plateau cleanly at y = 24.1m
  if (sumFlat < 1.0) {
    h = 24.1 * (1 - sumFlat) + h * sumFlat;
  }
  return h;
}

// Smooth driveable bridge deck elevation spanning the rocky Cedar Ridge creek ravine (z = 165..183)!
export function bridgeDeckHeight(z) {
  const y0 = _unbridgedRidgeHeight(trailCenterX(BRIDGE_Z_START), BRIDGE_Z_START);
  const y1 = _unbridgedRidgeHeight(trailCenterX(BRIDGE_Z_END), BRIDGE_Z_END);
  const t = Math.max(0, Math.min(1, (z - BRIDGE_Z_START) / (BRIDGE_Z_END - BRIDGE_Z_START)));
  const arch = Math.sin(t * Math.PI) * 0.42;
  return y0 * (1 - t) + y1 * t + arch;
}

export function baseTerrainHeight(x, z) {
  let h = _unbridgedRidgeHeight(x, z);
  // Carve dramatic rocky mountain creek ravine directly beneath the 3D Timber Bridge (z = 165..183)!
  const ravineMask = smoothstep(BRIDGE_Z_START - 1.5, BRIDGE_Z_START + 5.0, z) * (1 - smoothstep(BRIDGE_Z_END - 5.0, BRIDGE_Z_END + 1.5, z));
  if (ravineMask > 0.001) {
    const cx = trailCenterX(z);
    const ravineDepth = 3.2 * (1.0 - smoothstep(14.0, 48.0, Math.abs(x - cx)) * 0.45);
    h -= ravineMask * ravineDepth;
  }
  return h;
}

function initResolvedRocks() {
  if (RESOLVED_ROCKS.length > 0) return;
  for (const r of ROCK_OBSTACLES) {
    const wx = trailCenterX(r.z) + r.lat;
    const wy = baseTerrainHeight(wx, r.z);
    RESOLVED_ROCKS.push({ ...r, x: wx, y: wy });
  }
}

// Authoritative terrain + timber bridge deck + 3D boulder height, normal & surface query for BOTH physics and placement!
export function sampleTerrain(x, z) {
  initResolvedRocks();
  let h = baseTerrainHeight(x, z);
  let onBoulder = false;
  let onBridge = false;

  const cx = trailCenterX(z);
  const distTrail = Math.abs(x - cx);

  // Physical timber bridge deck collision across the Cedar Ridge ravine (z = 165..183)!
  if (z >= BRIDGE_Z_START - 0.6 && z <= BRIDGE_Z_END + 0.6 && distTrail <= 3.65) {
    const deckY = bridgeDeckHeight(z);
    if (deckY > h) {
      h = deckY;
      onBridge = true;
    }
  }

  // Evaluate exact 3D sculpted boulder elevation overlays so wheels physically climb over boulders!
  for (let i = 0; i < RESOLVED_ROCKS.length; i++) {
    const rk = RESOLVED_ROCKS[i];
    const dx = x - rk.x, dz = z - rk.z;
    const maxR = Math.max(rk.rx, rk.rz) * 1.12;
    if (Math.abs(dx) > maxR || Math.abs(dz) > maxR) continue;
    const cy = Math.cos(-rk.yaw), sy = Math.sin(-rk.yaw);
    const lx = (dx * cy - dz * sy) / (rk.rx * 0.92);
    const lz = (dx * sy + dz * cy) / (rk.rz * 0.92);
    const d2 = lx * lx + lz * lz;
    if (d2 < 1.0) {
      const dome = Math.sqrt(Math.max(0, 1.0 - d2));
      const rockY = rk.y + dome * rk.ry * 0.78 - rk.ry * 0.14;
      if (rockY > h) {
        h = rockY;
        onBoulder = true;
      }
    }
  }

  const waterDepth = Math.max(0, WATER_LEVEL - h);
  let surface = 'Grass';
  let zone = 'Forest Trail';

  if (z < 12) zone = 'Highlands Basecamp';
  else if (z >= MUD_Z_START && z < MUD_Z_END) zone = 'Muddy Forest';
  else if (z >= ROCK_Z_START && z < ROCK_Z_END) zone = 'Rocky Pass';
  else if (z >= RIVER_Z_START && z < RIVER_Z_END) zone = 'River Crossing';
  else if (z >= RIVER_Z_END && z < PLATEAU_Z_START) zone = 'Alpine Cedar Ridge';
  else if (z >= PLATEAU_Z_START && z < PLATEAU_Z_END) zone = 'Cloud Plateau';
  else if (z >= PLATEAU_Z_END) zone = "Eagle's Peak Summit";

  if (onBridge) {
    surface = 'Timber';
  } else if (onBoulder) {
    surface = 'Rock';
  } else if (waterDepth > 0.06 && z > RIVER_Z_START - 8 && z < RIVER_Z_END + 8) {
    surface = 'Water';
  } else if (z >= MUD_Z_START - 2 && z <= MUD_Z_END + 2 && distTrail < 5.8) {
    surface = distTrail < 3.4 ? 'WetMud' : 'Mud';
  } else if (((z >= ROCK_Z_START - 2 && z <= ROCK_Z_END + 2) || (z >= 214 && z <= 246)) && distTrail < 6.5) {
    surface = 'Rock';
  } else if (distTrail < 4.4 || Math.hypot(x - trailCenterX(0), z) < 9.5 || Math.hypot(x - trailCenterX(SUMMIT_Z_CENTER), z - SUMMIT_Z_CENTER) < 13.5) {
    surface = 'Dirt';
  } else {
    surface = 'Grass';
  }

  return { height: h, surface, zone, waterDepth: (z > RIVER_Z_START - 12 && z < RIVER_Z_END + 12) ? waterDepth : 0 };
}

export function sampleTerrainNormal(x, z, eps = 0.25) {
  const hL = sampleTerrain(x - eps, z).height;
  const hR = sampleTerrain(x + eps, z).height;
  const hD = sampleTerrain(x, z - eps).height;
  const hU = sampleTerrain(x, z + eps).height;
  return new THREE.Vector3(hL - hR, 2 * eps, hD - hU).normalize();
}

// Surface physics properties (realistic off-road traction & rolling resistance)
export const SURFACE_PHYSICS = {
  Dirt:   { grip: 0.90, drag: 0.09, mudRate: 0.04, washRate: 0.0,  label: 'FOREST DIRT' },
  Grass:  { grip: 0.80, drag: 0.13, mudRate: 0.05, washRate: 0.0,  label: 'HIGHLAND TURF' },
  Mud:    { grip: 0.54, drag: 0.34, mudRate: 0.30, washRate: 0.0,  label: 'DEEP MUD' },
  WetMud: { grip: 0.42, drag: 0.48, mudRate: 0.48, washRate: 0.0,  label: 'WET MONSOON MUD' },
  Rock:   { grip: 0.86, drag: 0.07, mudRate: 0.01, washRate: 0.0,  label: 'BASALT ROCK' },
  Water:  { grip: 0.56, drag: 0.42, mudRate: 0.00, washRate: 0.55, label: 'RIVER FORD' },
  Timber: { grip: 0.92, drag: 0.06, mudRate: 0.00, washRate: 0.0,  label: 'TIMBER BRIDGE' },
};

// Load repeating PBR texture helper
function loadTex(loader, path, isColor = false, repeat = 1) {
  const t = loader.load(path);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  if (repeat !== 1) t.repeat.set(repeat, repeat);
  t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

export class HighlandsWorld {
  constructor(scene, gltfLoader, textureLoader) {
    initResolvedRocks();
    this.scene = scene;
    this.gltfLoader = gltfLoader;
    this.texLoader = textureLoader;
    this.group = new THREE.Group();
    this.group.name = 'HighlandsWorld';
    scene.add(this.group);

    this.uniforms = {
      uRainWetness: { value: 0.25 },
      uTime: { value: 0.0 },
      uSunDir: { value: new THREE.Vector3(0.55, 0.52, 0.65).normalize() },
    };

    // Extended World Bounds (260m wide x 420m long Highlands Expedition Valley!)
    this.worldMinX = -130;
    this.worldMaxX = 130;
    this.worldMinZ = -55;
    this.worldMaxZ = 365;

    // Persistent 512x512 world-space Tire Track CanvasTexture!
    this.trackCanvas = document.createElement('canvas');
    this.trackCanvas.width = 512;
    this.trackCanvas.height = 512;
    this.trackCtx = this.trackCanvas.getContext('2d');
    this.trackCtx.fillStyle = '#000000';
    this.trackCtx.fillRect(0, 0, 512, 512);
    this.trackTex = new THREE.CanvasTexture(this.trackCanvas);
    this.trackTex.wrapS = THREE.ClampToEdgeWrapping;
    this.trackTex.wrapT = THREE.ClampToEdgeWrapping;
    this.trackDirty = false;
    this.lastWheelTrackPos = [null, null, null, null];

    this.waterMesh = null;
    this.waterfallGroup = null;
    this.foliageMaterials = [];
    this.checkpointMeshes = [];
    this.treeInstances = [];
    this.solidColliders = [];
    this.winchAnchors = [];
    this.godRayGroup = null;
    this.valleyClouds = [];
    this.beaconLights = [];
    this.radarDish = null;
    this.campfireLight = null;
  }

  stampTireTrack(wheelIdx, x, z, intensity, widthMeters = 0.34) {
    const u = (x - this.worldMinX) / (this.worldMaxX - this.worldMinX);
    const v = (z - this.worldMinZ) / (this.worldMaxZ - this.worldMinZ);
    if (u < 0 || u > 1 || v < 0 || v > 1) return;
    const px = u * 512;
    const py = v * 512;
    const prev = this.lastWheelTrackPos[wheelIdx];
    const ctx = this.trackCtx;
    const pxWidth = Math.max(1.5, (widthMeters / (this.worldMaxX - this.worldMinX)) * 512 * 1.4);
    ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(0.65, intensity)})`;
    ctx.lineWidth = pxWidth;
    ctx.lineCap = 'round';
    if (prev && Math.hypot(px - prev.px, py - prev.py) < 18) {
      ctx.beginPath();
      ctx.moveTo(prev.px, prev.py);
      ctx.lineTo(px, py);
      ctx.stroke();
    } else {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.55, intensity)})`;
      ctx.beginPath();
      ctx.arc(px, py, pxWidth * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    this.lastWheelTrackPos[wheelIdx] = { px, py };
    this.trackDirty = true;
  }

  clearTireTracks() {
    this.trackCtx.fillStyle = '#000000';
    this.trackCtx.fillRect(0, 0, 512, 512);
    this.trackTex.needsUpdate = true;
    this.lastWheelTrackPos = [null, null, null, null];
  }

  async build() {
    this._buildTerrainMesh();
    this._buildDistantMountains();
    this._buildValleyCloudBanks();
    this._buildRiverWater();
    this._buildWaterfall();
    await this._buildBouldersAndProps();
    this._buildAreaBackgroundLandmarks();
    await this._buildFarBankExpeditionTruck();
    await this._buildInstancedForest();
    this._buildVolumetricSunbeams();
    this._buildExpeditionGates();
    this._buildDiscoveryCrates();
  }

  _buildTerrainMesh() {
    const segX = 148, segZ = 220;
    const sizeX = this.worldMaxX - this.worldMinX;
    const sizeZ = this.worldMaxZ - this.worldMinZ;
    const geom = new THREE.PlaneGeometry(sizeX, sizeZ, segX, segZ);
    geom.rotateX(-Math.PI / 2);

    const pos = geom.attributes.position;
    const splats = new Float32Array(pos.count * 4);

    // Displace vertices with continuous 420m Highlands heightfield + store splat weights (R=Dirt, G=Mud, B=Rock, A=Grass)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + (this.worldMinX + this.worldMaxX) * 0.5;
      const z = pos.getZ(i) + (this.worldMinZ + this.worldMaxZ) * 0.5;
      const y = baseTerrainHeight(x, z);
      pos.setXYZ(i, x, y, z);

      const cx = trailCenterX(z);
      const distTrail = Math.abs(x - cx);
      const campDist = Math.hypot(x - trailCenterX(0), z);
      const sumDist = Math.hypot(x - trailCenterX(SUMMIT_Z_CENTER), z - SUMMIT_Z_CENTER);
      const nVar = (fbm2(x * 0.09, z * 0.09, 2) - 0.5) * 1.6;

      let wDirt = Math.max(
        smoothstep(5.6, 2.2, distTrail + nVar),
        smoothstep(11.5, 5.5, campDist),
        smoothstep(15.5, 7.5, sumDist)
      );
      let wMud = smoothstep(MUD_Z_START - 4, MUD_Z_START + 5, z) * (1 - smoothstep(MUD_Z_END - 5, MUD_Z_END + 4, z)) * smoothstep(7.6, 2.6, distTrail + nVar * 0.8);
      let wRock = smoothstep(ROCK_Z_START - 3, ROCK_Z_START + 5, z) * (1 - smoothstep(ROCK_Z_END - 5, ROCK_Z_END + 3, z)) * smoothstep(9.5, 3.0, distTrail + nVar);
      // Craggy rocky gorge banks, bridge ravine rocks & high-altitude Cloud Plateau granite trails!
      const riverMask = smoothstep(RIVER_Z_START - 9, RIVER_Z_START + 3, z) * (1 - smoothstep(RIVER_Z_END - 3, RIVER_Z_END + 10, z));
      const ravineRock = smoothstep(BRIDGE_Z_START - 2, BRIDGE_Z_START + 4, z) * (1 - smoothstep(BRIDGE_Z_END - 4, BRIDGE_Z_END + 2, z)) * 0.88;
      const plateauRock = smoothstep(210, 224, z) * (1 - smoothstep(254, 274, z)) * smoothstep(10.5, 3.2, distTrail + nVar) * 0.72;
      wRock = Math.max(wRock, riverMask * 0.92, ravineRock, plateauRock);
      wDirt *= (1 - Math.min(1, wMud * 0.94 + wRock * 0.84));
      let wGrass = Math.max(0.0, 1.0 - (wDirt + wMud + wRock));

      const sum = Math.max(0.0001, wDirt + wMud + wRock + wGrass);
      splats[i * 4 + 0] = wDirt / sum;
      splats[i * 4 + 1] = wMud / sum;
      splats[i * 4 + 2] = wRock / sum;
      splats[i * 4 + 3] = wGrass / sum;
    }

    geom.setAttribute('aSplat', new THREE.BufferAttribute(splats, 4));
    geom.computeVertexNormals();

    // Load all 4 photographic 1024x1024 seamless PBR texture sets!
    const tDirtAlb  = loadTex(this.texLoader, TEX_BASE + 'terrain_dirt_albedo.png', true);
    const tDirtNrm  = loadTex(this.texLoader, TEX_BASE + 'terrain_dirt_normal.png', false);
    const tDirtRgh  = loadTex(this.texLoader, TEX_BASE + 'terrain_dirt_roughness.png', false);
    const tMudAlb   = loadTex(this.texLoader, TEX_BASE + 'terrain_mud_albedo.png', true);
    const tMudNrm   = loadTex(this.texLoader, TEX_BASE + 'terrain_mud_normal.png', false);
    const tMudRgh   = loadTex(this.texLoader, TEX_BASE + 'terrain_mud_roughness.png', false);
    const tRockAlb  = loadTex(this.texLoader, TEX_BASE + 'terrain_rock_albedo.png', true);
    const tRockNrm  = loadTex(this.texLoader, TEX_BASE + 'terrain_rock_normal.png', false);
    const tRockRgh  = loadTex(this.texLoader, TEX_BASE + 'terrain_rock_roughness.png', false);
    const tGrassAlb = loadTex(this.texLoader, TEX_BASE + 'terrain_grass_albedo.png', true);
    const tGrassNrm = loadTex(this.texLoader, TEX_BASE + 'terrain_grass_normal.png', false);

    // Custom PBR Multi-Surface Splat + Steep Cliff-Rock + Dual-Scale Anti-Tiling + Earthy Wet Mud + Tire Track Shader!
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.16,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uDirtAlb = { value: tDirtAlb };
      shader.uniforms.uDirtNrm = { value: tDirtNrm };
      shader.uniforms.uDirtRgh = { value: tDirtRgh };
      shader.uniforms.uMudAlb = { value: tMudAlb };
      shader.uniforms.uMudNrm = { value: tMudNrm };
      shader.uniforms.uMudRgh = { value: tMudRgh };
      shader.uniforms.uRockAlb = { value: tRockAlb };
      shader.uniforms.uRockNrm = { value: tRockNrm };
      shader.uniforms.uRockRgh = { value: tRockRgh };
      shader.uniforms.uGrassAlb = { value: tGrassAlb };
      shader.uniforms.uGrassNrm = { value: tGrassNrm };
      shader.uniforms.uTrackMap = { value: this.trackTex };
      shader.uniforms.uRainWetness = this.uniforms.uRainWetness;
      shader.uniforms.uWorldBounds = { value: new THREE.Vector4(this.worldMinX, this.worldMaxX, this.worldMinZ, this.worldMaxZ) };

      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `
          #include <common>
          attribute vec4 aSplat;
          varying vec4 vSplat;
          varying vec3 vWorldPos;
          varying vec3 vWorldNrm;
        `)
        .replace('#include <worldpos_vertex>', `
          #include <worldpos_vertex>
          vSplat = aSplat;
          vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vWorldNrm = normalize(mat3(modelMatrix) * objectNormal);
        `);

      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `
          #include <common>
          uniform sampler2D uDirtAlb, uDirtNrm, uDirtRgh;
          uniform sampler2D uMudAlb, uMudNrm, uMudRgh;
          uniform sampler2D uRockAlb, uRockNrm, uRockRgh;
          uniform sampler2D uGrassAlb, uGrassNrm;
          uniform sampler2D uTrackMap;
          uniform float uRainWetness;
          uniform vec4 uWorldBounds;
          varying vec4 vSplat;
          varying vec3 vWorldPos;
          varying vec3 vWorldNrm;

          float terrainHash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          float terrainNoise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(terrainHash(i), terrainHash(i + vec2(1.0, 0.0)), f.x),
                       mix(terrainHash(i + vec2(0.0, 1.0)), terrainHash(i + vec2(1.0, 1.0)), f.x), f.y);
          }
        `)
        .replace('#include <map_fragment>', `
          vec2 uvA = vWorldPos.xz * 0.25;
          vec2 uvB = vWorldPos.xz * 0.075 + vec2(3.7, 1.9);
          float macroMod = 0.72 + 0.34 * terrainNoise(vWorldPos.xz * 0.08) + 0.16 * terrainNoise(vWorldPos.xz * 0.26 + vec2(17.3, 9.1));

          vec4 w = vSplat / max(0.001, vSplat.x + vSplat.y + vSplat.z + vSplat.w);
          float slopeRock = smoothstep(0.84, 0.56, vWorldNrm.y);
          vec3 cDirt  = w.x > 0.01 ? mix(texture2D(uDirtAlb, uvA).rgb, texture2D(uDirtAlb, uvB).rgb, 0.28) : vec3(0.0);
          vec3 cMud   = w.y > 0.01 ? mix(texture2D(uMudAlb, uvA * 0.85).rgb, texture2D(uMudAlb, uvB).rgb, 0.22) * vec3(1.16, 0.92, 0.70) : vec3(0.0);
          vec3 cRock  = (w.z > 0.01 || slopeRock > 0.01) ? mix(texture2D(uRockAlb, uvA * 0.65).rgb, texture2D(uRockAlb, uvB * 0.8).rgb, 0.25) : vec3(0.0);
          vec3 cGrass = w.w > 0.01 ? mix(texture2D(uGrassAlb, uvA * 1.05).rgb, texture2D(uGrassAlb, uvB).rgb, 0.30) : vec3(0.0);

          vec3 surfCol = cDirt * w.x + cMud * w.y + cRock * w.z + cGrass * w.w;
          surfCol = mix(surfCol, cRock * 0.94, slopeRock) * macroMod;

          // Persistent 3D Tire Tracks in Dirt & Mud
          vec2 tUV = vec2(
            (vWorldPos.x - uWorldBounds.x) / (uWorldBounds.y - uWorldBounds.x),
            (vWorldPos.z - uWorldBounds.z) / (uWorldBounds.w - uWorldBounds.z)
          );
          float trackMask = texture2D(uTrackMap, tUV).r * clamp(w.x * 1.15 + w.y * 1.45 + w.w * 0.65, 0.0, 1.0);
          surfCol *= mix(1.0, 0.30, clamp(trackMask * 1.15, 0.0, 0.92));

          // Waterline wet bank darkening near river surface (y ~ 1.62m) + Monsoon rain darkening
          float bankWet = smoothstep(2.65, 1.66, vWorldPos.y) * smoothstep(94.0, 105.0, vWorldPos.z) * (1.0 - smoothstep(134.0, 146.0, vWorldPos.z));
          float totalWet = clamp(uRainWetness * 0.72 + w.y * 0.62 + bankWet * 0.85 + trackMask * 0.58, 0.0, 1.0);
          surfCol *= mix(1.0, 0.56, totalWet * 0.58);

          diffuseColor.rgb *= surfCol;
        `)
        .replace('#include <roughnessmap_fragment>', `
          float roughnessFactor = roughness;
          vec2 rUv = vWorldPos.xz * 0.25;
          float rDirt = texture2D(uDirtRgh, rUv).r;
          float rMud  = texture2D(uMudRgh, rUv * 0.85).r;
          float rRock = texture2D(uRockRgh, rUv * 0.65).r;
          vec4 rw = vSplat / max(0.001, vSplat.x + vSplat.y + vSplat.z + vSplat.w);
          float slopeR = smoothstep(0.84, 0.56, vWorldNrm.y);
          float baseRgh = mix(rDirt * rw.x + rMud * rw.y + rRock * rw.z + 0.88 * rw.w, rRock, slopeR);
          float puddleNoise = smoothstep(0.66, 0.84, terrainNoise(vWorldPos.xz * 0.34));
          float wetRgh = mix(baseRgh, 0.26, clamp(uRainWetness * puddleNoise * 0.78 + rw.y * 0.45, 0.0, 0.80));
          roughnessFactor = clamp(wetRgh, 0.26, 0.96);
        `)
        .replace('#include <normal_fragment_maps>', `
          vec2 nUv = vWorldPos.xz * 0.25;
          vec4 nw = vSplat / max(0.001, vSplat.x + vSplat.y + vSplat.z + vSplat.w);
          float slopeN = smoothstep(0.84, 0.56, vWorldNrm.y);
          vec3 nD = texture2D(uDirtNrm, nUv).xyz * 2.0 - 1.0;
          vec3 nM = texture2D(uMudNrm, nUv * 0.85).xyz * 2.0 - 1.0;
          vec3 nR = texture2D(uRockNrm, nUv * 0.65).xyz * 2.0 - 1.0;
          vec3 nG = texture2D(uGrassNrm, nUv * 1.05).xyz * 2.0 - 1.0;
          vec3 blendN = normalize(mix(nD * nw.x + nM * nw.y + nR * nw.z + nG * nw.w, nR, slopeN));
          normal = normalize(normal + vec3(blendN.x * 0.56, blendN.y * 0.56, 0.0));
        `);
    };

    const terrainMesh = new THREE.Mesh(geom, mat);
    terrainMesh.name = 'HighlandsTerrain';
    terrainMesh.receiveShadow = true;
    this.group.add(terrainMesh);
    this.terrainMesh = terrainMesh;
  }

  _buildDistantMountains() {
    // Grand 5-Ring 360-degree Extended Western Ghats / Alpine Mountain Panorama stretching 940m into the horizon!
    const radialSegs = 128;
    const rings = 5;
    const positions = [];
    const colors = [];
    const indices = [];

    const ringRadii = [235, 345, 495, 695, 940];
    const ringAmp   = [0.0, 38.0, 74.0, 114.0, 152.0];
    const centerZ = 155.0;

    for (let ri = 0; ri < rings; ri++) {
      const r = ringRadii[ri];
      const amp = ringAmp[ri];
      for (let si = 0; si <= radialSegs; si++) {
        const ang = (si / radialSegs) * Math.PI * 2;
        const x = Math.cos(ang) * r;
        const z = centerZ + Math.sin(ang) * r * 1.12;
        const n1 = fbm2(x * 0.0042 + 4.2, z * 0.0042 - 2.1, 5);
        const ridge = 1.0 - Math.abs(fbm2(x * 0.0075 - 7.1, z * 0.0075 + 3.4, 4) * 2.0 - 1.0);
        const subPeak = fbm2(x * 0.014, z * 0.014, 3);
        const y = ri === 0 ? -36.0 : (6.0 + (n1 * 0.48 + ridge * ridge * 0.42 + subPeak * 0.16) * amp);
        positions.push(x, y, z);

        // Rich multi-zone alpine gradient: deep emerald pine forest slopes -> slate granite cliffs -> warm sunlit ridges!
        const rockT = smoothstep(26.0, 82.0, y);
        const crestT = smoothstep(82.0, 138.0, y);
        const cR = 0.14 + rockT * 0.22 + crestT * 0.22;
        const cG = 0.21 + rockT * 0.18 + crestT * 0.21;
        const cB = 0.16 + rockT * 0.21 + crestT * 0.24;
        colors.push(cR, cG, cB);
      }
    }

    const stride = radialSegs + 1;
    for (let ri = 0; ri < rings - 1; ri++) {
      for (let si = 0; si < radialSegs; si++) {
        const a = ri * stride + si;
        const b = a + 1;
        const c = (ri + 1) * stride + si;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.0,
      side: THREE.DoubleSide,
      fog: true,
    });
    const mtnMesh = new THREE.Mesh(geo, mat);
    mtnMesh.name = 'DistantMountainRange';
    this.group.add(mtnMesh);
  }

  _buildValleyCloudBanks() {
    // Soft drifting low-altitude mountain cloud banks floating along distant mountain ridges & below Cloud Plateau!
    const cloudTex = this.texLoader.load(TEX_BASE + 'particle_dust_puff.png');
    cloudTex.colorSpace = THREE.SRGBColorSpace;
    const spots = [
      { x: -120, y: 26, z: 95,  sx: 95, sy: 24 },
      { x:  135, y: 30, z: 145, sx: 110, sy: 26 },
      { x: -150, y: 36, z: 230, sx: 125, sy: 28 },
      { x:  145, y: 38, z: 260, sx: 120, sy: 28 },
      { x:   15, y: 46, z: 420, sx: 165, sy: 34 },
      { x: -195, y: 52, z: 360, sx: 150, sy: 32 },
      { x:  215, y: 50, z: 350, sx: 155, sy: 32 },
      { x:  -90, y: 21, z: 242, sx: 68,  sy: 16 },
      { x:   86, y: 22, z: 274, sx: 74,  sy: 17 },
      { x:  -55, y: 29, z: -135, sx: 120, sy: 28 },
    ];
    for (let i = 0; i < spots.length; i++) {
      const s = spots[i];
      const mat = new THREE.SpriteMaterial({
        map: cloudTex,
        color: 0xeaf2f6,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
        fog: true,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(s.x, s.y, s.z);
      sp.scale.set(s.sx, s.sy, 1);
      sp.userData = { baseX: s.x, baseY: s.y, phase: i * 1.13, speed: 0.16 + (i % 3) * 0.05 };
      sp.name = 'ValleyCloudBank';
      this.group.add(sp);
      this.valleyClouds.push(sp);
    }
  }

  _buildRiverWater() {
    const geom = new THREE.PlaneGeometry(165, 52);
    const waterNormals = loadTex(this.texLoader, THREE_TEX_BASE + 'waternormals.jpg', false, 1);
    waterNormals.wrapS = THREE.RepeatWrapping;
    waterNormals.wrapT = THREE.RepeatWrapping;

    const water = new Water(geom, {
      textureWidth: 256,
      textureHeight: 256,
      waterNormals,
      sunDirection: new THREE.Vector3(0.55, 0.52, 0.65).normalize(),
      sunColor: 0xfff0d4,
      waterColor: 0x0e2528,
      distortionScale: 1.55,
      fog: true,
      alpha: 0.94,
    });
    water.rotation.x = -Math.PI / 2;
    water.position.set(trailCenterX(120), WATER_LEVEL, 120);
    water.material.uniforms.size.value = 4.6;
    water.name = 'HighlandsRiverWater';
    this.group.add(water);
    this.waterMesh = water;
  }

  syncLighting(sunDir, sunColorHexOrColor, isNight = false) {
    if (sunDir) this.uniforms.uSunDir.value.copy(sunDir).normalize();
    if (this.godRayGroup) {
      this.godRayGroup.visible = !isNight && this._lastQualityTier !== 'LOW';
    }
    for (const sp of this.valleyClouds) {
      sp.material.color.setHex(isNight ? 0x263547 : 0xeaf2f6);
      sp.material.opacity = isNight ? 0.14 : 0.26;
    }
    if (!this.waterMesh || !this.waterMesh.material || !this.waterMesh.material.uniforms) return;
    const u = this.waterMesh.material.uniforms;
    if (u.sunDirection && sunDir) u.sunDirection.value.copy(sunDir).normalize();
    if (u.sunColor) u.sunColor.value.copy(sunColorHexOrColor);
    if (u.waterColor) u.waterColor.value.setHex(isNight ? 0x050e14 : 0x0e2528);
  }

  _buildWaterfall() {
    // Scenic Highlands Waterfall cascading down the eastern rocky cliff into the River Crossing!
    const wfGroup = new THREE.Group();
    wfGroup.name = 'HighlandsGorgeWaterfall';
    const wx = trailCenterX(121) + 21.0;
    const wz = 121.0;

    const wfTex = loadTex(this.texLoader, THREE_TEX_BASE + 'waternormals.jpg', false, 2);
    this.waterfallTex = wfTex;
    const wfMat = new THREE.MeshStandardMaterial({
      color: 0xd8ecf2,
      emissive: 0x3b6070,
      emissiveIntensity: 0.16,
      roughness: 0.18,
      metalness: 0.04,
      normalMap: wfTex,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const wfGeom = new THREE.CylinderGeometry(2.6, 4.1, 13.0, 16, 8, true, -0.52, 1.04);
    const wfMesh = new THREE.Mesh(wfGeom, wfMat);
    wfMesh.position.set(wx, WATER_LEVEL + 6.0, wz);
    wfMesh.rotation.y = -Math.PI * 0.5;
    wfGroup.add(wfMesh);

    // Secondary twin cascade stream tumbling down adjacent cliff ledge
    const wfSide = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.9, 10.5, 12, 6, true, -0.45, 0.9), wfMat);
    wfSide.position.set(wx - 0.6, WATER_LEVEL + 4.9, wz + 5.2);
    wfSide.rotation.y = -Math.PI * 0.45;
    wfGroup.add(wfSide);

    // Frothy expanding plunge-pool foam rings at river impact point
    const foamCan = document.createElement('canvas');
    foamCan.width = 64; foamCan.height = 64;
    const fctx = foamCan.getContext('2d');
    const fg = fctx.createRadialGradient(32, 32, 10, 32, 32, 30);
    fg.addColorStop(0.0, 'rgba(240,252,255,0.68)');
    fg.addColorStop(0.65, 'rgba(225,246,252,0.42)');
    fg.addColorStop(1.0, 'rgba(220,242,250,0.0)');
    fctx.fillStyle = fg;
    fctx.fillRect(0, 0, 64, 64);
    const foamTex = new THREE.CanvasTexture(foamCan);
    foamTex.colorSpace = THREE.SRGBColorSpace;
    this.waterfallFoamRing = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 11.5),
      new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: 0.72, depthWrite: false })
    );
    this.waterfallFoamRing.rotation.x = -Math.PI / 2;
    this.waterfallFoamRing.position.set(wx - 2.6, WATER_LEVEL + 0.06, wz + 1.2);
    wfGroup.add(this.waterfallFoamRing);

    const mistMat = new THREE.SpriteMaterial({
      map: foamTex,
      color: 0xeaf6fa,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.waterfallMistSprites = [];
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Sprite(mistMat.clone());
      sp.position.set(wx - 2.4 + (Math.random() - 0.5) * 4.2, WATER_LEVEL + 0.9 + i * 0.52, wz + 0.8 + (Math.random() - 0.5) * 5.6);
      const s = 3.6 + Math.random() * 2.6;
      sp.scale.set(s, s, 1);
      sp.userData = { baseY: sp.position.y, phase: i * 0.9 };
      wfGroup.add(sp);
      this.waterfallMistSprites.push(sp);
    }

    this.group.add(wfGroup);
    this.waterfallGroup = wfGroup;

    // Soaring Western Ghats Mountain Eagles circling thermals above River Gorge & Eagle's Peak Summit!
    const eaglesGrp = new THREE.Group();
    eaglesGrp.name = 'HighlandSoaringEagles';
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2a1f16, roughness: 0.85 });
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x3b2c1e, roughness: 0.88, side: THREE.DoubleSide });
    const wingGeo = new THREE.PlaneGeometry(1.15, 0.38);
    wingGeo.translate(0.57, 0, 0);
    const bodyGeo = new THREE.ConeGeometry(0.10, 0.72, 5);
    bodyGeo.rotateX(Math.PI / 2);

    this.soaringEagles = [];
    const flockSpecs = [
      { cx: trailCenterX(122) + 4, cz: 122, alt: 16.5, rad: 16, spd: 0.28, ph: 0.4 },
      { cx: trailCenterX(122) - 4, cz: 130, alt: 19.5, rad: 20, spd: 0.24, ph: 2.2 },
      { cx: trailCenterX(185),     cz: 185, alt: 26.0, rad: 24, spd: 0.26, ph: 4.2 },
      { cx: trailCenterX(298) + 2, cz: 298, alt: 38.0, rad: 22, spd: 0.30, ph: 1.0 },
      { cx: trailCenterX(298) - 4, cz: 306, alt: 43.0, rad: 28, spd: 0.22, ph: 3.5 },
      { cx: trailCenterX(48),      cz: 48,  alt: 21.0, rad: 20, spd: 0.25, ph: 5.1 },
    ];
    for (const fs of flockSpecs) {
      const bird = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      const wingL = new THREE.Mesh(wingGeo, wingMat);
      wingL.rotation.x = -Math.PI / 2;
      const wingR = new THREE.Mesh(wingGeo, wingMat);
      wingR.rotation.x = -Math.PI / 2;
      wingR.scale.x = -1;
      bird.add(body, wingL, wingR);
      bird.scale.setScalar(1.35);
      bird.userData = { ...fs, wingL, wingR };
      eaglesGrp.add(bird);
      this.soaringEagles.push(bird);
    }
    this.group.add(eaglesGrp);
  }

  async _buildBouldersAndProps() {
    const rockAlb = loadTex(this.texLoader, TEX_BASE + 'terrain_rock_albedo.png', true, 1);
    const rockNrm = loadTex(this.texLoader, TEX_BASE + 'terrain_rock_normal.png', false, 1);
    const rockRgh = loadTex(this.texLoader, TEX_BASE + 'terrain_rock_roughness.png', false, 1);
    const rockAo  = loadTex(this.texLoader, TEX_BASE + 'terrain_rock_ao.png', false, 1);

    const rockMat = new THREE.MeshStandardMaterial({
      map: rockAlb,
      normalMap: rockNrm,
      normalScale: new THREE.Vector2(1.55, 1.55),
      roughnessMap: rockRgh,
      aoMap: rockAo,
      roughness: 0.86,
      metalness: 0.04,
    });

    const barkAlb = loadTex(this.texLoader, TEX_BASE + 'bark_tropical_albedo.png', true, 1);
    const barkNrm = loadTex(this.texLoader, TEX_BASE + 'bark_tropical_normal.png', false, 1);
    const deadwoodMat = new THREE.MeshStandardMaterial({
      map: barkAlb,
      normalMap: barkNrm,
      normalScale: new THREE.Vector2(1.3, 1.3),
      color: 0xc2b9aa, // sun-bleached weathered driftwood / dead conifer snag tone!
      roughness: 0.90,
      metalness: 0.0,
    });

    const [bA, bB, bC, cliffA, cliffB, snagGltf] = await Promise.all([
      this.gltfLoader.loadAsync('../Assets/_Project/Art/Environment/highlands_boulder_a.glb'),
      this.gltfLoader.loadAsync('../Assets/_Project/Art/Environment/highlands_boulder_b.glb'),
      this.gltfLoader.loadAsync('../Assets/_Project/Art/Environment/highlands_boulder_c.glb'),
      this.gltfLoader.loadAsync('../Assets/_Project/Art/Environment/highlands_cliff_a.glb'),
      this.gltfLoader.loadAsync('../Assets/_Project/Art/Environment/highlands_cliff_b.glb'),
      this.gltfLoader.loadAsync('../Assets/_Project/Art/Environment/highlands_dead_snag.glb'),
    ]);
    const variants = [bA, bB, bC];
    const baseDims = [
      { rx: 1.45, ry: 0.92, rz: 1.22 },
      { rx: 1.95, ry: 1.18, rz: 1.55 },
      { rx: 1.10, ry: 0.68, rz: 0.96 },
    ];

    // 1. Physics-matched 3D fractured rock-crawling boulders (exact match to sampleTerrain collision!)
    for (const rk of RESOLVED_ROCKS) {
      const clone = variants[rk.variant].scene.clone(true);
      const bd = baseDims[rk.variant];
      clone.traverse((o) => {
        if (o.isMesh) {
          o.material = rockMat;
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      clone.position.set(rk.x, rk.y - rk.ry * 0.14, rk.z);
      clone.rotation.y = rk.yaw;
      clone.scale.set(rk.rx / bd.rx, rk.ry / bd.ry, rk.rz / bd.rz);
      this.group.add(clone);
    }

    const firstGeo = (gltf) => {
      let g = null;
      gltf.scene.traverse((o) => { if (o.isMesh && !g) g = o.geometry; });
      return g;
    };
    const cliffAGeo = firstGeo(cliffA);
    const cliffBGeo = firstGeo(cliffB);
    const cobbleGeo = firstGeo(bC);
    const snagGeo   = firstGeo(snagGltf);

    const dummy = new THREE.Object3D();
    let rSeed = 51337;
    const rnd = () => {
      rSeed = (Math.imul(rSeed, 1664525) + 1013904223) >>> 0;
      return rSeed / 4294967296;
    };

    // 2. Grounded Fractured Granite Canyon Cliffs framing a WIDE scenic river gorge & forested alpine ridges (IMG_4315!)
    const cliffAMats = [];
    const cliffBMats = [];

    // Wide panoramic river gorge rocky banks (leaves wide sky & spruce-covered far hills open above the water!)
    const heroCliffs = [
      // Left gorge rocky bank rising naturally out of river edge
      { z: 111, lat: -14.2, sy: 0.78, sx: 1.25, sz: 1.15, yaw: 0.4,  b: false },
      { z: 120, lat: -16.8, sy: 1.05, sx: 1.40, sz: 1.30, yaw: 1.8,  b: true },
      { z: 130, lat: -15.5, sy: 0.92, sx: 1.35, sz: 1.25, yaw: 2.6,  b: false },
      { z: 141, lat: -16.0, sy: 1.10, sx: 1.45, sz: 1.30, yaw: 0.9,  b: true },
      // Right gorge rock ledges & cliff backdrop behind waterfall
      { z: 111, lat:  14.8, sy: 0.72, sx: 1.20, sz: 1.15, yaw: 1.2,  b: false },
      { z: 121, lat:  20.5, sy: 1.35, sx: 1.50, sz: 1.40, yaw: 0.6,  b: true },
      { z: 132, lat:  15.6, sy: 0.88, sx: 1.30, sz: 1.25, yaw: 2.2,  b: false },
      { z: 143, lat:  16.2, sy: 1.05, sx: 1.40, sz: 1.30, yaw: 1.5,  b: true },
      // Low fractured granite shoreline ledges on far riverbank beside the climbing convoy truck
      { z: 136, lat:  -6.5, sy: 0.56, sx: 1.15, sz: 0.95, yaw: 0.3,  b: false },
      { z: 140, lat:   7.4, sy: 0.68, sx: 1.25, sz: 1.05, yaw: 2.5,  b: false },
    ];
    for (const c of heroCliffs) {
      const wx = trailCenterX(c.z) + c.lat;
      const wy = baseTerrainHeight(wx, c.z) - 2.1 * c.sy;
      dummy.position.set(wx, wy, c.z);
      dummy.rotation.set((rnd() - 0.5) * 0.08, c.yaw, (rnd() - 0.5) * 0.08);
      dummy.scale.set(c.sx, c.sy, c.sz);
      dummy.updateMatrix();
      (c.b ? cliffBMats : cliffAMats).push(dummy.matrix.clone());
      this.solidColliders.push({ x: wx, z: c.z, r: 2.8 * Math.max(c.sx, c.sz), kind: 'cliff' });
      this.winchAnchors.push({ x: wx, y: baseTerrainHeight(wx, c.z) + 1.2, z: c.z, label: 'ROCK OUTCROP' });
    }

    // Grounded hillside outcrops across the full 340m expedition canyon, Cloud Plateau & Eagle's Peak ridges!
    for (let i = 0; i < 62; i++) {
      const z = 14 + rnd() * 316;
      const side = rnd() < 0.5 ? -1 : 1;
      const isRocks = (z > 66 && z < 104) || (z > 205 && z < 285);
      const lat = side * ((isRocks ? 10.5 : 15.5) + rnd() * 24.0);
      const wx = trailCenterX(z) + lat;
      if (Math.hypot(wx - trailCenterX(SUMMIT_Z_CENTER), z - SUMMIT_Z_CENTER) < 16.0) continue;
      const sc = 0.65 + rnd() * 0.85;
      const wy = baseTerrainHeight(wx, z) - 3.35 * sc;
      dummy.position.set(wx, wy, z);
      dummy.rotation.set((rnd() - 0.5) * 0.10, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.10);
      dummy.scale.set(sc * (0.9 + rnd() * 0.35), sc * (0.78 + rnd() * 0.45), sc * (0.9 + rnd() * 0.35));
      dummy.updateMatrix();
      if (i % 2 === 0) cliffAMats.push(dummy.matrix.clone());
      else cliffBMats.push(dummy.matrix.clone());
      if (Math.abs(lat) < 22) {
        this.solidColliders.push({ x: wx, z, r: 2.5 * sc, kind: 'cliff' });
        this.winchAnchors.push({ x: wx, y: baseTerrainHeight(wx, z) + 1.0, z, label: 'BOULDER LEDGE' });
      }
    }

    const addInstRock = (geo, mats, name, castShadow = true) => {
      if (!geo || mats.length === 0) return;
      const inst = new THREE.InstancedMesh(geo, rockMat, mats.length);
      inst.name = name;
      inst.castShadow = castShadow;
      inst.receiveShadow = true;
      const col = new THREE.Color();
      for (let i = 0; i < mats.length; i++) {
        inst.setMatrixAt(i, mats[i]);
        const shade = 0.76 + (i * 0.37 % 0.34);
        col.setRGB(shade, shade * 0.99, shade * 0.97);
        inst.setColorAt(i, col);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      this.group.add(inst);
    };
    addInstRock(cliffAGeo, cliffAMats, 'InstancedCanyonCliffsA', true);
    addInstRock(cliffBGeo, cliffBMats, 'InstancedCanyonCliffsB', true);

    // 3. Grounded Riverbed & Trail-Shoulder Rock Cobbles across the full 320m route (clear of Supply Crates!)
    const crateClearSpots = [[18, -6.8], [54, 4.5], [124, -5.4], [194, 5.8], [313, -5.4]];
    const cobbleMats = [];
    for (let i = 0; i < 110; i++) {
      const inRiver = i < 42;
      const z = inRiver ? (103 + rnd() * 36) : (16 + rnd() * 295);
      if (z > BRIDGE_Z_START - 2 && z < BRIDGE_Z_END + 2 && !inRiver) continue;
      const side = rnd() < 0.5 ? -1 : 1;
      const lat = inRiver
        ? (side * (2.6 + rnd() * 8.5))
        : (side * (4.1 + rnd() * 4.0));
      const wx = trailCenterX(z) + lat;
      if (crateClearSpots.some(([cz, cl]) => Math.hypot(wx - (trailCenterX(cz) + cl), z - cz) < 4.8)) continue;
      const wy = baseTerrainHeight(wx, z);
      const s = 0.32 + rnd() * 0.72;
      dummy.position.set(wx, wy - 0.36 * s, z);
      dummy.rotation.set((rnd() - 0.5) * 0.25, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.25);
      dummy.scale.set(s * (0.9 + rnd() * 0.45), s * (0.50 + rnd() * 0.38), s * (0.9 + rnd() * 0.45));
      dummy.updateMatrix();
      cobbleMats.push(dummy.matrix.clone());
    }
    addInstRock(cobbleGeo, cobbleMats, 'InstancedRiverCobbles', true);

    // 4. Weathered Deadwood Snags & Half-Submerged Riverbank Deadfall Logs
    const snagMats = [];
    const riverLogs = [
      { z: 113.5, lat: -3.9, rx: 1.24, ry: 0.7,  rz: 0.28, s: 0.88 },
      { z: 116.8, lat:  4.6, rx: 1.32, ry: -1.1, rz: -0.22, s: 0.96 },
      { z: 124.2, lat: -4.8, rx: 1.18, ry: 2.2,  rz: 0.35, s: 1.05 },
      { z: 128.5, lat:  5.1, rx: 1.28, ry: -2.4, rz: -0.18, s: 0.92 },
      { z: 111.0, lat: -10.4, rx: 0.08, ry: 0.4,  rz: -0.12, s: 1.15 },
      { z: 138.0, lat: -9.8,  rx: -0.06, ry: 1.9, rz: 0.10, s: 1.25 },
      { z: 144.0, lat:  10.2, rx: 0.05, ry: 2.8,  rz: -0.08, s: 1.30 },
      { z: 54.0,  lat: -6.8,  rx: 1.35, ry: 0.6,  rz: 0.15, s: 0.95 },
      { z: 62.0,  lat:  7.2,  rx: 0.07, ry: 1.4,  rz: -0.10, s: 1.15 },
      { z: 88.0,  lat: -8.9,  rx: -0.05, ry: 2.5, rz: 0.11, s: 1.20 },
      { z: 192.0, lat: -9.4,  rx: 0.06, ry: 1.1,  rz: -0.08, s: 1.35 },
      { z: 254.0, lat:  9.8,  rx: -0.08, ry: 2.2, rz: 0.10, s: 1.25 },
    ];
    for (const lg of riverLogs) {
      const wx = trailCenterX(lg.z) + lg.lat;
      const wy = Math.max(WATER_LEVEL - 0.32, baseTerrainHeight(wx, lg.z) - 0.22);
      dummy.position.set(wx, wy, lg.z);
      dummy.rotation.set(lg.rx, lg.ry, lg.rz);
      dummy.scale.setScalar(lg.s);
      dummy.updateMatrix();
      snagMats.push(dummy.matrix.clone());
    }
    if (snagGeo && snagMats.length > 0) {
      const snagInst = new THREE.InstancedMesh(snagGeo, deadwoodMat, snagMats.length);
      snagInst.name = 'InstancedDeadwoodSnags';
      snagInst.castShadow = true;
      snagInst.receiveShadow = true;
      for (let i = 0; i < snagMats.length; i++) snagInst.setMatrixAt(i, snagMats[i]);
      snagInst.instanceMatrix.needsUpdate = true;
      this.group.add(snagInst);
    }

    // 5. Highlands Basecamp Tent (upgraded with dark-forest waterproof rainfly, guy-ropes & interior lantern!)
    const campGltf = await this.gltfLoader.loadAsync('../Assets/_Project/Art/Environment/basecamp_props.glb');
    const camp = campGltf.scene;
    camp.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        if (o.material) {
          o.material = o.material.clone();
          o.material.roughness = Math.max(0.78, o.material.roughness || 0.8);
          if (o.material.color && o.material.color.getHex() > 0x707050) {
            o.material.color.multiplyScalar(0.62); // Rich weathered expedition canvas instead of bright pale plastic!
          }
        }
      }
    });
    const campX = trailCenterX(0) - 5.2;
    const campZ = 2.6;
    const campY = baseTerrainHeight(campX, campZ);
    camp.position.set(campX, campY, campZ);
    camp.rotation.y = 0.52;
    // Add over-ridge waterproof dark-olive rainfly canopy + corner guy-ropes + interior warm lantern!
    const flyMat = new THREE.MeshStandardMaterial({ color: 0x263828, roughness: 0.72, metalness: 0.08, side: THREE.DoubleSide });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xc29248, roughness: 0.85 });
    const fly = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.52, 3.35, 14, 1, true, -Math.PI * 0.44, Math.PI * 0.88), flyMat);
    fly.rotation.z = Math.PI / 2;
    fly.rotation.y = Math.PI / 2;
    fly.position.set(0, 0.24, 0);
    fly.castShadow = true;
    camp.add(fly);
    for (const [gx, gz] of [[-1.65, -1.4], [1.65, -1.4], [-1.65, 1.4], [1.65, 1.4]]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.55, 4), ropeMat);
      rope.position.set(gx * 0.86, 0.52, gz * 0.92);
      rope.rotation.z = gx > 0 ? 0.52 : -0.52;
      camp.add(rope);
    }
    const lanternGlobe = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd27c })
    );
    lanternGlobe.position.set(0, 1.18, 0.25);
    camp.add(lanternGlobe);
    this.group.add(camp);
    this.solidColliders.push({ x: campX, z: campZ, r: 1.75, kind: 'camp' });

    const campLight = new THREE.PointLight(0xffb45c, 1.6, 12, 1.8);
    campLight.position.set(campX + 1.4, campY + 1.15, campZ + 0.8);
    this.group.add(campLight);
    this.campLight = campLight;
  }

  _buildAreaBackgroundLandmarks() {
    // Rich iconic architectural & wilderness landmarks populating EVERY zone from Basecamp to Eagle's Peak!
    const timberMat = new THREE.MeshStandardMaterial({ color: 0x5c4833, roughness: 0.88, metalness: 0.04 });
    const darkTimber = new THREE.MeshStandardMaterial({ color: 0x3b2f22, roughness: 0.92, metalness: 0.04 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x525a60, roughness: 0.48, metalness: 0.72 });
    const rustSteel = new THREE.MeshStandardMaterial({ color: 0x4b4036, roughness: 0.68, metalness: 0.52 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x2f3b32, roughness: 0.58, metalness: 0.35 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x747774, roughness: 0.92, metalness: 0.04 });
    const beaconRedMat = new THREE.MeshStandardMaterial({ color: 0xff3b22, emissive: 0xff2810, emissiveIntensity: 2.2, roughness: 0.2 });
    const warmWindowMat = new THREE.MeshStandardMaterial({ color: 0xffdfa8, emissive: 0xffb858, emissiveIntensity: 1.15, roughness: 0.22 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0xd97a26, roughness: 0.52, metalness: 0.15 });

    // =========================================================================
    // A) HIGHLANDS BASECAMP BACKGROUND: Radio Comms Tower + Timber Supply Shed + Warm Campfire!
    // =========================================================================
    const towerGrp = new THREE.Group();
    towerGrp.name = 'BasecampRadioTower';
    const twX = trailCenterX(0) - 10.8;
    const twZ = -5.2;
    const twY = baseTerrainHeight(twX, twZ);
    towerGrp.position.set(twX, twY, twZ);
    for (const [lx, lz] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 14.2, 6), steelMat);
      leg.position.set(lx * 0.55, 7.0, lz * 0.55);
      leg.rotation.z = lx > 0 ? 0.05 : -0.05;
      leg.rotation.x = lz > 0 ? -0.05 : 0.05;
      leg.castShadow = true;
      towerGrp.add(leg);
    }
    for (let h = 1.6; h <= 13.0; h += 2.2) {
      const wRing = Math.max(0.45, 1.45 - h * 0.075);
      const ring = new THREE.Mesh(new THREE.BoxGeometry(wRing, 0.08, wRing), steelMat);
      ring.position.y = h;
      towerGrp.add(ring);
    }
    // Microwave relay dishes + antenna mast + blinking red aviation warning light
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.18, 0.24, 16), new THREE.MeshStandardMaterial({ color: 0xd6dad8, roughness: 0.42, metalness: 0.35 }));
    dish.rotation.x = Math.PI * 0.46;
    dish.position.set(0.35, 11.4, 0.55);
    towerGrp.add(dish);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 3.2, 6), steelMat);
    mast.position.y = 15.2;
    towerGrp.add(mast);
    const twBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), beaconRedMat.clone());
    twBeacon.position.y = 16.85;
    towerGrp.add(twBeacon);
    this.beaconLights.push(twBeacon);
    this.group.add(towerGrp);
    this.solidColliders.push({ x: twX, z: twZ, r: 1.4, kind: 'camp' });

    // Timber Expedition Supply Shelter on eastern edge of Basecamp
    const shedGrp = new THREE.Group();
    shedGrp.name = 'BasecampSupplyShelter';
    const shX = trailCenterX(0) + 8.6;
    const shZ = -3.8;
    shedGrp.position.set(shX, baseTerrainHeight(shX, shZ), shZ);
    shedGrp.rotation.y = -0.35;
    for (const px of [-2.1, 2.1]) {
      for (const pz of [-1.4, 1.4]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.9, 0.18), darkTimber);
        post.position.set(px, 1.45, pz);
        post.castShadow = true;
        shedGrp.add(post);
      }
    }
    const shedRoof = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.16, 3.6), roofMat);
    shedRoof.position.set(0, 2.95, 0);
    shedRoof.rotation.x = 0.14;
    shedRoof.castShadow = true;
    shedGrp.add(shedRoof);
    const backPlanks = new THREE.Mesh(new THREE.BoxGeometry(4.3, 2.6, 0.12), timberMat);
    backPlanks.position.set(0, 1.35, -1.42);
    backPlanks.castShadow = true;
    shedGrp.add(backPlanks);
    // Stacked red/olive fuel drums & supply crates inside shelter
    const drumGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.88, 12);
    for (let d = 0; d < 3; d++) {
      const dm = new THREE.Mesh(drumGeo, d === 1 ? accentMat : roofMat);
      dm.position.set(-1.3 + d * 0.66, 0.44, -0.55);
      dm.castShadow = true;
      shedGrp.add(dm);
    }
    this.group.add(shedGrp);
    this.solidColliders.push({ x: shX, z: shZ, r: 2.3, kind: 'camp' });

    // Stone-ringed Animated Expedition Campfire beside Basecamp & Explorer (visible in Lobby hero frame!)
    const cfX = trailCenterX(0) + 3.55;
    const cfZ = 2.15;
    const cfY = baseTerrainHeight(cfX, cfZ);
    const cfGrp = new THREE.Group();
    cfGrp.name = 'BasecampCampfire';
    cfGrp.position.set(cfX, cfY, cfZ);
    const charMat = new THREE.MeshStandardMaterial({ color: 0x171412, roughness: 0.98 });
    const ashPit = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.06, 12), charMat);
    ashPit.position.y = 0.02;
    cfGrp.add(ashPit);
    const ringRockMat = new THREE.MeshStandardMaterial({ color: 0x4b4946, roughness: 0.94, metalness: 0.04 });
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + (i % 2) * 0.08;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17 + (i % 3) * 0.025, 0), ringRockMat);
      st.position.set(Math.cos(ang) * 0.62, 0.08, Math.sin(ang) * 0.62);
      st.rotation.set(i * 0.7, ang, i * 0.4);
      st.scale.set(1.25, 0.58, 0.95);
      cfGrp.add(st);
    }
    for (let i = 0; i < 5; i++) {
      const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.88, 6), charMat);
      lg.position.set(Math.cos(i * 1.25) * 0.10, 0.14, Math.sin(i * 1.25) * 0.10);
      lg.rotation.set(0.85, i * 1.25, 0.25);
      cfGrp.add(lg);
    }
    const coals = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 0.09, 10),
      new THREE.MeshStandardMaterial({ color: 0x6a1c08, emissive: 0xff460c, emissiveIntensity: 1.9, roughness: 0.7 })
    );
    coals.position.y = 0.06;
    cfGrp.add(coals);

    // Procedural translucent flame sprite texture (zero flat yellow discs!)
    const fCan = document.createElement('canvas');
    fCan.width = 64; fCan.height = 96;
    const fCtx = fCan.getContext('2d');
    const fg = fCtx.createRadialGradient(32, 70, 4, 32, 56, 34);
    fg.addColorStop(0.0, 'rgba(255, 252, 210, 0.95)');
    fg.addColorStop(0.35, 'rgba(255, 165, 42, 0.85)');
    fg.addColorStop(0.72, 'rgba(225, 62, 12, 0.42)');
    fg.addColorStop(1.0, 'rgba(180, 20, 0, 0)');
    fCtx.fillStyle = fg;
    fCtx.beginPath();
    fCtx.moveTo(32, 6);
    fCtx.quadraticCurveTo(56, 48, 48, 86);
    fCtx.quadraticCurveTo(32, 96, 16, 86);
    fCtx.quadraticCurveTo(8, 48, 32, 6);
    fCtx.fill();
    const flameTex = new THREE.CanvasTexture(fCan);
    flameTex.colorSpace = THREE.SRGBColorSpace;
    this.campfireFlames = [];
    for (let i = 0; i < 4; i++) {
      const fMat = new THREE.SpriteMaterial({
        map: flameTex,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const fSp = new THREE.Sprite(fMat);
      fSp.position.set((i - 1.5) * 0.11, 0.38 + (i % 2) * 0.10, ((i % 2) - 0.5) * 0.10);
      fSp.scale.set(0.46 + (i % 2) * 0.14, 0.72 + (i % 3) * 0.18, 1);
      fSp.userData = { baseY: fSp.position.y, baseSx: fSp.scale.x, baseSy: fSp.scale.y, phase: i * 1.7 };
      cfGrp.add(fSp);
      this.campfireFlames.push(fSp);
    }
    // 18 rising orange campfire embers!
    const embCount = 18;
    const embPos = new Float32Array(embCount * 3);
    this.emberSeeds = [];
    for (let i = 0; i < embCount; i++) {
      this.emberSeeds.push({ ang: i * 1.9, r: 0.06 + (i % 5) * 0.045, y: (i / embCount) * 2.1, spd: 0.65 + (i % 4) * 0.22 });
      embPos[i * 3 + 1] = 0.2 + this.emberSeeds[i].y;
    }
    const embGeo = new THREE.BufferGeometry();
    embGeo.setAttribute('position', new THREE.BufferAttribute(embPos, 3));
    const embCan = document.createElement('canvas');
    embCan.width = 32; embCan.height = 32;
    const eCtx = embCan.getContext('2d');
    const eg = eCtx.createRadialGradient(16, 16, 1, 16, 16, 14);
    eg.addColorStop(0, 'rgba(255,230,140,1)');
    eg.addColorStop(0.5, 'rgba(255,110,20,0.8)');
    eg.addColorStop(1, 'rgba(255,60,0,0)');
    eCtx.fillStyle = eg;
    eCtx.fillRect(0, 0, 32, 32);
    const embTex = new THREE.CanvasTexture(embCan);
    this.campfireEmbers = new THREE.Points(
      embGeo,
      new THREE.PointsMaterial({ map: embTex, size: 0.14, transparent: true, opacity: 0.92, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    cfGrp.add(this.campfireEmbers);

    this.campfireLight = new THREE.PointLight(0xff8a32, 2.5, 13, 1.7);
    this.campfireLight.position.set(0, 0.72, 0);
    cfGrp.add(this.campfireLight);
    this.group.add(cfGrp);

    // =========================================================================
    // B) MUDDY FOREST LOGGING TIMBER PILES & RIVER CROSSING TIMBER BRIDGE RUIN PIERS
    // =========================================================================
    const logStackGeo = new THREE.CylinderGeometry(0.22, 0.25, 4.8, 8);
    logStackGeo.rotateZ(Math.PI / 2);
    for (const [lz, side] of [[44, 1], [60, -1], [152, 1]]) {
      const lx = trailCenterX(lz) + side * 6.8;
      const ly = baseTerrainHeight(lx, lz);
      const pile = new THREE.Group();
      pile.position.set(lx, ly, lz);
      pile.rotation.y = side * 0.35;
      for (let row = 0; row < 3; row++) {
        const count = 4 - row;
        for (let k = 0; k < count; k++) {
          const lg = new THREE.Mesh(logStackGeo, timberMat);
          lg.position.set(0, 0.22 + row * 0.36, (k - (count - 1) * 0.5) * 0.46);
          lg.castShadow = true;
          lg.receiveShadow = true;
          pile.add(lg);
        }
      }
      this.group.add(pile);
      this.solidColliders.push({ x: lx, z: lz, r: 2.2, kind: 'camp' });
    }

    // Weathered timber piling ruins flanking the River Ford (tells an expedition story!)
    for (const rz of [110, 128]) {
      for (const side of [-1, 1]) {
        const px = trailCenterX(rz) + side * 7.8;
        for (let p = 0; p < 3; p++) {
          const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 2.8 + p * 0.3, 8), darkTimber);
          piling.position.set(px + p * side * 0.65, WATER_LEVEL + 0.35, rz + (p - 1) * 0.4);
          piling.rotation.z = (p - 1) * 0.08;
          piling.castShadow = true;
          this.group.add(piling);
        }
      }
    }

    // =========================================================================
    // C) DRIVEABLE 3D TIMBER EXPEDITION CANYON BRIDGE (GPU-Instanced for Mobile 60 FPS!)
    // =========================================================================
    const bridgeGrp = new THREE.Group();
    bridgeGrp.name = 'CedarRidgeTimberBridge';
    const plankGeo = new THREE.BoxGeometry(7.2, 0.16, 0.58);
    const curbGeo = new THREE.BoxGeometry(0.32, 0.24, 0.72);
    const postGeo = new THREE.BoxGeometry(0.16, 1.15, 0.16);
    const pilingGeo = new THREE.CylinderGeometry(0.18, 0.22, 1.0, 8);
    const nPlanks = 28;
    const plankCount = nPlanks + 1;
    const postRows = Math.floor(nPlanks / 4) + 1;

    const plankInst = new THREE.InstancedMesh(plankGeo, timberMat, plankCount);
    plankInst.receiveShadow = true;
    const curbInst = new THREE.InstancedMesh(curbGeo, darkTimber, plankCount * 2);
    const postInst = new THREE.InstancedMesh(postGeo, darkTimber, postRows * 2);
    const pilingInst = new THREE.InstancedMesh(pilingGeo, darkTimber, postRows * 2);
    const bm = new THREE.Matrix4();
    const bq = new THREE.Quaternion();
    const bp = new THREE.Vector3();
    const bs = new THREE.Vector3(1, 1, 1);
    const upY = new THREE.Vector3(0, 1, 0);
    const colA = new THREE.Color(0x9a7a56), colB = new THREE.Color(0x785d40);
    let ci = 0, pi = 0;

    for (let i = 0; i <= nPlanks; i++) {
      const z = BRIDGE_Z_START + (i / nPlanks) * (BRIDGE_Z_END - BRIDGE_Z_START);
      const cx = trailCenterX(z);
      const dy = bridgeDeckHeight(z);
      const tang = trailTangent(z);
      const yaw = Math.atan2(tang.x, tang.z);
      bq.setFromAxisAngle(upY, yaw);

      bp.set(cx, dy - 0.08, z);
      bs.set(1, 1, 1);
      bm.compose(bp, bq, bs);
      plankInst.setMatrixAt(i, bm);
      plankInst.setColorAt(i, (i % 2 === 0) ? colA : colB);

      for (const side of [-1, 1]) {
        const ox = Math.cos(yaw) * side * 3.45;
        const oz = -Math.sin(yaw) * side * 3.45;
        bp.set(cx + ox, dy + 0.10, z + oz);
        bm.compose(bp, bq, bs);
        curbInst.setMatrixAt(ci++, bm);

        if (i % 4 === 0 && pi < postRows * 2) {
          bp.set(cx + ox * 1.03, dy + 0.55, z + oz * 1.03);
          bm.compose(bp, bq, bs);
          postInst.setMatrixAt(pi, bm);

          const groundY = baseTerrainHeight(cx + ox * 0.85, z + oz * 0.85);
          const legH = Math.max(0.8, dy - groundY + 0.8);
          bp.set(cx + ox * 0.85, dy - legH * 0.5, z + oz * 0.85);
          bs.set(1, legH, 1);
          bm.compose(bp, bq, bs);
          pilingInst.setMatrixAt(pi, bm);
          bs.set(1, 1, 1);
          pi++;
        }
      }
    }
    plankInst.instanceMatrix.needsUpdate = true;
    if (plankInst.instanceColor) plankInst.instanceColor.needsUpdate = true;
    curbInst.instanceMatrix.needsUpdate = true;
    postInst.instanceMatrix.needsUpdate = true;
    pilingInst.instanceMatrix.needsUpdate = true;
    bridgeGrp.add(plankInst, curbInst, postInst, pilingInst);

    // Bridge longitudinal handrail beams (14 segments -> 1 InstancedMesh!)
    const railGeo = new THREE.BoxGeometry(0.12, 0.12, 1.0);
    const railSegs = Math.ceil(nPlanks / 4) * 2;
    const railInst = new THREE.InstancedMesh(railGeo, timberMat, railSegs);
    const rObj = new THREE.Object3D();
    let ri = 0;
    for (const side of [-1, 1]) {
      for (let i = 0; i < nPlanks; i += 4) {
        const zA = BRIDGE_Z_START + (i / nPlanks) * (BRIDGE_Z_END - BRIDGE_Z_START);
        const zB = BRIDGE_Z_START + (Math.min(nPlanks, i + 4) / nPlanks) * (BRIDGE_Z_END - BRIDGE_Z_START);
        const tA = trailTangent(zA), tB = trailTangent(zB);
        const yA = Math.atan2(tA.x, tA.z), yB = Math.atan2(tB.x, tB.z);
        const pA = new THREE.Vector3(trailCenterX(zA) + Math.cos(yA) * side * 3.55, bridgeDeckHeight(zA) + 0.96, zA - Math.sin(yA) * side * 3.55);
        const pB = new THREE.Vector3(trailCenterX(zB) + Math.cos(yB) * side * 3.55, bridgeDeckHeight(zB) + 0.96, zB - Math.sin(yB) * side * 3.55);
        const len = pA.distanceTo(pB);
        rObj.position.copy(pA).add(pB).multiplyScalar(0.5);
        rObj.scale.set(1, 1, len);
        rObj.lookAt(pB);
        rObj.updateMatrix();
        if (ri < railSegs) railInst.setMatrixAt(ri++, rObj.matrix);
      }
    }
    railInst.instanceMatrix.needsUpdate = true;
    bridgeGrp.add(railInst);
    this.group.add(bridgeGrp);

    // =========================================================================
    // D) HIGHLAND CLOUD PLATEAU STACKED STONE CAIRNS (GPU-Instanced!)
    // =========================================================================
    const cairnSpots = [[212, 1], [234, -1], [258, 1], [278, -1]];
    const cairnInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0), concreteMat, cairnSpots.length * 5);
    let ki = 0;
    for (const [cz, side] of cairnSpots) {
      const cx = trailCenterX(cz) + side * 5.2;
      const cy = baseTerrainHeight(cx, cz);
      for (let k = 0; k < 5; k++) {
        const s = (0.56 - k * 0.095) / 0.5;
        bp.set(cx, cy + 0.22 + k * 0.34, cz);
        bq.setFromAxisAngle(upY, k * 0.9);
        bs.set(s * 1.25, s * 0.58, s * 1.15);
        bm.compose(bp, bq, bs);
        cairnInst.setMatrixAt(ki++, bm);
      }
    }
    cairnInst.instanceMatrix.needsUpdate = true;
    this.group.add(cairnInst);

    // =========================================================================
    // E) EAGLE'S PEAK SUMMIT (z = 308): 3D FOREST FIRE LOOKOUT TOWER + HELIPAD + RADAR + BEACON!
    // =========================================================================
    const sumCx = trailCenterX(SUMMIT_Z_CENTER);
    const sumY = baseTerrainHeight(sumCx, SUMMIT_Z_CENTER);

    // Concrete Helipad Pad with bold yellow "H" ring right at summit turn-around
    const heliCanvas = document.createElement('canvas');
    heliCanvas.width = 256; heliCanvas.height = 256;
    const hctx = heliCanvas.getContext('2d');
    hctx.fillStyle = '#4c504e';
    hctx.fillRect(0, 0, 256, 256);
    hctx.strokeStyle = '#e0a028';
    hctx.lineWidth = 14;
    hctx.beginPath();
    hctx.arc(128, 128, 102, 0, Math.PI * 2);
    hctx.stroke();
    hctx.fillStyle = '#e8e4d8';
    hctx.font = 'bold 124px sans-serif';
    hctx.textAlign = 'center';
    hctx.textBaseline = 'middle';
    hctx.fillText('H', 128, 134);
    const heliTex = new THREE.CanvasTexture(heliCanvas);
    heliTex.colorSpace = THREE.SRGBColorSpace;
    const helipad = new THREE.Mesh(
      new THREE.CylinderGeometry(5.2, 5.4, 0.14, 28),
      [concreteMat, new THREE.MeshStandardMaterial({ map: heliTex, roughness: 0.85 }), concreteMat]
    );
    helipad.position.set(sumCx - 2.4, sumY + 0.05, SUMMIT_Z_CENTER + 2.0);
    helipad.receiveShadow = true;
    helipad.name = 'SummitHelipad';
    this.group.add(helipad);

    // Iconic 11m 3D Forest Fire Lookout Tower with realistic interior watch-room, reflective glass & stairs!
    const lookout = new THREE.Group();
    lookout.name = 'EaglesPeakLookoutTower';
    const lkX = sumCx + 7.2;
    const lkZ = SUMMIT_Z_CENTER + 5.5;
    const lkY = baseTerrainHeight(lkX, lkZ);
    lookout.position.set(lkX, lkY, lkZ);
    lookout.rotation.y = -0.45;

    // 4 cross-braced structural timber/steel legs
    const legOff = 1.95;
    for (const [lx, lz] of [[-legOff, -legOff], [legOff, -legOff], [-legOff, legOff], [legOff, legOff]]) {
      const stilt = new THREE.Mesh(new THREE.BoxGeometry(0.24, 6.8, 0.24), darkTimber);
      stilt.position.set(lx, 3.4, lz);
      stilt.castShadow = true;
      lookout.add(stilt);
    }
    // Cross X-bracing, intermediate landing deck & exterior zig-zag timber stairs!
    const midDeck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 4.4), timberMat);
    midDeck.position.y = 3.2;
    lookout.add(midDeck);
    const stair1 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 4.5), timberMat);
    stair1.position.set(-1.3, 1.6, 0);
    stair1.rotation.x = 0.72;
    const stair2 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 4.7), timberMat);
    stair2.position.set(1.3, 5.0, 0);
    stair2.rotation.x = -0.74;
    lookout.add(stair1, stair2);
    for (const side of [-1, 1]) {
      const br1 = new THREE.Mesh(new THREE.BoxGeometry(0.10, 4.9, 0.10), rustSteel);
      br1.position.set(0, 4.8, side * legOff);
      br1.rotation.z = 0.65;
      lookout.add(br1);
      const br2 = new THREE.Mesh(new THREE.BoxGeometry(0.10, 4.9, 0.10), rustSteel);
      br2.position.set(0, 4.8, side * legOff);
      br2.rotation.z = -0.65;
      lookout.add(br2);
    }
    // Upper wraparound catwalk balcony + safety railing
    const catwalk = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.20, 5.6), timberMat);
    catwalk.position.y = 6.75;
    catwalk.castShadow = true;
    lookout.add(catwalk);
    for (const railPos of [[0, 7.6, 2.72, 5.6, 0.08, 0.08], [0, 7.6, -2.72, 5.6, 0.08, 0.08], [2.72, 7.6, 0, 0.08, 0.08, 5.6], [-2.72, 7.6, 0, 0.08, 0.08, 5.6]]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(railPos[3], railPos[4], railPos[5]), steelMat);
      r.position.set(railPos[0], railPos[1], railPos[2]);
      lookout.add(r);
    }
    // Lookout Watch Cabin: recessed dark-wood interior console + warm pendant lamp + translucent reflective glass!
    const cabBase = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.15, 3.8), timberMat);
    cabBase.position.y = 7.42;
    cabBase.castShadow = true;
    lookout.add(cabBase);
    const interiorDesk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 1.4), darkTimber);
    interiorDesk.position.set(0, 8.2, 0);
    const interiorLamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), warmWindowMat);
    interiorLamp.position.set(0, 9.0, 0);
    const cabGlassMat = new THREE.MeshStandardMaterial({
      color: 0x3b4846,
      emissive: 0x6a4720,
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.35,
      transparent: true,
      opacity: 0.56,
    });
    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(3.64, 1.25, 3.64), cabGlassMat);
    cabGlass.position.y = 8.60;
    lookout.add(interiorDesk, interiorLamp, cabGlass);
    for (const [mx, mz] of [[-1.85, -1.85], [1.85, -1.85], [-1.85, 1.85], [1.85, 1.85], [0, 1.85], [0, -1.85], [1.85, 0], [-1.85, 0]]) {
      const mul = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.32, 0.14), darkTimber);
      mul.position.set(mx, 8.60, mz);
      lookout.add(mul);
    }
    const cabHeader = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 4.2), darkTimber);
    cabHeader.position.y = 9.24;
    lookout.add(cabHeader);
    const cabRoof = new THREE.Mesh(new THREE.ConeGeometry(3.75, 1.85, 4), roofMat);
    cabRoof.position.y = 10.18;
    cabRoof.rotation.y = Math.PI * 0.25;
    cabRoof.castShadow = true;
    lookout.add(cabRoof);

    // Rotating Weather Radar Dish & Blinking Red Aviation Summit Beacon!
    const radarGroup = new THREE.Group();
    radarGroup.position.set(0, 11.2, 0);
    const radarMast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 8), steelMat);
    radarMast.position.y = 0.5;
    const radarBar = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.16, 0.14), new THREE.MeshStandardMaterial({ color: 0xe6eae8, roughness: 0.35, metalness: 0.5 }));
    radarBar.position.y = 1.05;
    radarGroup.add(radarMast, radarBar);
    lookout.add(radarGroup);
    this.radarDish = radarGroup;

    const sumBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), beaconRedMat.clone());
    sumBeacon.position.set(0, 12.6, 0);
    lookout.add(sumBeacon);
    this.beaconLights.push(sumBeacon);

    const lookoutGlow = new THREE.PointLight(0xffbe66, 2.6, 20, 1.6);
    lookoutGlow.position.set(0, 8.6, 0);
    lookout.add(lookoutGlow);

    this.group.add(lookout);
    this.solidColliders.push({ x: lkX, z: lkZ, r: 3.1, kind: 'camp' });

    // Expedition Summit Flagpole beside Helipad
    const fpX = sumCx - 7.8;
    const fpZ = SUMMIT_Z_CENTER + 4.0;
    const fpY = baseTerrainHeight(fpX, fpZ);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 6.2, 8), steelMat);
    pole.position.set(fpX, fpY + 3.1, fpZ);
    pole.castShadow = true;
    const flag = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.95, 0.04), accentMat);
    flag.position.set(fpX + 0.85, fpY + 5.6, fpZ);
    this.group.add(pole, flag);
  }

  async _buildFarBankExpeditionTruck() {
    try {
      const gltf = await this.gltfLoader.loadAsync('../Assets/_Project/Art/Vehicles/trail_scout_4x4.glb');
      const rig = gltf.scene;
      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: 0x8e3320,
        metalness: 0.25,
        roughness: 0.36,
        clearcoat: 0.65,
        clearcoatRoughness: 0.24,
      });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x202325, roughness: 0.78, metalness: 0.25 });
      rig.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.receiveShadow = true;
        const mn = o.material ? o.material.name : '';
        if (mn === 'Mat_BodyPaint' || mn === 'Mat_HoodLivery') o.material = bodyMat;
        else if (mn === 'Mat_MirrorGlass') o.material = darkMat;
      });
      const fz = 133.2;
      const fx = trailCenterX(fz) + 4.4;
      const fy = sampleTerrain(fx, fz).height + 0.04;
      rig.position.set(fx, fy, fz);
      rig.rotation.order = 'YXZ';
      rig.rotation.set(-0.18, 0.38, -0.05);
      rig.name = 'FarBankExpeditionTruck';
      this.group.add(rig);
      this.solidColliders.push({ x: fx, z: fz, r: 1.75, kind: 'truck' });
      this.winchAnchors.push({ x: fx, y: fy + 0.85, z: fz, label: 'CONVOY RIG' });
    } catch { /* optional landmark */ }
  }

  async _buildInstancedForest() {
    const barkAlb = loadTex(this.texLoader, TEX_BASE + 'bark_tropical_albedo.png', true, 1);
    const barkNrm = loadTex(this.texLoader, TEX_BASE + 'bark_tropical_normal.png', false, 1);
    const barkRgh = loadTex(this.texLoader, TEX_BASE + 'bark_tropical_roughness.png', false, 1);

    const leafAlb = loadTex(this.texLoader, TEX_BASE + 'foliage_branch_albedo.png', true, 1);
    const leafNrm = loadTex(this.texLoader, TEX_BASE + 'foliage_branch_normal.png', false, 1);
    leafAlb.wrapS = THREE.ClampToEdgeWrapping;
    leafAlb.wrapT = THREE.ClampToEdgeWrapping;
    leafNrm.wrapS = THREE.ClampToEdgeWrapping;
    leafNrm.wrapT = THREE.ClampToEdgeWrapping;

    const barkMat = new THREE.MeshStandardMaterial({
      map: barkAlb,
      normalMap: barkNrm,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: barkRgh,
      roughness: 0.92,
      metalness: 0.0,
    });

    const leafMat = new THREE.MeshStandardMaterial({
      map: leafAlb,
      normalMap: leafNrm,
      normalScale: new THREE.Vector2(0.75, 0.75),
      alphaTest: 0.32,
      side: THREE.DoubleSide,
      roughness: 0.68,
      metalness: 0.0,
    });

    // GPU Vertex Wind Sway + Crown Ambient Occlusion + Real Backlit Sun Subsurface Scattering (SSS)!
    leafMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.uniforms.uTime;
      shader.uniforms.uSunDir = this.uniforms.uSunDir;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `
          #include <common>
          uniform float uTime;
          varying float vCrownH;
          varying vec3 vLeafWorldPos;
        `)
        .replace('#include <begin_vertex>', `
          #include <begin_vertex>
          vCrownH = clamp(position.y * 0.09, 0.0, 1.0);
          float phase = position.x * 0.55 + position.z * 0.55;
          #ifdef USE_INSTANCING
            phase += instanceMatrix[3].x * 0.25 + instanceMatrix[3].z * 0.25;
          #endif
          transformed.x += sin(uTime * 1.55 + phase) * 0.11 * vCrownH;
          transformed.z += cos(uTime * 1.20 + phase * 1.1) * 0.08 * vCrownH;
        `)
        .replace('#include <worldpos_vertex>', `
          #include <worldpos_vertex>
          #ifdef USE_INSTANCING
            vLeafWorldPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
          #else
            vLeafWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          #endif
        `);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `
          #include <common>
          uniform vec3 uSunDir;
          varying float vCrownH;
          varying vec3 vLeafWorldPos;
        `)
        .replace('#include <map_fragment>', `
          #include <map_fragment>
          // Natural self-shadowing inside lower canopy + sunlit warm crown tips!
          diffuseColor.rgb *= mix(0.76, 1.12, vCrownH);
        `)
        .replace('#include <lights_fragment_end>', `
          #include <lights_fragment_end>
          // Translucent sunlit foliage Subsurface Scattering (SSS) glow when viewing toward the sun!
          vec3 viewDirW = normalize(cameraPosition - vLeafWorldPos);
          float sssBack = pow(clamp(dot(-viewDirW, normalize(uSunDir)), 0.0, 1.0), 3.0);
          float sunUp = smoothstep(-0.05, 0.25, uSunDir.y);
          reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.55, 0.68, 0.24) * sssBack * sunUp * (0.35 + 0.55 * vCrownH);
        `);
    };
    this.foliageMaterials.push(leafMat);

    const [broadGltf, pineGltf, cedarGltf] = await Promise.all([
      this.gltfLoader.loadAsync('../Assets/_Project/Art/Environment/highlands_tree_broadleaf.glb'),
      this.gltfLoader.loadAsync('../Assets/_Project/Art/Environment/highlands_tree_pine.glb'),
      this.gltfLoader.loadAsync('../Assets/_Project/Art/Environment/highlands_tree_cedar.glb'),
    ]);

    const extractPrims = (gltf) => {
      let barkGeo = null, leafGeo = null;
      gltf.scene.traverse((o) => {
        if (o.isMesh) {
          if (o.material.name === 'Mat_TreeBark') barkGeo = o.geometry;
          else leafGeo = o.geometry;
        }
      });
      return { barkGeo, leafGeo };
    };
    const broad = extractPrims(broadGltf);
    const pine = extractPrims(pineGltf);
    const cedar = extractPrims(cedarGltf);

    // Rich 3-Species 470-Tree Highlands Wilderness (Alpine Spruce + Rainforest Broadleaf + Towering Deodar Cedar!)
    const broadTransforms = [], broadColors = [];
    const pineTransforms = [], pineColors = [];
    const cedarTransforms = [], cedarColors = [];
    const dummy = new THREE.Object3D();

    let seed = 88421;
    const rnd = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const foliagePalette = [
      new THREE.Color(0x8ea27c), // vibrant alpine spruce green
      new THREE.Color(0x728966), // deep mountain fir
      new THREE.Color(0xa6b27c), // sunlit olive rainforest canopy
      new THREE.Color(0x769080), // misty Himalayan deodar blue-green
      new THREE.Color(0x869a6f), // classic Western Ghats forest green
    ];

    const pushTree = (x, z, scaleMin, scaleMax, forceSpecies = null) => {
      const y = baseTerrainHeight(x, z);
      if (y < WATER_LEVEL + 0.12) return;
      if (Math.hypot(x - trailCenterX(SUMMIT_Z_CENTER), z - SUMMIT_Z_CENTER) < 16.5) return;
      dummy.position.set(x, y - 0.35, z);
      dummy.rotation.set((rnd() - 0.5) * 0.06, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.06);
      const s = scaleMin + rnd() * (scaleMax - scaleMin);
      dummy.scale.set(s, s * (0.94 + rnd() * 0.28), s);
      dummy.updateMatrix();
      const tint = foliagePalette[Math.floor(rnd() * foliagePalette.length)].clone();
      tint.multiplyScalar(0.88 + rnd() * 0.24);

      let sp = forceSpecies;
      if (!sp) {
        const r = rnd();
        if (z > 136 && r < 0.44) sp = 'cedar';
        else if (z < 75 && r < 0.36) sp = 'broadleaf';
        else if (r < 0.24) sp = 'cedar';
        else if (r < 0.46) sp = 'broadleaf';
        else sp = 'pine';
      }

      if (sp === 'cedar') {
        cedarTransforms.push(dummy.matrix.clone());
        cedarColors.push(tint);
      } else if (sp === 'broadleaf') {
        broadTransforms.push(dummy.matrix.clone());
        broadColors.push(tint);
      } else {
        pineTransforms.push(dummy.matrix.clone());
        pineColors.push(tint);
      }

      if (Math.abs(x - trailCenterX(z)) < 24.0) {
        this.solidColliders.push({ x, z, r: 0.44 * s, kind: 'tree' });
        this.winchAnchors.push({ x, y: y + 1.05, z, label: sp === 'cedar' ? 'CEDAR TRUNK' : 'TREE TRUNK' });
      }
    };

    // 1. Main Valley & Extended Alpine Corridor (Basecamp -> Forest -> Mud -> Rocks -> River -> Cedar Ridge -> Cloud Plateau -> Summit!)
    for (let i = 0; i < 365; i++) {
      const z = -34 + rnd() * 372;
      const cx = trailCenterX(z);
      const side = (rnd() < 0.5 ? -1 : 1);
      const inForest = (z > 12 && z < 70) || (z > 138 && z < 210);
      const minOff = inForest ? 5.4 : 7.4;
      const offset = minOff + Math.pow(rnd(), 0.72) * 58.0;
      const x = cx + side * offset;

      if (Math.hypot(x - trailCenterX(0), z) < 12.2) continue;
      if (z > RIVER_Z_START - 4 && z < RIVER_Z_END + 2 && Math.abs(x - cx) < 15.0) continue;
      if (z > BRIDGE_Z_START - 4 && z < BRIDGE_Z_END + 4 && Math.abs(x - cx) < 9.5) continue;

      pushTree(x, z, 0.85, 1.62);
    }

    // 2. Lush Conifer & Deodar Cedar Backdrop Across Far Riverbank & Cedar Ridge Slopes (z = 135..260)
    for (let i = 0; i < 115; i++) {
      const z = 135 + rnd() * 145;
      const cx = trailCenterX(z);
      const x = cx + (rnd() - 0.5) * 124.0;
      if (Math.abs(x - cx) < 6.4) continue;
      pushTree(x, z, 0.92, 1.72, rnd() < 0.48 ? 'cedar' : (rnd() < 0.75 ? 'pine' : 'broadleaf'));
    }

    const buildInst = (geo, mat, matrices, colors, castShadow, name) => {
      if (!geo || matrices.length === 0) return null;
      const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
      inst.name = name;
      inst.castShadow = castShadow;
      inst.receiveShadow = true;
      for (let i = 0; i < matrices.length; i++) {
        inst.setMatrixAt(i, matrices[i]);
        if (colors) inst.setColorAt(i, colors[i]);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      this.group.add(inst);
      this.treeInstances.push(inst);
      return inst;
    };

    buildInst(broad.barkGeo, barkMat, broadTransforms, null, true, 'InstancedBroadleafTrunks');
    buildInst(broad.leafGeo, leafMat, broadTransforms, broadColors, true, 'InstancedBroadleafCanopies');
    buildInst(pine.barkGeo, barkMat, pineTransforms, null, true, 'InstancedPineTrunks');
    buildInst(pine.leafGeo, leafMat, pineTransforms, pineColors, true, 'InstancedPineCanopies');
    buildInst(cedar.barkGeo, barkMat, cedarTransforms, null, true, 'InstancedCedarTrunks');
    buildInst(cedar.leafGeo, leafMat, cedarTransforms, cedarColors, true, 'InstancedCedarCanopies');

    // 3. Lush 3-Frond Rosette Forest Ferns with True Upward World-Space Normals (ZERO pitch-black backfaces!)
    const fernMat = new THREE.MeshStandardMaterial({
      map: leafAlb,
      color: 0x5c7c48,
      alphaTest: 0.38,
      roughness: 0.90,
      metalness: 0.0,
      side: THREE.DoubleSide,
      envMapIntensity: 0.28,
    });
    fernMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.uniforms.uTime;
      shader.uniforms.uSunDir = this.uniforms.uSunDir;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `
          #include <common>
          uniform float uTime;
          varying vec3 vUpView;
          varying float vFernH;
        `)
        .replace('#include <begin_vertex>', `
          #include <begin_vertex>
          vFernH = clamp(position.y / 1.15, 0.0, 1.0);
          float ph = 0.0;
          #ifdef USE_INSTANCING
            ph = instanceMatrix[3].x * 0.4 + instanceMatrix[3].z * 0.4;
          #endif
          transformed.x += sin(uTime * 1.9 + ph) * 0.06 * vFernH;
          vUpView = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        `);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `
          #include <common>
          uniform vec3 uSunDir;
          varying vec3 vUpView;
          varying float vFernH;
        `)
        .replace('#include <normal_fragment_begin>', `
          #include <normal_fragment_begin>
          // Lock BOTH front & back faces of fern quads to smooth upward canopy normal (kills black/white split!)
          normal = normalize(vUpView);
        `)
        .replace('#include <map_fragment>', `
          #include <map_fragment>
          diffuseColor.rgb *= mix(0.42, 0.84, vFernH);
        `);
    };
    this.foliageMaterials.push(fernMat);

    const fernGeom = new THREE.PlaneGeometry(1.48, 1.24);
    fernGeom.translate(0, 0.44, 0);

    const fernMatrices = [];
    const fernColors = [];
    const understoryPalette = [
      new THREE.Color(0x406032),
      new THREE.Color(0x36542c),
      new THREE.Color(0x4c6c38),
      new THREE.Color(0x546334),
      new THREE.Color(0x2f4d2c),
    ];
    for (let i = 0; i < 420; i++) {
      const z = -12 + rnd() * 324;
      const cx = trailCenterX(z);
      const side = rnd() < 0.5 ? -1 : 1;
      const inForest = (z > 4 && z < 74) || (z > 138 && z < 210);
      const distLat = inForest ? (3.6 + Math.pow(rnd(), 0.72) * 15.5) : (4.3 + rnd() * 11.5);
      const x = cx + side * distLat;
      if (Math.hypot(x - trailCenterX(0), z) < 7.8) continue;
      if (Math.hypot(x - trailCenterX(SUMMIT_Z_CENTER), z - SUMMIT_Z_CENTER) < 12.5) continue;
      const y = baseTerrainHeight(x, z);
      if (y < WATER_LEVEL + 0.08) continue;
      const col = understoryPalette[Math.floor(rnd() * understoryPalette.length)].clone().multiplyScalar(0.84 + rnd() * 0.24);
      const baseRot = rnd() * Math.PI * 2;
      const baseScale = (inForest ? 0.72 : 0.58) + rnd() * 0.72;
      for (let k = 0; k < 3; k++) {
        dummy.position.set(x, y - 0.18, z);
        dummy.rotation.set(0.32 + (rnd() - 0.5) * 0.16, baseRot + k * (Math.PI / 3), (rnd() - 0.5) * 0.18);
        dummy.scale.set(baseScale, baseScale * (0.85 + rnd() * 0.25), baseScale);
        dummy.updateMatrix();
        fernMatrices.push(dummy.matrix.clone());
        fernColors.push(col);
      }
    }
    buildInst(fernGeom, fernMat, fernMatrices, fernColors, false, 'InstancedHighlandFerns');

    this._buildForestWildernessDetails(barkMat, rnd);
  }

  _buildVolumetricSunbeams() {
    // Mobile-friendly Volumetric Canopy Sunbeam God-Ray Shafts slanting softly across Forest, Gorge & Cedar Ridge!
    const c = document.createElement('canvas');
    c.width = 128; c.height = 256;
    const ctx = c.getContext('2d');
    const gx = ctx.createLinearGradient(0, 0, 128, 0);
    gx.addColorStop(0.0, 'rgba(255,244,210,0)');
    gx.addColorStop(0.5, 'rgba(255,244,210,0.45)');
    gx.addColorStop(1.0, 'rgba(255,244,210,0)');
    ctx.fillStyle = gx;
    ctx.fillRect(0, 0, 128, 256);
    ctx.globalCompositeOperation = 'destination-in';
    const gy = ctx.createLinearGradient(0, 0, 0, 256);
    gy.addColorStop(0.0, 'rgba(255,255,255,0)');
    gy.addColorStop(0.28, 'rgba(255,255,255,1)');
    gy.addColorStop(0.78, 'rgba(255,255,255,0.6)');
    gy.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = gy;
    ctx.fillRect(0, 0, 128, 256);

    const beamTex = new THREE.CanvasTexture(c);
    beamTex.colorSpace = THREE.SRGBColorSpace;
    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      color: 0xffecc0,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const beamGeo = new THREE.PlaneGeometry(5.5, 24.0);
    const grp = new THREE.Group();
    grp.name = 'VolumetricSunbeams';
    const beamZs = [16, 28, 46, 62, 86, 118, 148, 174, 200, 232, 266, 294];
    for (let i = 0; i < beamZs.length; i++) {
      const bz = beamZs[i];
      const bx = trailCenterX(bz) + (i % 2 === 0 ? -4.2 : 4.2);
      const by = baseTerrainHeight(bx, bz) + 9.2;
      const m = new THREE.Mesh(beamGeo, beamMat);
      m.position.set(bx, by, bz);
      m.rotation.set(0.20, 0.35 + (i % 3) * 0.4, -0.36);
      grp.add(m);
    }
    this.group.add(grp);
    this.godRayGroup = grp;
  }

  _buildForestWildernessDetails(barkMat, rnd) {
    const dummy = new THREE.Object3D();

    // A) Mossy Fallen Forest Logs & Cut Timber Stumps across extended wilderness
    const mossyBarkMat = barkMat.clone();
    mossyBarkMat.color = new THREE.Color(0x8e937c);
    const logGeo = new THREE.CylinderGeometry(0.24, 0.34, 4.4, 9, 3);
    const lPos = logGeo.attributes.position;
    for (let i = 0; i < lPos.count; i++) {
      const ly = lPos.getY(i);
      lPos.setX(i, lPos.getX(i) + Math.sin(ly * 0.9) * 0.08);
      lPos.setZ(i, lPos.getZ(i) + Math.cos(ly * 0.7) * 0.06);
    }
    logGeo.computeVertexNormals();

    const logMats = [];
    for (let i = 0; i < 42; i++) {
      const z = 8 + rnd() * 276;
      if (z > RIVER_Z_START - 2 && z < RIVER_Z_END + 2) continue;
      if (z > BRIDGE_Z_START - 2 && z < BRIDGE_Z_END + 2) continue;
      const side = rnd() < 0.5 ? -1 : 1;
      const lat = side * (4.6 + rnd() * 12.5);
      const wx = trailCenterX(z) + lat;
      const wy = baseTerrainHeight(wx, z);
      const s = 0.72 + rnd() * 0.65;
      dummy.position.set(wx, wy + 0.10 * s, z);
      dummy.rotation.set(Math.PI * 0.5 + (rnd() - 0.5) * 0.16, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.16);
      dummy.scale.set(s, s * (0.85 + rnd() * 0.45), s);
      dummy.updateMatrix();
      logMats.push(dummy.matrix.clone());
    }
    if (logMats.length > 0) {
      const logInst = new THREE.InstancedMesh(logGeo, mossyBarkMat, logMats.length);
      logInst.name = 'InstancedForestFallenLogs';
      logInst.castShadow = true;
      logInst.receiveShadow = true;
      for (let i = 0; i < logMats.length; i++) logInst.setMatrixAt(i, logMats[i]);
      logInst.instanceMatrix.needsUpdate = true;
      this.group.add(logInst);
    }

    // B) Weathered Cut Cedar Stumps flanking the forest & ridge trails
    const stumpGeo = new THREE.CylinderGeometry(0.32, 0.46, 0.95, 9);
    const stumpMats = [];
    for (let i = 0; i < 36; i++) {
      const z = 6 + rnd() * 210;
      if (z > RIVER_Z_START - 2 && z < RIVER_Z_END + 2) continue;
      const side = rnd() < 0.5 ? -1 : 1;
      const wx = trailCenterX(z) + side * (4.4 + rnd() * 7.8);
      const wy = baseTerrainHeight(wx, z);
      const s = 0.75 + rnd() * 0.55;
      dummy.position.set(wx, wy + 0.24 * s, z);
      dummy.rotation.set((rnd() - 0.5) * 0.12, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.12);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      stumpMats.push(dummy.matrix.clone());
    }
    const stumpInst = new THREE.InstancedMesh(stumpGeo, barkMat, stumpMats.length);
    stumpInst.name = 'InstancedForestStumps';
    stumpInst.castShadow = true;
    stumpInst.receiveShadow = true;
    for (let i = 0; i < stumpMats.length; i++) stumpInst.setMatrixAt(i, stumpMats[i]);
    stumpInst.instanceMatrix.needsUpdate = true;
    this.group.add(stumpInst);

    // C) Rustic Timber Roadside Guardrail Rails along scenic forested drop-offs & summit climbs!
    const railMat = new THREE.MeshStandardMaterial({ color: 0x4b3f30, roughness: 0.90, metalness: 0.04 });
    const railPostGeo = new THREE.CylinderGeometry(0.075, 0.09, 1.05, 7);
    const railBeamGeo = new THREE.CylinderGeometry(0.06, 0.06, 3.6, 7);
    railBeamGeo.rotateX(Math.PI / 2);
    const railSections = [
      { z0: 14, count: 4, side: 1 },
      { z0: 44, count: 3, side: -1 },
      { z0: 146, count: 5, side: -1 },
      { z0: 204, count: 5, side: 1 },
      { z0: 274, count: 5, side: -1 },
    ];
    for (const sec of railSections) {
      for (let k = 0; k < sec.count; k++) {
        const zA = sec.z0 + k * 3.4;
        const zB = zA + 3.4;
        const xA = trailCenterX(zA) + sec.side * 4.5;
        const xB = trailCenterX(zB) + sec.side * 4.5;
        const yA = baseTerrainHeight(xA, zA);
        const yB = baseTerrainHeight(xB, zB);
        const post = new THREE.Mesh(railPostGeo, railMat);
        post.position.set(xA, yA + 0.42, zA);
        post.castShadow = true;
        this.group.add(post);

        const beam = new THREE.Mesh(railBeamGeo, railMat);
        beam.position.set((xA + xB) * 0.5, (yA + yB) * 0.5 + 0.72, (zA + zB) * 0.5);
        beam.lookAt(xB, yB + 0.72, zB);
        beam.castShadow = true;
        this.group.add(beam);
      }
    }

    // D) Authentic Wooden Expedition Trailhead Signposts across ALL 8 zones!
    const signs = [
      { z: 11.5,  side: 1,  top: 'FOREST TRAIL',   sub: 'ELEV 1,180M · 4x4 ONLY' },
      { z: 39.5,  side: -1, top: 'MUDDY FOREST',   sub: 'DEEP RUTS · ENGAGE 4L' },
      { z: 69.5,  side: 1,  top: 'ROCKY PASS',     sub: 'BOULDER CRAWL · 18 PSI' },
      { z: 102.5, side: -1, top: 'RIVER CROSSING', sub: 'CAUTION · HIGH WATER' },
      { z: 141.0, side: 1,  top: 'CEDAR RIDGE',    sub: 'ELEV 1,560M · TIMBER BRIDGE' },
      { z: 162.5, side: -1, top: 'CANYON BRIDGE',  sub: 'SINGLE LANE · MAX 8T' },
      { z: 210.0, side: 1,  top: 'CLOUD PLATEAU',  sub: 'ELEV 1,920M · ALPINE ROCKS' },
      { z: 276.0, side: -1, top: "EAGLE'S PEAK",   sub: 'FIRE LOOKOUT · ELEV 2,240M' },
    ];
    for (const s of signs) {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 96;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#2f271e';
      ctx.fillRect(0, 0, 256, 96);
      ctx.strokeStyle = '#c27928';
      ctx.lineWidth = 6;
      ctx.strokeRect(5, 5, 246, 86);
      ctx.fillStyle = '#efe3c8';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.top, 128, 44);
      ctx.fillStyle = '#e08a2e';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(s.sub, 128, 72);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;

      const wx = trailCenterX(s.z) + s.side * 4.55;
      const wy = baseTerrainHeight(wx, s.z);
      const grp = new THREE.Group();
      grp.position.set(wx, wy, s.z);
      grp.rotation.y = s.side > 0 ? -0.45 : 0.45;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 2.2, 8), railMat);
      post.position.y = 1.05;
      post.castShadow = true;
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.56, 0.07),
        [railMat, railMat, railMat, railMat, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 }), railMat]
      );
      board.position.set(0, 1.88, 0.05);
      board.castShadow = true;
      grp.add(post, board);
      this.group.add(grp);
    }

    // E) Drifting Sunlit Forest Dust / Pollen Motes with Soft Circular Radial Glow Sprite (ZERO square white dots!)
    const moteCount = 260;
    const motePos = new Float32Array(moteCount * 3);
    this.moteSeeds = new Float32Array(moteCount * 4);
    for (let i = 0; i < moteCount; i++) {
      const mz = -4 + rnd() * 318;
      const mx = trailCenterX(mz) + (rnd() - 0.5) * 32.0;
      const my = baseTerrainHeight(mx, mz) + 0.8 + rnd() * 8.5;
      motePos[i * 3 + 0] = mx;
      motePos[i * 3 + 1] = my;
      motePos[i * 3 + 2] = mz;
      this.moteSeeds[i * 4 + 0] = mx;
      this.moteSeeds[i * 4 + 1] = my;
      this.moteSeeds[i * 4 + 2] = mz;
      this.moteSeeds[i * 4 + 3] = rnd() * Math.PI * 2;
    }
    const mCan = document.createElement('canvas');
    mCan.width = 64; mCan.height = 64;
    const mCtx = mCan.getContext('2d');
    const mg = mCtx.createRadialGradient(32, 32, 2, 32, 32, 28);
    mg.addColorStop(0.0, 'rgba(255, 246, 210, 1.0)');
    mg.addColorStop(0.45, 'rgba(246, 224, 168, 0.55)');
    mg.addColorStop(1.0, 'rgba(246, 224, 168, 0.0)');
    mCtx.fillStyle = mg;
    mCtx.fillRect(0, 0, 64, 64);
    const moteTex = new THREE.CanvasTexture(mCan);
    moteTex.colorSpace = THREE.SRGBColorSpace;
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      map: moteTex,
      color: 0xf4e3b8,
      size: 0.22,
      transparent: true,
      opacity: 0.45,
      alphaTest: 0.02,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.forestMotes = new THREE.Points(moteGeo, moteMat);
    this.forestMotes.name = 'ForestSunbeamMotes';
    this.group.add(this.forestMotes);
  }

  _buildExpeditionGates() {
    // Grounded timber-and-steel trailhead expedition markers across the full 308m Highlands route (7 Checkpoints!)
    const checkpointsZ = [34, 68, 104, 138, 186, 246, 304];
    const postMat = new THREE.MeshStandardMaterial({ color: 0x3b352c, roughness: 0.85, metalness: 0.15 });
    const flagMat = new THREE.MeshStandardMaterial({ color: 0xd97a26, emissive: 0x6b3208, emissiveIntensity: 0.45, roughness: 0.55 });
    const doneMat = new THREE.MeshStandardMaterial({ color: 0x567a44, emissive: 0x1d3b14, emissiveIntensity: 0.35, roughness: 0.55 });

    this.checkpoints = checkpointsZ.map((z, idx) => {
      const cx = trailCenterX(z);
      const g = new THREE.Group();
      const yL = baseTerrainHeight(cx - 4.4, z);
      const yR = baseTerrainHeight(cx + 4.4, z);
      const postGeo = new THREE.CylinderGeometry(0.08, 0.10, 2.8, 8);
      const pL = new THREE.Mesh(postGeo, postMat);
      pL.position.set(cx - 4.4, yL + 1.3, z);
      pL.castShadow = true;
      const pR = new THREE.Mesh(postGeo, postMat);
      pR.position.set(cx + 4.4, yR + 1.3, z);
      pR.castShadow = true;
      const bGeo = new THREE.BoxGeometry(0.95, 0.34, 0.05);
      const bL = new THREE.Mesh(bGeo, flagMat.clone());
      bL.position.set(cx - 3.9, yL + 2.35, z);
      const bR = new THREE.Mesh(bGeo, flagMat.clone());
      bR.position.set(cx + 3.9, yR + 2.35, z);
      g.add(pL, pR, bL, bR);
      this.group.add(g);
      return { idx, x: cx, z, reached: false, flags: [bL, bR], doneMat, activeMat: flagMat };
    });
  }

  _buildDiscoveryCrates() {
    // 5 Hidden Trail Supply Crates placed cleanly on clear shoulder earth (ZERO rock clipping!)
    const crateDefs = [
      { id: 'relic_radio',   name: 'RADIO RELAY CACHE',      z: 18,  lat: -6.8 },
      { id: 'relic_logging', name: 'LOGGING CAMP TOOLBOX',   z: 54,  lat:  4.5 },
      { id: 'relic_river',   name: 'RIVER FORD BEACON',      z: 124, lat: -5.4 },
      { id: 'relic_bridge',  name: 'CEDAR CANYON RELIC',     z: 194, lat:  5.8 },
      { id: 'relic_summit',  name: "EAGLE'S PEAK HELI DROP", z: 313, lat: -5.4 },
    ];
    const crateGeo = new THREE.BoxGeometry(0.95, 0.62, 0.68);
    const bandGeo = new THREE.BoxGeometry(0.99, 0.14, 0.72);
    const haloGeo = new THREE.TorusGeometry(0.75, 0.045, 8, 22);
    haloGeo.rotateX(Math.PI / 2);

    const crateMat = new THREE.MeshStandardMaterial({ color: 0x3b4e34, roughness: 0.56, metalness: 0.32 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xe69524, emissive: 0xb85e0e, emissiveIntensity: 0.85, roughness: 0.35, metalness: 0.4 });
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xffc048, transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending });
    const doneHaloMat = new THREE.MeshBasicMaterial({ color: 0x5ec97e, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending });

    this.discoveryCrates = crateDefs.map((cd, idx) => {
      const wx = trailCenterX(cd.z) + cd.lat;
      const wy = sampleTerrain(wx, cd.z).height;
      const grp = new THREE.Group();
      grp.name = `DiscoveryCrate_${cd.id}`;
      grp.position.set(wx, wy, cd.z);

      const box = new THREE.Mesh(crateGeo, crateMat);
      box.position.y = 0.32;
      box.castShadow = true;
      box.receiveShadow = true;
      const band = new THREE.Mesh(bandGeo, bandMat);
      band.position.y = 0.42;
      const halo = new THREE.Mesh(haloGeo, haloMat.clone());
      halo.position.y = 0.92;
      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.18, 2.4, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffb844, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
      );
      beacon.position.y = 1.65;
      grp.add(box, band, halo, beacon);
      this.group.add(grp);

      return {
        idx,
        id: cd.id,
        name: cd.name,
        x: wx,
        z: cd.z,
        collected: false,
        group: grp,
        halo,
        beacon,
        doneHaloMat,
        activeHaloMat: halo.material,
      };
    });
  }

  setQualityTier(tier) {
    this._lastQualityTier = tier;
    const shadowCast = tier !== 'LOW';
    for (const inst of this.treeInstances) {
      if (inst.name.includes('Canopies') || inst.name.includes('Trunks')) {
        inst.castShadow = shadowCast;
      }
    }
    if (this.forestMotes) this.forestMotes.visible = tier !== 'LOW';
    if (this.godRayGroup) this.godRayGroup.visible = tier !== 'LOW';
  }

  update(dt, rainWetness, focusPos = null, isWorkshop = false) {
    this.uniforms.uTime.value += dt;
    this.uniforms.uRainWetness.value += (rainWetness - this.uniforms.uRainWetness.value) * Math.min(1, dt * 1.5);
    const t = this.uniforms.uTime.value;

    if (this.waterMesh) {
      const nearRiver = !isWorkshop && (!focusPos || (focusPos.z > 65 && focusPos.z < 192));
      this.waterMesh.visible = nearRiver;
      if (nearRiver && this.waterMesh.material && this.waterMesh.material.uniforms && this.waterMesh.material.uniforms.time) {
        this.waterMesh.material.uniforms.time.value += dt * 0.55;
      }
    }
    if (this.waterfallTex) {
      this.waterfallTex.offset.y -= dt * 1.15;
    }
    if (this.waterfallFoamRing) {
      const fPulse = 0.94 + 0.08 * Math.sin(t * 3.1);
      this.waterfallFoamRing.scale.set(fPulse, fPulse, 1);
      this.waterfallFoamRing.material.opacity = 0.62 + 0.16 * Math.sin(t * 2.4);
    }
    if (this.waterfallMistSprites) {
      for (const sp of this.waterfallMistSprites) {
        sp.position.y = sp.userData.baseY + Math.sin(t * 1.3 + sp.userData.phase) * 0.45;
        sp.material.opacity = 0.24 + 0.14 * (0.5 + 0.5 * Math.sin(t * 1.7 + sp.userData.phase));
      }
    }
    if (this.soaringEagles && !isWorkshop) {
      for (const bird of this.soaringEagles) {
        const d = bird.userData;
        const ang = t * d.spd + d.ph;
        bird.position.set(
          d.cx + Math.cos(ang) * d.rad,
          d.alt + Math.sin(ang * 2.0 + d.ph) * 2.2,
          d.cz + Math.sin(ang) * d.rad
        );
        bird.rotation.y = -ang;
        bird.rotation.z = 0.22; // Natural thermal banking angle
        const flap = Math.sin(t * 5.2 + d.ph * 2.0) * 0.32;
        d.wingL.rotation.z = flap;
        d.wingR.rotation.z = -flap;
      }
    }
    // Animate Summit Radar Dish, Aviation Beacons, Campfire Flames + Embers, Valley Clouds & Supply Crates!
    if (!isWorkshop && dt > 0) {
      if (this.radarDish) this.radarDish.rotation.y += dt * 0.85;
      const pulse = 0.4 + 2.4 * (0.5 + 0.5 * Math.sin(t * 3.6));
      for (const b of this.beaconLights) {
        if (b.material) b.material.emissiveIntensity = pulse;
      }
      if (this.campfireLight) {
        this.campfireLight.intensity = 2.3 + Math.sin(t * 9.3) * 0.45 + Math.cos(t * 14.7) * 0.25;
      }
      if (this.campfireFlames) {
        for (const f of this.campfireFlames) {
          const flk = 0.86 + 0.22 * Math.sin(t * 11.0 + f.userData.phase) + 0.12 * Math.cos(t * 17.5 + f.userData.phase);
          f.scale.set(f.userData.baseSx * (0.9 + 0.15 * flk), f.userData.baseSy * flk, 1);
          f.position.y = f.userData.baseY + (flk - 0.9) * 0.12;
        }
      }
      if (this.campfireEmbers && this.emberSeeds) {
        const earr = this.campfireEmbers.geometry.attributes.position.array;
        for (let i = 0; i < this.emberSeeds.length; i++) {
          const es = this.emberSeeds[i];
          es.y = (es.y + dt * es.spd) % 2.1;
          const a = es.ang + t * 1.4;
          const spread = es.r + es.y * 0.16;
          earr[i * 3 + 0] = Math.cos(a) * spread;
          earr[i * 3 + 1] = 0.22 + es.y;
          earr[i * 3 + 2] = Math.sin(a) * spread;
        }
        this.campfireEmbers.geometry.attributes.position.needsUpdate = true;
      }
      for (const cl of this.valleyClouds) {
        cl.position.x = cl.userData.baseX + Math.sin(t * cl.userData.speed + cl.userData.phase) * 14.0;
      }
      if (this.discoveryCrates) {
        for (const cr of this.discoveryCrates) {
          if (!cr.collected) {
            cr.halo.rotation.z = t * 1.8 + cr.idx;
            cr.halo.position.y = 0.92 + Math.sin(t * 2.8 + cr.idx) * 0.14;
            cr.beacon.visible = true;
          } else {
            cr.beacon.visible = false;
          }
        }
      }
    }
    if (this.forestMotes && this.forestMotes.visible && dt > 0 && !isWorkshop) {
      const arr = this.forestMotes.geometry.attributes.position.array;
      const n = this.moteSeeds.length / 4;
      for (let i = 0; i < n; i++) {
        const ph = this.moteSeeds[i * 4 + 3];
        arr[i * 3 + 0] = this.moteSeeds[i * 4 + 0] + Math.sin(t * 0.45 + ph) * 0.75;
        arr[i * 3 + 1] = this.moteSeeds[i * 4 + 1] + Math.sin(t * 0.62 + ph * 1.7) * 0.42;
        arr[i * 3 + 2] = this.moteSeeds[i * 4 + 2] + Math.cos(t * 0.38 + ph) * 0.65;
      }
      this.forestMotes.geometry.attributes.position.needsUpdate = true;
    }
    if (this.trackDirty) {
      this.trackTex.needsUpdate = true;
      this.trackDirty = false;
    }
  }
}
