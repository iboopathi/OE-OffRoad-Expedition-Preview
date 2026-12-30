// OFFROAD: EXPEDITION — Photorealistic 3D Highlands Terrain, Multi-Surface PBR Splatting,
// Fractured Granite Cliffs & Boulders, Planar-Reflected River Water, Deadwood Snags & Dense GPU-Instanced Conifer Forest.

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

// Organic winding Western Ghats expedition trail centerline X(z) from z = -15 to z = +185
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
export const RIVER_Z_START = 104.0;
export const RIVER_Z_END = 136.0;
export const MUD_Z_START = 38.0;
export const MUD_Z_END = 68.0;
export const ROCK_Z_START = 68.0;
export const ROCK_Z_END = 104.0;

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
  // Flanking cliff boulders along Rocky Pass & Riverbank for dramatic SnowRunner framing!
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
];

// Precompute world positions for each rock obstacle after base terrain height is defined
const RESOLVED_ROCKS = [];

export function baseTerrainHeight(x, z) {
  const cx = trailCenterX(z);
  const distTrail = Math.abs(x - cx);

  // Basecamp clearing around (0, 0) smoothly flattened for parked vehicle, tent & character
  const campDist = Math.hypot(x - trailCenterX(0), z - 0);
  const campFlat = smoothstep(5.5, 16.0, campDist);

  // Macro alpine/Western Ghats valley & natural rolling forested mountain slopes (NOT a narrow V-trench!)
  const valleyWall = Math.pow(Math.max(0, distTrail - 9.2) * 0.052, 1.38) * 11.2;
  const ridgeNoise = (fbm2(x * 0.020 + 12.3, z * 0.020 - 4.7, 5) - 0.36) * 15.5 * smoothstep(6.0, 26.0, distTrail);
  const microUndul = (fbm2(x * 0.085, z * 0.085, 3) - 0.5) * 0.72 * smoothstep(3.0, 9.0, distTrail);

  // Longitudinal expedition elevation profile along Z:
  // Basecamp (y=2.2) -> gentle forest rise -> sunken Mud Pit -> Rocky Pass climb -> River Gorge dip -> Summit Climb
  let trailElev = 2.2;
  // Gentle rolling forest trail bumps
  trailElev += Math.sin(z * 0.08) * 0.55 + Math.cos(z * 0.19) * 0.16;

  // Mud Pit depression (z = 38..68) with subtle longitudinal wheel ruts
  const mudMask = smoothstep(MUD_Z_START - 4, MUD_Z_START + 6, z) * (1 - smoothstep(MUD_Z_END - 6, MUD_Z_END + 4, z));
  const rutWave = Math.sin((x - cx) * 2.4) * 0.18 * smoothstep(4.5, 1.0, distTrail);
  trailElev -= mudMask * (0.42 + rutWave);

  // Rocky Pass climb (z = 68..104)
  const rockClimb = smoothstep(ROCK_Z_START, 92, z) * (1 - smoothstep(95, 108, z));
  trailElev += rockClimb * 3.8;
  // Uneven rocky undulations across trail
  const rockMask = smoothstep(ROCK_Z_START - 3, ROCK_Z_START + 5, z) * (1 - smoothstep(ROCK_Z_END - 5, ROCK_Z_END + 3, z));
  trailElev += rockMask * (fbm2(x * 0.25, z * 0.25, 3) - 0.5) * 0.65;

  // River Crossing carved channel (z = 104..136) dipping below WATER_LEVEL (1.62m) to ~0.92m (0.70m ford depth!)
  const riverMask = smoothstep(RIVER_Z_START - 3, RIVER_Z_START + 8, z) * (1 - smoothstep(RIVER_Z_END - 8, RIVER_Z_END + 3, z));
  const riverBed = WATER_LEVEL - 0.68 + (fbm2(x * 0.18, z * 0.18, 2) - 0.5) * 0.22;
  // Carve transverse river gorge across valley
  let h = (trailElev + valleyWall * campFlat + ridgeNoise * campFlat + microUndul * campFlat);
  const crossRiverFactor = smoothstep(RIVER_Z_START - 8, RIVER_Z_START + 7, z) * (1 - smoothstep(RIVER_Z_END - 7, RIVER_Z_END + 8, z));
  h = h * (1 - crossRiverFactor * 0.88) + (riverBed + Math.max(0, distTrail - 12) * 0.18) * (crossRiverFactor * 0.88);

  // Summit Ridge ascent beyond river (z = 136..185)
  const summitClimb = smoothstep(134, 178, z);
  h += summitClimb * 6.4;

  // Smoothly blend basecamp pad at y = 2.25
  if (campFlat < 1.0) {
    h = 2.25 * (1 - campFlat) + h * campFlat;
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

// Authoritative terrain + 3D boulder height, normal & surface query for BOTH physics and placement!
export function sampleTerrain(x, z) {
  initResolvedRocks();
  let h = baseTerrainHeight(x, z);
  let onBoulder = false;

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

  // Determine exact zone & surface classification
  const cx = trailCenterX(z);
  const distTrail = Math.abs(x - cx);
  const waterDepth = Math.max(0, WATER_LEVEL - h);
  let surface = 'Grass';
  let zone = 'Forest Trail';

  if (z < 12) zone = 'Highlands Basecamp';
  else if (z >= MUD_Z_START && z < MUD_Z_END) zone = 'Muddy Forest';
  else if (z >= ROCK_Z_START && z < ROCK_Z_END) zone = 'Rocky Pass';
  else if (z >= RIVER_Z_START && z < RIVER_Z_END) zone = 'River Crossing';
  else if (z >= RIVER_Z_END) zone = 'Mountain Summit';

  if (onBoulder) {
    surface = 'Rock';
  } else if (waterDepth > 0.06 && z > RIVER_Z_START - 8 && z < RIVER_Z_END + 8) {
    surface = 'Water';
  } else if (z >= MUD_Z_START - 2 && z <= MUD_Z_END + 2 && distTrail < 5.8) {
    surface = distTrail < 3.4 ? 'WetMud' : 'Mud';
  } else if (z >= ROCK_Z_START - 2 && z <= ROCK_Z_END + 2 && distTrail < 6.5) {
    surface = 'Rock';
  } else if (distTrail < 4.4 || Math.hypot(x - trailCenterX(0), z) < 9.5) {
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
    };

    // World bounds for terrain & tire track map
    this.worldMinX = -95;
    this.worldMaxX = 95;
    this.worldMinZ = -35;
    this.worldMaxZ = 195;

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
    this.solidColliders = []; // { x, z, r, kind } for real tree/cliff/tent/truck physical collisions!
    this.winchAnchors = [];   // { x, y, z, label } for real 3D tree & rock winch attachment points!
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
    this._buildRiverWater();
    this._buildWaterfall();
    await this._buildBouldersAndProps();
    await this._buildFarBankExpeditionTruck();
    await this._buildInstancedForest();
    this._buildExpeditionGates();
  }

  _buildTerrainMesh() {
    const segX = 128, segZ = 160;
    const sizeX = this.worldMaxX - this.worldMinX;
    const sizeZ = this.worldMaxZ - this.worldMinZ;
    const geom = new THREE.PlaneGeometry(sizeX, sizeZ, segX, segZ);
    geom.rotateX(-Math.PI / 2);

    const pos = geom.attributes.position;
    const splats = new Float32Array(pos.count * 4);

    // Displace vertices with continuous Highlands heightfield + store splat weights (R=Dirt, G=Mud, B=Rock, A=Grass)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + (this.worldMinX + this.worldMaxX) * 0.5;
      const z = pos.getZ(i) + (this.worldMinZ + this.worldMaxZ) * 0.5;
      const y = baseTerrainHeight(x, z);
      pos.setXYZ(i, x, y, z);

      const cx = trailCenterX(z);
      const distTrail = Math.abs(x - cx);
      const campDist = Math.hypot(x - trailCenterX(0), z);
      const nVar = (fbm2(x * 0.09, z * 0.09, 2) - 0.5) * 1.6;

      // Compute organic splat weights (zero sharp stripes!)
      let wDirt = Math.max(smoothstep(5.6, 2.2, distTrail + nVar), smoothstep(11.5, 5.5, campDist));
      let wMud = smoothstep(MUD_Z_START - 4, MUD_Z_START + 5, z) * (1 - smoothstep(MUD_Z_END - 5, MUD_Z_END + 4, z)) * smoothstep(7.6, 2.6, distTrail + nVar * 0.8);
      let wRock = smoothstep(ROCK_Z_START - 3, ROCK_Z_START + 5, z) * (1 - smoothstep(ROCK_Z_END - 5, ROCK_Z_END + 3, z)) * smoothstep(9.5, 3.0, distTrail + nVar);
      // Craggy rocky gorge banks & riverbed rock lining across the entire river crossing
      const riverMask = smoothstep(RIVER_Z_START - 9, RIVER_Z_START + 3, z) * (1 - smoothstep(RIVER_Z_END - 3, RIVER_Z_END + 10, z));
      wRock = Math.max(wRock, riverMask * 0.92);
      // Reduce dirt where mud or rock dominates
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
      envMapIntensity: 0.14,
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
          float trackMask = texture2D(uTrackMap, tUV).r * clamp(w.x + w.y * 1.35 + w.w * 0.5, 0.0, 1.0);
          surfCol *= mix(1.0, 0.42, trackMask * 0.88);

          // Waterline wet bank darkening near river surface (y ~ 1.62m) + Monsoon rain darkening
          float bankWet = smoothstep(2.65, 1.66, vWorldPos.y) * smoothstep(94.0, 105.0, vWorldPos.z) * (1.0 - smoothstep(134.0, 146.0, vWorldPos.z));
          float totalWet = clamp(uRainWetness * 0.68 + w.y * 0.58 + bankWet * 0.85 + trackMask * 0.42, 0.0, 1.0);
          surfCol *= mix(1.0, 0.58, totalWet * 0.58);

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
          float puddleNoise = smoothstep(0.72, 0.88, terrainNoise(vWorldPos.xz * 0.34));
          // Earthy damp mud (0.50..0.72) with localized wet puddles (0.34) — ZERO pale sky-mirror lake!
          float wetRgh = mix(baseRgh, 0.44, clamp(uRainWetness * puddleNoise * 0.65 + rw.y * 0.42, 0.0, 0.70));
          roughnessFactor = clamp(wetRgh, 0.42, 0.96);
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
    // Smooth 360-degree layered misty alpine mountain range horizon (clean DoubleSide, ZERO floating sky edges!)
    const radialSegs = 96;
    const rings = 4;
    const positions = [];
    const colors = [];
    const indices = [];

    const ringRadii = [148, 196, 255, 325];
    const ringAmp   = [0.0, 22.0, 42.0, 56.0];
    const centerZ = 82.0;

    for (let ri = 0; ri < rings; ri++) {
      const r = ringRadii[ri];
      const amp = ringAmp[ri];
      for (let si = 0; si <= radialSegs; si++) {
        const ang = (si / radialSegs) * Math.PI * 2;
        const x = Math.cos(ang) * r;
        const z = centerZ + Math.sin(ang) * r * 1.15;
        const n1 = fbm2(x * 0.009 + 4.2, z * 0.009 - 2.1, 4);
        const ridge = 1.0 - Math.abs(fbm2(x * 0.015 - 7.1, z * 0.015 + 3.4, 3) * 2.0 - 1.0);
        const y = ri === 0 ? -24.0 : (2.0 + (n1 * 0.58 + ridge * ridge * 0.48) * amp);
        positions.push(x, y, z);

        const peakT = smoothstep(14.0, 46.0, y);
        const cR = 0.16 + peakT * 0.18;
        const cG = 0.21 + peakT * 0.17;
        const cB = 0.18 + peakT * 0.20;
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

  _buildRiverWater() {
    // Genuine Real-Time Planar Reflection Mountain River using Three.js Water.js (256x256 mobile-friendly crisp RT!)
    // Reflects the actual 3D fractured rocky cliffs, pine trees, far expedition truck, and sky!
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
    if (!this.waterMesh || !this.waterMesh.material || !this.waterMesh.material.uniforms) return;
    const u = this.waterMesh.material.uniforms;
    if (u.sunDirection && sunDir) u.sunDirection.value.copy(sunDir).normalize();
    if (u.sunColor) u.sunColor.value.copy(sunColorHexOrColor);
    if (u.waterColor) u.waterColor.value.setHex(isNight ? 0x050e14 : 0x0e2528);
  }

  _buildWaterfall() {
    // Scenic Highlands Waterfall cascading down the eastern rocky cliff into the River Crossing!
    const wfGroup = new THREE.Group();
    const wx = trailCenterX(121) + 21.0;
    const wz = 121.0;

    const wfTex = loadTex(this.texLoader, THREE_TEX_BASE + 'waternormals.jpg', false, 2);
    this.waterfallTex = wfTex;
    const wfMat = new THREE.MeshStandardMaterial({
      color: 0xd6eef5,
      emissive: 0x3b6370,
      emissiveIntensity: 0.35,
      roughness: 0.18,
      metalness: 0.05,
      normalMap: wfTex,
      transparent: true,
      opacity: 0.80,
      side: THREE.DoubleSide,
    });
    const wfGeom = new THREE.CylinderGeometry(2.6, 3.8, 12.5, 16, 8, true, -0.5, 1.0);
    const wfMesh = new THREE.Mesh(wfGeom, wfMat);
    wfMesh.position.set(wx, WATER_LEVEL + 5.8, wz);
    wfMesh.rotation.y = -Math.PI * 0.5;
    wfGroup.add(wfMesh);

    const mistTex = this.texLoader.load(TEX_BASE + 'particle_dust_puff.png');
    mistTex.colorSpace = THREE.SRGBColorSpace;
    const mistMat = new THREE.SpriteMaterial({
      map: mistTex,
      color: 0xe6f4f8,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    this.waterfallMistSprites = [];
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Sprite(mistMat.clone());
      sp.position.set(wx - 2.2 + (Math.random() - 0.5) * 3.8, WATER_LEVEL + 1.0 + i * 0.55, wz + (Math.random() - 0.5) * 4.5);
      const s = 3.8 + Math.random() * 2.8;
      sp.scale.set(s, s, 1);
      sp.userData = { baseY: sp.position.y, phase: i * 0.9 };
      wfGroup.add(sp);
      this.waterfallMistSprites.push(sp);
    }

    this.group.add(wfGroup);
    this.waterfallGroup = wfGroup;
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

    // Grounded hillside outcrops along Rocky Pass & outer ridges (strictly embedded deep so ZERO floating!)
    for (let i = 0; i < 34; i++) {
      const z = 14 + rnd() * 164;
      const side = rnd() < 0.5 ? -1 : 1;
      const isRocks = (z > 66 && z < 104);
      const lat = side * ((isRocks ? 10.5 : 15.5) + rnd() * 18.0);
      const wx = trailCenterX(z) + lat;
      const sc = 0.65 + rnd() * 0.72;
      const wy = baseTerrainHeight(wx, z) - 2.4 * sc;
      dummy.position.set(wx, wy, z);
      dummy.rotation.set((rnd() - 0.5) * 0.10, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.10);
      dummy.scale.set(sc * (0.9 + rnd() * 0.3), sc * (0.78 + rnd() * 0.38), sc * (0.9 + rnd() * 0.3));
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

    // 3. Grounded Riverbed & Gentle Trail-Shoulder Rock Cobbles (strictly on gentle slopes, deeply embedded — ZERO floating!)
    const cobbleMats = [];
    for (let i = 0; i < 68; i++) {
      const inRiver = i < 42;
      const z = inRiver ? (103 + rnd() * 36) : (16 + rnd() * 155);
      const side = rnd() < 0.5 ? -1 : 1;
      const lat = inRiver
        ? (side * (2.6 + rnd() * 8.5))
        : (side * (4.0 + rnd() * 3.4));
      const wx = trailCenterX(z) + lat;
      const wy = baseTerrainHeight(wx, z);
      const s = 0.32 + rnd() * 0.72;
      dummy.position.set(wx, wy - 0.30 * s, z);
      dummy.rotation.set((rnd() - 0.5) * 0.25, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.25);
      dummy.scale.set(s * (0.9 + rnd() * 0.45), s * (0.50 + rnd() * 0.38), s * (0.9 + rnd() * 0.45));
      dummy.updateMatrix();
      cobbleMats.push(dummy.matrix.clone());
    }
    addInstRock(cobbleGeo, cobbleMats, 'InstancedRiverCobbles', true);

    // 4. Weathered Deadwood Snags & Half-Submerged Riverbank Deadfall Logs (IMG_4315 signature detail!)
    const snagMats = [];
    const riverLogs = [
      // Fallen weathered logs protruding organically out of the river near the ford!
      { z: 113.5, lat: -3.9, rx: 1.24, ry: 0.7,  rz: 0.28, s: 0.88 },
      { z: 116.8, lat:  4.6, rx: 1.32, ry: -1.1, rz: -0.22, s: 0.96 },
      { z: 124.2, lat: -4.8, rx: 1.18, ry: 2.2,  rz: 0.35, s: 1.05 },
      { z: 128.5, lat:  5.1, rx: 1.28, ry: -2.4, rz: -0.18, s: 0.92 },
      // Standing bleached dead conifer snags along rocky gorge banks
      { z: 111.0, lat: -10.4, rx: 0.08, ry: 0.4,  rz: -0.12, s: 1.15 },
      { z: 138.0, lat: -9.8,  rx: -0.06, ry: 1.9, rz: 0.10, s: 1.25 },
      { z: 144.0, lat:  10.2, rx: 0.05, ry: 2.8,  rz: -0.08, s: 1.30 },
      { z: 54.0,  lat: -6.8,  rx: 1.35, ry: 0.6,  rz: 0.15, s: 0.95 },
      { z: 62.0,  lat:  7.2,  rx: 0.07, ry: 1.4,  rz: -0.10, s: 1.15 },
      { z: 88.0,  lat: -8.9,  rx: -0.05, ry: 2.5, rz: 0.11, s: 1.20 },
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

    // 5. Highlands Basecamp Tent, Gear Crate, Fuel Jerrycans & Warm Camp Lantern!
    const campGltf = await this.gltfLoader.loadAsync('../Assets/_Project/Art/Environment/basecamp_props.glb');
    const camp = campGltf.scene;
    camp.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    const campX = trailCenterX(0) - 4.9;
    const campZ = 2.4;
    camp.position.set(campX, baseTerrainHeight(campX, campZ), campZ);
    camp.rotation.y = 0.52;
    this.group.add(camp);
    this.solidColliders.push({ x: campX, z: campZ, r: 1.75, kind: 'camp' });

    const campLight = new THREE.PointLight(0xffb45c, 1.4, 12, 1.8);
    campLight.position.set(campX + 2.3, baseTerrainHeight(campX, campZ) + 1.15, campZ + 0.9);
    this.group.add(campLight);
    this.campLight = campLight;
  }

  async _buildFarBankExpeditionTruck() {
    // Fellow Expedition 4x4 rig parked on rocky far shoulder across the river (visible from FPP & never blocks trail!)
    try {
      const gltf = await this.gltfLoader.loadAsync('../Assets/_Project/Art/Vehicles/trail_scout_4x4.glb');
      const rig = gltf.scene;
      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: 0x8e3320, // weathered rust-crimson expedition convoy truck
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
      rig.rotation.set(-0.18, 0.38, -0.05); // nose tilted uphill on the far rocky shoulder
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
      normalScale: new THREE.Vector2(0.85, 0.85),
      alphaTest: 0.34,
      side: THREE.DoubleSide,
      roughness: 0.72,
      metalness: 0.0,
    });

    // GPU vertex wind sway + subtle crown ambient occlusion darkening at lower branches for photorealistic depth!
    leafMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.uniforms.uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `
          #include <common>
          uniform float uTime;
          varying float vCrownH;
        `)
        .replace('#include <begin_vertex>', `
          #include <begin_vertex>
          vCrownH = clamp(position.y * 0.10, 0.0, 1.0);
          float phase = position.x * 0.55 + position.z * 0.55;
          #ifdef USE_INSTANCING
            phase += instanceMatrix[3].x * 0.25 + instanceMatrix[3].z * 0.25;
          #endif
          transformed.x += sin(uTime * 1.55 + phase) * 0.11 * vCrownH;
          transformed.z += cos(uTime * 1.20 + phase * 1.1) * 0.08 * vCrownH;
        `);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `
          #include <common>
          varying float vCrownH;
        `)
        .replace('#include <map_fragment>', `
          #include <map_fragment>
          // Natural self-shadowing inside lower conifer canopy & warm sunlit crown tips!
          diffuseColor.rgb *= mix(0.68, 1.06, vCrownH);
        `);
    };
    this.foliageMaterials.push(leafMat);

    const [broadGltf, pineGltf] = await Promise.all([
      this.gltfLoader.loadAsync('../Assets/_Project/Art/Environment/highlands_tree_broadleaf.glb'),
      this.gltfLoader.loadAsync('../Assets/_Project/Art/Environment/highlands_tree_pine.glb'),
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

    // Balanced 285-tree alpine conifer wilderness (mobile-friendly draw budget + dense visual forest!)
    const broadTransforms = [];
    const broadColors = [];
    const pineTransforms = [];
    const pineColors = [];
    const dummy = new THREE.Object3D();

    let seed = 88421;
    const rnd = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const foliagePalette = [
      new THREE.Color(0x889978), // natural alpine spruce green
      new THREE.Color(0x6e8264), // deep shadowed mountain fir
      new THREE.Color(0x9ea87a), // sunlit warm olive pine
      new THREE.Color(0x74897a), // misty blue-spruce ridge tint
      new THREE.Color(0x82916c), // classic dark pine
    ];

    const pushTree = (x, z, scaleMin, scaleMax, forcePine = null) => {
      const y = baseTerrainHeight(x, z);
      if (y < WATER_LEVEL + 0.12) return;
      dummy.position.set(x, y - 0.35, z);
      dummy.rotation.set((rnd() - 0.5) * 0.06, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.06);
      const s = scaleMin + rnd() * (scaleMax - scaleMin);
      dummy.scale.set(s, s * (0.94 + rnd() * 0.26), s);
      dummy.updateMatrix();
      const tint = foliagePalette[Math.floor(rnd() * foliagePalette.length)].clone();
      tint.multiplyScalar(0.86 + rnd() * 0.26);
      const usePine = forcePine !== null ? forcePine : (rnd() < 0.78);
      if (usePine) {
        pineTransforms.push(dummy.matrix.clone());
        pineColors.push(tint);
      } else {
        broadTransforms.push(dummy.matrix.clone());
        broadColors.push(tint);
      }
      // Register solid trunk colliders & real 3D winch anchors for all near-corridor trees!
      if (Math.abs(x - trailCenterX(z)) < 24.0) {
        this.solidColliders.push({ x, z, r: 0.42 * s, kind: 'tree' });
        this.winchAnchors.push({ x, y: y + 1.05, z, label: 'PINE TRUNK' });
      }
    };

    // Main valley & mud-forest conifer tunnel (210 spruces/cedars)
    for (let i = 0; i < 225; i++) {
      const z = -22 + rnd() * 208;
      const cx = trailCenterX(z);
      const side = (rnd() < 0.5 ? -1 : 1);
      const minOff = (z > 14 && z < 70) ? 5.2 : 7.0;
      const offset = minOff + Math.pow(rnd(), 0.74) * 44.0;
      const x = cx + side * offset;

      if (Math.hypot(x - trailCenterX(0), z) < 11.2) continue;
      if (z > RIVER_Z_START - 4 && z < RIVER_Z_END + 2 && Math.abs(x - cx) < 15.0) continue;

      pushTree(x, z, 0.85, 1.55);
    }

    // Lush alpine conifer carpet rising across the far riverbank hill (z = 135..186 — IMG_4315 scenic ridge!)
    for (let i = 0; i < 82; i++) {
      const z = 135 + rnd() * 52;
      const cx = trailCenterX(z);
      const x = cx + (rnd() - 0.5) * 86.0;
      if (Math.abs(x - cx) < 5.6 && z < 168) continue;
      pushTree(x, z, 0.90, 1.65, rnd() < 0.84);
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

    // 1. Lush 3-Frond Rosette Forest Ferns & Dense Trailside Understory Brush (300 clusters = 900 crossed fronds!)
    const fernGeom = new THREE.PlaneGeometry(1.55, 1.32);
    fernGeom.translate(0, 0.46, 0);
    const fernMatrices = [];
    const fernColors = [];
    const understoryPalette = [
      new THREE.Color(0x6d8456), // lush forest fern green
      new THREE.Color(0x566e46), // deep shaded moss frond
      new THREE.Color(0x889258), // sunlit highland bracken
      new THREE.Color(0x9a8952), // golden dry mountain grass
      new THREE.Color(0x4e6648), // wet dark creek fern
    ];
    for (let i = 0; i < 310; i++) {
      const z = -10 + rnd() * 194;
      const cx = trailCenterX(z);
      const side = rnd() < 0.5 ? -1 : 1;
      const inForest = (z > 4 && z < 74);
      const distLat = inForest ? (3.6 + Math.pow(rnd(), 0.72) * 14.5) : (4.2 + rnd() * 10.5);
      const x = cx + side * distLat;
      if (Math.hypot(x - trailCenterX(0), z) < 7.5) continue;
      const y = baseTerrainHeight(x, z);
      if (y < WATER_LEVEL + 0.08) continue;
      const col = understoryPalette[Math.floor(rnd() * understoryPalette.length)].clone().multiplyScalar(0.76 + rnd() * 0.28);
      const baseRot = rnd() * Math.PI * 2;
      const baseScale = (inForest ? 0.72 : 0.58) + rnd() * 0.78;
      // 3-frond splayed rosette so ferns look genuinely volumetric from EVERY camera angle (including FPP & Wheel Cam!)
      for (let k = 0; k < 3; k++) {
        dummy.position.set(x, y - 0.16, z);
        dummy.rotation.set(0.36 + (rnd() - 0.5) * 0.18, baseRot + k * (Math.PI / 3), (rnd() - 0.5) * 0.22);
        dummy.scale.set(baseScale, baseScale * (0.85 + rnd() * 0.25), baseScale);
        dummy.updateMatrix();
        fernMatrices.push(dummy.matrix.clone());
        fernColors.push(col);
      }
    }
    buildInst(fernGeom, leafMat, fernMatrices, fernColors, false, 'InstancedHighlandFerns');

    // 2. Forest Floor Mossy Fallen Timber Logs, Cut Cedar Stumps, Trail Signposts & Sunlit Forest Motes!
    this._buildForestWildernessDetails(barkMat, rnd);
  }

  _buildForestWildernessDetails(barkMat, rnd) {
    const dummy = new THREE.Object3D();

    // A) Mossy Fallen Forest Logs & Cut Timber Stumps along Green Valley, Forest Trail & Muddy Forest!
    const mossyBarkMat = barkMat.clone();
    mossyBarkMat.color = new THREE.Color(0x8e937c);
    const logGeo = new THREE.CylinderGeometry(0.24, 0.34, 4.4, 9, 3);
    // Subtle natural organic bend & gnarled thickness along fallen timber
    const lPos = logGeo.attributes.position;
    for (let i = 0; i < lPos.count; i++) {
      const ly = lPos.getY(i);
      lPos.setX(i, lPos.getX(i) + Math.sin(ly * 0.9) * 0.08);
      lPos.setZ(i, lPos.getZ(i) + Math.cos(ly * 0.7) * 0.06);
    }
    logGeo.computeVertexNormals();

    const logMats = [];
    for (let i = 0; i < 28; i++) {
      const z = 8 + rnd() * 155;
      if (z > RIVER_Z_START - 2 && z < RIVER_Z_END + 2) continue;
      const side = rnd() < 0.5 ? -1 : 1;
      const lat = side * (4.6 + rnd() * 11.5);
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

    // B) Weathered Cut Cedar Stumps with light heartwood top cap flanking the forest trail
    const stumpGeo = new THREE.CylinderGeometry(0.32, 0.46, 0.95, 9);
    const stumpMats = [];
    for (let i = 0; i < 24; i++) {
      const z = 6 + rnd() * 72;
      const side = rnd() < 0.5 ? -1 : 1;
      const wx = trailCenterX(z) + side * (4.3 + rnd() * 7.5);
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

    // D) Authentic Wooden Expedition Trailhead Signposts with Painted Canvas Placards!
    const signs = [
      { z: 11.5, side: 1,  top: 'FOREST TRAIL',   sub: 'ELEV 1,180M · 4x4 ONLY' },
      { z: 39.5, side: -1, top: 'MUDDY FOREST',   sub: 'DEEP RUTS · ENGAGE 4L' },
      { z: 69.5, side: 1,  top: 'ROCKY PASS',     sub: 'BOULDER CRAWL · 18 PSI' },
      { z: 102.5, side: -1, top: 'RIVER CROSSING', sub: 'CAUTION · HIGH WATER' },
      { z: 141.0, side: 1, top: 'SUMMIT RIDGE',   sub: 'FINAL ASCENT · 1,640M' },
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

    // E) Drifting Sunlit Forest Dust / Pollen Motes & Valley Atmosphere Particles (Zero-GC GPU Points!)
    const moteCount = 260;
    const motePos = new Float32Array(moteCount * 3);
    this.moteSeeds = new Float32Array(moteCount * 4);
    for (let i = 0; i < moteCount; i++) {
      const mz = -4 + rnd() * 175;
      const mx = trailCenterX(mz) + (rnd() - 0.5) * 28.0;
      const my = baseTerrainHeight(mx, mz) + 0.6 + rnd() * 7.5;
      motePos[i * 3 + 0] = mx;
      motePos[i * 3 + 1] = my;
      motePos[i * 3 + 2] = mz;
      this.moteSeeds[i * 4 + 0] = mx;
      this.moteSeeds[i * 4 + 1] = my;
      this.moteSeeds[i * 4 + 2] = mz;
      this.moteSeeds[i * 4 + 3] = rnd() * Math.PI * 2;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xf4e3b8,
      size: 0.14,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.forestMotes = new THREE.Points(moteGeo, moteMat);
    this.forestMotes.name = 'ForestSunbeamMotes';
    this.group.add(this.forestMotes);
  }

  _buildExpeditionGates() {
    // Grounded timber-and-steel trailhead expedition markers (subtle, authentic, NOT arcade neon arches!)
    const checkpointsZ = [34, 68, 104, 138, 168];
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

  setQualityTier(tier) {
    // Genuine GPU draw-distance & shadow optimization across Low / Med / High
    const shadowCast = tier !== 'LOW';
    for (const inst of this.treeInstances) {
      if (inst.name.includes('Canopies') || inst.name.includes('Trunks')) {
        inst.castShadow = shadowCast;
      }
    }
    if (this.forestMotes) this.forestMotes.visible = tier !== 'LOW';
  }

  update(dt, rainWetness, focusPos = null, isWorkshop = false) {
    this.uniforms.uTime.value += dt;
    this.uniforms.uRainWetness.value += (rainWetness - this.uniforms.uRainWetness.value) * Math.min(1, dt * 1.5);

    if (this.waterMesh) {
      // Distance-cull expensive planar reflection pass when inside Workshop or >55m away from the river gorge!
      const nearRiver = !isWorkshop && (!focusPos || (focusPos.z > 65 && focusPos.z < 185));
      this.waterMesh.visible = nearRiver;
      if (nearRiver && this.waterMesh.material && this.waterMesh.material.uniforms && this.waterMesh.material.uniforms.time) {
        this.waterMesh.material.uniforms.time.value += dt * 0.55;
      }
    }
    if (this.waterfallTex) {
      this.waterfallTex.offset.y -= dt * 1.15;
    }
    if (this.waterfallMistSprites) {
      const t = this.uniforms.uTime.value;
      for (const sp of this.waterfallMistSprites) {
        sp.position.y = sp.userData.baseY + Math.sin(t * 1.3 + sp.userData.phase) * 0.45;
        sp.material.opacity = 0.24 + 0.14 * (0.5 + 0.5 * Math.sin(t * 1.7 + sp.userData.phase));
      }
    }
    if (this.forestMotes && this.forestMotes.visible && dt > 0 && !isWorkshop) {
      const t = this.uniforms.uTime.value;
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
