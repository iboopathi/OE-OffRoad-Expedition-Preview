// OFFROAD: EXPEDITION — Genuine WebGL 2.0 3D Vertical Slice Orchestrator (Three.js r188)
// Connects: HighlandsWorld + HighlandsLighting + OffroadVehicle3D + ExpeditionCharacterAndWorkshop
// + Multi-Camera Suite (TPP/FPP/Bonnet/Bumper/Orbit/Photo) + Restrained Post-Processing + Web Audio + HUD.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

import { HighlandsWorld, sampleTerrain, SURFACE_PHYSICS, ROCK_OBSTACLES, trailCenterX, trailTangent } from './terrain.js?v=20261231a';
import { HighlandsLighting, ENV_PRESETS } from './lighting.js?v=20261231a';
import {
  OffroadVehicle3D, VEHICLE_CATALOG, PAINT_FINISHES, FINISH_TYPES,
  ACCENT_COLORS, ENGINE_TUNES, SUSPENSION_TUNES, RIM_FINISHES, INDIAN_RTO_PRESETS,
} from './vehicle3d.js?v=20261231a';
import { ExpeditionCharacterAndWorkshop, WORKSHOP_ORIGIN, WORKSHOP_CAMERAS, CHARACTER_OUTFITS } from './workshop_lobby.js?v=20261231a';
import { IntroCinematicDirector } from './intro_cinematic.js?v=20261231a';

const SAVE_KEY = 'oe_expedition_3d_v1';

// Five Explorer Ranks (Master Prompt Section 14)
export const EXPLORER_RANKS = [
  { tier: 1, roman: 'I',   name: 'ROOKIE SCOUT',      minXp: 0 },
  { tier: 2, roman: 'II',  name: 'TRAIL BLAZER',      minXp: 650 },
  { tier: 3, roman: 'III', name: 'HIGHLAND RANGER',   minXp: 1400 },
  { tier: 4, roman: 'IV',  name: 'SUMMIT PATHFINDER', minXp: 2400 },
  { tier: 5, roman: 'V',   name: 'APEX EXPEDITIONIST',minXp: 3600 },
];

// Six Distinct Playable Western Ghats Expedition Contracts (Master Prompt Section 7.4)
export const EXPEDITION_MISSIONS = [
  {
    id: 'summit',
    shortName: 'SUMMIT RUN',
    title: "EAGLE'S PEAK ASCENT",
    type: 'checkpoints',
    weather: 'day',
    startZ: 2.0,
    checkpointIndices: [0, 1, 2, 3, 4, 5, 6],
    timeLimitSec: 0,
    rewardCr: 500,
    rewardXp: 300,
    desc: "Full 420m ascent from Basecamp across Timber Bridge to Eagle's Peak Summit (7 Checkpoints · +500 CR · +300 XP).",
  },
  {
    id: 'monsoon',
    shortName: 'MONSOON FORD',
    title: 'MONSOON RIVER CROSSING',
    type: 'checkpoints',
    weather: 'monsoon',
    startZ: 40.0,
    checkpointIndices: [1, 2, 3, 4],
    timeLimitSec: 0,
    rewardCr: 450,
    rewardXp: 260,
    desc: 'Monsoon thunderstorm: battle Mud Pit, climb Rocky Pass, wade River Ford & cross Timber Bridge (4 Checkpoints · +450 CR).',
  },
  {
    id: 'sprint',
    shortName: '95S SPRINT',
    title: 'TIMED RIDGE SPRINT',
    type: 'timed',
    weather: 'golden',
    startZ: 136.0,
    checkpointIndices: [4, 5, 6],
    timeLimitSec: 95,
    rewardCr: 600,
    rewardXp: 380,
    desc: "Sunset 95-second time trial across Cedar Bridge & Cloud Plateau to Eagle's Peak (3 Checkpoints · +600 CR).",
  },
  {
    id: 'night_relics',
    shortName: 'NIGHT CRATES',
    title: 'NIGHT CRAWL & CRATE HUNT',
    type: 'relics',
    weather: 'night',
    startZ: 2.0,
    checkpointIndices: [],
    relicGoal: 3,
    timeLimitSec: 0,
    rewardCr: 550,
    rewardXp: 340,
    desc: 'Moonlit exploration: use optical headlights & Trail Map to discover 3 Hidden Supply Crates (+550 CR · +340 XP).',
  },
  {
    id: 'recovery',
    shortName: 'GHAT RECOVERY',
    title: 'WESTERN GHATS MUD RESCUE',
    type: 'checkpoints',
    weather: 'monsoon',
    startZ: 46.0,
    startFuel: 0.55,
    checkpointIndices: [1, 2, 3, 4, 5],
    timeLimitSec: 0,
    rewardCr: 650,
    rewardXp: 400,
    desc: 'Low-fuel monsoon rescue: start deep in Mud Pit (55% diesel), winch free & reach Cloud Plateau (5 Checkpoints · +650 CR).',
  },
  {
    id: 'freeroam',
    shortName: 'FREE EXPLORE',
    title: 'HIGHLANDS OPEN ROAM',
    type: 'freeroam',
    weather: 'day',
    startZ: 2.0,
    checkpointIndices: [],
    timeLimitSec: 0,
    rewardCr: 200,
    rewardXp: 120,
    desc: 'Zero-pressure 420m open exploration: roam freely, test custom 4×4 builds, hunt all 5 Crates & shoot Photo Mode.',
  },
];

// Subtle Automotive / SnowRunner Filmic S-Curve Contrast, Natural Color Balance & Delicate Edge Vignette
const FilmicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uContrast: { value: 1.07 },
    uSaturation: { value: 1.04 },
    uVignette: { value: 0.24 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uVignette;
    varying vec2 vUv;
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 c = texel.rgb;
      // Gentle cinematic S-curve deepening dark conifer & rock shadows while keeping bright sky clean
      vec3 sCurve = c * c * (3.0 - 2.0 * c);
      c = mix(c, sCurve, 0.20);
      c = (c - 0.5) * uContrast + 0.5;
      float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(luma), c, uSaturation);
      // Warm sunlit highlights + subtle cool atmospheric shadow depth
      c += vec3(0.010, 0.004, -0.006) * smoothstep(0.45, 0.95, luma);
      c += vec3(-0.006, 0.002, 0.010) * (1.0 - smoothstep(0.05, 0.45, luma));
      // Restrained lens vignette
      vec2 d = vUv - 0.5;
      float vig = 1.0 - dot(d, d) * uVignette * 2.2;
      c *= clamp(vig, 0.72, 1.0);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), texel.a);
    }
  `,
};

// Workshop upgrade catalog (real 3D mesh + physics upgrades, persisted!)
const UPGRADE_CATALOG = [
  { key: 'bumperHeavy', name: 'TUBULAR BULL BAR & LIMB RISERS', cost: 450, cam: 'front',      desc: 'Steel rock bumper, recovery shackles & brush-guard cables.' },
  { key: 'winch',       name: 'HYDRAULIC RECOVERY WINCH',       cost: 600, cam: 'front',      desc: '12,000 lb steel cable drum winch (press F in mud/rocks).' },
  { key: 'snorkel',     name: 'A-PILLAR RIVER SNORKEL',         cost: 350, cam: 'front',      desc: 'Raised ram-air intake for deep river ford crossings.' },
  { key: 'roofRack',    name: 'EXPEDITION ROOF RACK & BOARDS',  cost: 500, cam: 'roof',       desc: 'Tubular rack with traction boards & auxiliary fuel jerrycan.' },
  { key: 'lightBar',    name: '6-POD ROOF LED LIGHT BAR',       cost: 550, cam: 'roof',       desc: 'High-output trail spotlight illuminating night expeditions.' },
  { key: 'liftKit',     name: '3.5" COILOVER LIFT KIT',         cost: 750, cam: 'suspension', desc: 'Raises chassis clearance +9 cm & expands rock articulation.' },
  { key: 'mudTires',    name: '37" EXTREME MUD-TERRAIN TIRES',  cost: 650, cam: 'wheels',     desc: 'Oversized knobby lugs delivering +15% mud & rock traction.' },
];

const CAMERA_MODES = ['tpp', 'tppFar', 'fpp', 'bonnet', 'bumper', 'wheel', 'drone', 'orbit'];
const CAMERA_LABELS = {
  tpp: 'CHASE',
  tppFar: 'WIDE',
  fpp: 'DRIVER SEAT',
  bonnet: 'BONNET',
  bumper: 'BUMPER',
  wheel: 'TYRE CAM',
  drone: 'DRONE',
  orbit: '360° FREE',
};

// Lightweight procedural Web Audio engine driven by actual simulation RPM, surface, impacts & rain
class ExpeditionAudio {
  constructor() {
    this.ctx = null;
    this.started = false;
    this.muted = false;
  }
  init() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0.0 : 0.24;
      this.master.connect(this.ctx.destination);

      // Diesel engine dual-oscillator + lowpass cabin filter
      this.engFilter = this.ctx.createBiquadFilter();
      this.engFilter.type = 'lowpass';
      this.engFilter.frequency.value = 260;
      this.engGain = this.ctx.createGain();
      this.engGain.gain.value = 0.001;
      this.engGain.connect(this.engFilter);
      this.engFilter.connect(this.master);

      this.osc1 = this.ctx.createOscillator();
      this.osc1.type = 'sawtooth';
      this.osc1.frequency.value = 46;
      this.osc2 = this.ctx.createOscillator();
      this.osc2.type = 'triangle';
      this.osc2.frequency.value = 92;
      this.osc1.connect(this.engGain);
      this.osc2.connect(this.engGain);
      this.osc1.start();
      this.osc2.start();

      // Noise generator for rain & tire/water wash
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      this.noiseSrc = this.ctx.createBufferSource();
      this.noiseSrc.buffer = buf;
      this.noiseSrc.loop = true;
      this.rainFilter = this.ctx.createBiquadFilter();
      this.rainFilter.type = 'bandpass';
      this.rainFilter.frequency.value = 1100;
      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0.001;
      this.noiseSrc.connect(this.rainFilter);
      this.rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.master);
      this.noiseSrc.start();
      this.started = true;
    } catch { /* audio optional */ }
  }
  setMuted(muted) {
    this.muted = !!muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0.0 : 0.24, this.ctx.currentTime, 0.04);
    }
  }
  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }
  update(rpm, speedMps, rainIntensity, isCockpit, isDriving) {
    if (!this.started || !this.ctx || this.ctx.state === 'suspended') return;
    const t = this.ctx.currentTime;
    if (this.muted) {
      this.master.gain.setTargetAtTime(0.0, t, 0.04);
      return;
    }
    const baseHz = 36 + (rpm / 5600) * 115;
    this.osc1.frequency.setTargetAtTime(baseHz, t, 0.06);
    this.osc2.frequency.setTargetAtTime(baseHz * 2.01, t, 0.06);
    this.engGain.gain.setTargetAtTime(isDriving ? (0.14 + (rpm / 5600) * 0.14) : 0.035, t, 0.08);
    // Cockpit muffle cuts high frequencies realistically!
    this.engFilter.frequency.setTargetAtTime(isCockpit ? 190 : 480, t, 0.08);
    const rainVol = rainIntensity * (isCockpit ? 0.14 : 0.24) + Math.min(0.18, Math.abs(speedMps) * 0.012);
    this.rainGain.gain.setTargetAtTime(rainVol, t, 0.12);
  }
  playClick() {
    if (!this.started || this.muted || !this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.value = 640; g.gain.value = 0.07;
    o.connect(g); g.connect(this.master);
    o.start(); o.stop(this.ctx.currentTime + 0.055);
  }
  playImpact(strength = 1.0) {
    if (!this.started || this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const amp = Math.min(0.32, 0.09 + strength * 0.06);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(115, t);
    o.frequency.exponentialRampToValueAtTime(34, t + 0.14);
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.17);
  }
  playHorn() {
    if (!this.started || this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 740;
    flt.Q.value = 1.65;
    const g = this.ctx.createGain();
    // Authentic Indian 4x4 Ghat dual-tone double-tap blast ("PAA-PAAA!")
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.28, t + 0.02);
    g.gain.setValueAtTime(0.26, t + 0.14);
    g.gain.exponentialRampToValueAtTime(0.004, t + 0.18);
    g.gain.linearRampToValueAtTime(0.29, t + 0.22);
    g.gain.setValueAtTime(0.27, t + 0.42);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.50);
    flt.connect(g);
    g.connect(this.master);
    for (const hz of [415, 523]) {
      const o = this.ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz;
      o.connect(flt);
      o.start(t);
      o.stop(t + 0.52);
    }
  }
  playDiscoveryChime() {
    if (!this.started || this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((hz, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = hz;
      const st = t + i * 0.08;
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.18, st + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.24);
      o.connect(g);
      g.connect(this.master);
      o.start(st);
      o.stop(st + 0.26);
    });
  }
  playThunder() {
    if (!this.started || this.muted || !this.ctx || !this.noiseSrc?.buffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseSrc.buffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(210, t);
    lp.frequency.exponentialRampToValueAtTime(58, t + 1.65);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.45, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.55);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.85);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 1.9);
  }
  playShiftClunk() {
    if (!this.started || this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(145, t);
    o.frequency.exponentialRampToValueAtTime(62, t + 0.055);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.065);
  }
  playRepair() {
    if (!this.started || this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    [340, 480, 640].forEach((hz, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.value = hz;
      const st = t + i * 0.075;
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.16, st + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
      o.connect(g);
      g.connect(this.master);
      o.start(st);
      o.stop(st + 0.18);
    });
  }
}

class OffroadApp {
  constructor() {
    this.mode = 'lobby'; // 'intro' | 'lobby' | 'driving' | 'workshop' | 'photo'
    this.camMode = 'tpp';
    this.qualityTier = 'HIGH';
    this.weatherKey = 'day';
    this.save = this._loadSave();

    // Touch + Keyboard input state (with independent left/right touch flags + virtual wheel + boost!)
    this.keys = {};
    this.touchSteerFlags = { left: false, right: false };
    this.touchInput = { steer: 0, throttle: 0, brake: 0, handbrake: false, boost: false };
    this.input = { steer: 0, throttle: 0, brake: 0, handbrake: false, boost: false };
    this.steerMode = this.save.steerMode || 'buttons'; // 'buttons' | 'wheel'

    // Smooth camera state
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.workshopCamTargetPos = new THREE.Vector3();
    this.workshopCamTargetLook = new THREE.Vector3();
    this.workshopLerpActive = false;
    this.workshopSpinActive = false;

    this.audio = new ExpeditionAudio();
    this.activeMissionId = this.save.selectedMission || 'summit';
    this.missionCompleted = false;
    this.missionFailed = false;
    this.expeditionTime = 0;
    this.missionTimeLeft = 0;
    this.missionRelicsCollected = 0;
    this.repairKits = 2;
    this.savedDriveState = null; // Preserves pose, fuel & elapsed time across Workshop visits!
    this.menuOpen = false;
    this.resultsOpen = false;
    this.photoReturnCamMode = 'tpp';
    this._lastImpactMs = 0;
    this._vehicleSwitching = false;
    this._minimapCounter = 0;
    this._compassCounter = 0;
    this._hornCount = 0;
    this._thunderCount = 0;

    this.clock = new THREE.Clock();
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.currentFps = 60;
    this.toastTimer = 0;
    this.paused = false;
    this.lastSceneStats = { triangles: 0, calls: 0 };
  }

  _defaultEquipped() {
    return {
      vehicleId: 'scout',
      numberPlate: 'KA 01 EX 4040',
      paint: 'sand',
      customPaintHex: null,
      paintFinish: 'gloss',
      hoodStyle: 'stripe',
      accentHex: '#d83218',
      rim: 'gunmetal',
      customLift: 0.0,
      tireScale: 1.0,
      trackStance: 0.0,
      windowTint: 0.42,
      engineTune: 'stock',
      suspTune: 'balanced',
      bumperHeavy: true,
      winch: true,
      snorkel: true,
      roofRack: true,
      lightBar: false,
      liftKit: false,
      mudTires: false,
    };
  }

  _loadSave() {
    const defEq = this._defaultEquipped();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p.credits === 'number') {
          if (typeof p.xp !== 'number') p.xp = 350;
          if (!p.steerMode) p.steerMode = 'buttons';
          if (!p.selectedMission) p.selectedMission = 'summit';
          if (!p.completedMissions || typeof p.completedMissions !== 'object') p.completedMissions = {};
          if (!p.discoveredRelics || typeof p.discoveredRelics !== 'object') p.discoveredRelics = {};
          p.equipped = Object.assign({}, defEq, p.equipped || {});
          p.owned = Object.assign({ bumperHeavy: true, winch: true, snorkel: true, roofRack: true, lightBar: false, liftKit: false, mudTires: false }, p.owned || {});
          return p;
        }
      }
    } catch { /* fallback */ }
    return {
      credits: 2400,
      xp: 350,
      outfit: 'ranger',
      steerMode: 'buttons',
      selectedMission: 'summit',
      completedMissions: {},
      discoveredRelics: {},
      owned: { bumperHeavy: true, winch: true, snorkel: true, roofRack: true, lightBar: false, liftKit: false, mudTires: false },
      equipped: defEq,
    };
  }

  _persistSave() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch { /* ignore */ }
  }

  _clearAllInputs() {
    for (const k of Object.keys(this.keys)) this.keys[k] = false;
    this.touchSteerFlags.left = false;
    this.touchSteerFlags.right = false;
    this.touchInput.steer = 0;
    this.touchInput.throttle = 0;
    this.touchInput.brake = 0;
    this.touchInput.handbrake = false;
    this.touchInput.boost = false;
    this.input.steer = 0;
    this.input.throttle = 0;
    this.input.brake = 0;
    this.input.handbrake = false;
    this.input.boost = false;
    const wheelSvg = document.getElementById('wheel-svg');
    if (wheelSvg) wheelSvg.style.transform = 'rotate(0deg)';
    document.querySelectorAll('.drive-btn.pressed, .pedal-btn.pressed, #btn-boost.pressed').forEach((el) => el.classList.remove('pressed'));
  }

  async init() {
    const container = document.getElementById('viewport');
    const loadStatus = document.getElementById('load-status');

    // Genuine WebGL 2.0 Renderer with ACES Filmic Tone Mapping & Soft PCF Shadows
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.12, 1600);

    // Restrained Half-Resolution Bloom + Filmic Grade (cuts pixel shader cost ~75% while keeping sharp highlights!)
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(window.innerWidth / 2)), Math.max(1, Math.floor(window.innerHeight / 2))),
      0.06, 0.30, 2.25
    );
    this.outputPass = new OutputPass();
    this.gradePass = new ShaderPass(FilmicGradeShader);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);
    this.composer.addPass(this.gradePass);

    // Interactive OrbitControls for Lobby, Workshop & Free-Orbit Driving Camera
    this.orbit = new OrbitControls(this.camera, this.renderer.domElement);
    this.orbit.enableDamping = true;
    this.orbit.dampingFactor = 0.08;
    this.orbit.maxPolarAngle = Math.PI * 0.485;
    this.orbit.minDistance = 2.2;
    this.orbit.maxDistance = 14.0;

    const gltfLoader = new GLTFLoader();
    const texLoader = new THREE.TextureLoader();

    loadStatus.textContent = 'LOADING PHYSICAL HDRI & EXTENDED ATMOSPHERE...';
    this.lighting = new HighlandsLighting(this.scene, this.renderer);
    this.lighting.onThunder = () => {
      this._thunderCount++;
      this.audio.playThunder();
      this._vibrate(25);
    };
    await this.lighting.applyPreset('day');

    loadStatus.textContent = 'BUILDING 420M HIGHLANDS, 3-SPECIES FOREST & 940M MOUNTAIN HORIZON...';
    this.world = new HighlandsWorld(this.scene, gltfLoader, texLoader);
    await this.world.build();
    this.world.syncLighting(this.lighting.sunDir, this.lighting.sunLight.color, false);

    loadStatus.textContent = 'LOADING MODERN 4×4 FLEET & 3D COCKPIT...';
    this.vehicle = new OffroadVehicle3D(this.scene, gltfLoader, texLoader, this.world);
    Object.assign(this.vehicle.upgrades, this.save.equipped);
    await this.vehicle.load(this.save.equipped.vehicleId || 'scout');
    this.vehicle.applyUpgrades();

    // Wire solid-obstacle impact audio, Android haptics, hull event ticker, gear shifts & snorkel flood warnings!
    this.vehicle.onCollision = (impact, kind) => {
      const now = performance.now();
      if (now - this._lastImpactMs < 180) return;
      this._lastImpactMs = now;
      this.audio.playImpact(impact);
      this._vibrate(Math.round(Math.min(75, Math.max(18, impact * 12))));
      if (impact > 2.2 && this.mode === 'driving') {
        const label = kind === 'tree' ? 'TREE TRUNK' : (kind === 'cliff' ? 'ROCK WALL' : 'OBSTACLE');
        const hp = Math.round(this.vehicle.hullIntegrity * 100);
        this.showToast(`CHASSIS IMPACT · ${label} · HULL ${hp}%`);
        this.pushEvent(`⚠ ${label} IMPACT · HULL ${hp}%`, 'warn');
      }
    };
    this.vehicle.onGearShift = () => {
      if (this.mode !== 'driving') return;
      this.audio.playShiftClunk();
      this._vibrate(10);
    };
    this.vehicle.onFloodWarning = () => {
      if (this.mode !== 'driving') return;
      this._vibrate(45);
      this.showToast('⚠ ENGINE FLOODING — INSTALL SNORKEL IN GARAGE!');
      this.pushEvent('⚠ DEEP WATER FLOODING · INSTALL SNORKEL', 'warn');
    };

    loadStatus.textContent = 'LOADING RIGGED EXPEDITION CHARACTER & 3D WORKSHOP...';
    this.campShop = new ExpeditionCharacterAndWorkshop(this.scene, gltfLoader, texLoader);
    await this.campShop.build();
    this.campShop.setCharacterOutfit(this.save.outfit);

    this.intro = new IntroCinematicDirector(this);

    this._bindInputs();
    this._bindUI();
    this._syncVehicleBranding();
    this._syncRankUI();
    this.setSteerMode(this.save.steerMode || 'buttons', true);
    this.selectMission(this.save.selectedMission || 'summit', true);
    this.applyQualityTier('HIGH');

    // Expose clean QA / Automated Validation handle
    window.__OE3D__ = this;

    // Auto-play BGMI-style real-time 3D cinematic intro on boot (skippable anytime or via ?skipIntro=1)
    const params = new URLSearchParams(window.location.search);
    if (params.get('skipIntro') === '1') {
      this.enterLobby();
    } else {
      this.enterIntro(params.get('introVideo'));
    }

    const loaderEl = document.getElementById('loading-overlay');
    loaderEl.classList.add('hidden');
    window.addEventListener('resize', () => this._onResize());
    this.clock.start();
    this._animate();
  }

  _onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    if (this.bloomPass) {
      this.bloomPass.setSize(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
    }
  }

  applyQualityTier(tier) {
    this.qualityTier = tier;
    const pr = tier === 'HIGH' ? Math.min(window.devicePixelRatio || 1, 1.35) : (tier === 'MED' ? Math.min(window.devicePixelRatio || 1, 1.0) : 0.80);
    this.renderer.setPixelRatio(pr);
    this.renderer.shadowMap.enabled = true;
    this.bloomPass.enabled = (tier === 'HIGH');
    this.lighting.setQualityTier(tier);
    this.world.setQualityTier(tier);
    document.querySelectorAll('[data-gfx]').forEach((b) => b.classList.toggle('active', b.dataset.gfx === tier));
    this.showToast(`GRAPHICS: ${tier} (SHADOWS ${tier === 'HIGH' ? '2048' : (tier === 'MED' ? '1024' : '512')} · BLOOM ${tier === 'HIGH' ? 'ON' : 'OFF'})`);
  }

  async setWeatherPreset(key) {
    this.weatherKey = key;
    if (this.mode !== 'workshop') {
      await this.lighting.applyPreset(key);
      if (this.world) this.world.syncLighting(this.lighting.sunDir, this.lighting.sunLight.color, key === 'night');
    }
    this.vehicle.headlightMode = (key === 'night') ? 2 : 0;
    this.vehicle.headlightsOn = (key === 'night');
    this.vehicle.wipersOn = (key === 'monsoon');
    document.querySelectorAll('[data-wx]').forEach((b) => b.classList.toggle('active', b.dataset.wx === key));
    this._syncDrivingToggleUI();
  }

  _syncVehicleBranding() {
    const spec = this.vehicle?.spec || VEHICLE_CATALOG[0];
    const tag = document.getElementById('lobby-vehicle-tag');
    if (tag) tag.textContent = `THE HIGHLANDS · ${spec.name} (${spec.subtitle.split('·')[0].trim()})`;
    document.querySelectorAll('[data-vehicle-id]').forEach((b) => {
      b.classList.toggle('active', b.dataset.vehicleId === spec.id);
    });
  }

  async selectVehicle(vehicleId) {
    if (this._vehicleSwitching) return;
    if (this.vehicle.vehicleId === vehicleId) return;
    this._vehicleSwitching = true;
    try {
      const prevPos = this.vehicle.pos.clone();
      const prevYaw = this.vehicle.yaw;
      await this.vehicle.loadModel(vehicleId);
      this.save.equipped.vehicleId = this.vehicle.vehicleId;
      this._persistSave();

      if (this.mode === 'workshop') {
        this.vehicle.placeAt(WORKSHOP_ORIGIN.x, WORKSHOP_ORIGIN.z, 0.32, WORKSHOP_ORIGIN.y + 0.02);
        this._renderWorkshopPanel();
      } else if (this.mode === 'lobby') {
        const cx = trailCenterX(0);
        this.vehicle.placeAt(cx - 0.5, 0.2, 0.35);
      } else if (this.mode === 'driving') {
        this.vehicle.placeAt(prevPos.x, prevPos.z, prevYaw);
      }
      this._syncVehicleBranding();
      this.showToast(`RIG SELECTED: ${this.vehicle.spec.name}`);
    } finally {
      this._vehicleSwitching = false;
    }
  }

  getExplorerRank() {
    const xp = this.save.xp || 0;
    let rank = EXPLORER_RANKS[0];
    for (const r of EXPLORER_RANKS) {
      if (xp >= r.minXp) rank = r;
    }
    return rank;
  }

  _awardXp(amount) {
    const before = this.getExplorerRank();
    this.save.xp = (this.save.xp || 0) + amount;
    const after = this.getExplorerRank();
    this._syncRankUI();
    if (after.tier > before.tier) {
      this.showToast(`★ RANK UP: RANK ${after.roman} · ${after.name}!`);
    }
  }

  _syncRankUI() {
    const rank = this.getExplorerRank();
    const el = document.getElementById('lobby-rank');
    if (el) el.innerHTML = `RANK ${rank.roman} · <span>${rank.name}</span> (${this.save.xp || 0} XP)`;
  }

  getActiveMission() {
    return EXPEDITION_MISSIONS.find((m) => m.id === this.activeMissionId) || EXPEDITION_MISSIONS[0];
  }

  selectMission(missionId, silent = false) {
    const m = EXPEDITION_MISSIONS.find((x) => x.id === missionId) || EXPEDITION_MISSIONS[0];
    this.activeMissionId = m.id;
    this.save.selectedMission = m.id;
    this._persistSave();
    document.querySelectorAll('[data-mission-id]').forEach((b) => {
      b.classList.toggle('active', b.dataset.missionId === m.id);
    });
    const descEl = document.getElementById('lobby-mission-desc');
    if (descEl) descEl.textContent = m.desc;
    if (!silent) {
      if (this.mode === 'lobby') {
        this.setWeatherPreset(m.weather);
      }
      this.showToast(`CONTRACT: ${m.title}`);
    }
  }

  setSteerMode(mode, silent = false) {
    this.steerMode = (mode === 'wheel') ? 'wheel' : 'buttons';
    this.save.steerMode = this.steerMode;
    this._persistSave();
    const btnRow = document.getElementById('steer-buttons-row');
    const wheelEl = document.getElementById('ctrl-wheel');
    if (btnRow) btnRow.classList.toggle('hidden', this.steerMode === 'wheel');
    if (wheelEl) wheelEl.classList.toggle('hidden', this.steerMode !== 'wheel');
    document.querySelectorAll('[data-steer-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.steerMode === this.steerMode);
    });
    this._clearAllInputs();
    if (!silent) this.showToast(this.steerMode === 'wheel' ? 'STEERING: VIRTUAL WHEEL' : 'STEERING: BUTTONS');
  }

  enterPhotoMode() {
    if (this.mode !== 'driving') return;
    this.setPauseMenuOpen(false);
    this.setResultsModalOpen(false);
    this.setPovDrawerOpen(false);
    this._clearAllInputs();
    this.photoReturnCamMode = this.camMode;
    this.mode = 'photo';
    this.camera.fov = 44;
    this.camera.updateProjectionMatrix();
    this.orbit.enabled = true;
    this.orbit.minDistance = 2.4;
    this.orbit.maxDistance = 22.0;
    const tgt = this.vehicle.pos.clone().add(new THREE.Vector3(0, 1.1, 0));
    this.orbit.target.copy(tgt);
    this.camera.position.set(
      tgt.x + Math.sin(this.vehicle.yaw + 0.65) * 6.2,
      tgt.y + 1.45,
      tgt.z + Math.cos(this.vehicle.yaw + 0.65) * 6.2
    );
    this.orbit.update();
    this._syncModeUI();
  }

  exitPhotoMode() {
    if (this.mode !== 'photo') return;
    this.mode = 'driving';
    this.setCameraMode(this.photoReturnCamMode || 'tpp');
    this._syncModeUI();
  }

  capturePhotoSnapshot() {
    // Render one clean synchronous frame right before reading canvas so snapshot is never blank!
    this.renderSingleFrame(0);
    try {
      const url = this.renderer.domElement.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `offroad_expedition_${this.vehicle.vehicleId}_${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      this.showToast('PHOTO SNAPSHOT SAVED (.PNG)');
      return url.startsWith('data:image/png');
    } catch {
      this.showToast('SNAPSHOT CAPTURED');
      return false;
    }
  }

  setPauseMenuOpen(open) {
    this.menuOpen = !!open;
    const el = document.getElementById('pause-modal');
    if (el) el.classList.toggle('hidden', !this.menuOpen);
    if (this.menuOpen) {
      this._clearAllInputs();
      this.setResultsModalOpen(false);
    }
  }

  setResultsModalOpen(open, failed = false) {
    this.resultsOpen = !!open;
    const el = document.getElementById('results-modal');
    if (el) el.classList.toggle('hidden', !this.resultsOpen);
    if (this.resultsOpen) {
      this._clearAllInputs();
      const m = this.getActiveMission();
      const mins = Math.floor(this.expeditionTime / 60);
      const secs = Math.floor(this.expeditionTime % 60);
      const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      const rank = this.getExplorerRank();

      const titleEl = document.getElementById('res-title');
      const subEl = document.getElementById('res-sub');
      const tEl = document.getElementById('res-time');
      const cpEl = document.getElementById('res-checkpoints');
      const rewEl = document.getElementById('res-reward');
      const rnkEl = document.getElementById('res-rank');
      const crEl = document.getElementById('res-total-credits');

      if (titleEl) titleEl.textContent = failed ? 'TIME EXPIRED' : 'EXPEDITION COMPLETE';
      if (subEl) subEl.textContent = failed ? `${m.title} · RETRY FOR REWARD` : `${m.title} CONQUERED`;
      if (tEl) tEl.textContent = timeStr;
      if (cpEl) {
        if (m.type === 'relics') {
          cpEl.textContent = `${this.missionRelicsCollected} / ${m.relicGoal || 3} RELICS`;
        } else {
          const total = m.checkpointIndices.length;
          const reached = m.checkpointIndices.filter((idx) => this.world.checkpoints[idx]?.reached).length;
          cpEl.textContent = `${reached} / ${total}`;
        }
      }
      if (rewEl) rewEl.textContent = failed ? '+0 CR' : `+${m.rewardCr} CR`;
      if (rnkEl) rnkEl.textContent = failed ? `RANK ${rank.roman} · ${rank.name}` : `RANK ${rank.roman} · +${m.rewardXp} XP`;
      if (crEl) crEl.textContent = `${this.save.credits.toLocaleString()} CR`;
    }
  }

  setLobbyTab(tabName) {
    const valid = ['mission', 'rig', 'driver', 'settings'].includes(tabName) ? tabName : 'mission';
    this.activeLobbyTab = valid;
    document.querySelectorAll('[data-lobby-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.lobbyTab === valid);
    });
    for (const id of ['mission', 'rig', 'driver', 'settings']) {
      const pane = document.getElementById(`lobby-pane-${id}`);
      if (pane) pane.classList.toggle('hidden', id !== valid);
    }
  }

  cycleHeadlights() {
    this.vehicle.headlightMode = ((this.vehicle.headlightMode || 0) + 1) % 3;
    this.vehicle.headlightsOn = this.vehicle.headlightMode > 0;
    this._syncDrivingToggleUI();
    const msg = this.vehicle.headlightMode === 2
      ? 'HEADLIGHT: HIGH BEAM + LED'
      : (this.vehicle.headlightMode === 1 ? 'HEADLIGHT: LOW BEAM' : 'HEADLIGHT: OFF');
    this.showToast(msg);
  }

  setPovDrawerOpen(open) {
    this.povDrawerOpen = !!open;
    const d = document.getElementById('pov-drawer');
    const b = document.getElementById('btn-pov-picker');
    const mm = document.getElementById('hud-minimap-wrap');
    if (d) d.classList.toggle('hidden', !this.povDrawerOpen);
    if (mm) mm.classList.toggle('hidden', this.povDrawerOpen);
    if (b) {
      b.classList.toggle('active', this.povDrawerOpen);
      b.textContent = this.povDrawerOpen ? '▴' : '▾';
    }
  }

  enterIntro(optionalVideoUrl = null) {
    this.setPauseMenuOpen(false);
    this.setResultsModalOpen(false);
    this.setPovDrawerOpen(false);
    this._clearAllInputs();
    this.toastTimer = 0;
    document.getElementById('toast-banner')?.classList.remove('show');
    this.mode = 'intro';
    this.workshopLerpActive = false;
    this.campShop.setWorkshopVisible(false);
    this._syncModeUI();
    if (this.intro) {
      this.intro.start(optionalVideoUrl);
    } else {
      this.enterLobby();
    }
  }

  skipIntro() {
    if (this.intro && this.intro.active) {
      this.intro.skip();
    } else if (this.mode === 'intro') {
      this.enterLobby();
    }
  }

  enterLobby() {
    this.setPauseMenuOpen(false);
    this.setResultsModalOpen(false);
    this.setPovDrawerOpen(false);
    this._clearAllInputs();
    if (this.intro && this.intro.active) {
      this.intro.active = false;
      const introEl = document.getElementById('intro-overlay');
      if (introEl) introEl.classList.add('hidden');
    }
    this.savedDriveState = null;
    this.mode = 'lobby';
    this.workshopLerpActive = false;
    this.campShop.setCharacterVisible(true);
    this.campShop.setWorkshopVisible(false);
    this.lighting.applyPreset(this.weatherKey).then(() => {
      if (this.world) this.world.syncLighting(this.lighting.sunDir, this.lighting.sunLight.color, this.weatherKey === 'night');
    });

    // Park active 4x4 rig naturally at Highlands Basecamp facing diagonal toward the trail & tent
    const cx = trailCenterX(0);
    this.vehicle.placeAt(cx - 0.5, 0.2, 0.35);

    // Heroic BGMI 3/4 lobby framing showing 4x4 rig, Indian Expedition Explorer, glowing campfire & rainfly tent!
    this.camera.fov = 44;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(cx + 4.85, 4.05, 6.6);
    this.orbit.target.set(cx + 0.90, 3.20, 0.55);
    this.orbit.enabled = true;
    this.orbit.maxDistance = 12.0;
    this.orbit.minDistance = 2.6;
    this.orbit.update();

    this._syncRankUI();
    this._syncModeUI();
  }

  enterDriving(preservePose = false, missionOverrideId = null) {
    if (missionOverrideId) {
      this.selectMission(missionOverrideId, true);
    }
    const m = this.getActiveMission();

    this.setPauseMenuOpen(false);
    this.setResultsModalOpen(false);
    this.setPovDrawerOpen(false);
    this._clearAllInputs();
    this.mode = 'driving';
    this.workshopLerpActive = false;
    this.campShop.setCharacterVisible(false);
    this.campShop.setWorkshopVisible(false);

    if (preservePose && this.savedDriveState) {
      // Restore exact pre-workshop trail progress, fuel, hull, mud & elapsed timer!
      const s = this.savedDriveState;
      this.vehicle.placeAt(s.x, s.z, s.yaw);
      this.vehicle.fuel = s.fuel;
      this.vehicle.hullIntegrity = s.hullIntegrity ?? 1.0;
      this.vehicle.engineHealth = s.engineHealth ?? 1.0;
      this.vehicle.mudAmount = s.mudAmount;
      this.expeditionTime = s.expeditionTime;
      this.missionTimeLeft = s.missionTimeLeft ?? this.missionTimeLeft;
      this.savedDriveState = null;
      this.lighting.applyPreset(this.weatherKey).then(() => {
        if (this.world) this.world.syncLighting(this.lighting.sunDir, this.lighting.sunLight.color, this.weatherKey === 'night');
      });
    } else if (!preservePose) {
      this.savedDriveState = null;
      this.weatherKey = m.weather || 'day';
      this.setWeatherPreset(this.weatherKey);
      this.vehicle.placeAt(trailCenterX(m.startZ), m.startZ);
      this.vehicle.repairAll();
      this.vehicle.fuel = typeof m.startFuel === 'number' ? m.startFuel : 1.0;
      this.vehicle.mudAmount = 0.0;
      this.vehicle.boostHeat = 0;
      this.vehicle.boostOverheated = false;
      this.repairKits = 2;
      this.expeditionTime = 0;
      this.missionTimeLeft = m.timeLimitSec || 0;
      this.missionCompleted = false;
      this.missionFailed = false;
      this.missionRelicsCollected = 0;
      this.world.clearTireTracks();
      const feed = document.getElementById('hud-event-feed');
      if (feed) feed.innerHTML = '';

      // Configure checkpoints for this mission contract!
      const activeSet = new Set(m.checkpointIndices || []);
      for (const cp of this.world.checkpoints) {
        cp.active = activeSet.has(cp.idx);
        cp.reached = !cp.active;
        cp.flags.forEach((f) => { f.material = cp.active ? cp.activeMat : cp.doneMat; });
      }
      // Reset discovery crates for Night Crate Hunt or reflect saved discoveries
      if (this.world.discoveryCrates) {
        for (const cr of this.world.discoveryCrates) {
          cr.collected = (m.type === 'relics') ? false : !!this.save.discoveredRelics[cr.id];
          cr.halo.material = cr.collected ? cr.doneHaloMat : cr.activeHaloMat;
        }
      }
      this.pushEvent(`▶ ${m.title}`, 'good');
    }

    this.camera.fov = this._fovForCamMode(this.camMode);
    this.camera.updateProjectionMatrix();
    this.orbit.enabled = (this.camMode === 'orbit');
    this._snapChaseCamera();
    this._syncModeUI();
    this._syncDrivingToggleUI();
    this._syncRepairButton();
    this._renderMinimap();
    this._renderCompass();
  }

  enterWorkshop() {
    this.setPauseMenuOpen(false);
    this.setResultsModalOpen(false);
    this.setPovDrawerOpen(false);
    this._clearAllInputs();

    // Save current trail progress when opening Workshop mid-expedition so RESUME DRIVE returns here!
    if (this.mode === 'driving') {
      this.savedDriveState = {
        x: this.vehicle.pos.x,
        z: this.vehicle.pos.z,
        yaw: this.vehicle.yaw,
        fuel: this.vehicle.fuel,
        hullIntegrity: this.vehicle.hullIntegrity,
        engineHealth: this.vehicle.engineHealth,
        mudAmount: this.vehicle.mudAmount,
        expeditionTime: this.expeditionTime,
        missionTimeLeft: this.missionTimeLeft,
      };
    }

    this.mode = 'workshop';
    this.workshopSpinActive = false;
    document.getElementById('btn-ws-spin')?.classList.remove('active');
    this.campShop.setCharacterVisible(false);
    this.campShop.setWorkshopVisible(true);
    this.lighting.applyPreset('workshop');

    // Place active 4x4 rig right on the concrete workshop inspection bay floor!
    this.vehicle.mudAmount = 0.04;
    this.vehicle.wetness = 0.04;
    this.vehicle.placeAt(WORKSHOP_ORIGIN.x, WORKSHOP_ORIGIN.z, 0.32, WORKSHOP_ORIGIN.y + 0.02);

    this.camera.fov = 45;
    this.camera.updateProjectionMatrix();
    this.orbit.enabled = true;
    this.orbit.minDistance = 1.9;
    this.orbit.maxDistance = 9.5;
    this.focusWorkshopCamera('overview', true);
    this._renderWorkshopPanel();
    this._syncModeUI();
  }

  _vibrate(ms = 20) {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.vibrate === 'function') {
        window.AndroidBridge.vibrate(ms);
      } else if (navigator.vibrate) {
        navigator.vibrate(ms);
      }
    } catch { /* optional haptics */ }
  }

  pushEvent(text, tone = 'info') {
    const feed = document.getElementById('hud-event-feed');
    if (!feed) return;
    const item = document.createElement('div');
    item.className = 'evt-line' + (tone === 'warn' ? ' warn' : (tone === 'good' ? ' good' : ''));
    item.textContent = text;
    feed.appendChild(item);
    while (feed.children.length > 3) {
      feed.removeChild(feed.firstChild);
    }
    setTimeout(() => { if (item.parentNode) item.remove(); }, 5200);
  }

  _syncRepairButton() {
    const btn = document.getElementById('btn-menu-repair');
    if (!btn) return;
    btn.textContent = `🔧 FIELD REPAIR (${this.repairKits})`;
    btn.classList.toggle('active', this.repairKits > 0);
  }

  useRepairKit() {
    if (this.repairKits <= 0) {
      this.showToast('NO REPAIR KITS LEFT · FIND SUPPLY CRATES!');
      return false;
    }
    this.repairKits--;
    this.vehicle.repairAll();
    this.audio.playRepair();
    this._vibrate(35);
    this._syncRepairButton();
    this.setPauseMenuOpen(false);
    this.showToast(`🔧 FIELD REPAIR COMPLETE · HULL 100% (${this.repairKits} LEFT)`);
    this.pushEvent('🔧 FIELD REPAIR · HULL & ENGINE 100%', 'good');
    return true;
  }

  toggleWorkshopSpin() {
    this.workshopSpinActive = !this.workshopSpinActive;
    document.getElementById('btn-ws-spin')?.classList.toggle('active', this.workshopSpinActive);
    if (this.workshopSpinActive) {
      this.workshopLerpActive = false;
      this.showToast('GARAGE TURNTABLE: ON');
    } else {
      this.showToast('GARAGE TURNTABLE: PAUSED');
    }
  }

  focusWorkshopCamera(presetKey, instant = false) {
    const p = WORKSHOP_CAMERAS[presetKey] || WORKSHOP_CAMERAS.overview;
    const goalPos = new THREE.Vector3(WORKSHOP_ORIGIN.x + p.pos[0], WORKSHOP_ORIGIN.y + p.pos[1], WORKSHOP_ORIGIN.z + p.pos[2]);
    const goalTgt = new THREE.Vector3(WORKSHOP_ORIGIN.x + p.target[0], WORKSHOP_ORIGIN.y + p.target[1], WORKSHOP_ORIGIN.z + p.target[2]);
    if (instant) {
      this.camera.position.copy(goalPos);
      this.orbit.target.copy(goalTgt);
      this.orbit.update();
      this.workshopLerpActive = false;
    } else {
      this.workshopCamTargetPos.copy(goalPos);
      this.workshopCamTargetLook.copy(goalTgt);
      this.workshopLerpActive = true;
    }
  }

  _fovForCamMode(modeName) {
    if (modeName === 'fpp') return 66;
    if (modeName === 'tppFar') return 62;
    if (modeName === 'bonnet') return 58;
    if (modeName === 'wheel') return 60;
    if (modeName === 'drone') return 52;
    return 55;
  }

  setCameraMode(modeName) {
    this.camMode = modeName;
    this.camera.fov = this._fovForCamMode(modeName);
    this.camera.updateProjectionMatrix();
    this.orbit.enabled = (modeName === 'orbit' || this.mode === 'lobby' || this.mode === 'workshop' || this.mode === 'photo');
    if (modeName === 'orbit') {
      this.orbit.target.copy(this.vehicle.pos).add(new THREE.Vector3(0, 1.1, 0));
      this.camera.position.copy(this.vehicle.pos).add(new THREE.Vector3(4.5, 2.4, 4.5));
      this.orbit.update();
    } else if (modeName === 'tpp' || modeName === 'tppFar' || modeName === 'drone') {
      this._snapChaseCamera();
    }
    const lbl = document.getElementById('btn-cam-lbl');
    if (lbl) lbl.textContent = CAMERA_LABELS[modeName] || 'CHASE';
    document.querySelectorAll('[data-pov]').forEach((b) => b.classList.toggle('active', b.dataset.pov === modeName));
    this.showToast(`POV: ${CAMERA_LABELS[modeName] || 'CHASE'}`);
  }

  cycleCameraMode() {
    const idx = (CAMERA_MODES.indexOf(this.camMode) + 1) % CAMERA_MODES.length;
    this.setCameraMode(CAMERA_MODES[idx]);
  }

  // Teleport helper for quick sector jump / QA validation across full 420m Highlands world
  jumpToZone(zoneKey) {
    const spots = {
      basecamp: { z: 2.0, lat: 0.0 },
      forest:   { z: 18, lat: 0.0 },
      mud:      { z: 50, lat: 0.0 },
      rocks:    { z: 81.5, lat: -0.45 }, // Right onto the Rocky Pass boulders for articulation!
      river:    { z: 118, lat: 0.0 },
      bridge:   { z: 171, lat: 0.0 },    // Cedar Ridge Timber Canyon Bridge!
      plateau:  { z: 226, lat: 0.0 },    // Cloud Plateau alpine granite trail!
      summit:   { z: 298, lat: 0.0 },    // Eagle's Peak Summit Lookout Tower & Helipad!
    };
    const s = spots[zoneKey] || spots.forest;
    this.setPauseMenuOpen(false);
    if (this.mode !== 'driving') this.enterDriving(true);
    this.vehicle.placeAt(trailCenterX(s.z) + s.lat, s.z);
    this._snapChaseCamera();
    this._renderMinimap();
    this.showToast(`SECTOR: ${zoneKey.toUpperCase()}`);
  }

  _snapChaseCamera() {
    const back = new THREE.Vector3(-Math.sin(this.vehicle.yaw), 0, -Math.cos(this.vehicle.yaw));
    const dist = this.camMode === 'tppFar' ? 9.2 : (this.camMode === 'drone' ? 11.5 : 6.4);
    const height = this.camMode === 'tppFar' ? 3.55 : (this.camMode === 'drone' ? 10.2 : 2.75);
    this.camPos.copy(this.vehicle.pos).addScaledVector(back, dist).add(new THREE.Vector3(0, height, 0));
    this.camLook.copy(this.vehicle.pos).add(new THREE.Vector3(0, 1.25, 0));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  showToast(msg) {
    const el = document.getElementById('toast-banner');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    this.toastTimer = 2.6;
  }

  _syncModeUI() {
    document.getElementById('lobby-overlay').classList.toggle('hidden', this.mode !== 'lobby');
    document.getElementById('hud-overlay').classList.toggle('hidden', this.mode !== 'driving');
    document.getElementById('workshop-overlay').classList.toggle('hidden', this.mode !== 'workshop');
    document.getElementById('photo-overlay')?.classList.toggle('hidden', this.mode !== 'photo');
    if (this.mode !== 'driving') {
      document.getElementById('boost-vignette')?.classList.remove('on');
      document.getElementById('hud-smart-tip')?.classList.add('hidden');
    }
    document.getElementById('lobby-credits').textContent = `${this.save.credits.toLocaleString()} CR`;
    document.getElementById('ws-credits').textContent = `${this.save.credits.toLocaleString()} CR`;
    const wsDrive = document.getElementById('btn-ws-drive');
    if (wsDrive) wsDrive.textContent = this.savedDriveState ? 'RESUME DRIVE ▶' : 'START DRIVE ▶';
  }

  _syncDrivingToggleUI() {
    const setAct = (id, on) => { const el = document.getElementById(id); if (el) el.classList.toggle('active', !!on); };
    setAct('btn-4l', this.vehicle.lowRange4L);
    setAct('btn-diff', this.vehicle.diffLock);
    setAct('btn-psi', this.vehicle.airedDown18Psi);
    setAct('btn-winch', this.vehicle.winchActive);
    const lMode = this.vehicle.headlightMode > 0 ? this.vehicle.headlightMode : (this.vehicle.headlightsOn ? 2 : 0);
    setAct('btn-lights', lMode > 0);
    setAct('btn-wipers', this.vehicle.wipersOn);

    // Update ONLY inner label spans so custom SVG icons inside buttons stay intact!
    const lowLbl = document.getElementById('btn-4l-lbl');
    if (lowLbl) lowLbl.textContent = this.vehicle.lowRange4L ? '4×4 LOW' : '4×4 HIGH';
    const psiLbl = document.getElementById('btn-psi-lbl');
    if (psiLbl) psiLbl.textContent = this.vehicle.airedDown18Psi ? 'MUD 18 PSI' : 'TYRE 34 PSI';
    const lightLbl = document.getElementById('btn-lights-lbl');
    if (lightLbl) lightLbl.textContent = lMode === 2 ? 'HIGH BEAM' : (lMode === 1 ? 'LOW BEAM' : 'HEADLIGHT');

    const muteEl = document.getElementById('btn-mute');
    if (muteEl) {
      muteEl.textContent = this.audio.muted ? 'AUDIO: MUTE' : 'AUDIO: ON';
      muteEl.classList.toggle('active', !this.audio.muted);
    }
  }

  _syncWorkshopReadouts() {
    const u = this.vehicle.upgrades;
    const spec = this.vehicle.spec || VEHICLE_CATALOG[0];
    const et = ENGINE_TUNES.find((e) => e.id === u.engineTune) || ENGINE_TUNES[0];

    const specBar = document.getElementById('ws-vehicle-specs');
    const effTorque = Math.round(spec.baseTorque * et.torqueMult);
    const effTopKmh = Math.round(spec.maxSpeed * et.speedMult * 3.6);
    const totalLiftCm = Math.round(this.vehicle.liftHeight * 100);
    if (specBar) {
      specBar.innerHTML = `
        <div class="ws-spec-cell"><div class="ws-spec-k">TORQUE</div><div class="ws-spec-v">${effTorque} NM</div></div>
        <div class="ws-spec-cell"><div class="ws-spec-k">TOP SPEED</div><div class="ws-spec-v">${effTopKmh} KM/H</div></div>
        <div class="ws-spec-cell"><div class="ws-spec-k">MASS / LIFT</div><div class="ws-spec-v">${spec.mass}KG · +${totalLiftCm}CM</div></div>
      `;
    }
    const statBars = document.getElementById('ws-stat-bars');
    if (statBars) {
      const pwrPct = Math.min(100, Math.round((effTopKmh / 115) * 100));
      const trqPct = Math.min(100, Math.round((effTorque / 820) * 100));
      const clrPct = Math.min(100, Math.round(48 + totalLiftCm * 1.9 + ((u.tireScale || 1.0) - 0.9) * 45));
      const grpPct = Math.min(100, Math.round(62 + (u.mudTires ? 18 : 0) + (u.suspTune === 'soft' ? 10 : (u.suspTune === 'stiff' ? 6 : 4)) + (u.trackStance || 0) * 55));
      statBars.innerHTML = [
        ['POWER', pwrPct],
        ['TORQUE', trqPct],
        ['CLEARANCE', clrPct],
        ['OFF-ROAD GRIP', grpPct],
      ].map(([lbl, pct]) => `
        <div class="ws-stat-item">
          <div class="ws-stat-hd"><span>${lbl}</span><span>${pct}</span></div>
          <div class="ws-stat-track"><div class="ws-stat-fill" style="width:${pct}%"></div></div>
        </div>
      `).join('');
    }

    const plateInp = document.getElementById('ws-plate-input');
    const curPlate = u.numberPlate || 'KA 01 EX 4040';
    if (plateInp && document.activeElement !== plateInp && plateInp.value !== curPlate) {
      plateInp.value = curPlate;
    }

    const liftCm = Math.round((u.customLift || 0) * 100);
    const tirePct = Math.round((u.tireScale || 1.0) * 100);
    const stanceCm = Math.round((u.trackStance || 0) * 100);
    const tintPct = Math.round((u.windowTint ?? 0.42) * 100);

    const setS = (id, valId, val, text) => {
      const s = document.getElementById(id);
      const v = document.getElementById(valId);
      if (s && Number(s.value) !== val) s.value = val;
      if (v) v.textContent = text;
    };
    setS('ws-slider-lift', 'ws-val-lift', liftCm, `+${liftCm} cm`);
    setS('ws-slider-tire', 'ws-val-tire', tirePct, `${tirePct}%`);
    setS('ws-slider-stance', 'ws-val-stance', stanceCm, `+${stanceCm} cm`);
    setS('ws-slider-tint', 'ws-val-tint', tintPct, `${tintPct}%`);

    const pPick = document.getElementById('ws-custom-paint');
    if (pPick) {
      const pf = PAINT_FINISHES.find((p) => p.id === u.paint) || PAINT_FINISHES[0];
      const curHex = (u.paint === 'custom' && u.customPaintHex) ? u.customPaintHex : ('#' + pf.hex.toString(16).padStart(6, '0'));
      if (pPick.value.toLowerCase() !== curHex.toLowerCase()) pPick.value = curHex;
    }
    const aPick = document.getElementById('ws-custom-accent');
    if (aPick && u.accentHex && aPick.value.toLowerCase() !== u.accentHex.toLowerCase()) {
      aPick.value = u.accentHex;
    }
  }

  _renderWorkshopPanel() {
    // 1. Modern 4x4 Fleet Selector
    const vWrap = document.getElementById('ws-vehicles');
    if (vWrap) {
      vWrap.innerHTML = '';
      for (const v of VEHICLE_CATALOG) {
        const btn = document.createElement('button');
        btn.className = 'chip-btn' + (this.vehicle.vehicleId === v.id ? ' active' : '');
        btn.dataset.vehicleId = v.id;
        btn.textContent = v.shortName;
        btn.title = v.subtitle;
        btn.onclick = () => {
          this.audio.playClick();
          this.selectVehicle(v.id);
        };
        vWrap.appendChild(btn);
      }
    }

    // 2. Custom Body Paint Swatches
    const pWrap = document.getElementById('ws-paints');
    pWrap.innerHTML = '';
    for (const p of PAINT_FINISHES) {
      const btn = document.createElement('button');
      btn.className = 'swatch-btn' + (this.vehicle.upgrades.paint === p.id ? ' active' : '');
      btn.style.background = '#' + p.hex.toString(16).padStart(6, '0');
      btn.title = p.name;
      btn.onclick = () => {
        this.audio.playClick();
        this.vehicle.upgrades.paint = p.id;
        this.vehicle.upgrades.customPaintHex = null;
        this.save.equipped.paint = p.id;
        this.save.equipped.customPaintHex = null;
        this.vehicle.applyUpgrades();
        this._persistSave();
        this.focusWorkshopCamera('overview');
        this._renderWorkshopPanel();
      };
      pWrap.appendChild(btn);
    }

    // 3. Paint Finish Type (Gloss / Metallic / Satin / Matte)
    const fWrap = document.getElementById('ws-finishes');
    if (fWrap) {
      fWrap.innerHTML = '';
      for (const ft of FINISH_TYPES) {
        const btn = document.createElement('button');
        btn.className = 'chip-btn' + (this.vehicle.upgrades.paintFinish === ft.id ? ' active' : '');
        btn.textContent = ft.name;
        btn.onclick = () => {
          this.audio.playClick();
          this.vehicle.upgrades.paintFinish = ft.id;
          this.save.equipped.paintFinish = ft.id;
          this.vehicle.applyUpgrades();
          this._persistSave();
          this._renderWorkshopPanel();
        };
        fWrap.appendChild(btn);
      }
    }

    // 4. Hood Livery Style Toggle
    const hWrap = document.getElementById('ws-hood-style');
    if (hWrap) {
      hWrap.innerHTML = '';
      for (const hs of [{ id: 'stripe', name: 'HOOD: EXPEDITION STRIPE' }, { id: 'body', name: 'HOOD: MATCH BODY' }]) {
        const btn = document.createElement('button');
        btn.className = 'chip-btn' + ((this.vehicle.upgrades.hoodStyle || 'stripe') === hs.id ? ' active' : '');
        btn.textContent = hs.name;
        btn.onclick = () => {
          this.audio.playClick();
          this.vehicle.upgrades.hoodStyle = hs.id;
          this.save.equipped.hoodStyle = hs.id;
          this.vehicle.applyUpgrades();
          this._persistSave();
          this._renderWorkshopPanel();
        };
        hWrap.appendChild(btn);
      }
    }

    // 5. Brake Caliper, Coilover Spring & Shackle Accent Swatches
    const aWrap = document.getElementById('ws-accents');
    if (aWrap) {
      aWrap.innerHTML = '';
      for (const ac of ACCENT_COLORS) {
        const btn = document.createElement('button');
        const active = (this.vehicle.upgrades.accentHex || '#d83218').toLowerCase() === ac.hex.toLowerCase();
        btn.className = 'swatch-btn' + (active ? ' active' : '');
        btn.style.background = ac.hex;
        btn.title = ac.name;
        btn.onclick = () => {
          this.audio.playClick();
          this.vehicle.upgrades.accentHex = ac.hex;
          this.save.equipped.accentHex = ac.hex;
          this.vehicle.applyUpgrades();
          this._persistSave();
          this.focusWorkshopCamera('suspension');
          this._renderWorkshopPanel();
        };
        aWrap.appendChild(btn);
      }
    }

    // 6. Engine & Suspension Performance Tunes
    const eWrap = document.getElementById('ws-engine-tunes');
    if (eWrap) {
      eWrap.innerHTML = '';
      for (const et of ENGINE_TUNES) {
        const btn = document.createElement('button');
        btn.className = 'chip-btn' + ((this.vehicle.upgrades.engineTune || 'stock') === et.id ? ' active' : '');
        btn.textContent = `ECU: ${et.name}`;
        btn.onclick = () => {
          this.audio.playClick();
          this.vehicle.upgrades.engineTune = et.id;
          this.save.equipped.engineTune = et.id;
          this._persistSave();
          this.showToast(`ENGINE TUNE: ${et.name}`);
          this._renderWorkshopPanel();
        };
        eWrap.appendChild(btn);
      }
    }
    const sWrap = document.getElementById('ws-susp-tunes');
    if (sWrap) {
      sWrap.innerHTML = '';
      for (const st of SUSPENSION_TUNES) {
        const btn = document.createElement('button');
        btn.className = 'chip-btn' + ((this.vehicle.upgrades.suspTune || 'balanced') === st.id ? ' active' : '');
        btn.textContent = `SUSP: ${st.name}`;
        btn.onclick = () => {
          this.audio.playClick();
          this.vehicle.upgrades.suspTune = st.id;
          this.save.equipped.suspTune = st.id;
          this._persistSave();
          this.focusWorkshopCamera('suspension');
          this.showToast(`SUSPENSION: ${st.name}`);
          this._renderWorkshopPanel();
        };
        sWrap.appendChild(btn);
      }
    }

    // 7. Beadlock Rim Finishes
    const rWrap = document.getElementById('ws-rims');
    rWrap.innerHTML = '';
    for (const r of RIM_FINISHES) {
      const btn = document.createElement('button');
      btn.className = 'chip-btn' + (this.vehicle.upgrades.rim === r.id ? ' active' : '');
      btn.textContent = r.name;
      btn.onclick = () => {
        this.audio.playClick();
        this.vehicle.upgrades.rim = r.id;
        this.save.equipped.rim = r.id;
        this.vehicle.applyUpgrades();
        this._persistSave();
        this.focusWorkshopCamera('wheels');
        this._renderWorkshopPanel();
      };
      rWrap.appendChild(btn);
    }

    // 8. Real 3D Mechanical & Body Upgrades
    const uWrap = document.getElementById('ws-parts');
    uWrap.innerHTML = '';
    for (const item of UPGRADE_CATALOG) {
      const owned = !!this.save.owned[item.key];
      const equipped = !!this.vehicle.upgrades[item.key];
      const card = document.createElement('div');
      card.className = 'part-card' + (equipped ? ' equipped' : '');
      card.innerHTML = `
        <div class="part-head">
          <span class="part-name">${item.name}</span>
          <span class="part-tag">${equipped ? 'INSTALLED' : (owned ? 'OWNED' : item.cost + ' CR')}</span>
        </div>
        <div class="part-desc">${item.desc}</div>
        <div class="part-actions">
          <button class="mini-btn inspect-btn">INSPECT 3D</button>
          <button class="mini-btn primary act-btn">${equipped ? 'REMOVE' : (owned ? 'INSTALL' : 'PURCHASE & INSTALL')}</button>
        </div>
      `;
      card.querySelector('.inspect-btn').onclick = () => {
        this.audio.playClick();
        this.focusWorkshopCamera(item.cam);
      };
      card.querySelector('.act-btn').onclick = () => {
        this.audio.playClick();
        this.focusWorkshopCamera(item.cam);
        if (!owned) {
          if (this.save.credits < item.cost) {
            this.showToast(`NEED ${item.cost} CR TO PURCHASE`);
            return;
          }
          this.save.credits -= item.cost;
          this.save.owned[item.key] = true;
          this.vehicle.upgrades[item.key] = true;
          this.save.equipped[item.key] = true;
          this.showToast(`INSTALLED: ${item.name}`);
        } else {
          const next = !equipped;
          this.vehicle.upgrades[item.key] = next;
          this.save.equipped[item.key] = next;
          this.showToast(`${next ? 'INSTALLED' : 'REMOVED'}: ${item.name}`);
        }
        this.vehicle.applyUpgrades();
        this._persistSave();
        this._syncModeUI();
        this._renderWorkshopPanel();
      };
      uWrap.appendChild(card);
    }

    this._syncWorkshopReadouts();
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      this.audio.init();
      const k = e.code;
      if (this.mode === 'intro') {
        if (k === 'Space' || k === 'Enter' || k === 'Escape') {
          e.preventDefault();
          this.skipIntro();
        }
        return;
      }
      if (this.mode === 'photo') {
        if (k === 'Escape' || k === 'KeyU') {
          e.preventDefault();
          this.exitPhotoMode();
        }
        return;
      }
      if (k === 'Escape' && this.mode === 'driving') {
        e.preventDefault();
        if (this.resultsOpen) this.setResultsModalOpen(false);
        else this.setPauseMenuOpen(!this.menuOpen);
        return;
      }
      if (this.menuOpen || this.resultsOpen) return;
      this.keys[k] = true;
      if (this.mode !== 'driving') return;
      if (k === 'KeyC') this.cycleCameraMode();
      else if (k === 'KeyV') this.setCameraMode(this.camMode === 'fpp' ? 'tpp' : 'fpp');
      else if (k === 'KeyU') this.enterPhotoMode();
      else if (k === 'KeyG') { this.audio.playHorn(); this._hornCount++; this.showToast('4×4 GHAT HORN'); }
      else if (k.startsWith('Digit') && k.length === 6) {
        const n = parseInt(k[5], 10);
        if (n >= 1 && n <= CAMERA_MODES.length) this.setCameraMode(CAMERA_MODES[n - 1]);
      }
      else if (k === 'KeyL') { this.vehicle.lowRange4L = !this.vehicle.lowRange4L; this._syncDrivingToggleUI(); this.showToast(this.vehicle.lowRange4L ? '4×4 LOW-RANGE ENGAGED' : '4×4 HIGH-RANGE'); }
      else if (k === 'KeyK') { this.vehicle.diffLock = !this.vehicle.diffLock; this._syncDrivingToggleUI(); this.showToast(this.vehicle.diffLock ? 'DIFF LOCK ENGAGED' : 'DIFF OPEN'); }
      else if (k === 'KeyP') { this.vehicle.airedDown18Psi = !this.vehicle.airedDown18Psi; this._syncDrivingToggleUI(); this.showToast(this.vehicle.airedDown18Psi ? 'MUD 18 PSI AIR-DOWN' : 'TYRE 34 PSI TRAIL'); }
      else if (k === 'KeyF') { this.showToast(this.vehicle.toggleWinch()); this._syncDrivingToggleUI(); }
      else if (k === 'KeyH') { this.cycleHeadlights(); }
      else if (k === 'KeyX') { this.vehicle.wipersOn = !this.vehicle.wipersOn; this._syncDrivingToggleUI(); }
      else if (k === 'KeyR') { this.recoverVehicle(); }
      else if (k === 'KeyM') { this.audio.toggleMute(); this._syncDrivingToggleUI(); this.showToast(this.audio.muted ? 'AUDIO MUTED' : 'AUDIO UNMUTED'); }
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

    // Prevent stuck pedals/steering when switching browser tabs or losing window focus!
    window.addEventListener('blur', () => this._clearAllInputs());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this._clearAllInputs();
    });

    // Bulletproof Multi-Touch & Pointer Controls with per-button active pointer tracking + pointer capture
    const syncTouchSteer = () => {
      this.touchInput.steer = (this.touchSteerFlags.left ? 1 : 0) - (this.touchSteerFlags.right ? 1 : 0);
    };
    const bindHold = (id, onChange) => {
      const el = document.getElementById(id);
      if (!el) return;
      const activePointers = new Set();
      const start = (ev) => {
        ev.preventDefault();
        this.audio.init();
        const pid = ev.pointerId ?? 0;
        activePointers.add(pid);
        try { if (ev.pointerId !== undefined) el.setPointerCapture(ev.pointerId); } catch { /* synthetic events */ }
        el.classList.add('pressed');
        onChange(true);
      };
      const end = (ev) => {
        ev.preventDefault();
        const pid = ev.pointerId ?? 0;
        activePointers.delete(pid);
        try { if (ev.pointerId !== undefined && el.hasPointerCapture?.(ev.pointerId)) el.releasePointerCapture(ev.pointerId); } catch { /* ignore */ }
        if (activePointers.size === 0) {
          el.classList.remove('pressed');
          onChange(false);
        }
      };
      el.addEventListener('pointerdown', start);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('lostpointercapture', () => {
        activePointers.clear();
        el.classList.remove('pressed');
        onChange(false);
      });
    };
    bindHold('ctrl-left',      (down) => { this.touchSteerFlags.left = down; syncTouchSteer(); });
    bindHold('ctrl-right',     (down) => { this.touchSteerFlags.right = down; syncTouchSteer(); });
    bindHold('ctrl-gas',       (down) => { this.touchInput.throttle = down ? 1 : 0; });
    bindHold('ctrl-brake',     (down) => { this.touchInput.brake = down ? 1 : 0; });
    bindHold('ctrl-handbrake', (down) => { this.touchInput.handbrake = down; });
    bindHold('btn-boost',      (down) => { this.touchInput.boost = down; });

    this._bindVirtualWheel();
  }

  _bindVirtualWheel() {
    const wheelEl = document.getElementById('ctrl-wheel');
    const wheelSvg = document.getElementById('wheel-svg');
    if (!wheelEl) return;
    let activePid = null;
    this._wheelDragging = false;

    const applyFromClientX = (clientX) => {
      const rect = wheelEl.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const halfSpan = Math.max(36, rect.width * 0.44);
      // Vehicle RHS coords: dragging left (-dx) steers LEFT (+1); dragging right (+dx) steers RIGHT (-1)
      const steer = Math.max(-1, Math.min(1, -(clientX - cx) / halfSpan));
      this.touchInput.steer = steer;
      if (wheelSvg) wheelSvg.style.transform = `rotate(${(-steer * 135).toFixed(1)}deg)`;
    };

    const release = () => {
      activePid = null;
      this._wheelDragging = false;
      wheelEl.classList.remove('pressed');
      this.touchInput.steer = 0;
      if (wheelSvg) wheelSvg.style.transform = 'rotate(0deg)';
    };

    wheelEl.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      this.audio.init();
      activePid = ev.pointerId ?? 0;
      this._wheelDragging = true;
      try { if (ev.pointerId !== undefined) wheelEl.setPointerCapture(ev.pointerId); } catch { /* synthetic */ }
      wheelEl.classList.add('pressed');
      applyFromClientX(ev.clientX);
    });
    wheelEl.addEventListener('pointermove', (ev) => {
      if (!this._wheelDragging || (ev.pointerId !== undefined && activePid !== null && ev.pointerId !== activePid)) return;
      ev.preventDefault();
      applyFromClientX(ev.clientX);
    });
    wheelEl.addEventListener('pointerup', (ev) => {
      if (ev.pointerId !== undefined && activePid !== null && ev.pointerId !== activePid) return;
      ev.preventDefault();
      try { if (ev.pointerId !== undefined && wheelEl.hasPointerCapture?.(ev.pointerId)) wheelEl.releasePointerCapture(ev.pointerId); } catch { /* ignore */ }
      release();
    });
    wheelEl.addEventListener('pointercancel', release);
    wheelEl.addEventListener('lostpointercapture', release);
  }

  _bindUI() {
    // BGMI Cinematic Intro buttons (Skip, Sound Toggle, Replay from Lobby & Tap-to-Unlock Audio)
    const skipIntroBtn = document.getElementById('btn-skip-intro');
    if (skipIntroBtn) skipIntroBtn.onclick = (e) => { e.stopPropagation(); this.audio.init(); this.audio.playClick(); this.skipIntro(); };
    const introSoundBtn = document.getElementById('btn-intro-sound');
    if (introSoundBtn) introSoundBtn.onclick = (e) => { e.stopPropagation(); this.intro?.toggleSound(); this._syncDrivingToggleUI(); };
    const introOverlay = document.getElementById('intro-overlay');
    if (introOverlay) introOverlay.addEventListener('pointerdown', () => { this.audio.init(); });
    const replayIntroBtn = document.getElementById('btn-replay-intro');
    if (replayIntroBtn) replayIntroBtn.onclick = () => { this.audio.init(); this.audio.playClick(); this.enterIntro(); };

    document.getElementById('btn-start-exp').onclick = () => { this.audio.init(); this.audio.playClick(); this.enterDriving(false); };
    document.getElementById('btn-open-workshop').onclick = () => { this.audio.init(); this.audio.playClick(); this.enterWorkshop(); };
    document.getElementById('btn-ws-back').onclick = () => { this.audio.playClick(); this.enterLobby(); };
    document.getElementById('btn-ws-drive').onclick = () => {
      this.audio.playClick();
      // Preserve expedition progress if we came from an active drive; otherwise start fresh!
      this.enterDriving(!!this.savedDriveState);
    };
    const hudLobbyBtn = document.getElementById('btn-hud-lobby');
    if (hudLobbyBtn) hudLobbyBtn.onclick = () => { this.audio.playClick(); this.enterLobby(); };
    const hudWorkshopBtn = document.getElementById('btn-hud-workshop');
    if (hudWorkshopBtn) hudWorkshopBtn.onclick = () => { this.audio.playClick(); this.enterWorkshop(); };
    document.getElementById('btn-hud-menu').onclick = () => { this.audio.init(); this.audio.playClick(); this.setPauseMenuOpen(!this.menuOpen); };

    // BGMI Clean Tabbed Lobby Dock
    document.querySelectorAll('[data-lobby-tab]').forEach((b) => {
      b.onclick = () => {
        this.audio.init();
        this.audio.playClick();
        this.setLobbyTab(b.dataset.lobbyTab);
      };
    });
    document.getElementById('btn-cam').onclick = () => { this.audio.playClick(); this.cycleCameraMode(); };
    const povBtn = document.getElementById('btn-pov-picker');
    if (povBtn) povBtn.onclick = () => { this.audio.playClick(); this.setPovDrawerOpen(!this.povDrawerOpen); };
    document.querySelectorAll('[data-pov]').forEach((b) => {
      b.onclick = () => {
        this.audio.playClick();
        this.setCameraMode(b.dataset.pov);
        this.setPovDrawerOpen(false);
      };
    });
    document.getElementById('btn-recover').onclick = () => { this.audio.playClick(); this.recoverVehicle(); };

    // Cinematic Photo Mode + Dual-Tone 4x4 Ghat Horn + Tap-to-Zoom Trail Map
    const photoOpenBtn = document.getElementById('btn-open-photo');
    if (photoOpenBtn) photoOpenBtn.onclick = () => { this.audio.playClick(); this.enterPhotoMode(); };
    const photoExitBtn = document.getElementById('btn-photo-exit');
    if (photoExitBtn) photoExitBtn.onclick = () => { this.audio.playClick(); this.exitPhotoMode(); };
    const photoSnapBtn = document.getElementById('btn-photo-snap');
    if (photoSnapBtn) photoSnapBtn.onclick = () => { this.audio.playClick(); this.capturePhotoSnapshot(); };

    const hornBtn = document.getElementById('btn-horn');
    if (hornBtn) hornBtn.onclick = () => {
      this.audio.init();
      this.audio.playHorn();
      this._hornCount++;
      this.showToast('4×4 GHAT HORN');
    };

    const minimapWrap = document.getElementById('hud-minimap-wrap');
    if (minimapWrap) minimapWrap.onclick = () => {
      this.audio.playClick();
      minimapWrap.classList.toggle('expanded');
      this._renderMinimap();
    };

    // Steering Control Mode Switcher (Buttons <-> Draggable Virtual Wheel)
    document.querySelectorAll('[data-steer-mode]').forEach((b) => {
      b.onclick = () => {
        this.audio.init();
        this.audio.playClick();
        this.setSteerMode(b.dataset.steerMode);
      };
    });

    // Pause / Quick Menu controls
    document.getElementById('btn-menu-resume').onclick = () => { this.audio.playClick(); this.setPauseMenuOpen(false); };
    const repairBtn = document.getElementById('btn-menu-repair');
    if (repairBtn) repairBtn.onclick = () => { this.audio.init(); this.useRepairKit(); };
    document.getElementById('btn-menu-restart').onclick = () => { this.audio.playClick(); this.enterDriving(false); this.showToast('EXPEDITION RESTARTED'); };
    document.getElementById('btn-menu-workshop').onclick = () => { this.audio.playClick(); this.enterWorkshop(); };
    document.getElementById('btn-menu-lobby').onclick = () => { this.audio.playClick(); this.enterLobby(); };
    document.getElementById('btn-mute').onclick = () => {
      this.audio.init();
      const muted = this.audio.toggleMute();
      this._syncDrivingToggleUI();
      this.showToast(muted ? 'AUDIO MUTED' : 'AUDIO ENABLED');
    };
    document.querySelectorAll('[data-sector]').forEach((b) => {
      b.onclick = () => { this.audio.playClick(); this.jumpToZone(b.dataset.sector); };
    });

    // Expedition Results modal controls
    const nextContractBtn = document.getElementById('btn-res-next');
    if (nextContractBtn) {
      nextContractBtn.onclick = () => {
        this.audio.playClick();
        const idx = EXPEDITION_MISSIONS.findIndex((m) => m.id === this.activeMissionId);
        const nextM = EXPEDITION_MISSIONS[(idx + 1) % EXPEDITION_MISSIONS.length];
        this.enterDriving(false, nextM.id);
        this.showToast(`LAUNCHING: ${nextM.title}`);
      };
    }
    document.getElementById('btn-res-freeroam').onclick = () => { this.audio.playClick(); this.setResultsModalOpen(false); this.showToast('FREE ROAM MODE'); };
    document.getElementById('btn-res-replay').onclick = () => { this.audio.playClick(); this.enterDriving(false); this.showToast('NEW HIGHLANDS RUN'); };
    document.getElementById('btn-res-workshop').onclick = () => { this.audio.playClick(); this.enterWorkshop(); };

    document.getElementById('btn-4l').onclick = () => { this.vehicle.lowRange4L = !this.vehicle.lowRange4L; this._syncDrivingToggleUI(); this.showToast(this.vehicle.lowRange4L ? '4×4 LOW-RANGE ENGAGED' : '4×4 HIGH-RANGE'); };
    document.getElementById('btn-diff').onclick = () => { this.vehicle.diffLock = !this.vehicle.diffLock; this._syncDrivingToggleUI(); this.showToast(this.vehicle.diffLock ? 'DIFF LOCK ENGAGED' : 'DIFF OPEN'); };
    document.getElementById('btn-psi').onclick = () => { this.vehicle.airedDown18Psi = !this.vehicle.airedDown18Psi; this._syncDrivingToggleUI(); this.showToast(this.vehicle.airedDown18Psi ? 'MUD 18 PSI AIR-DOWN' : 'TYRE 34 PSI TRAIL'); };
    document.getElementById('btn-winch').onclick = () => { const msg = this.vehicle.toggleWinch(); this.showToast(msg); this.pushEvent(`⚓ ${msg}`, 'info'); this._syncDrivingToggleUI(); };
    document.getElementById('btn-lights').onclick = () => { this.cycleHeadlights(); };
    document.getElementById('btn-wipers').onclick = () => { this.vehicle.wipersOn = !this.vehicle.wipersOn; this._syncDrivingToggleUI(); };

    document.querySelectorAll('[data-wx]').forEach((b) => {
      b.onclick = () => { this.audio.init(); this.audio.playClick(); this.setWeatherPreset(b.dataset.wx); };
    });
    document.querySelectorAll('[data-gfx]').forEach((b) => {
      b.onclick = () => { this.audio.init(); this.audio.playClick(); this.applyQualityTier(b.dataset.gfx); };
    });
    document.querySelectorAll('[data-ws-cam]').forEach((b) => {
      b.onclick = () => {
        this.audio.playClick();
        this.workshopSpinActive = false;
        document.getElementById('btn-ws-spin')?.classList.remove('active');
        this.focusWorkshopCamera(b.dataset.wsCam);
      };
    });
    const wsSpinBtn = document.getElementById('btn-ws-spin');
    if (wsSpinBtn) wsSpinBtn.onclick = () => { this.audio.playClick(); this.toggleWorkshopSpin(); };

    // Live 3D Indian HSRP RTO Number Plate Customizer
    const plateInp = document.getElementById('ws-plate-input');
    const platePresetsEl = document.getElementById('ws-plate-presets');
    const syncPlatePresetChips = (txt) => {
      if (!platePresetsEl) return;
      platePresetsEl.querySelectorAll('.chip-btn').forEach((c) => {
        c.classList.toggle('active', c.dataset.platePreset === txt);
      });
    };
    if (plateInp) {
      plateInp.oninput = () => {
        this.vehicle.updateNumberPlateText(plateInp.value);
        this.save.equipped.numberPlate = this.vehicle.upgrades.numberPlate;
        this._persistSave();
        syncPlatePresetChips(this.vehicle.upgrades.numberPlate);
      };
      plateInp.onfocus = () => {
        if (this.mode === 'workshop') this.focusWorkshopCamera('front');
      };
    }
    if (platePresetsEl) {
      platePresetsEl.innerHTML = '';
      for (const preset of INDIAN_RTO_PRESETS) {
        const b = document.createElement('button');
        b.className = 'chip-btn' + ((this.save.equipped.numberPlate || 'KA 01 EX 4040') === preset ? ' active' : '');
        b.dataset.platePreset = preset;
        b.textContent = preset;
        b.onclick = () => {
          this.audio.playClick();
          this.vehicle.updateNumberPlateText(preset);
          this.save.equipped.numberPlate = this.vehicle.upgrades.numberPlate;
          if (plateInp) plateInp.value = this.vehicle.upgrades.numberPlate;
          syncPlatePresetChips(this.vehicle.upgrades.numberPlate);
          this._persistSave();
          this.focusWorkshopCamera('front');
          this.showToast(`RTO PLATE: ${this.vehicle.upgrades.numberPlate}`);
        };
        platePresetsEl.appendChild(b);
      }
    }

    // Live Customizer Inputs (wired once for buttery 60 FPS dragging without DOM rebuild!)
    const pPick = document.getElementById('ws-custom-paint');
    if (pPick) {
      pPick.oninput = () => {
        this.vehicle.upgrades.paint = 'custom';
        this.vehicle.upgrades.customPaintHex = pPick.value;
        this.save.equipped.paint = 'custom';
        this.save.equipped.customPaintHex = pPick.value;
        this.vehicle.applyUpgrades();
        this._persistSave();
        document.querySelectorAll('#ws-paints .swatch-btn').forEach((b) => b.classList.remove('active'));
      };
    }
    const aPick = document.getElementById('ws-custom-accent');
    if (aPick) {
      aPick.oninput = () => {
        this.vehicle.upgrades.accentHex = aPick.value;
        this.save.equipped.accentHex = aPick.value;
        this.vehicle.applyUpgrades();
        this._persistSave();
        document.querySelectorAll('#ws-accents .swatch-btn').forEach((b) => b.classList.remove('active'));
      };
    }
    const bindSlider = (id, applyFn) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.oninput = () => {
        applyFn(Number(el.value));
        this.vehicle.applyUpgrades();
        this._persistSave();
        this._syncWorkshopReadouts();
      };
    };
    bindSlider('ws-slider-lift', (cm) => {
      const v = cm / 100;
      this.vehicle.upgrades.customLift = v;
      this.save.equipped.customLift = v;
    });
    bindSlider('ws-slider-tire', (pct) => {
      const v = pct / 100;
      this.vehicle.upgrades.tireScale = v;
      this.save.equipped.tireScale = v;
    });
    bindSlider('ws-slider-stance', (cm) => {
      const v = cm / 100;
      this.vehicle.upgrades.trackStance = v;
      this.save.equipped.trackStance = v;
    });
    bindSlider('ws-slider-tint', (pct) => {
      const v = pct / 100;
      this.vehicle.upgrades.windowTint = v;
      this.save.equipped.windowTint = v;
    });

    const resetBtn = document.getElementById('btn-ws-reset');
    if (resetBtn) {
      resetBtn.onclick = () => {
        this.audio.playClick();
        const curVeh = this.vehicle.vehicleId;
        const fresh = this._defaultEquipped();
        fresh.vehicleId = curVeh;
        Object.assign(this.vehicle.upgrades, fresh);
        Object.assign(this.save.equipped, fresh);
        this.vehicle.applyUpgrades();
        this._persistSave();
        this._renderWorkshopPanel();
        this.focusWorkshopCamera('overview');
        this.showToast('CUSTOM BUILD RESET TO STOCK');
      };
    }

    // 4 Playable Expedition Contract Chips (Lobby Selector + In-Drive Pause Menu Switcher)
    const lobbyMissions = document.getElementById('lobby-missions');
    const menuMissions = document.getElementById('menu-missions');
    for (const m of EXPEDITION_MISSIONS) {
      if (lobbyMissions) {
        const b = document.createElement('button');
        b.className = 'chip-btn' + (this.activeMissionId === m.id ? ' active' : '');
        b.dataset.missionId = m.id;
        b.textContent = m.shortName;
        b.title = m.desc;
        b.onclick = () => {
          this.audio.init();
          this.audio.playClick();
          this.selectMission(m.id);
        };
        lobbyMissions.appendChild(b);
      }
      if (menuMissions) {
        const b = document.createElement('button');
        b.className = 'chip-btn' + (this.activeMissionId === m.id ? ' active' : '');
        b.dataset.missionId = m.id;
        b.textContent = m.shortName;
        b.title = m.desc;
        b.onclick = () => {
          this.audio.init();
          this.audio.playClick();
          this.enterDriving(false, m.id);
          this.showToast(`CONTRACT STARTED: ${m.title}`);
        };
        menuMissions.appendChild(b);
      }
    }

    // Modern 4x4 Fleet Selector in Lobby
    const vehRow = document.getElementById('lobby-vehicles');
    if (vehRow) {
      for (const v of VEHICLE_CATALOG) {
        const btn = document.createElement('button');
        btn.className = 'chip-btn' + (this.vehicle.vehicleId === v.id ? ' active' : '');
        btn.dataset.vehicleId = v.id;
        btn.textContent = v.shortName;
        btn.title = v.subtitle;
        btn.onclick = () => {
          this.audio.init();
          this.audio.playClick();
          this.selectVehicle(v.id);
        };
        vehRow.appendChild(btn);
      }
    }

    // Character outfit customizer in Lobby
    const outfitRow = document.getElementById('lobby-outfits');
    for (const o of CHARACTER_OUTFITS) {
      const btn = document.createElement('button');
      btn.className = 'chip-btn' + (this.save.outfit === o.id ? ' active' : '');
      btn.textContent = o.name;
      btn.onclick = () => {
        this.audio.playClick();
        this.save.outfit = o.id;
        this.campShop.setCharacterOutfit(o.id);
        this._persistSave();
        outfitRow.querySelectorAll('.chip-btn').forEach((c) => c.classList.remove('active'));
        btn.classList.add('active');
      };
      outfitRow.appendChild(btn);
    }
  }

  recoverVehicle() {
    let z = Math.max(2.0, Math.min(332.0, this.vehicle.pos.z - 2.0));
    // Pick a clean obstacle-free trail centerline position (never drops rig on top of a boulder or tree!)
    const isBlocked = (tx, tz) => {
      for (const r of ROCK_OBSTACLES) {
        const rx = trailCenterX(r.z) + r.lat;
        if (Math.hypot(tx - rx, tz - r.z) < r.r + 1.8) return true;
      }
      if (this.world?.solidColliders) {
        for (const c of this.world.solidColliders) {
          if (Math.hypot(tx - c.x, tz - c.z) < c.r + 2.0) return true;
        }
      }
      return false;
    };
    let rx = trailCenterX(z);
    for (let step = 0; step < 8 && isBlocked(rx, z); step++) {
      z = Math.max(2.0, z - 2.0);
      rx = trailCenterX(z);
    }
    this.vehicle.placeAt(rx, z);
    // Emergency jerrycan recovery prevents permanent fuel-starvation soft-lock!
    if (this.vehicle.fuel < 0.25) this.vehicle.fuel = 0.25;
    this._snapChaseCamera();
    this._renderMinimap();
    this.showToast('RECOVERED TO CLEAR TRAIL');
  }

  _updateDrivingCamera(dt) {
    // Dynamic BGMI/automotive speed-FOV surge during Turbo Boost!
    const targetFov = this._fovForCamMode(this.camMode) + (this.vehicle.boostActive ? 5.0 : 0.0);
    if (Math.abs(this.camera.fov - targetFov) > 0.08) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, (dt || 0.016) * 7.5);
      this.camera.updateProjectionMatrix();
    }

    if (this.camMode === 'orbit') {
      const tgt = this.vehicle.pos.clone().add(new THREE.Vector3(0, 1.15, 0));
      const delta = tgt.clone().sub(this.orbit.target);
      this.orbit.target.copy(tgt);
      this.camera.position.add(delta);
      this.orbit.update();
      return;
    }

    if (this.camMode === 'fpp') {
      this.vehicle.getCockpitCameraPose(this.camPos, this.camLook);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    if (this.camMode === 'bonnet') {
      this.vehicle.getBonnetCameraPose(this.camPos, this.camLook);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    if (this.camMode === 'bumper') {
      this.vehicle.getBumperCameraPose(this.camPos, this.camLook);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    if (this.camMode === 'wheel') {
      this.vehicle.getWheelCameraPose(this.camPos, this.camLook);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    if (this.camMode === 'drone') {
      // Tactical Elevated 45-degree Scout-Drone Overhead POV for spotting mud ruts, rocks & river depth!
      const back = new THREE.Vector3(-Math.sin(this.vehicle.yaw), 0, -Math.cos(this.vehicle.yaw));
      const desired = this.vehicle.pos.clone().addScaledVector(back, 11.2).add(new THREE.Vector3(0, 10.6, 0));
      const groundAtCam = sampleTerrain(desired.x, desired.z).height + 3.5;
      if (desired.y < groundAtCam) desired.y = groundAtCam;
      this.camPos.lerp(desired, Math.min(1, dt * 5.0));
      const desiredLook = this.vehicle.pos.clone().addScaledVector(back, -5.5).add(new THREE.Vector3(0, 0.8, 0));
      this.camLook.lerp(desiredLook, Math.min(1, dt * 7.0));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    // Smooth Speed-Sensitive Third-Person Chase / Wide Scenic Camera with Terrain Collision Avoidance!
    const isWide = this.camMode === 'tppFar';
    const speedFactor = Math.min(1, Math.abs(this.vehicle.speedMps) / 18);
    const dist = (isWide ? 9.1 : 6.2) + speedFactor * (isWide ? 1.55 : 1.15);
    const height = (isWide ? 3.55 : 2.45) + speedFactor * 0.28;
    const back = new THREE.Vector3(-Math.sin(this.vehicle.yaw), 0, -Math.cos(this.vehicle.yaw));
    const desired = this.vehicle.pos.clone().addScaledVector(back, dist).add(new THREE.Vector3(0, height, 0));

    // Terrain & boulder clearance collision avoidance so camera NEVER clips through the ground!
    const groundAtCam = sampleTerrain(desired.x, desired.z).height + 1.15;
    if (desired.y < groundAtCam) desired.y = groundAtCam;

    this.camPos.lerp(desired, Math.min(1, dt * 6.5));
    const desiredLook = this.vehicle.pos.clone().add(new THREE.Vector3(0, isWide ? 1.65 : 1.32, 0)).addScaledVector(back, isWide ? -3.2 : -2.0);
    this.camLook.lerp(desiredLook, Math.min(1, dt * 8.5));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  _bearingArrowTo(tx, tz) {
    const targetYaw = Math.atan2(tx - this.vehicle.pos.x, tz - this.vehicle.pos.z);
    let delta = targetYaw - this.vehicle.yaw;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    // Vehicle yaw: +delta = target is to the left (CCW), -delta = target is to the right (CW)
    const arrows = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'];
    const idx = ((Math.round(delta / (Math.PI / 4)) % 8) + 8) % 8;
    return arrows[idx];
  }

  _renderCompass(targetX = null, targetZ = null) {
    const canvas = document.getElementById('hud-compass');
    if (!canvas || !this.vehicle) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w * 0.5;
    ctx.clearRect(0, 0, w, h);

    // Three.js RHS: +Z = North (0°), -X = East (90°), -Z = South (180°), +X = West (270°)
    const headingDeg = (((-this.vehicle.yaw * 180 / Math.PI) % 360) + 360) % 360;
    const spanDeg = 140;
    const pxPerDeg = w / spanDeg;

    const CARDINALS = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    const startDeg = Math.floor((headingDeg - spanDeg * 0.55) / 5) * 5;
    const endDeg = Math.ceil((headingDeg + spanDeg * 0.55) / 5) * 5;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let deg = startDeg; deg <= endDeg; deg += 5) {
      const x = cx + (deg - headingDeg) * pxPerDeg;
      if (x < 6 || x > w - 6) continue;
      const norm = ((deg % 360) + 360) % 360;
      const fade = 1 - Math.min(1, Math.abs(x - cx) / (w * 0.5)) * 0.72;

      const isMajor = (norm % 15) === 0;
      const cardinal = CARDINALS[norm];
      ctx.strokeStyle = cardinal ? `rgba(242, 169, 46, ${fade.toFixed(2)})` : `rgba(222, 209, 182, ${(fade * (isMajor ? 0.65 : 0.30)).toFixed(2)})`;
      ctx.lineWidth = cardinal ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(x, h - 1);
      ctx.lineTo(x, h - (cardinal ? 7 : (isMajor ? 5 : 3)));
      ctx.stroke();

      if (cardinal) {
        ctx.font = norm === 0 ? '900 10px Inter, sans-serif' : '800 9px Inter, sans-serif';
        ctx.fillStyle = norm === 0 ? `rgba(242, 169, 46, ${fade.toFixed(2)})` : `rgba(235, 224, 200, ${fade.toFixed(2)})`;
        ctx.fillText(cardinal, x, 11);
      } else if (isMajor && (norm % 30) === 0) {
        ctx.font = '700 8px Inter, sans-serif';
        ctx.fillStyle = `rgba(182, 194, 186, ${(fade * 0.85).toFixed(2)})`;
        ctx.fillText(String(norm), x, 11);
      }
    }

    // Active Objective Diamond Marker (Checkpoint or Supply Crate)
    if (targetX !== null && targetZ !== null) {
      const targetYaw = Math.atan2(targetX - this.vehicle.pos.x, targetZ - this.vehicle.pos.z);
      const targetDeg = (((-targetYaw * 180 / Math.PI) % 360) + 360) % 360;
      let dDeg = targetDeg - headingDeg;
      while (dDeg > 180) dDeg -= 360;
      while (dDeg < -180) dDeg += 360;
      const mx = Math.max(10, Math.min(w - 10, cx + dDeg * pxPerDeg));
      ctx.save();
      ctx.translate(mx, h - 5);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#ffd452';
      ctx.strokeStyle = '#121719';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-3.2, -3.2, 6.4, 6.4);
      ctx.strokeRect(-3.2, -3.2, 6.4, 6.4);
      ctx.restore();
    }

    // BGMI Top-Center Amber Heading Caret
    ctx.fillStyle = '#f2a92e';
    ctx.beginPath();
    ctx.moveTo(cx, 6);
    ctx.lineTo(cx - 4.2, 0.5);
    ctx.lineTo(cx + 4.2, 0.5);
    ctx.closePath();
    ctx.fill();
  }

  _renderMinimap() {
    const canvas = document.getElementById('hud-minimap');
    if (!canvas || !this.vehicle || !this.world) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const wrap = document.getElementById('hud-minimap-wrap');
    const expanded = wrap?.classList.contains('expanded');
    // Span: +/-85m normal, +/-145m expanded
    const halfSpanM = expanded ? 145 : 85;
    const scale = (w * 0.5) / halfSpanM;
    const vx = this.vehicle.pos.x;
    const vz = this.vehicle.pos.z;
    // North-up (+Z = UP, +X = LEFT in Three.js RHS looking along +Z)
    const toX = (wx) => cx - (wx - vx) * scale;
    const toY = (wz) => cy - (wz - vz) * scale;

    // 1. Tactical charcoal-forest topo background
    ctx.fillStyle = '#121a18';
    ctx.fillRect(0, 0, w, h);

    // 2. Subtle range rings & compass hairlines
    ctx.strokeStyle = 'rgba(130, 158, 138, 0.14)';
    ctx.lineWidth = 1;
    for (const r of [w * 0.22, w * 0.42]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx, 4); ctx.lineTo(cx, h - 4);
    ctx.moveTo(4, cy); ctx.lineTo(w - 4, cy);
    ctx.stroke();

    // 3. River crossing band across z = 107..135
    const rTop = toY(135);
    const rBot = toY(107);
    if (rBot >= 0 && rTop <= h) {
      ctx.fillStyle = 'rgba(42, 138, 168, 0.28)';
      ctx.fillRect(0, rTop, w, Math.max(2, rBot - rTop));
    }

    // 4. Winding Highlands trail spline color-coded by hazard sector
    const zMin = Math.max(-10, Math.floor((vz - halfSpanM - 10) / 4) * 4);
    const zMax = Math.min(332, Math.ceil((vz + halfSpanM + 10) / 4) * 4);
    ctx.lineCap = 'round';
    ctx.lineWidth = expanded ? 3.5 : 5.0;
    for (let z = zMin; z < zMax; z += 4) {
      const z2 = Math.min(332, z + 4);
      let col = 'rgba(214, 198, 162, 0.65)';
      if (z >= 40 && z <= 68) col = 'rgba(138, 92, 52, 0.85)';         // Mud Pit
      else if (z >= 72 && z <= 98) col = 'rgba(155, 162, 166, 0.78)';  // Rocky Pass
      else if (z >= 106 && z <= 136) col = 'rgba(84, 192, 224, 0.88)'; // River Ford
      else if (z >= 158 && z <= 185) col = 'rgba(217, 136, 52, 0.92)'; // Timber Bridge
      else if (z >= 285) col = 'rgba(108, 186, 128, 0.85)';            // Eagle's Peak
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.moveTo(toX(trailCenterX(z)), toY(z));
      ctx.lineTo(toX(trailCenterX(z2)), toY(z2));
      ctx.stroke();
    }

    // 5. Active Checkpoints (amber rings) & Reached Checkpoints (sage green dots)
    for (const cp of this.world.checkpoints) {
      if (!cp.active) continue;
      const px = toX(cp.x);
      const py = toY(cp.z);
      if (px < -8 || px > w + 8 || py < -8 || py > h + 8) continue;
      if (cp.reached) {
        ctx.fillStyle = '#5eb878';
        ctx.beginPath();
        ctx.arc(px, py, 3.0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#f2a238';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 4.8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffd178';
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 6. Hidden Supply Crates / Relics (bright gold diamonds when uncollected!)
    if (this.world.discoveryCrates) {
      for (const cr of this.world.discoveryCrates) {
        const px = toX(cr.x);
        const py = toY(cr.z);
        if (px < -8 || px > w + 8 || py < -8 || py > h + 8) continue;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = cr.collected ? 'rgba(94, 184, 120, 0.55)' : '#ffd452';
        ctx.fillRect(-3.2, -3.2, 6.4, 6.4);
        ctx.restore();
      }
    }

    // 7. Live Directional Vehicle Chevron at Center
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-this.vehicle.yaw);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#d97a26';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -7.5);
    ctx.lineTo(-5.2, 5.5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(5.2, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // North indicator
    ctx.fillStyle = 'rgba(222, 209, 182, 0.75)';
    ctx.font = '800 9px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', cx, 11);
  }

  _updateHUD(dt) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) document.getElementById('toast-banner').classList.remove('show');
    }
    if (this.mode !== 'driving') return;

    const m = this.getActiveMission();
    const activeSim = !this.menuOpen && !this.resultsOpen && !this.missionCompleted && !this.missionFailed;
    if (activeSim) {
      this.expeditionTime += dt;
    }

    // Timed Expedition Contract Countdown & Fail Check
    const timerEl = document.getElementById('hud-timer');
    if (timerEl) {
      if (m.timeLimitSec > 0) {
        if (activeSim) {
          this.missionTimeLeft = Math.max(0, this.missionTimeLeft - dt);
        }
        const tMins = Math.floor(this.missionTimeLeft / 60);
        const tSecs = Math.floor(this.missionTimeLeft % 60);
        timerEl.textContent = `${String(tMins).padStart(2, '0')}:${String(tSecs).padStart(2, '0')}`;
        timerEl.classList.remove('hidden');
        timerEl.classList.toggle('urgent', this.missionTimeLeft <= 15);
        if (this.missionTimeLeft <= 0 && !this.missionCompleted && !this.missionFailed) {
          this.missionFailed = true;
          this.showToast('TIME EXPIRED · MISSION FAILED');
          this.setResultsModalOpen(true, true);
        }
      } else {
        timerEl.classList.add('hidden');
        timerEl.classList.remove('urgent');
      }
    }

    const kmh = Math.round(Math.abs(this.vehicle.speedMps) * 3.6);
    document.getElementById('hud-speed').textContent = String(kmh).padStart(2, '0');
    document.getElementById('hud-gear').textContent = this.vehicle.gear < 0 ? 'R' : (this.vehicle.lowRange4L ? `L${this.vehicle.gear}` : `D${this.vehicle.gear}`);
    document.getElementById('hud-rpm-fill').style.width = `${Math.min(100, ((this.vehicle.rpm - 750) / 4850) * 100)}%`;
    document.getElementById('hud-fuel-fill').style.width = `${Math.round(this.vehicle.fuel * 100)}%`;

    const hullFill = document.getElementById('hud-hull-fill');
    if (hullFill) {
      const hp = Math.min(this.vehicle.hullIntegrity ?? 1, this.vehicle.engineHealth ?? 1);
      hullFill.style.width = `${Math.round(hp * 100)}%`;
      hullFill.classList.toggle('warn', hp < 0.60 && hp >= 0.35);
      hullFill.classList.toggle('crit', hp < 0.35);
    }

    const boostFill = document.getElementById('hud-boost-fill');
    if (boostFill) {
      boostFill.style.width = `${Math.round((this.vehicle.boostHeat || 0) * 100)}%`;
      boostFill.classList.toggle('overheat', !!this.vehicle.boostOverheated);
    }
    const boostBtn = document.getElementById('btn-boost');
    if (boostBtn) {
      boostBtn.classList.toggle('active', !!this.vehicle.boostActive);
      boostBtn.classList.toggle('boosting', !!this.vehicle.boostActive);
      boostBtn.classList.toggle('overheat', !!this.vehicle.boostOverheated);
    }
    const boostVig = document.getElementById('boost-vignette');
    if (boostVig) boostVig.classList.toggle('on', !!this.vehicle.boostActive && this.mode === 'driving');

    // Dynamic Brake / Reverse Pedal Label & Glow
    const brakeBtn = document.getElementById('ctrl-brake');
    const brakeLbl = document.getElementById('ctrl-brake-lbl');
    const isReversing = this.vehicle.gear < 0;
    if (brakeBtn) brakeBtn.classList.toggle('reversing', isReversing);
    if (brakeLbl) brakeLbl.textContent = isReversing ? 'REVERSE' : 'BRAKE / REV';

    // Smart Contextual Off-Road Driving Tips + Pulsing Button Hints
    const tipEl = document.getElementById('hud-smart-tip');
    const b4l = document.getElementById('btn-4l');
    const bPsi = document.getElementById('btn-psi');
    const bWinch = document.getElementById('btn-winch');
    const bLights = document.getElementById('btn-lights');
    if (tipEl) {
      const inMud = (this.vehicle.currentSurface === 'Mud' || this.vehicle.currentSurface === 'WetMud');
      const needsMudHelp = inMud && this.input.throttle > 0.25 && Math.abs(this.vehicle.speedMps) < 4.5 && (!this.vehicle.lowRange4L || !this.vehicle.airedDown18Psi);
      const needsWinchHelp = (this.vehicle.stuckTimer || 0) > 1.8 && !this.vehicle.winchActive;
      const lightsOn = (this.vehicle.headlightMode > 0) || !!this.vehicle.headlightsOn;
      const needsNightLight = (this.weatherKey === 'night') && !lightsOn;
      const needsRepair = Math.min(this.vehicle.hullIntegrity ?? 1, this.vehicle.engineHealth ?? 1) < 0.50 && this.repairKits > 0;

      let tipText = '';
      if (needsMudHelp) tipText = 'TIP: ENGAGE 4×4 LOW OR MUD 18 PSI';
      else if (needsWinchHelp) tipText = 'TIP: TAP WINCH TO PULL FREE';
      else if (needsNightLight) tipText = 'TIP: TURN ON HEADLIGHT';
      else if (needsRepair) tipText = 'TIP: HULL DAMAGED — OPEN MENU TO REPAIR';

      if (tipText) {
        tipEl.textContent = tipText;
        tipEl.classList.remove('hidden');
      } else {
        tipEl.classList.add('hidden');
      }
      if (b4l) b4l.classList.toggle('tip-pulse', needsMudHelp && !this.vehicle.lowRange4L);
      if (bPsi) bPsi.classList.toggle('tip-pulse', needsMudHelp && !this.vehicle.airedDown18Psi);
      if (bWinch) bWinch.classList.toggle('tip-pulse', !needsMudHelp && needsWinchHelp);
      if (bLights) bLights.classList.toggle('tip-pulse', !needsMudHelp && !needsWinchHelp && needsNightLight);
    }

    // Sync Virtual Steering Wheel graphic when driving with keyboard
    if (this.steerMode === 'wheel' && !this._wheelDragging) {
      const wheelSvg = document.getElementById('wheel-svg');
      if (wheelSvg) wheelSvg.style.transform = `rotate(${(-this.input.steer * 135).toFixed(1)}deg)`;
    }

    // 4-Wheel Live Traction Wireframe Pips + Pitch/Roll Inclinometer
    for (let i = 0; i < 4; i++) {
      const dot = document.getElementById(`w-dot-${i}`);
      const ws = this.vehicle.wheelState[i];
      if (!dot || !ws) continue;
      dot.classList.toggle('air', !ws.grounded);
      dot.classList.toggle('water', ws.grounded && (ws.surface === 'Water' || this.vehicle.submergedDepth > 0.12));
      dot.classList.toggle('slip', ws.grounded && ws.surface !== 'Water' && ws.slip > 0.45);
    }
    const incEl = document.getElementById('hud-incline');
    if (incEl) {
      const pDeg = Math.round(this.vehicle.pitch * 57.3);
      const rDeg = Math.round(this.vehicle.roll * 57.3);
      incEl.textContent = `${pDeg >= 0 ? '+' : ''}${pDeg}° / ${rDeg >= 0 ? '+' : ''}${rDeg}°`;
      incEl.classList.toggle('steep', Math.abs(pDeg) > 16 || Math.abs(rDeg) > 16);
    }

    document.getElementById('hud-zone').textContent = this.vehicle.currentZone.toUpperCase();
    document.getElementById('hud-surface').textContent = (SURFACE_PHYSICS[this.vehicle.currentSurface]?.label || 'DIRT');
    document.getElementById('hud-fps').textContent = `${this.currentFps} FPS`;

    // Hidden 3D Supply Crate / Relic Discovery Progression (Active in ALL Missions!)
    if (this.world.discoveryCrates) {
      for (const cr of this.world.discoveryCrates) {
        if (!cr.collected && Math.hypot(this.vehicle.pos.x - cr.x, this.vehicle.pos.z - cr.z) < 5.4) {
          cr.collected = true;
          cr.halo.material = cr.doneHaloMat;
          cr.beacon.visible = false;
          this.save.discoveredRelics[cr.id] = true;
          this.missionRelicsCollected++;
          this.save.credits += 120;
          this.repairKits = Math.min(3, this.repairKits + 1);
          this._syncRepairButton();
          this._awardXp(80);
          this._persistSave();
          this.audio.playDiscoveryChime();
          this._vibrate(30);
          this.showToast(`★ SUPPLY CRATE FOUND: ${cr.name} · +120 CR · +1 REPAIR KIT`);
          this.pushEvent(`★ CRATE: ${cr.name} · +120 CR`, 'good');

          if (m.type === 'relics' && this.missionRelicsCollected >= (m.relicGoal || 3) && !this.missionCompleted && !this.missionFailed) {
            this.missionCompleted = true;
            this.save.completedMissions[m.id] = true;
            this.save.credits += m.rewardCr;
            this._awardXp(m.rewardXp);
            this._persistSave();
            this._syncModeUI();
            this.showToast(`${m.title} COMPLETE · +${m.rewardCr} CR`);
            this.setResultsModalOpen(true, false);
          }
        }
      }
      const totalRelics = this.world.discoveryCrates.length;
      const foundRelics = Object.keys(this.save.discoveredRelics || {}).length;
      const relEl = document.getElementById('hud-relics');
      if (relEl) relEl.textContent = `CRATES ${foundRelics}/${totalRelics}`;
    }

    // Mission Objective & Checkpoint Progression
    const objEl = document.getElementById('hud-objective');
    let objX = null, objZ = null;
    if (m.type === 'freeroam') {
      let nearest = null;
      let bestDist = Infinity;
      for (const cr of (this.world.discoveryCrates || [])) {
        if (cr.collected) continue;
        const d = Math.hypot(this.vehicle.pos.x - cr.x, this.vehicle.pos.z - cr.z);
        if (d < bestDist) { bestDist = d; nearest = cr; }
      }
      if (nearest) {
        objX = nearest.x; objZ = nearest.z;
        const arrow = this._bearingArrowTo(nearest.x, nearest.z);
        objEl.textContent = `${arrow} FREE EXPLORE · NEAREST CRATE ${Math.round(bestDist)} m`;
      } else {
        objEl.textContent = '★ FREE EXPLORE · ALL 5 CRATES DISCOVERED';
      }
    } else if (m.type === 'relics') {
      const goal = m.relicGoal || 3;
      let nearest = null;
      let bestDist = Infinity;
      for (const cr of (this.world.discoveryCrates || [])) {
        if (cr.collected) continue;
        const d = Math.hypot(this.vehicle.pos.x - cr.x, this.vehicle.pos.z - cr.z);
        if (d < bestDist) { bestDist = d; nearest = cr; }
      }
      if (!this.missionCompleted && nearest) {
        objX = nearest.x; objZ = nearest.z;
        const arrow = this._bearingArrowTo(nearest.x, nearest.z);
        objEl.textContent = `${arrow} CRATE ${this.missionRelicsCollected}/${goal} · ${Math.round(bestDist)} m`;
      } else {
        objEl.textContent = '★ CRATE HUNT COMPLETE · FREE EXPLORE';
      }
    } else {
      const activeIndices = m.checkpointIndices || [];
      let nextCp = null;
      let reachedCount = 0;
      for (const idx of activeIndices) {
        const cp = this.world.checkpoints[idx];
        if (!cp) continue;
        if (cp.reached) {
          reachedCount++;
          continue;
        }
        if (Math.hypot(this.vehicle.pos.x - cp.x, this.vehicle.pos.z - cp.z) < 7.5) {
          cp.reached = true;
          cp.flags.forEach((f) => { f.material = cp.doneMat; });
          reachedCount++;
          this.save.credits += 150;
          this.vehicle.fuel = Math.min(1.0, this.vehicle.fuel + 0.20);
          this._persistSave();
          this.audio.playClick();
          this._vibrate(25);
          this.showToast(`CHECKPOINT ${reachedCount}/${activeIndices.length} · +150 CR · +20% FUEL`);
          this.pushEvent(`✓ CHECKPOINT ${reachedCount}/${activeIndices.length} · +150 CR`, 'good');
          if (reachedCount >= activeIndices.length && !this.missionCompleted && !this.missionFailed) {
            this.missionCompleted = true;
            this.save.completedMissions[m.id] = true;
            this.save.credits += m.rewardCr;
            this._awardXp(m.rewardXp);
            this._persistSave();
            this._syncModeUI();
            this.showToast(`${m.title} COMPLETE · +${m.rewardCr} CR`);
            this.setResultsModalOpen(true, false);
          }
        } else if (!nextCp) {
          nextCp = cp;
        }
      }
      if (nextCp) {
        objX = nextCp.x; objZ = nextCp.z;
        const dist = Math.round(Math.hypot(this.vehicle.pos.x - nextCp.x, this.vehicle.pos.z - nextCp.z));
        const arrow = this._bearingArrowTo(nextCp.x, nextCp.z);
        objEl.textContent = `${arrow} CHECKPOINT ${reachedCount + 1}/${activeIndices.length} · ${dist} m`;
      } else {
        objEl.textContent = '★ EXPEDITION COMPLETE · FREE EXPLORE';
      }
    }

    // Refresh Live Top-Center 360° BGMI Compass Ribbon every 2 frames
    if ((this._compassCounter++ % 2) === 0) {
      this._renderCompass(objX, objZ);
    }

    // Refresh Live Top-Right Trail Map every 4 frames for crisp 60 FPS mobile performance
    if ((this._minimapCounter++ % 4) === 0) {
      this._renderMinimap();
    }
  }

  renderSingleFrame(dt = 0.016) {
    // BGMI-style real-time 3D cinematic intro pipeline
    if (this.mode === 'intro' && this.intro && this.intro.active) {
      this.intro.update(dt);
      this.campShop.update(dt);
      const focusAnchor = (this.intro.currentShotIdx === 0) ? this.camera.position : this.vehicle.pos;
      const invMat = this.vehicle.root.matrixWorld.clone().invert();
      this.lighting.update(dt, focusAnchor, invMat);
      this.audio.update(this.vehicle.rpm, 0, 0, this.intro.currentShotIdx === 2, this.intro.currentShotIdx === 1 || this.intro.currentShotIdx === 2);

      if (this.bloomPass.enabled) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
      this.lastSceneStats.triangles = this.renderer.info.render.triangles;
      this.lastSceneStats.calls = this.renderer.info.render.calls;
      return;
    }

    // Gather live keyboard + touch driving inputs (ZERO auto-throttle or auto-steer!)
    const kbSteer = (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) - (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0);
    const kbGas   = (this.keys['KeyW'] || this.keys['ArrowUp']) ? 1 : 0;
    const kbBrake = (this.keys['KeyS'] || this.keys['ArrowDown']) ? 1 : 0;
    const kbHB    = !!this.keys['Space'];
    const kbBoost = !!(this.keys['ShiftLeft'] || this.keys['ShiftRight']);

    this.input.steer = Math.abs(this.touchInput.steer) > 0.01 ? this.touchInput.steer : kbSteer;
    this.input.throttle = Math.max(this.touchInput.throttle, kbGas);
    this.input.brake = Math.max(this.touchInput.brake, kbBrake);
    this.input.handbrake = this.touchInput.handbrake || kbHB;
    this.input.boost = this.touchInput.boost || kbBoost;

    const isNight = (this.weatherKey === 'night') && (this.mode !== 'workshop');
    const rainVal = (this.mode === 'workshop') ? 0 : this.lighting.rainIntensity;
    const simPaused = this.menuOpen || this.resultsOpen || this.mode === 'photo';

    if (this.mode === 'driving') {
      if (!simPaused) {
        this.vehicle.stepPhysics(dt, this.input, rainVal, isNight);
      } else {
        this.vehicle._syncVisualTransform(0, isNight, false);
      }
      this._updateDrivingCamera(simPaused ? 0 : dt);
    } else if (this.mode === 'photo') {
      this.vehicle._syncVisualTransform(0, isNight, false);
      this.orbit.update();
    } else if (this.mode === 'lobby') {
      this.vehicle._syncVisualTransform(dt, isNight, false);
      this.orbit.update();
    } else if (this.mode === 'workshop') {
      this.vehicle._syncVisualTransform(dt, false, false);
      if (this.workshopSpinActive && dt > 0) {
        const off = this.camera.position.clone().sub(this.orbit.target);
        off.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.42);
        this.camera.position.copy(this.orbit.target).add(off);
      } else if (this.workshopLerpActive) {
        this.camera.position.lerp(this.workshopCamTargetPos, Math.min(1, dt * 6.0));
        this.orbit.target.lerp(this.workshopCamTargetLook, Math.min(1, dt * 6.0));
        if (this.camera.position.distanceTo(this.workshopCamTargetPos) < 0.04) this.workshopLerpActive = false;
      }
      this.orbit.update();
    }

    // Update animated world (with smart river planar reflection culling!), character, shadows & 3D rain
    this.world.update(simPaused ? 0 : dt, rainVal * 0.9 + 0.12, this.vehicle.pos, this.mode === 'workshop');
    this.campShop.update(simPaused ? 0 : dt);
    const invMat = this.vehicle.root.matrixWorld.clone().invert();
    this.lighting.update(simPaused ? 0 : dt, this.vehicle.pos, invMat);

    // Update Live Rear-View & Side Mirror RenderTarget ONLY when cockpit mirrors are actually visible!
    if (this.mode === 'driving' && this.camMode === 'fpp') {
      this.vehicle.updateLiveMirrors(this.renderer, this.qualityTier);
    }

    this.audio.update(this.vehicle.rpm, this.vehicle.speedMps, rainVal, this.camMode === 'fpp', this.mode === 'driving' && !simPaused);
    this._updateHUD(dt);

    if (this.bloomPass.enabled) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.lastSceneStats.triangles = this.renderer.info.render.triangles;
    this.lastSceneStats.calls = this.renderer.info.render.calls;
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    if (this.paused) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);

    this.fpsAccum += dt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    this.renderSingleFrame(dt);
  }
}

const app = new OffroadApp();
app.init().catch((err) => {
  console.error('[OFFROAD 3D INIT ERROR]', err);
  const st = document.getElementById('load-status');
  if (st) st.textContent = `INIT ERROR: ${err.message}`;
});
