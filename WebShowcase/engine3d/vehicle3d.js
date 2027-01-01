// OFFROAD: EXPEDITION — Real 3D Modern Off-Road Vehicle Fleet (Apex Scout 4x4, Raptor Pro 4x4, Titan Hauler HD),
// 6-DOF 4-Wheel Independent Suspension Physics, Deep User Customizer, Live RTT Mirrors, Rain Wipers & VFX.

import * as THREE from 'three';
import { sampleTerrain, sampleTerrainNormal, SURFACE_PHYSICS, WATER_LEVEL, trailCenterX, trailTangent } from './terrain.js?v=20261231a';

const TEX_BASE = '../Assets/_Project/Art/Textures/';
const VEH_BASE = '../Assets/_Project/Art/Vehicles/';

function loadTex(loader, path, isColor = false, repeat = 1) {
  const t = loader.load(path);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  if (repeat !== 1) t.repeat.set(repeat, repeat);
  t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

export const INDIAN_RTO_PRESETS = [
  'KA 01 EX 4040',
  'MH 12 GH 2026',
  'KL 07 MT 4444',
  'TN 09 OF 8888',
  'DL 04 4X 9999',
];

export const VEHICLE_CATALOG = [
  {
    id: 'scout',
    name: 'SAHYADRI SCOUT 4×4',
    shortName: 'SAHYADRI SCOUT',
    subtitle: 'COMPACT GHAT SUV · BALANCED 4×4',
    glb: 'trail_scout_4x4.glb',
    mass: 2150,
    baseTorque: 480,
    maxSpeed: 23.0,
    baseWheelRadius: 0.44,
    halfTrack: 0.84,
    axleZ: 1.34,
    cockpitY: 1.50,
    hoodY: 1.62,
    bumperZ: 2.38,
    rearPlateZ: -2.26,
    roofY: 2.02,
    frontLightZ: 2.16,
    frontLightX: 0.67,
  },
  {
    id: 'raptor',
    name: 'NILGIRI PRO 4×4',
    shortName: 'NILGIRI PRO',
    subtitle: 'WIDEBODY EXPEDITION PICKUP · HIGH TORQUE',
    glb: 'mountain_pro_4x4.glb',
    mass: 2380,
    baseTorque: 575,
    maxSpeed: 26.5,
    baseWheelRadius: 0.45,
    halfTrack: 0.90,
    axleZ: 1.48,
    cockpitY: 1.52,
    hoodY: 1.66,
    bumperZ: 2.54,
    rearPlateZ: -2.54,
    roofY: 2.04,
    frontLightZ: 2.32,
    frontLightX: 0.75,
  },
  {
    id: 'hauler',
    name: 'DECCAN TITAN 4×4',
    shortName: 'DECCAN TITAN',
    subtitle: 'ARMORED 4×4² CRAWLER · EXTREME CLEARANCE',
    glb: 'rock_hauler_hd.glb',
    mass: 2740,
    baseTorque: 660,
    maxSpeed: 21.5,
    baseWheelRadius: 0.47,
    halfTrack: 0.92,
    axleZ: 1.44,
    cockpitY: 1.61,
    hoodY: 1.74,
    bumperZ: 2.46,
    rearPlateZ: -2.44,
    roofY: 2.14,
    frontLightZ: 2.22,
    frontLightX: 0.70,
  },
];

export const PAINT_FINISHES = [
  { id: 'forest',     name: 'HIGHLAND OLIVE',  hex: 0x3b5234, metal: 0.30, rough: 0.24 },
  { id: 'sand',       name: 'SAHYADRI SAND',   hex: 0xa69474, metal: 0.22, rough: 0.28 },
  { id: 'graphite',   name: 'GRAPHITE SLATE',  hex: 0x2c3338, metal: 0.48, rough: 0.20 },
  { id: 'terracotta', name: 'LATERITE RUST',   hex: 0x8c3c24, metal: 0.35, rough: 0.26 },
  { id: 'glacier',    name: 'SUMMIT WHITE',    hex: 0xd4d8d4, metal: 0.16, rough: 0.22 },
  { id: 'cobalt',     name: 'MONSOON BLUE',    hex: 0x254866, metal: 0.46, rough: 0.20 },
  { id: 'amber',      name: 'BAJA AMBER',      hex: 0xc96b1c, metal: 0.38, rough: 0.22 },
  { id: 'obsidian',   name: 'STEALTH BLACK',   hex: 0x24292e, metal: 0.56, rough: 0.18 },
];

export const FINISH_TYPES = [
  { id: 'gloss',    name: 'GLOSS',    clearcoat: 1.0,  ccRough: 0.12, metalMult: 1.0,  roughOverride: 0.20 },
  { id: 'metallic', name: 'METALLIC', clearcoat: 0.92, ccRough: 0.16, metalMult: 1.8,  roughOverride: 0.24 },
  { id: 'satin',    name: 'SATIN',    clearcoat: 0.32, ccRough: 0.36, metalMult: 1.15, roughOverride: 0.44 },
  { id: 'matte',    name: 'MATTE',    clearcoat: 0.0,  ccRough: 0.85, metalMult: 0.35, roughOverride: 0.78 },
];

export const ACCENT_COLORS = [
  { id: 'crimson', name: 'CRIMSON',  hex: '#d83218' },
  { id: 'amber',   name: 'BAJA ORG', hex: '#eb861a' },
  { id: 'lime',    name: 'ACID GRN', hex: '#76c828' },
  { id: 'cyan',    name: 'GLACIER',  hex: '#20b6d8' },
  { id: 'gold',    name: 'GOLD',     hex: '#dca528' },
];

export const ENGINE_TUNES = [
  { id: 'stock',  name: 'TRAIL',     torqueMult: 1.00, speedMult: 1.00 },
  { id: 'stage1', name: 'STAGE 1',   torqueMult: 1.18, speedMult: 1.10 },
  { id: 'baja',   name: 'BAJA PRO',  torqueMult: 1.35, speedMult: 1.22 },
];

export const SUSPENSION_TUNES = [
  { id: 'soft',     name: 'SOFT CRAWL', springK: 31000, damperC: 5400 },
  { id: 'balanced', name: 'BALANCED',   springK: 38000, damperC: 6400 },
  { id: 'stiff',    name: 'BAJA STIFF', springK: 47000, damperC: 7600 },
];

export const RIM_FINISHES = [
  { id: 'gunmetal', name: 'FORGED GUNMETAL', hex: 0x42474a, metal: 0.88, rough: 0.28 },
  { id: 'bronze',   name: 'RALLY BRONZE',    hex: 0x7c5e3a, metal: 0.86, rough: 0.26 },
  { id: 'matteblk', name: 'MATTE BLACK',     hex: 0x1a1c1e, metal: 0.55, rough: 0.48 },
  { id: 'alloy',    name: 'MACHINED ALLOY',  hex: 0x9aa2a8, metal: 0.94, rough: 0.18 },
];

export class OffroadVehicle3D {
  constructor(scene, gltfLoader, textureLoader, world) {
    this.scene = scene;
    this.gltfLoader = gltfLoader;
    this.texLoader = textureLoader;
    this.world = world;

    this.root = new THREE.Group();
    this.root.name = 'TrailScout_VehicleRoot';
    scene.add(this.root);

    this.vehicleId = 'scout';
    this.spec = VEHICLE_CATALOG[0];
    this.modelCache = new Map();
    this.materialsReady = false;
    this.hoodMeshes = [];

    // 6-DOF 3D Rigid-Body Physical State (ZERO auto-steering, ZERO invisible trail centering!)
    this.pos = new THREE.Vector3(trailCenterX(0), 2.35, 0);
    this.vel = new THREE.Vector3(0, 0, 0);
    this.yaw = 0;
    this.pitch = 0;
    this.roll = 0;
    this.yawRate = 0;
    this.pitchRate = 0;
    this.rollRate = 0;

    // Drivetrain, Tires, Fuel, Thermal & Mechanical State
    this.mass = this.spec.mass;
    this.baseTorque = this.spec.baseTorque;
    this.maxSpeed = this.spec.maxSpeed;
    this.baseWheelRadius = this.spec.baseWheelRadius;
    this.wheelRadius = this.spec.baseWheelRadius;
    this.baseHalfTrack = this.spec.halfTrack;
    this.axleZ = this.spec.axleZ;
    this.baseRestTravel = 0.28;
    this.liftHeight = 0.0;
    this.steerAngle = 0;
    this.wheelSpin = 0;
    this.rpm = 820;
    this.gear = 1;
    this._prevGear = 1;
    this.speedMps = 0;
    this.reverseHoldTimer = 0;
    this.onCollision = null;
    this.onFloodWarning = null;
    this.onGearShift = null;
    this.fuel = 1.0;
    this.hullIntegrity = 1.0;
    this.engineHealth = 1.0;
    this.floodTimer = 0;
    this._floodWarnCooldown = 0;
    this.engineTemp = 0.38;
    this.mudAmount = 0.12;
    this.wetness = 0.10;
    this.lowRange4L = false;
    this.diffLock = false;
    this.airedDown18Psi = false;
    this.headlightsOn = false;
    this.headlightMode = 0; // 0 = OFF, 1 = LOW BEAM, 2 = HIGH BEAM + ROOF LED BAR
    this.wipersOn = false;
    this.wiperPhase = 0;
    this.winchActive = false;
    this.winchAnchor = new THREE.Vector3();
    this.winchTension = 0;
    this.currentSurface = 'Dirt';
    this.currentZone = 'Highlands Basecamp';
    this.submergedDepth = 0;
    this.boostActive = false;
    this.boostHeat = 0;
    this.boostOverheated = false;
    this.stuckTimer = 0;

    this.wheelOffsets = [
      new THREE.Vector3( 0.84, 0.58,  1.34),
      new THREE.Vector3(-0.84, 0.58,  1.34),
      new THREE.Vector3( 0.84, 0.58, -1.34),
      new THREE.Vector3(-0.84, 0.58, -1.34),
    ];
    this.wheelState = this.wheelOffsets.map(() => ({
      compression: 0.50,
      grounded: true,
      worldContact: new THREE.Vector3(),
      surface: 'Dirt',
      slip: 0,
      dropY: 0.44,
    }));

    // Real 3D Workshop Upgrades & Deep User Customizer State!
    this.upgrades = {
      vehicleId: 'scout',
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
      numberPlate: 'KA 01 EX 4040',
      bumperHeavy: true,
      winch: true,
      snorkel: true,
      roofRack: true,
      lightBar: false,
      liftKit: false,
      mudTires: false,
    };

    this.nodes = {};
    this.paintUniforms = {
      uMudAmount: { value: 0.12 },
      uWetness: { value: 0.10 },
    };

    // Live Render-to-Texture Rear-View & Side Mirrors (ZERO blank grey mirrors!)
    this.mirrorRT = new THREE.WebGLRenderTarget(256, 128, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    });
    this.mirrorCamera = new THREE.PerspectiveCamera(62, 2.0, 0.3, 180);
    this.mirrorFrameCounter = 0;

    // Dynamic Windshield Rain-Droplet Mask wiped by 3D wiper blades!
    this.windshieldCanvas = document.createElement('canvas');
    this.windshieldCanvas.width = 256;
    this.windshieldCanvas.height = 128;
    this.windshieldCtx = this.windshieldCanvas.getContext('2d');
    this.windshieldTex = new THREE.CanvasTexture(this.windshieldCanvas);
    this.windshieldDrops = [];

    // Physics-Driven 3D Particle Pool
    this.particles = [];
    this.maxParticles = 140;
    this.particleGroup = new THREE.Group();
    scene.add(this.particleGroup);

    // Steel Hydraulic Winch Cable visual line
    const cableGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.winchLine = new THREE.Line(
      cableGeo,
      new THREE.LineBasicMaterial({ color: 0xe6b64c, linewidth: 2 })
    );
    this.winchLine.visible = false;
    this.winchLine.frustumCulled = false;
    scene.add(this.winchLine);
  }

  _makeInfotainmentTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0c1614';
    ctx.fillRect(0, 0, 512, 256);
    // Crisp dark topo contour grid
    ctx.strokeStyle = 'rgba(82, 194, 146, 0.24)';
    ctx.lineWidth = 2;
    for (let x = 24; x < 512; x += 48) { ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x, 244); ctx.stroke(); }
    for (let y = 24; y < 256; y += 48) { ctx.beginPath(); ctx.moveTo(12, y); ctx.lineTo(500, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(222, 209, 182, 0.32)';
    for (let r = 34; r <= 120; r += 28) {
      ctx.beginPath(); ctx.ellipse(180, 130, r * 1.3, r * 0.72, 0.2, 0, Math.PI * 2); ctx.stroke();
    }
    // Glowing amber trail route
    ctx.strokeStyle = '#e08a2e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(42, 224); ctx.bezierCurveTo(130, 165, 220, 150, 310, 62);
    ctx.stroke();
    // Right-side digital off-road telemetry card
    ctx.fillStyle = 'rgba(18, 28, 26, 0.90)';
    ctx.fillRect(334, 18, 162, 220);
    ctx.strokeStyle = '#52d197';
    ctx.lineWidth = 2;
    ctx.strokeRect(334, 18, 162, 220);
    ctx.fillStyle = '#52d197';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('TRAIL NAV', 352, 46);
    ctx.fillStyle = '#f0e6d2';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('4×4 ACTIVE', 352, 82);
    ctx.fillStyle = '#e08a2e';
    ctx.fillText('PITCH: 0°', 352, 118);
    ctx.fillText('ROLL:  0°', 352, 148);
    ctx.fillStyle = '#9ac8b4';
    ctx.font = '14px monospace';
    ctx.fillText('ELEV 1,420M', 352, 188);
    ctx.fillText('GPS LOCK OK', 352, 214);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  _initSharedMaterials() {
    if (this.materialsReady) return;
    this.materialsReady = true;

    const tTireAlb = loadTex(this.texLoader, TEX_BASE + 'tire_tread_albedo.png', true, 1);
    const tTireNrm = loadTex(this.texLoader, TEX_BASE + 'tire_tread_normal.png', false, 1);
    const tTireRgh = loadTex(this.texLoader, TEX_BASE + 'tire_tread_roughness.png', false, 1);
    const tTireAo  = loadTex(this.texLoader, TEX_BASE + 'tire_tread_ao.png', false, 1);

    const tLeathAlb = loadTex(this.texLoader, TEX_BASE + 'leather_dash_albedo.png', true, 4);
    const tLeathNrm = loadTex(this.texLoader, TEX_BASE + 'leather_dash_normal.png', false, 4);
    const tLeathRgh = loadTex(this.texLoader, TEX_BASE + 'leather_dash_roughness.png', false, 4);

    const tDashAlb  = loadTex(this.texLoader, TEX_BASE + 'dash_weathered_albedo.png', true, 2);
    const tDashNrm  = loadTex(this.texLoader, TEX_BASE + 'dash_weathered_normal.png', false, 2);
    const tDashRgh  = loadTex(this.texLoader, TEX_BASE + 'dash_weathered_roughness.png', false, 2);

    const tHoodAlb  = loadTex(this.texLoader, TEX_BASE + 'hood_expedition_albedo.png', true, 1);
    const tHoodNrm  = loadTex(this.texLoader, TEX_BASE + 'hood_expedition_normal.png', false, 1);
    const tHoodRgh  = loadTex(this.texLoader, TEX_BASE + 'hood_expedition_roughness.png', false, 1);
    [tHoodAlb, tHoodNrm, tHoodRgh].forEach((t) => {
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
    });

    const tMetalNrm = loadTex(this.texLoader, TEX_BASE + 'brushed_metal_normal.png', false, 3);
    const tMetalRgh = loadTex(this.texLoader, TEX_BASE + 'brushed_metal_roughness.png', false, 3);
    const tMudMask  = loadTex(this.texLoader, TEX_BASE + 'vehicle_mud_splatter.png', true, 1);

    const tGaugeSpd  = loadTex(this.texLoader, TEX_BASE + 'cockpit_gauge_speed.png', true, 1);
    const tGaugeRpm  = loadTex(this.texLoader, TEX_BASE + 'cockpit_gauge_rpm.png', true, 1);
    const tGaugeFuel = loadTex(this.texLoader, TEX_BASE + 'cockpit_gauge_fuel.png', true, 1);
    const tGaugeTmp  = loadTex(this.texLoader, TEX_BASE + 'cockpit_gauge_temp.png', true, 1);
    [tGaugeSpd, tGaugeRpm, tGaugeFuel, tGaugeTmp].forEach((t) => {
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
    });

    const injectMudWetnessShader = (mat, isHood = false) => {
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uMudTex = { value: tMudMask };
        shader.uniforms.uMudAmount = this.paintUniforms.uMudAmount;
        shader.uniforms.uWetness = this.paintUniforms.uWetness;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', `
            #include <common>
            varying vec3 vObjPos;
          `)
          .replace('#include <begin_vertex>', `
            #include <begin_vertex>
            vObjPos = position;
          `);
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `
            #include <common>
            uniform sampler2D uMudTex;
            uniform float uMudAmount;
            uniform float uWetness;
            varying vec3 vObjPos;
          `)
          .replace('#include <map_fragment>', `
            #include <map_fragment>
            vec2 mUv = vec2(fract(vObjPos.z * 0.34 + 0.5), clamp(1.0 - (vObjPos.y - 0.42) / 1.15, 0.0, 1.0));
            vec4 splat = texture2D(uMudTex, mUv);
            float hMask = ${isHood ? 'smoothstep(1.36, 1.04, vObjPos.y) * 0.45' : 'smoothstep(1.42, 0.62, vObjPos.y)'};
            float mudBlend = clamp(splat.a * hMask * uMudAmount * 2.3, 0.0, 0.92);
            vec3 mudCol = mix(vec3(0.11, 0.08, 0.05), vec3(0.06, 0.045, 0.03), uWetness);
            diffuseColor.rgb = mix(diffuseColor.rgb, mudCol, mudBlend);
          `)
          .replace('#include <roughnessmap_fragment>', `
            #include <roughnessmap_fragment>
            float hMaskR = smoothstep(1.40, 0.62, vObjPos.y);
            float wetSheen = mix(roughnessFactor, 0.10, uWetness * 0.55);
            roughnessFactor = mix(wetSheen, mix(0.84, 0.28, uWetness), clamp(hMaskR * uMudAmount * 1.4, 0.0, 0.85));
          `);
      };
    };

    this.bodyPaintMat = new THREE.MeshPhysicalMaterial({
      color: 0xd6d0be,
      metalness: 0.28,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      normalMap: tMetalNrm,
      normalScale: new THREE.Vector2(0.07, 0.07),
      envMapIntensity: 1.38,
    });
    injectMudWetnessShader(this.bodyPaintMat, false);

    this.hoodLiveryMat = new THREE.MeshPhysicalMaterial({
      map: tHoodAlb,
      normalMap: tHoodNrm,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: tHoodRgh,
      roughness: 0.38,
      metalness: 0.18,
      clearcoat: 0.78,
      clearcoatRoughness: 0.20,
      envMapIntensity: 1.28,
    });
    injectMudWetnessShader(this.hoodLiveryMat, true);

    this.rimMat = new THREE.MeshStandardMaterial({
      color: 0x42474a,
      metalness: 0.88,
      roughness: 0.26,
      normalMap: tMetalNrm,
      normalScale: new THREE.Vector2(0.22, 0.22),
      envMapIntensity: 1.45,
    });

    this.accentMat = new THREE.MeshStandardMaterial({
      color: 0xd83218,
      metalness: 0.42,
      roughness: 0.30,
      envMapIntensity: 1.25,
    });

    this.skidAluminumMat = new THREE.MeshStandardMaterial({
      color: 0xb6bcc2,
      metalness: 0.90,
      roughness: 0.28,
      normalMap: tMetalNrm,
      normalScale: new THREE.Vector2(0.28, 0.28),
      envMapIntensity: 1.35,
    });

    this.tireMat = new THREE.MeshStandardMaterial({
      map: tTireAlb,
      normalMap: tTireNrm,
      normalScale: new THREE.Vector2(1.5, 1.5),
      roughnessMap: tTireRgh,
      aoMap: tTireAo,
      roughness: 0.86,
      metalness: 0.02,
    });

    this.leatherMat = new THREE.MeshStandardMaterial({
      map: tLeathAlb,
      normalMap: tLeathNrm,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: tLeathRgh,
      roughness: 0.66,
      metalness: 0.0,
    });

    this.dashMetalMat = new THREE.MeshStandardMaterial({
      map: tDashAlb,
      normalMap: tDashNrm,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: tDashRgh,
      roughness: 0.62,
      metalness: 0.26,
      envMapIntensity: 0.85,
    });

    this.jerrycanMat = new THREE.MeshStandardMaterial({
      color: 0x8e2116,
      normalMap: tDashNrm,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.44,
      metalness: 0.28,
    });

    this.steelMat = new THREE.MeshStandardMaterial({
      color: 0x24282b,
      normalMap: tMetalNrm,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: tMetalRgh,
      roughness: 0.42,
      metalness: 0.78,
    });

    this.windowGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x10181d,
      transparent: true,
      opacity: 0.42,
      roughness: 0.06,
      metalness: 0.14,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.mirrorRT.texture.wrapS = THREE.RepeatWrapping;
    this.mirrorRT.texture.repeat.x = -1;
    this.mirrorRT.texture.offset.x = 1;
    this.mirrorMat = new THREE.MeshBasicMaterial({
      map: this.mirrorRT.texture,
      color: 0xdce4e8,
      side: THREE.DoubleSide,
    });

    this.windshieldMat = new THREE.MeshPhysicalMaterial({
      color: 0x9ab4be,
      transparent: true,
      opacity: 0.20,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      map: this.windshieldTex,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.headlightEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0xfff6e2,
      emissive: 0xffe8b8,
      emissiveIntensity: 0.4,
      roughness: 0.10,
    });
    this.drlEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      emissive: 0xdceeff,
      emissiveIntensity: 1.65,
      roughness: 0.08,
    });
    this.taillightEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0x8a100c,
      emissive: 0xe61a10,
      emissiveIntensity: 0.45,
      roughness: 0.16,
    });
    const infoTex = this._makeInfotainmentTexture();
    this.infotainmentMat = new THREE.MeshStandardMaterial({
      map: infoTex,
      emissiveMap: infoTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.82,
      roughness: 0.18,
      side: THREE.DoubleSide,
    });

    this.gaugeMats = [
      new THREE.MeshStandardMaterial({ map: tGaugeSpd, emissiveMap: tGaugeSpd, emissive: 0xffe8c2, emissiveIntensity: 0.42, roughness: 0.28, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ map: tGaugeRpm, emissiveMap: tGaugeRpm, emissive: 0xffe8c2, emissiveIntensity: 0.42, roughness: 0.28, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ map: tGaugeFuel, emissiveMap: tGaugeFuel, emissive: 0xffe8c2, emissiveIntensity: 0.42, roughness: 0.28, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ map: tGaugeTmp, emissiveMap: tGaugeTmp, emissive: 0xffe8c2, emissiveIntensity: 0.42, roughness: 0.28, side: THREE.DoubleSide }),
    ];

    // Grounded soft contact shadow decal directly beneath chassis
    const shCanvas = document.createElement('canvas');
    shCanvas.width = 128; shCanvas.height = 256;
    const sctx = shCanvas.getContext('2d');
    const sg = sctx.createRadialGradient(64, 128, 12, 64, 128, 96);
    sg.addColorStop(0, 'rgba(0,0,0,0.72)');
    sg.addColorStop(0.55, 'rgba(0,0,0,0.42)');
    sg.addColorStop(1, 'rgba(0,0,0,0.0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 128, 256);
    const shTex = new THREE.CanvasTexture(shCanvas);
    this.contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.65, 5.25),
      new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, opacity: 0.78 })
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.y = 0.04;
    this.root.add(this.contactShadow);

    this._setupParticlePool();
  }

  _bindMaterialsOnScene(sceneRoot) {
    const hoodMeshes = [];
    sceneRoot.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const mn = o.material ? o.material.name : '';
      if (mn === 'Mat_BodyPaint') o.material = this.bodyPaintMat;
      else if (mn === 'Mat_HoodLivery') { o.material = this.hoodLiveryMat; hoodMeshes.push(o); }
      else if (mn === 'Mat_AlloyRim') o.material = this.rimMat;
      else if (mn === 'Mat_TireRubber') o.material = this.tireMat;
      else if (mn === 'Mat_LeatherDark') o.material = this.leatherMat;
      else if (mn === 'Mat_DashPainted') o.material = this.dashMetalMat;
      else if (mn === 'Mat_JerrycanRed') o.material = this.jerrycanMat;
      else if (mn === 'Mat_SteelArmor' || mn === 'Mat_ChassisIron') o.material = this.steelMat;
      else if (mn === 'Mat_SkidAluminum') o.material = this.skidAluminumMat;
      else if (mn === 'Mat_BrakeCaliper' || mn === 'Mat_CoilSpring' || mn === 'Mat_ShackleRed') o.material = this.accentMat;
      else if (mn === 'Mat_MirrorGlass') { o.material = this.mirrorMat; o.castShadow = false; }
      else if (mn === 'Mat_WindshieldGlass') { o.material = this.windshieldMat; o.castShadow = false; }
      else if (mn === 'Mat_WindowGlass') { o.material = this.windowGlassMat; o.castShadow = false; }
      else if (mn === 'Mat_HeadlightEmissive') o.material = this.headlightEmissiveMat;
      else if (mn === 'Mat_DRLWhite') o.material = this.drlEmissiveMat;
      else if (mn === 'Mat_TaillightEmissive') o.material = this.taillightEmissiveMat;
      else if (mn === 'Mat_InfotainmentScreen') { o.material = this.infotainmentMat; o.castShadow = false; }
      else if (mn === 'Mat_GaugeSpeed') o.material = this.gaugeMats[0];
      else if (mn === 'Mat_GaugeRpm') o.material = this.gaugeMats[1];
      else if (mn === 'Mat_GaugeFuel') o.material = this.gaugeMats[2];
      else if (mn === 'Mat_GaugeTemp') o.material = this.gaugeMats[3];
    });
    return hoodMeshes;
  }

  async load(vehicleId = 'scout') {
    this._initSharedMaterials();
    await this.loadModel(vehicleId);
    this.placeAt(trailCenterX(0), 0, 0);
  }

  async loadModel(vehicleId = 'scout') {
    const spec = VEHICLE_CATALOG.find((v) => v.id === vehicleId) || VEHICLE_CATALOG[0];
    this.vehicleId = spec.id;
    this.spec = spec;
    this.upgrades.vehicleId = spec.id;

    // Detach previous active vehicle model cleanly (cached for instant re-switch!)
    if (this.model && this.model.parent === this.root) {
      this.root.remove(this.model);
    }

    let entry = this.modelCache.get(spec.id);
    if (!entry) {
      const gltf = await this.gltfLoader.loadAsync(VEH_BASE + spec.glb);
      const model = gltf.scene;
      const nodes = {};
      model.traverse((obj) => { if (obj.name) nodes[obj.name] = obj; });
      const hoodMeshes = this._bindMaterialsOnScene(model);
      entry = { model, nodes, hoodMeshes };
      this.modelCache.set(spec.id, entry);
    }

    this.model = entry.model;
    this.nodes = entry.nodes;
    this.hoodMeshes = entry.hoodMeshes;
    this.root.add(this.model);

    // Sync real physical parameters for this vehicle class!
    this.mass = spec.mass;
    this.baseTorque = spec.baseTorque;
    this.maxSpeed = spec.maxSpeed;
    this.baseWheelRadius = spec.baseWheelRadius;
    this.baseHalfTrack = spec.halfTrack;
    this.axleZ = spec.axleZ;

    this._setupHeadlights();
    this._setupNumberPlates();
    this._setupDriverCockpitDetails();
    this.applyUpgrades();
    this._syncVisualTransform(0.016, false, false);
  }

  _setupNumberPlates() {
    if (this.plateGroup && this.plateGroup.parent) {
      this.plateGroup.parent.remove(this.plateGroup);
    }
    if (!this.plateCanvas) {
      this.plateCanvas = document.createElement('canvas');
      this.plateCanvas.width = 256;
      this.plateCanvas.height = 64;
      this.plateCtx = this.plateCanvas.getContext('2d');
      this.plateTex = new THREE.CanvasTexture(this.plateCanvas);
      this.plateTex.colorSpace = THREE.SRGBColorSpace;
      this.plateTex.anisotropy = 4;
      this.plateFaceMat = new THREE.MeshStandardMaterial({ map: this.plateTex, roughness: 0.32, metalness: 0.18 });
      this.plateFrameMat = new THREE.MeshStandardMaterial({ color: 0x181c20, roughness: 0.65, metalness: 0.55 });
    }
    this.plateGroup = new THREE.Group();
    this.plateGroup.name = 'IndianRtoNumberPlates';
    const bodyRoot = this.nodes['Chassis_Body_Group'] || this.model;
    bodyRoot.add(this.plateGroup);

    const makePlate = (y, z, rotY, plateName) => {
      const grp = new THREE.Group();
      grp.name = plateName;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.135, 0.018), this.plateFrameMat);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.115), this.plateFaceMat);
      face.position.z = 0.010;
      grp.add(frame, face);
      grp.position.set(0, y, z);
      grp.rotation.y = rotY;
      return grp;
    };
    const fz = (this.spec.bumperZ || 2.38) + 0.015;
    const rz = (this.spec.rearPlateZ || -2.26) - 0.015;
    this.plateGroup.add(makePlate(0.54, fz, 0, 'NumberPlate_Front'));
    this.plateGroup.add(makePlate(0.58, rz, Math.PI, 'NumberPlate_Rear'));
    this.updateNumberPlateText(this.upgrades.numberPlate || 'KA 01 EX 4040');
  }

  updateNumberPlateText(text) {
    const clean = (String(text || 'KA 01 EX 4040').toUpperCase().replace(/[^A-Z0-9 -]/g, '').trim().slice(0, 14)) || 'KA 01 EX 4040';
    this.upgrades.numberPlate = clean;
    if (!this.plateCtx || !this.plateTex) return;
    const ctx = this.plateCtx;
    // Authentic Indian HSRP (High Security Registration Plate) styling!
    ctx.fillStyle = '#f4f6f4';
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#14181c';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 60);
    // Blue IND hologram strip on left
    ctx.fillStyle = '#164ea6';
    ctx.fillRect(4, 4, 28, 56);
    ctx.strokeStyle = '#90c2ff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(18, 22, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('IND', 18, 49);
    // Embossed black registration code
    ctx.fillStyle = '#101418';
    ctx.font = '900 28px "Inter", "Arial Narrow", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(clean, 144, 34, 206);
    this.plateTex.needsUpdate = true;
  }

  _setupDriverCockpitDetails() {
    if (this.driverHandsGroup && this.driverHandsGroup.parent) {
      this.driverHandsGroup.parent.remove(this.driverHandsGroup);
    }
    if (this.gearLeverGroup && this.gearLeverGroup.parent) {
      this.gearLeverGroup.parent.remove(this.gearLeverGroup);
    }

    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x24201c, roughness: 0.72, metalness: 0.10 });
    const knuckleMat = new THREE.MeshStandardMaterial({ color: 0x4a433b, roughness: 0.48, metalness: 0.22 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x9c6e4e, roughness: 0.76, metalness: 0.02 });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x3b4e34, roughness: 0.90, metalness: 0.02 });
    const knobMat = new THREE.MeshStandardMaterial({ color: 0x181c1e, roughness: 0.34, metalness: 0.48 });

    // 1. Sculpted 3D Gloved Expedition Driver Hands aligned to the ACTUAL 0.214m outer rim of SteeringWheel!
    const sw = this.nodes['SteeringWheel'];
    if (sw) {
      const hands = new THREE.Group();
      hands.name = 'DriverHands3D';
      for (const side of [-1, 1]) {
        const h = new THREE.Group();
        // Measured GLB SteeringWheel outer rim radius: 0.214m (min -0.233, max +0.233)
        h.position.set(side * 0.210, 0.012, 0.002);
        // Slightly tilt hand to hug the rim curve naturally at 9-and-3
        h.rotation.z = side * 0.08;

        // Rounded gloved palm & back-of-hand wrapping outer face of rim
        const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.036, 6, 10), gloveMat);
        palm.scale.set(0.88, 1.0, 1.15);
        palm.position.set(side * 0.010, 0.0, -0.010);
        // Carbon/leather knuckle guard ridge across back of glove
        const knuck = new THREE.Mesh(new THREE.CapsuleGeometry(0.010, 0.038, 5, 8), knuckleMat);
        knuck.position.set(side * 0.028, 0.006, -0.008);
        // Curled fingers gripping forward around the wheel rim (+Z)
        for (let fi = 0; fi < 4; fi++) {
          const fy = -0.022 + fi * 0.015;
          const fg = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.024, 4, 8), gloveMat);
          fg.rotation.x = Math.PI * 0.48;
          fg.position.set(-side * 0.006, fy, 0.022);
          h.add(fg);
        }
        // Thumb resting naturally along inner rim face
        const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.026, 4, 8), gloveMat);
        thumb.rotation.z = side * 0.65;
        thumb.position.set(-side * 0.014, 0.028, -0.012);
        // Subtle warm wrist band peeking between glove & sleeve
        const wristBand = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), skinMat);
        wristBand.scale.set(0.95, 1.0, 1.25);
        wristBand.position.set(side * 0.026, -0.034, -0.026);
        // Rounded olive jacket cuff sloping DOWNWARD & OUTWARD toward driver's elbow (never straight at camera!)
        const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.027, 0.14, 6, 10), sleeveMat);
        sleeve.rotation.order = 'XYZ';
        sleeve.rotation.set(0.68, -side * 0.30, -side * 0.56);
        sleeve.position.set(side * 0.072, -0.088, -0.078);

        h.add(palm, knuck, thumb, wristBand, sleeve);
        hands.add(h);
      }
      sw.add(hands);
      this.driverHandsGroup = hands;
    }

    // 2. Animated 3D Center-Console Gear Lever mounted cleanly below the dash line to the right of the gauges!
    const bodyRoot = this.nodes['Chassis_Body_Group'] || this.model;
    const refDashY = sw ? (sw.position.y - 0.04) : ((this.spec.cockpitY || 1.50) - 0.36);
    const gGrp = new THREE.Group();
    gGrp.name = 'CockpitGearLever3D';
    gGrp.position.set(-0.22, refDashY - 0.23, 0.24);

    const boot = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.068, 12), gloveMat);
    boot.position.y = 0.030;
    gGrp.add(boot);

    this.gearLeverPivot = new THREE.Group();
    this.gearLeverPivot.position.y = 0.036;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.155, 10), this.skidAluminumMat || knobMat);
    stalk.position.y = 0.078;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 12), knobMat);
    knob.scale.set(1.0, 1.15, 1.0);
    knob.position.y = 0.162;
    const capRing = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.007, 12), this.accentMat || knobMat);
    capRing.position.y = 0.186;
    this.gearLeverPivot.add(stalk, knob, capRing);
    gGrp.add(this.gearLeverPivot);

    bodyRoot.add(gGrp);
    this.gearLeverGroup = gGrp;
    this._gearLeverPitch = 0;
  }

  _setupHeadlights() {
    // Cleanly reparent/recreate SpotLights on active vehicle's Chassis_Body_Group
    if (this.lightRigGroup && this.lightRigGroup.parent) {
      this.lightRigGroup.parent.remove(this.lightRigGroup);
    }
    this.spotLights = [];
    this.lightRigGroup = new THREE.Group();
    const bodyRoot = this.nodes['Chassis_Body_Group'] || this.model;
    bodyRoot.add(this.lightRigGroup);

    const lx = this.spec.frontLightX || 0.67;
    const lz = this.spec.frontLightZ || 2.16;
    for (const side of [-1, 1]) {
      const spot = new THREE.SpotLight(0xfff2d6, 0.0, 92, Math.PI * 0.28, 0.62, 1.15);
      spot.position.set(side * lx, 0.98, lz);
      const tgt = new THREE.Object3D();
      tgt.position.set(side * 1.15, -0.35, 28.0);
      this.lightRigGroup.add(tgt);
      spot.target = tgt;
      this.lightRigGroup.add(spot);
      this.spotLights.push(spot);
    }

    this.roofSpot = new THREE.SpotLight(0xeef6ff, 0.0, 118, Math.PI * 0.35, 0.54, 1.12);
    this.roofSpot.position.set(0, this.spec.roofY || 2.02, 0.54);
    const roofTgt = new THREE.Object3D();
    roofTgt.position.set(0, -0.45, 38.0);
    this.lightRigGroup.add(roofTgt);
    this.roofSpot.target = roofTgt;
    this.lightRigGroup.add(this.roofSpot);

    this.cabinLight = new THREE.PointLight(0xffcf8a, 0.5, 2.6, 2.0);
    this.cabinLight.position.set(0.28, (this.spec.cockpitY || 1.50) - 0.02, 0.24);
    this.lightRigGroup.add(this.cabinLight);
  }

  _makeOrganicParticleTex(mode) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    if (mode === 'mud') {
      // Crisp scattered granular brown mud chunks & droplets (NO fake 4-leaf clover stamp!)
      let s = 1337;
      const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
      for (let i = 0; i < 16; i++) {
        const ang = rnd() * Math.PI * 2;
        const dist = Math.pow(rnd(), 0.7) * 20;
        const x = 32 + Math.cos(ang) * dist;
        const y = 32 + Math.sin(ang) * dist;
        const r = 2.0 + rnd() * 5.2;
        ctx.fillStyle = `rgba(${78 + Math.floor(rnd() * 34)}, ${52 + Math.floor(rnd() * 22)}, ${30 + Math.floor(rnd() * 14)}, ${0.65 + rnd() * 0.32})`;
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * (0.65 + rnd() * 0.5), rnd() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mode === 'water') {
      // Crisp sparkling translucent droplet spray cluster (NOT a giant grey smoke ball!)
      const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 26);
      g.addColorStop(0.0, 'rgba(235, 248, 255, 0.58)');
      g.addColorStop(0.55, 'rgba(205, 232, 244, 0.28)');
      g.addColorStop(1.0, 'rgba(190, 224, 240, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      let s = 9001;
      const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
      for (let i = 0; i < 22; i++) {
        const ang = rnd() * Math.PI * 2;
        const dist = rnd() * 24;
        ctx.fillStyle = `rgba(240, 252, 255, ${0.45 + rnd() * 0.45})`;
        ctx.beginPath();
        ctx.arc(32 + Math.cos(ang) * dist, 32 + Math.sin(ang) * dist, 1.2 + rnd() * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mode === 'spark') {
      // Bright metallic collision spark flare
      const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 24);
      g.addColorStop(0.0, 'rgba(255, 252, 220, 1.0)');
      g.addColorStop(0.35, 'rgba(255, 178, 52, 0.92)');
      g.addColorStop(0.75, 'rgba(255, 88, 12, 0.42)');
      g.addColorStop(1.0, 'rgba(220, 40, 0, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    } else {
      // Soft grounded Sahyadri earth dust puff (compact falloff -> 70% less overdraw!)
      const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 28);
      g.addColorStop(0.0, 'rgba(222, 206, 178, 0.72)');
      g.addColorStop(0.5, 'rgba(198, 178, 146, 0.32)');
      g.addColorStop(1.0, 'rgba(180, 158, 128, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  _setupParticlePool() {
    this.dustTex = this._makeOrganicParticleTex('dust');
    this.mudTex = this._makeOrganicParticleTex('mud');
    this.waterTex = this._makeOrganicParticleTex('water');
    this.sparkTex = this._makeOrganicParticleTex('spark');

    for (let i = 0; i < this.maxParticles; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.dustTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      this.particleGroup.add(sp);
      this.particles.push({
        sprite: sp,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        size: 0.3,
        grow: 0.8,
        gravity: 6.0,
        maxAlpha: 0.5,
        kind: 'dust',
      });
    }
    this.particleCursor = 0;
  }

  emitParticle(pos, vel, kind, size = 0.32, life = 0.6) {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % this.maxParticles;
    p.pos.copy(pos);
    p.vel.copy(vel);
    p.life = life;
    p.maxLife = life;
    p.size = size;
    p.kind = kind;
    const mat = p.sprite.material;
    if (kind === 'mud') {
      mat.map = this.mudTex;
      mat.color.setHex(0xffffff);
      p.gravity = 19.0;
      p.grow = 0.25;
      p.maxAlpha = 0.88;
    } else if (kind === 'water') {
      mat.map = this.waterTex;
      mat.color.setHex(0xe8f6ff);
      p.gravity = 14.5;
      p.grow = 0.65;
      p.maxAlpha = 0.62;
    } else if (kind === 'gravel') {
      mat.map = this.mudTex;
      mat.color.setHex(0x88847a);
      p.gravity = 21.0;
      p.grow = 0.15;
      p.maxAlpha = 0.85;
    } else if (kind === 'spark') {
      mat.map = this.sparkTex;
      mat.color.setHex(0xffffff);
      p.gravity = 14.0;
      p.grow = -0.35;
      p.maxAlpha = 0.96;
    } else if (kind === 'steam') {
      mat.map = this.dustTex;
      mat.color.setHex(0xeef4f6);
      p.gravity = -2.2;
      p.grow = 1.9;
      p.maxAlpha = 0.42;
    } else if (kind === 'exhaust') {
      mat.map = this.dustTex;
      mat.color.setHex(this.boostActive ? 0x3b3834 : 0x767876);
      p.gravity = -1.4;
      p.grow = 1.6;
      p.maxAlpha = this.boostActive ? 0.44 : 0.24;
    } else {
      mat.map = this.dustTex;
      mat.color.setHex(0xa88f6c);
      p.gravity = 1.4;
      p.grow = 1.25;
      p.maxAlpha = 0.28;
    }
    mat.rotation = Math.random() * Math.PI * 2;
    p.sprite.position.copy(pos);
    p.sprite.scale.set(size, size, 1);
    p.sprite.visible = true;
  }

  applyDamage(amount, hitPoint = null) {
    if (amount <= 0) return;
    // Never hard-locks the rig: retains >= 12% limp integrity so player can always finish or repair!
    this.hullIntegrity = Math.max(0.12, this.hullIntegrity - amount);
    if (hitPoint) {
      const nSparks = Math.min(10, Math.max(5, Math.round(amount * 55)));
      for (let i = 0; i < nSparks; i++) {
        const sv = new THREE.Vector3(
          (Math.random() - 0.5) * 6.0,
          1.4 + Math.random() * 3.6,
          (Math.random() - 0.5) * 6.0
        );
        this.emitParticle(hitPoint, sv, 'spark', 0.16 + Math.random() * 0.12, 0.26 + Math.random() * 0.22);
      }
    }
  }

  repairAll() {
    this.hullIntegrity = 1.0;
    this.engineHealth = 1.0;
    this.floodTimer = 0;
    this.engineTemp = 0.36;
    this.fuel = Math.max(this.fuel, 0.55);
  }

  applyUpgrades() {
    const pf = PAINT_FINISHES.find((p) => p.id === this.upgrades.paint) || PAINT_FINISHES[0];
    const ft = FINISH_TYPES.find((f) => f.id === this.upgrades.paintFinish) || FINISH_TYPES[0];
    if (this.bodyPaintMat) {
      if (this.upgrades.paint === 'custom' && this.upgrades.customPaintHex) {
        this.bodyPaintMat.color.set(this.upgrades.customPaintHex);
      } else {
        this.bodyPaintMat.color.setHex(pf.hex);
      }
      this.bodyPaintMat.metalness = THREE.MathUtils.clamp((pf.metal || 0.34) * ft.metalMult, 0.05, 0.92);
      this.bodyPaintMat.roughness = ft.roughOverride;
      this.bodyPaintMat.clearcoat = ft.clearcoat;
      this.bodyPaintMat.clearcoatRoughness = ft.ccRough;
    }

    // Hood Style: Expedition Stripe Livery OR Body-Matched Custom Paint!
    const useBodyHood = (this.upgrades.hoodStyle === 'body');
    for (const hm of this.hoodMeshes) {
      hm.material = useBodyHood ? this.bodyPaintMat : this.hoodLiveryMat;
    }

    // Accent color for brake calipers, coil springs, recovery shackles & steering 12-o'clock stripe!
    if (this.accentMat && this.upgrades.accentHex) {
      this.accentMat.color.set(this.upgrades.accentHex);
    }

    // Side & rear window tint opacity
    if (this.windowGlassMat) {
      this.windowGlassMat.opacity = THREE.MathUtils.clamp(this.upgrades.windowTint ?? 0.42, 0.15, 0.88);
    }

    const rf = RIM_FINISHES.find((r) => r.id === this.upgrades.rim) || RIM_FINISHES[0];
    if (this.rimMat) {
      this.rimMat.color.setHex(rf.hex);
      this.rimMat.metalness = rf.metal;
      this.rimMat.roughness = rf.rough;
    }

    const setVis = (name, vis) => { if (this.nodes[name]) this.nodes[name].visible = vis; };
    setVis('Upgrade_BumperHeavy', this.upgrades.bumperHeavy);
    setVis('Upgrade_Winch', this.upgrades.winch);
    setVis('Upgrade_Snorkel', this.upgrades.snorkel);
    setVis('Upgrade_RoofRack', this.upgrades.roofRack);
    setVis('Upgrade_LightBar', this.upgrades.lightBar);
    if (this.upgrades.numberPlate) this.updateNumberPlateText(this.upgrades.numberPlate);

    // Combine Bolt-On Lift Kit + User Custom Lift Slider!
    this.liftHeight = (this.upgrades.liftKit ? 0.09 : 0.0) + THREE.MathUtils.clamp(this.upgrades.customLift || 0.0, 0.0, 0.18);

    // Combine Mud-Terrain Upgrade + User Custom Tire Size Slider!
    const customTire = THREE.MathUtils.clamp(this.upgrades.tireScale || 1.0, 0.90, 1.18);
    const effectiveTireScale = (this.upgrades.mudTires ? 1.07 : 1.0) * customTire;
    this.wheelRadius = this.baseWheelRadius * effectiveTireScale;
    ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR'].forEach((n) => {
      if (this.nodes[n]) this.nodes[n].scale.setScalar(effectiveTireScale);
    });
    if (this.nodes['SpareWheel_Rear']) {
      this.nodes['SpareWheel_Rear'].scale.setScalar(Math.min(1.16, effectiveTireScale));
    }

    // Apply User Widebody Wheel Spacer / Track Stance live to both physics wheelOffsets AND 3D knuckles!
    const spacer = THREE.MathUtils.clamp(this.upgrades.trackStance || 0.0, 0.0, 0.14);
    const effTrack = this.baseHalfTrack + spacer;
    const mountY = this.baseWheelRadius + 0.14;
    this.wheelOffsets[0].set( effTrack, mountY,  this.axleZ);
    this.wheelOffsets[1].set(-effTrack, mountY,  this.axleZ);
    this.wheelOffsets[2].set( effTrack, mountY, -this.axleZ);
    this.wheelOffsets[3].set(-effTrack, mountY, -this.axleZ);
    const knNames = ['FL', 'FR', 'RL', 'RR'];
    for (let i = 0; i < 4; i++) {
      const kn = this.nodes['Knuckle_Wheel_' + knNames[i]];
      if (kn) {
        kn.position.x = this.wheelOffsets[i].x;
        kn.position.z = this.wheelOffsets[i].z;
      }
    }

    // Keep parked rig (Lobby / Workshop) cleanly lifted while tires stay exactly tangent to ground!
    if (this.parkedGroundY !== undefined && Math.abs(this.speedMps) < 0.05) {
      this.pos.y = this.parkedGroundY + this.liftHeight + (this.wheelRadius - this.baseWheelRadius);
      for (let i = 0; i < 4; i++) {
        this.wheelState[i].dropY = this.baseWheelRadius - this.liftHeight;
      }
      this._syncVisualTransform(0.016, false, false);
    }
  }

  placeAt(x, z, yaw = null, overrideY = null) {
    const t = trailTangent(z);
    this.yaw = yaw !== null ? yaw : Math.atan2(t.x, t.z);
    const groundY = overrideY !== null ? overrideY : sampleTerrain(x, z).height;
    this.parkedGroundY = groundY;
    this.pos.set(x, groundY + this.liftHeight + (this.wheelRadius - this.baseWheelRadius), z);
    this.vel.set(0, 0, 0);
    this.pitch = 0;
    this.roll = 0;
    this.yawRate = 0;
    this.pitchRate = 0;
    this.rollRate = 0;
    this.steerAngle = 0;
    this.speedMps = 0;
    this.reverseHoldTimer = 0;
    this.gear = 1;
    this.rpm = 820;
    this.winchActive = false;
    this.winchLine.visible = false;
    for (let i = 0; i < 4; i++) {
      this.wheelState[i].compression = 0.50;
      this.wheelState[i].grounded = true;
      this.wheelState[i].dropY = this.baseWheelRadius - this.liftHeight;
    }
    this._syncVisualTransform(0.016, false);
  }

  toggleWinch() {
    if (!this.upgrades.winch) return 'INSTALL WINCH IN WORKSHOP';
    if (this.winchActive) {
      this.winchActive = false;
      this.winchLine.visible = false;
      return 'WINCH DETACHED';
    }
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    // Search for nearest real 3D tree trunk or rock outcrop anchor in forward 145-deg cone (4m..26m)!
    let bestAnchor = null;
    let bestScore = Infinity;
    const anchors = (this.world && this.world.winchAnchors) ? this.world.winchAnchors : [];
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      const dx = a.x - this.pos.x;
      const dz = a.z - this.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 4.0 || dist > 26.0) continue;
      const dot = (dx * fwd.x + dz * fwd.z) / dist;
      if (dot < 0.25) continue;
      const score = dist * (1.4 - dot);
      if (score < bestScore) {
        bestScore = score;
        bestAnchor = a;
      }
    }
    if (bestAnchor) {
      this.winchAnchor.set(bestAnchor.x, bestAnchor.y, bestAnchor.z);
      this.winchActive = true;
      return `WINCH ANCHORED TO ${bestAnchor.label}`;
    }
    // Fallback recovery ground-stake ahead along heading if in open clearing
    const ax = this.pos.x + fwd.x * 14.0;
    const az = this.pos.z + fwd.z * 14.0;
    const ay = sampleTerrain(ax, az).height + 0.35;
    this.winchAnchor.set(ax, ay, az);
    this.winchActive = true;
    return 'WINCH ANCHORED TO GROUND STAKE';
  }

  // Genuine 6-DOF 4-Wheel Independent Raycast Suspension & Off-Road Drivetrain Simulation
  // ZERO fake auto-steering, ZERO invisible trail-centering forces!
  stepPhysics(dt, input, rainIntensity, isNight) {
    const substeps = 2;
    const sdt = Math.min(dt, 0.05) / substeps;
    const qBody = new THREE.Quaternion();
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');

    for (let step = 0; step < substeps; step++) {
      // 1. Speed-sensitive steering with natural caster return (NO trail auto-steer!)
      const absSpd = Math.abs(this.speedMps);
      const maxSteer = THREE.MathUtils.lerp(0.56, 0.24, Math.min(1, absSpd / 18));
      const targetSteer = input.steer * maxSteer;
      const steerRate = Math.abs(input.steer) > 0.02 ? 5.6 : (3.2 + Math.min(3.5, absSpd * 0.40));
      this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, sdt * steerRate);

      euler.set(this.pitch, this.yaw, this.roll, 'YXZ');
      qBody.setFromEuler(euler);
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(qBody);
      const leftAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(qBody); // RHS: +X is vehicle LEFT!

      const fwdSpeed = this.vel.dot(fwd);
      const latSpeed = this.vel.dot(leftAxis);
      this.speedMps = fwdSpeed;

      // 2. Evaluate all 4 independent wheel raycasts against terrain + 3D fractured boulder meshes!
      let groundedCount = 0;
      let totalNormalForce = 0;
      let pitchTorque = 0;
      let rollTorque = 0;
      let worstWater = 0;
      let domSurface = 'Dirt';
      let avgGrip = 0;
      let avgDrag = 0;
      const restLen = this.baseRestTravel + this.liftHeight;
      const st = SUSPENSION_TUNES.find((s) => s.id === this.upgrades.suspTune) || SUSPENSION_TUNES[1];
      const massRatio = this.mass / 2150;
      const springK = st.springK * massRatio;
      const damperC = st.damperC * massRatio;

      for (let i = 0; i < 4; i++) {
        const off = this.wheelOffsets[i];
        const wMount = off.clone().applyQuaternion(qBody).add(this.pos);
        const s = sampleTerrain(wMount.x, wMount.z);
        const wheelBottomAtFullDroop = wMount.y - restLen - this.wheelRadius;
        const pen = s.height - wheelBottomAtFullDroop;
        const ws = this.wheelState[i];
        ws.surface = s.surface;
        ws.worldContact.set(wMount.x, s.height, wMount.z);
        if (s.waterDepth > worstWater) worstWater = s.waterDepth;

        if (pen > 0) {
          groundedCount++;
          const clampedPen = Math.min(restLen * 1.05, pen);
          const comp = Math.min(1, clampedPen / restLen);
          const prevComp = ws.compression;
          const compVel = (comp - prevComp) * restLen / sdt;
          ws.compression = comp;
          ws.grounded = true;
          // Exact model-space hub tangent to ground for ANY liftHeight, tireScale & vehicle radius!
          const minDrop = this.baseWheelRadius - this.liftHeight - 0.14;
          const maxDrop = this.baseWheelRadius + 0.12;
          ws.dropY = THREE.MathUtils.clamp(off.y - restLen + clampedPen, minDrop, maxDrop);

          const fSpring = Math.max(0, clampedPen * springK + compVel * damperC);
          totalNormalForce += fSpring;
          // RHS Pitch (+X left thumb): front (+Z) lift -> NEGATIVE pitch
          pitchTorque -= off.z * fSpring * 0.46;
          // RHS Roll (+Z forward thumb): left (+X) lift -> POSITIVE roll! (Fixed inverted sign bug!)
          rollTorque += off.x * fSpring * 0.58;

          const sp = SURFACE_PHYSICS[s.surface] || SURFACE_PHYSICS.Dirt;
          avgGrip += sp.grip;
          avgDrag += sp.drag;
          if (i === 0 || s.surface === 'WetMud' || s.surface === 'Water' || s.surface === 'Rock' || s.surface === 'Timber') {
            domSurface = s.surface;
          }
          this.currentZone = s.zone;
        } else {
          ws.compression += (0 - ws.compression) * Math.min(1, sdt * 12);
          ws.grounded = false;
          const fullDroopY = this.baseWheelRadius - this.liftHeight - 0.14;
          ws.dropY += (fullDroopY - ws.dropY) * Math.min(1, sdt * 14);
        }
      }

      // Stabilizer anti-roll bar restoring force across left/right pairs (planted heavy 4x4 feel!)
      const frontAntiRoll = (this.wheelState[0].compression - this.wheelState[1].compression) * 1400 * massRatio;
      const rearAntiRoll  = (this.wheelState[2].compression - this.wheelState[3].compression) * 1400 * massRatio;
      rollTorque += (frontAntiRoll + rearAntiRoll) * 0.35;

      this.currentSurface = domSurface;
      this.submergedDepth = worstWater;

      // 3. Suspension Vertical, Pitch & Roll Dynamics (stable, damped, heavy off-road inertia!)
      const gravity = -9.81;
      const vertAcc = gravity + totalNormalForce / this.mass;
      this.vel.y += vertAcc * sdt;

      this.pitchRate += (pitchTorque / (this.mass * 2.9)) * sdt;
      this.rollRate += (rollTorque / (this.mass * 1.9)) * sdt;
      this.pitchRate *= Math.exp(-7.4 * sdt);
      this.rollRate *= Math.exp(-8.6 * sdt);
      this.pitch = THREE.MathUtils.clamp(this.pitch + this.pitchRate * sdt, -0.52, 0.52);
      this.roll = THREE.MathUtils.clamp(this.roll + this.rollRate * sdt, -0.48, 0.48);

      // 4. Engine Torque Curve, 5-Speed Gearbox, 4L Low-Range, Diff Lock, Slope Gravity & Tire PSI Traction
      if (groundedCount > 0) {
        avgGrip /= groundedCount;
        avgDrag /= groundedCount;
        const contactScale = groundedCount / 4;

        // Rain wetness reduces grip on dirt/mud/rock
        const weatherPenalty = 1.0 - rainIntensity * (domSurface === 'Rock' ? 0.14 : 0.22);
        const psiBonus = this.airedDown18Psi ? (domSurface === 'Mud' || domSurface === 'WetMud' || domSurface === 'Rock' ? 1.24 : 1.04) : 1.0;
        const tireUpgradeBonus = this.upgrades.mudTires ? 1.15 : 1.0;
        const diffBonus = this.diffLock ? 1.14 : 1.0;
        const effGrip = avgGrip * weatherPenalty * psiBonus * tireUpgradeBonus * diffBonus;

        // Clean Brake-Hold -> Reverse shift (prevents slamming backward while trying to stop!)
        if (input.brake > 0.1 && fwdSpeed <= 0.30) {
          this.reverseHoldTimer += sdt;
        } else if (input.throttle > 0.05 || input.brake <= 0.05) {
          this.reverseHoldTimer = 0;
        }

        // Automatic gear shifts (1..5, capped to 1..2 in 4L Low-Range)
        const gearRatios = [3.95, 2.42, 1.58, 1.12, 0.84];
        const maxGear = this.lowRange4L ? 2 : 5;
        const rangeMult = this.lowRange4L ? 1.95 : 1.0;
        if (input.brake > 0.1 && (this.gear < 0 || (fwdSpeed <= 0.30 && this.reverseHoldTimer >= 0.20))) {
          this.gear = -1;
        } else if (input.throttle > 0.05 && this.gear < 1) {
          this.gear = 1;
        } else if (this.gear >= 1) {
          if (this.gear > maxGear) this.gear = maxGear;
          const estRpm = 800 + (Math.abs(fwdSpeed) / this.wheelRadius) * gearRatios[this.gear - 1] * rangeMult * 44;
          if (estRpm > 4600 && this.gear < maxGear) this.gear++;
          if (estRpm < 1650 && this.gear > 1) this.gear--;
        }
        if (this.gear !== this._prevGear) {
          this._prevGear = this.gear;
          if (this.onGearShift) this.onGearShift(this.gear);
        }

        const activeRatio = (this.gear < 0 ? 3.85 : gearRatios[this.gear - 1]) * rangeMult;
        const wantsBoost = !!input.boost && input.throttle > 0.15 && this.fuel > 0.01 && !this.boostOverheated;
        if (wantsBoost) {
          this.boostActive = true;
          this.boostHeat = Math.min(1.0, this.boostHeat + sdt * 0.28);
          if (this.boostHeat >= 0.99) this.boostOverheated = true;
        } else {
          this.boostActive = false;
          this.boostHeat = Math.max(0.0, this.boostHeat - sdt * 0.22);
          if (this.boostHeat <= 0.45) this.boostOverheated = false;
        }

        const targetRpm = THREE.MathUtils.clamp(
          820 + (Math.abs(fwdSpeed) / this.wheelRadius) * activeRatio * 44 + (input.throttle * 1150) + (this.boostActive ? 460 : 0) + (this.gear < 0 ? input.brake * 900 : 0),
          780, 5600
        );
        this.rpm += (targetRpm - this.rpm) * Math.min(1, sdt * 7.5);

        const et = ENGINE_TUNES.find((e) => e.id === this.upgrades.engineTune) || ENGINE_TUNES[0];
        const rpmNorm = (this.rpm - 800) / 4800;
        const torqueCurve = 0.74 + 0.26 * Math.sin(rpmNorm * Math.PI * 0.85);
        const boostSpdMult = this.boostActive ? 1.18 : 1.0;
        const boostTrqMult = this.boostActive ? 1.28 : 1.0;
        const dmgMult = 0.72 + 0.28 * Math.min(this.hullIntegrity, this.engineHealth);
        const topSpeed = (this.lowRange4L ? 9.0 : this.maxSpeed * et.speedMult * boostSpdMult) * (this.airedDown18Psi ? 0.88 : 1.0);
        const gov = fwdSpeed > topSpeed ? Math.max(0, 1 - (fwdSpeed - topSpeed) * 0.45) : 1.0;
        const fuelMult = this.fuel > 0.005 ? 1.0 : 0.35;

        // Genuine gravity component along chassis slope (pulls downhill on steep grades!)
        const gFwd = -9.81 * fwd.y;
        const gLat = -9.81 * leftAxis.y;

        let driveForce = 0;
        if (input.throttle > 0.01) {
          if (fwdSpeed < -0.35) {
            // Braking cleanly out of reverse before accelerating forward
            driveForce = this.mass * 11.5 * input.throttle;
          } else {
            driveForce = (this.baseTorque * et.torqueMult * boostTrqMult * dmgMult * activeRatio * 3.7 * torqueCurve * gov * fuelMult * input.throttle) / this.wheelRadius;
            this.fuel = Math.max(0, this.fuel - sdt * (0.00048 + input.throttle * 0.00085 * (this.boostActive ? 1.45 : 1.0)));
          }
        } else if (input.brake > 0.01) {
          if (fwdSpeed > 0.30) {
            driveForce = -this.mass * 11.5 * input.brake;
          } else if (this.gear < 0) {
            const revGov = fwdSpeed < -6.5 ? 0 : 1;
            driveForce = -(this.baseTorque * 0.74 * 3.8 * 3.5 * input.brake * revGov) / this.wheelRadius;
          } else {
            // Standstill hill-hold brake during the 0.20s pause before Reverse engages
            driveForce = -fwdSpeed * this.mass * 18.0 - gFwd * this.mass;
          }
        } else {
          // Natural engine braking + gentle standstill static rolling resistance (NEVER auto-drives!)
          driveForce = -fwdSpeed * (this.lowRange4L ? 520 : 160) * massRatio;
          if (Math.abs(fwdSpeed) < 0.08 && Math.abs(gFwd) < 1.1) {
            driveForce -= gFwd * this.mass;
          }
        }

        if (input.handbrake) {
          driveForce = -fwdSpeed * this.mass * 16.0 - gFwd * this.mass;
        }

        const maxTraction = this.mass * 9.81 * effGrip * 1.20 * contactScale;
        const slipRatio = maxTraction > 1 ? Math.min(1, Math.abs(driveForce) / maxTraction) : 0;
        const clampedDrive = THREE.MathUtils.clamp(driveForce, -maxTraction, maxTraction);

        // Apply longitudinal drive force + slope gravity + surface rolling drag!
        const surfDragForce = -fwdSpeed * this.mass * (avgDrag * (this.airedDown18Psi ? 1.18 : 1.0) * (1 + rainIntensity * 0.35));
        const totalFwdAcc = (clampedDrive + surfDragForce) / this.mass + gFwd;
        this.vel.addScaledVector(fwd, totalFwdAcc * sdt);

        // Lateral tire friction + side-slope gravity resistance
        const latGrip = this.mass * 9.81 * effGrip * 1.65 * contactScale;
        const latForce = THREE.MathUtils.clamp(-latSpeed * this.mass * 10.5 - gLat * this.mass * 0.85, -latGrip, latGrip);
        this.vel.addScaledVector(leftAxis, (latForce / this.mass + gLat) * sdt);

        // Ackermann 3D steering yaw kinematics (ONLY when player steers & vehicle moves!)
        const wheelBase = this.axleZ * 2.0;
        const targetYawRate = (fwdSpeed / wheelBase) * Math.tan(this.steerAngle) * (this.diffLock ? 0.84 : 1.0);
        this.yawRate += (targetYawRate - this.yawRate) * Math.min(1, sdt * 10.0);
        this.yaw += this.yawRate * sdt;

        // Weight transfer pitch & body roll under acceleration / braking / cornering!
        this.pitchRate -= (totalFwdAcc * 0.036) * sdt;
        this.rollRate += (this.yawRate * fwdSpeed * 0.042) * sdt;

        // Update wheel slip & dynamic mud/wash accumulation
        const sp = SURFACE_PHYSICS[domSurface] || SURFACE_PHYSICS.Dirt;
        for (let i = 0; i < 4; i++) this.wheelState[i].slip = slipRatio;
        if (absSpd > 0.4 || slipRatio > 0.5) {
          this.mudAmount = Math.min(1.0, this.mudAmount + sp.mudRate * (0.3 + slipRatio) * sdt * 0.45);
          this.mudAmount = Math.max(0.02, this.mudAmount - sp.washRate * sdt * 0.65);
        }
      } else {
        this.boostActive = false;
        this.boostHeat = Math.max(0.0, this.boostHeat - sdt * 0.22);
        this.yawRate *= Math.exp(-2.0 * sdt);
        this.yaw += this.yawRate * sdt;
      }

      // 5. River Crossing Hydrodynamics (buoyancy + depth-dependent water resistance!)
      if (worstWater > 0.05) {
        const cd = Math.min(1.4, worstWater);
        this.vel.y += 9.81 * 0.20 * cd * sdt;
        const waterDrag = 1.0 - Math.min(0.65, cd * 1.40 * sdt);
        this.vel.x *= waterDrag;
        this.vel.z *= waterDrag;
        this.wetness = Math.min(1.0, this.wetness + sdt * 1.4);
      } else {
        const targetWet = Math.max(0.08, rainIntensity * 0.92);
        this.wetness += (targetWet - this.wetness) * Math.min(1, sdt * 0.6);
      }

      // 6. Hydraulic Winch Recovery Pull toward real 3D tree/rock anchor
      if (this.winchActive) {
        const toA = this.winchAnchor.clone().sub(this.pos);
        const dist = toA.length();
        if (dist < 2.8 || dist > 28.0) {
          this.winchActive = false;
          this.winchLine.visible = false;
          this.winchTension = 0;
        } else {
          toA.normalize();
          const pullAcc = 8.4;
          this.vel.addScaledVector(toA, pullAcc * sdt);
          this.winchTension = 0.88;
        }
      }

      // 7. Integrate Extended 420m 3D World Position, Solid Obstacle Collisions & Ground Clamp
      this.pos.addScaledVector(this.vel, sdt);
      this.pos.x = THREE.MathUtils.clamp(this.pos.x, -112, 112);
      this.pos.z = THREE.MathUtils.clamp(this.pos.z, -38, 346);

      // Solid 2-sphere chassis collision against 3D tree trunks, canyon cliffs, camp tent & structures!
      const colliders = (this.world && this.world.solidColliders) ? this.world.solidColliders : [];
      if (colliders.length > 0) {
        const sinY = Math.sin(this.yaw), cosY = Math.cos(this.yaw);
        const probeZ = this.axleZ;
        const probes = [
          { x: this.pos.x + sinY * probeZ, z: this.pos.z + cosY * probeZ, r: 0.96 },
          { x: this.pos.x - sinY * probeZ, z: this.pos.z - cosY * probeZ, r: 0.96 },
        ];
        for (let ci = 0; ci < colliders.length; ci++) {
          const col = colliders[ci];
          const maxCheck = col.r + 2.8;
          if (Math.abs(this.pos.x - col.x) > maxCheck || Math.abs(this.pos.z - col.z) > maxCheck) continue;
          for (let pi = 0; pi < 2; pi++) {
            const pr = probes[pi];
            const dx = pr.x - col.x;
            const dz = pr.z - col.z;
            const minD = pr.r + col.r;
            const d2 = dx * dx + dz * dz;
            if (d2 < minD * minD && d2 > 1e-6) {
              const d = Math.sqrt(d2);
              const nx = dx / d, nz = dz / d;
              const overlap = minD - d;
              this.pos.x += nx * overlap;
              this.pos.z += nz * overlap;
              const vn = this.vel.x * nx + this.vel.z * nz;
              if (vn < 0) {
                const impact = Math.abs(vn);
                this.vel.x -= nx * vn * 1.25;
                this.vel.z -= nz * vn * 1.25;
                this.vel.x *= 0.85;
                this.vel.z *= 0.85;
                if (impact > 1.8) {
                  this.pitchRate += (pi === 0 ? 0.55 : -0.55) * Math.min(2.0, impact * 0.28);
                  const hitPos = new THREE.Vector3(pr.x - nx * 0.65, this.pos.y + 0.68, pr.z - nz * 0.65);
                  this.applyDamage(Math.min(0.18, (impact - 1.4) * 0.035), hitPos);
                  if (this.onCollision) this.onCollision(impact, col.kind);
                }
              }
            }
          }
        }
      }

      const centerGround = sampleTerrain(this.pos.x, this.pos.z).height;
      const minChassisY = centerGround - 0.04 + this.liftHeight * 0.5 + (this.wheelRadius - this.baseWheelRadius);
      if (this.pos.y < minChassisY) {
        this.pos.y = minChassisY;
        if (this.vel.y < 0) this.vel.y *= -0.10;
      }

      // Spin visual wheels proportionally to ground speed + wheelspin!
      const spinVel = fwdSpeed + (input.throttle > 0.1 && this.wheelState[0].slip > 0.65 ? input.throttle * 4.5 : 0);
      this.wheelSpin += (spinVel / this.wheelRadius) * sdt;
    }

    // Track stuck duration for BGMI-style contextual Winch / 4L tips!
    if (input.throttle > 0.45 && Math.abs(this.speedMps) < 0.75) {
      this.stuckTimer = Math.min(8, this.stuckTimer + dt);
    } else {
      this.stuckTimer = Math.max(0, this.stuckTimer - dt * 2.5);
    }

    // Deep River Engine Flooding Protection (Installing A-Pillar Snorkel prevents water ingestion!)
    this._floodWarnCooldown = Math.max(0, this._floodWarnCooldown - dt);
    if (this.submergedDepth > 0.48 && !this.upgrades.snorkel) {
      this.floodTimer += dt;
      this.engineHealth = Math.max(0.25, this.engineHealth - dt * 0.075);
      if (this._floodWarnCooldown <= 0) {
        this._floodWarnCooldown = 4.0;
        if (this.onFloodWarning) this.onFloodWarning();
      }
    } else {
      this.floodTimer = Math.max(0, this.floodTimer - dt * 1.5);
    }

    // Engine thermal gauge & persistent tire tracks + physics-driven 3D particles!
    const targetTemp = 0.36 + (this.rpm / 5600) * 0.38 + (this.lowRange4L ? 0.08 : 0) + (this.boostActive ? 0.14 : 0) + (1 - this.hullIntegrity) * 0.18;
    this.engineTemp += (targetTemp - this.engineTemp) * Math.min(1, dt * 0.5);
    this._updateTracksAndParticles(dt, input);
    this._updateWindshieldRainMask(dt, rainIntensity);
    this._syncVisualTransform(dt, isNight, input.brake > 0.08 || input.handbrake);
  }

  _updateTracksAndParticles(dt, input) {
    const absSpd = Math.abs(this.speedMps);
    const euler = new THREE.Euler(this.pitch, this.yaw, this.roll, 'YXZ');
    const q = new THREE.Quaternion().setFromEuler(euler);
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(q);

    // Rising White Engine Steam Plumes from bonnet when damaged or flooding in deep water!
    const isSteaming = (this.hullIntegrity < 0.55) || (this.engineHealth < 0.65) || (this.submergedDepth > 0.48 && !this.upgrades.snorkel);
    if (isSteaming && Math.random() < Math.min(0.85, dt * 12)) {
      const hoodPos = new THREE.Vector3((Math.random() - 0.5) * 0.45, (this.spec.hoodY || 1.48) - 0.06, this.axleZ + 0.15).applyQuaternion(q).add(this.pos);
      const stVel = new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.9 + Math.random() * 0.7, (Math.random() - 0.5) * 0.4);
      this.emitParticle(hoodPos, stVel, 'steam', 0.24 + Math.random() * 0.16, 0.75);
    }

    // Diesel Exhaust Plumes emitted from the real tailpipe proportional to throttle & Turbo Boost!
    const exChance = (input.throttle > 0.15 ? (this.boostActive ? 18 : 7) : 0) * dt;
    if (exChance > 0 && Math.random() < Math.min(0.92, exChance)) {
      const tailPos = new THREE.Vector3(-0.56, 0.44, -this.axleZ - 0.88).applyQuaternion(q).add(this.pos);
      const exVel = fwd.clone().multiplyScalar(-1.6 - (this.boostActive ? 2.4 : 0.8));
      exVel.y = 0.42 + Math.random() * 0.45;
      exVel.x += (Math.random() - 0.5) * 0.28;
      this.emitParticle(tailPos, exVel, 'exhaust', this.boostActive ? 0.26 : 0.18, this.boostActive ? 0.55 : 0.42);
    }

    for (let i = 0; i < 4; i++) {
      const ws = this.wheelState[i];
      if (!ws.grounded) continue;
      const sideSign = (i === 0 || i === 2) ? 1 : -1; // +X is left, -X is right
      // Richer persistent tire tracks in Dirt/Mud/Grass matching actual 4 wheel contact positions!
      if (absSpd > 0.22 && (ws.surface === 'Dirt' || ws.surface === 'Mud' || ws.surface === 'WetMud' || ws.surface === 'Grass')) {
        const trackIntensity = ws.surface === 'WetMud' ? 0.65 : (ws.surface === 'Mud' ? 0.52 : 0.34);
        this.world.stampTireTrack(i, ws.worldContact.x, ws.worldContact.z, trackIntensity, 0.38);
      }

      // Tight, grounded physics-driven wheel contact VFX (cuts overdraw ~70% for smooth 60 FPS!)
      const activeSpin = absSpd > 1.2 || (input.throttle > 0.15 && ws.slip > 0.52);
      if (activeSpin && Math.random() < Math.min(0.85, (absSpd * 0.11 + ws.slip * 0.45) * dt * 26)) {
        const pPos = ws.worldContact.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.14, 0.14, (Math.random() - 0.5) * 0.14));
        const kick = fwd.clone().multiplyScalar(-Math.max(1.4, absSpd * 0.52) - Math.random() * 2.2);
        kick.addScaledVector(right, sideSign * (0.7 + Math.random() * 1.4));
        kick.y = 1.6 + Math.random() * 2.2 + ws.slip * 1.2;

        if (this.submergedDepth > 0.08 || ws.surface === 'Water') {
          this.emitParticle(pPos, kick.clone().multiplyScalar(1.05), 'water', 0.26 + Math.random() * 0.24, 0.55);
          if (i < 2) {
            const bow = fwd.clone().multiplyScalar(absSpd * 0.42).addScaledVector(right, sideSign * (1.8 + Math.random() * 1.3));
            bow.y = 1.8 + Math.random() * 1.4;
            this.emitParticle(pPos, bow, 'water', 0.24 + Math.random() * 0.20, 0.48);
          }
          if (Math.random() < 0.22) this.addWindshieldDroplet(true);
        } else if (ws.surface === 'Mud' || ws.surface === 'WetMud') {
          // Crisp flying brown mud clods (NO giant foggy smoke wall behind the truck!)
          this.emitParticle(pPos, kick, 'mud', 0.16 + Math.random() * 0.16, 0.56);
          if ((ws.surface === 'WetMud' || this.wetness > 0.55) && Math.random() < 0.35) {
            const sprayVel = kick.clone().multiplyScalar(0.85).addScaledVector(right, sideSign * 0.8);
            sprayVel.y += 0.35;
            this.emitParticle(pPos, sprayVel, 'water', 0.20 + Math.random() * 0.16, 0.42);
          }
          if (Math.random() < 0.16) this.addWindshieldDroplet(false);
        } else if (ws.surface === 'Rock') {
          this.emitParticle(pPos, kick.multiplyScalar(0.75), 'gravel', 0.12 + Math.random() * 0.12, 0.46);
        } else {
          this.emitParticle(pPos, kick.multiplyScalar(0.36), 'dust', 0.26 + Math.random() * 0.22, 0.72);
        }
      }
    }

    // Step active 3D particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.sprite.visible = false;
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.pos.addScaledVector(p.vel, dt);
      p.sprite.position.copy(p.pos);
      const t = 1 - p.life / p.maxLife;
      const curSize = p.size * (1 + t * p.grow);
      p.sprite.scale.set(curSize, curSize, 1);
      p.sprite.material.opacity = p.maxAlpha * Math.sin((1 - t) * Math.PI * 0.5);
    }
  }

  addWindshieldDroplet(isWater = true) {
    if (this.windshieldDrops.length > 90) this.windshieldDrops.shift();
    this.windshieldDrops.push({
      x: 16 + Math.random() * 224,
      y: 12 + Math.random() * 104,
      r: isWater ? (2.0 + Math.random() * 4.5) : (3.5 + Math.random() * 6.5),
      isWater,
      alpha: isWater ? 0.72 : 0.85,
    });
  }

  _updateWindshieldRainMask(dt, rainIntensity) {
    if (rainIntensity > 0.1 && Math.random() < rainIntensity * dt * 28) {
      this.addWindshieldDroplet(true);
    }
    if (this.wipersOn) {
      this.wiperPhase += dt * 3.8;
    } else if (Math.abs(Math.sin(this.wiperPhase)) > 0.04) {
      this.wiperPhase += dt * 2.5;
    }
    const sweep = this.wipersOn ? (Math.sin(this.wiperPhase) * 0.5 + 0.5) : 0; // 0..1

    // Animate actual 3D exterior wiper arms FLUSH along the sloped glass plane!
    const wiperRad = -0.05 - sweep * 1.05;
    if (this.nodes['Wiper_L']) this.nodes['Wiper_L'].rotation.z = wiperRad;
    if (this.nodes['Wiper_R']) this.nodes['Wiper_R'].rotation.z = wiperRad;

    // Redraw dynamic windshield droplet canvas & clear droplets swept by wiper arcs!
    const ctx = this.windshieldCtx;
    ctx.clearRect(0, 0, 256, 128);
    ctx.fillStyle = 'rgba(180, 205, 215, 0.08)';
    ctx.fillRect(0, 0, 256, 128);

    const pivots = [{ x: 78, y: 126 }, { x: 184, y: 126 }];
    const bladeAng = -Math.PI * 0.88 + sweep * 1.45;
    for (let i = this.windshieldDrops.length - 1; i >= 0; i--) {
      const d = this.windshieldDrops[i];
      if (d.isWater) d.y += dt * 10;
      if (this.wipersOn) {
        for (const pv of pivots) {
          const dist = Math.hypot(d.x - pv.x, d.y - pv.y);
          const ang = Math.atan2(d.y - pv.y, d.x - pv.x);
          if (dist < 108 && Math.abs(ang - bladeAng) < 0.28) {
            d.alpha -= dt * 7.5;
          }
        }
      }
      d.alpha -= dt * 0.04;
      if (d.alpha <= 0.02 || d.y > 130) {
        this.windshieldDrops.splice(i, 1);
        continue;
      }
      ctx.fillStyle = d.isWater ? `rgba(218, 238, 248, ${d.alpha})` : `rgba(68, 48, 32, ${d.alpha})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    this.windshieldTex.needsUpdate = true;
  }

  _syncVisualTransform(dt, isNight = false, braking = false) {
    this.root.position.copy(this.pos);
    this.root.rotation.order = 'YXZ';
    this.root.rotation.set(this.pitch, this.yaw, this.roll);

    // Body sits at local Y=0; suspension lift & larger tires physically raise this.pos.y while knuckles stay tangent!
    if (this.nodes['Chassis_Body_Group']) {
      this.nodes['Chassis_Body_Group'].position.y = 0;
    }

    const names = ['FL', 'FR', 'RL', 'RR'];
    for (let i = 0; i < 4; i++) {
      const kn = this.nodes['Knuckle_Wheel_' + names[i]];
      const wh = this.nodes['Wheel_' + names[i]];
      if (kn) {
        kn.position.y = this.wheelState[i].dropY;
        if (i < 2) kn.rotation.y = this.steerAngle;
      }
      if (wh) {
        const sign = (i === 1 || i === 3) ? -1 : 1;
        wh.rotation.x = this.wheelSpin * sign;
      }
    }

    if (this.nodes['SteeringWheel']) {
      this.nodes['SteeringWheel'].rotation.order = 'XYZ';
      this.nodes['SteeringWheel'].rotation.x = 0.36;
      this.nodes['SteeringWheel'].rotation.z = -this.steerAngle * 3.1;
    }

    if (this.gearLeverPivot) {
      const targetPitch = this.gear < 0 ? 0.30 : (this.gear % 2 === 1 ? -0.22 : 0.16);
      const targetRoll = this.gear < 0 ? -0.14 : (this.lowRange4L ? 0.16 : ((this.gear - 3) * 0.05));
      const lerpAlpha = Math.min(1, Math.max(0.18, (dt || 0.016) * 12));
      this._gearLeverPitch = (this._gearLeverPitch || 0) + (targetPitch - (this._gearLeverPitch || 0)) * lerpAlpha;
      this.gearLeverPivot.rotation.x = this._gearLeverPitch;
      this.gearLeverPivot.rotation.z += (targetRoll - this.gearLeverPivot.rotation.z) * lerpAlpha;
    }

    const kmh = Math.abs(this.speedMps) * 3.6;
    const setNeedle = (name, frac) => {
      const n = this.nodes[name];
      if (!n) return;
      n.rotation.z = 2.35 - THREE.MathUtils.clamp(frac, 0, 1) * 4.70;
    };
    setNeedle('Needle_Speed', kmh / 160);
    setNeedle('Needle_RPM', (this.rpm - 500) / 5500);
    setNeedle('Needle_Fuel', this.fuel);
    setNeedle('Needle_Temp', this.engineTemp);

    this.paintUniforms.uMudAmount.value = this.mudAmount;
    this.paintUniforms.uWetness.value = this.wetness;

    // Pure Real Optical SpotLights (OFF / LOW BEAM / HIGH BEAM + ROOF LED BAR) & Matrix DRLs!
    const effLightMode = this.headlightMode > 0 ? this.headlightMode : (this.headlightsOn ? 2 : 0);
    const lampsActive = effLightMode > 0;
    const isHighBeam = effLightMode >= 2;
    const spotPower = lampsActive ? (isNight ? (isHighBeam ? 105.0 : 58.0) : (isHighBeam ? 14.0 : 7.0)) : 0.0;
    for (const sl of this.spotLights) sl.intensity = spotPower;
    if (this.roofSpot) this.roofSpot.intensity = (isHighBeam && this.upgrades.lightBar) ? (isNight ? 120.0 : 16.0) : 0.0;
    if (this.headlightEmissiveMat) this.headlightEmissiveMat.emissiveIntensity = lampsActive ? (isHighBeam ? 2.6 : 1.5) : 0.14;
    if (this.drlEmissiveMat) this.drlEmissiveMat.emissiveIntensity = lampsActive ? 2.4 : 1.55;
    if (this.taillightEmissiveMat) this.taillightEmissiveMat.emissiveIntensity = braking ? 3.2 : (lampsActive ? 1.45 : 0.24);
    const gaugeGlow = isNight ? 0.95 : 0.36;
    for (const gm of this.gaugeMats) gm.emissiveIntensity = gaugeGlow;
    if (this.cabinLight) this.cabinLight.intensity = isNight ? 1.0 : 0.45;

    if (this.winchActive) {
      const fairleadZ = (this.spec.bumperZ || 2.38) - 0.04;
      const fairlead = new THREE.Vector3(0, 0.68, fairleadZ).applyMatrix4(this.root.matrixWorld);
      const posAttr = this.winchLine.geometry.attributes.position;
      posAttr.setXYZ(0, fairlead.x, fairlead.y, fairlead.z);
      posAttr.setXYZ(1, this.winchAnchor.x, this.winchAnchor.y, this.winchAnchor.z);
      posAttr.needsUpdate = true;
      this.winchLine.visible = true;
    }

    if (this.contactShadow) {
      const gY = (this.parkedGroundY !== undefined && Math.abs(this.speedMps) < 0.05) ? this.parkedGroundY : sampleTerrain(this.pos.x, this.pos.z).height;
      this.contactShadow.position.y = Math.max(-0.85, gY - this.pos.y + 0.04);
    }
  }

  updateLiveMirrors(renderer, qualityTier) {
    this.mirrorFrameCounter++;
    const interval = qualityTier === 'HIGH' ? 2 : (qualityTier === 'MED' ? 4 : 8);
    if (this.mirrorFrameCounter % interval !== 0) return;

    this.root.updateMatrixWorld(true);
    const camLocalPos = new THREE.Vector3(0, (this.spec.cockpitY || 1.50) + 0.35, -2.15);
    const lookLocalPos = new THREE.Vector3(0, (this.spec.cockpitY || 1.50) - 0.15, -22.0);
    this.mirrorCamera.position.copy(camLocalPos).applyMatrix4(this.root.matrixWorld);
    const lookWorld = lookLocalPos.applyMatrix4(this.root.matrixWorld);
    this.mirrorCamera.up.set(0, 1, 0);
    this.mirrorCamera.lookAt(lookWorld);

    const prevRT = renderer.getRenderTarget();
    const prevShadows = renderer.shadowMap.enabled;
    const prevWaterVis = this.world && this.world.waterMesh ? this.world.waterMesh.visible : false;
    if (this.world && this.world.waterMesh) this.world.waterMesh.visible = false;
    renderer.shadowMap.enabled = false;
    renderer.setRenderTarget(this.mirrorRT);
    renderer.render(this.scene, this.mirrorCamera);
    renderer.setRenderTarget(prevRT);
    renderer.shadowMap.enabled = prevShadows;
    if (this.world && this.world.waterMesh) this.world.waterMesh.visible = prevWaterVis;
  }

  getCockpitCameraPose(outPos, outLook) {
    this.root.updateMatrixWorld(true);
    // Authentic driver-seat framing calibrated dynamically for all 3 modern 4x4 vehicles!
    const cy = this.spec.cockpitY || 1.50;
    outPos.set(0.34, cy, -0.18).applyMatrix4(this.root.matrixWorld);
    outLook.set(0.14, cy - 0.22, 6.5).applyMatrix4(this.root.matrixWorld);
  }

  getBonnetCameraPose(outPos, outLook) {
    this.root.updateMatrixWorld(true);
    const hy = this.spec.hoodY || 1.62;
    outPos.set(0.0, hy, 0.72).applyMatrix4(this.root.matrixWorld);
    outLook.set(0.0, hy - 0.44, 12.0).applyMatrix4(this.root.matrixWorld);
  }

  getBumperCameraPose(outPos, outLook) {
    this.root.updateMatrixWorld(true);
    const bz = this.spec.bumperZ || 2.38;
    outPos.set(0.0, 0.88, bz).applyMatrix4(this.root.matrixWorld);
    outLook.set(0.0, 0.72, bz + 11.6).applyMatrix4(this.root.matrixWorld);
  }

  getWheelCameraPose(outPos, outLook) {
    this.root.updateMatrixWorld(true);
    // Signature fender-mounted crawl cam adapting dynamically to widebody track stance & lift!
    const effTrack = this.baseHalfTrack + (this.upgrades.trackStance || 0);
    outPos.set(effTrack + 0.68, 0.78, -0.35).applyMatrix4(this.root.matrixWorld);
    outLook.set(effTrack - 0.08, 0.44, 3.8).applyMatrix4(this.root.matrixWorld);
  }
}
