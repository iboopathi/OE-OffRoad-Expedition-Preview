// OFFROAD: EXPEDITION — Real 3D TRAIL SCOUT 4x4 Controller, 6-DOF 4-Wheel Independent Suspension Physics,
// Live Render-to-Texture Mirrors, Dynamic Windshield Rain-Wiper Mask, Optical SpotLight Headlights & Physics VFX.

import * as THREE from 'three';
import { sampleTerrain, sampleTerrainNormal, SURFACE_PHYSICS, WATER_LEVEL, trailCenterX, trailTangent } from './terrain.js?v=20261230c';

const TEX_BASE = '../Assets/_Project/Art/Textures/';

function loadTex(loader, path, isColor = false, repeat = 1) {
  const t = loader.load(path);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  if (repeat !== 1) t.repeat.set(repeat, repeat);
  t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

export const PAINT_FINISHES = [
  { id: 'forest',   name: 'HIGHLAND OLIVE',   hex: 0x3b5234, metal: 0.30, rough: 0.24 },
  { id: 'sand',     name: 'SAHYADRI SAND',    hex: 0xa69474, metal: 0.22, rough: 0.28 },
  { id: 'graphite', name: 'GRAPHITE SLATE',   hex: 0x2c3338, metal: 0.48, rough: 0.20 },
  { id: 'terracotta', name: 'LATERITE RUST',  hex: 0x8c3c24, metal: 0.35, rough: 0.26 },
  { id: 'glacier',  name: 'SUMMIT WHITE',     hex: 0xd4d8d4, metal: 0.16, rough: 0.22 },
  { id: 'cobalt',   name: 'MONSOON BLUE',     hex: 0x254866, metal: 0.46, rough: 0.20 },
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
    this.mass = 2150; // kg
    this.wheelRadius = 0.44; // 35" MT tire
    this.baseRestTravel = 0.28; // matches 0.14m static sag -> flush wheel-arch rest at y=0.44!
    this.liftHeight = 0.0; // Workshop upgrade (+0.09m lifted suspension)
    this.steerAngle = 0; // current front wheel steer radians
    this.wheelSpin = 0;
    this.rpm = 820;
    this.gear = 1; // -1=R, 1..5
    this.speedMps = 0;
    this.reverseHoldTimer = 0;
    this.onCollision = null;
    this.fuel = 1.0;
    this.engineTemp = 0.38;
    this.mudAmount = 0.12;
    this.wetness = 0.10;
    this.lowRange4L = false;
    this.diffLock = false;
    this.airedDown18Psi = false;
    this.headlightsOn = false;
    this.wipersOn = false;
    this.wiperPhase = 0;
    this.winchActive = false;
    this.winchAnchor = new THREE.Vector3();
    this.winchTension = 0;
    this.currentSurface = 'Dirt';
    this.currentZone = 'Highlands Basecamp';
    this.submergedDepth = 0;

    // 4 independent wheel telemetry slots (FL, FR, RL, RR — exact equilibrium at wheel hub y=0.44!)
    this.wheelOffsets = [
      new THREE.Vector3( 0.84, 0.58,  1.34), // FL (+X is driver left)
      new THREE.Vector3(-0.84, 0.58,  1.34), // FR
      new THREE.Vector3( 0.84, 0.58, -1.34), // RL
      new THREE.Vector3(-0.84, 0.58, -1.34), // RR
    ];
    this.wheelState = this.wheelOffsets.map(() => ({
      compression: 0.50,
      grounded: true,
      worldContact: new THREE.Vector3(),
      surface: 'Dirt',
      slip: 0,
      dropY: 0.44,
    }));

    // Real 3D Workshop Upgrades State
    this.upgrades = {
      paint: 'forest',
      rim: 'gunmetal',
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
    this.mirrorCamera = new THREE.PerspectiveCamera(62, 2.0, 0.3, 140);
    this.mirrorFrameCounter = 0;

    // Dynamic Windshield Rain-Droplet Mask wiped by 3D wiper blades!
    this.windshieldCanvas = document.createElement('canvas');
    this.windshieldCanvas.width = 256;
    this.windshieldCanvas.height = 128;
    this.windshieldCtx = this.windshieldCanvas.getContext('2d');
    this.windshieldTex = new THREE.CanvasTexture(this.windshieldCanvas);
    this.windshieldDrops = [];

    // Physics-Driven 3D Particle Pool (non-circular organic dust puffs & jagged mud/water clumps!)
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

  async load() {
    const gltf = await this.gltfLoader.loadAsync('../Assets/_Project/Art/Vehicles/trail_scout_4x4.glb');
    this.model = gltf.scene;
    this.root.add(this.model);

    // Index named articulated nodes from our sculpted .glb
    this.model.traverse((obj) => {
      if (obj.name) this.nodes[obj.name] = obj;
    });

    // Bake & bind real 1024x1024 photographic PBR textures onto every automotive & cockpit material!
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

    // Clearcoat Automotive Paint with dynamic height-masked mud accumulation & rain wetness!
    this.bodyPaintMat = new THREE.MeshPhysicalMaterial({
      color: 0xd6d0be,
      metalness: 0.20,
      roughness: 0.28,
      clearcoat: 1.0,
      clearcoatRoughness: 0.14,
      normalMap: tMetalNrm,
      normalScale: new THREE.Vector2(0.08, 0.08),
      envMapIntensity: 1.32,
    });
    injectMudWetnessShader(this.bodyPaintMat, false);

    // Photographic Weathered Striped Expedition Hood Livery (IMG_4315 Ivory/Red/Charcoal stripes!)
    this.hoodLiveryMat = new THREE.MeshPhysicalMaterial({
      map: tHoodAlb,
      normalMap: tHoodNrm,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: tHoodRgh,
      roughness: 0.42,
      metalness: 0.16,
      clearcoat: 0.72,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.25,
    });
    injectMudWetnessShader(this.hoodLiveryMat, true);

    this.rimMat = new THREE.MeshStandardMaterial({
      color: 0x42474a,
      metalness: 0.88,
      roughness: 0.28,
      normalMap: tMetalNrm,
      normalScale: new THREE.Vector2(0.22, 0.22),
      envMapIntensity: 1.4,
    });

    const tireMat = new THREE.MeshStandardMaterial({
      map: tTireAlb,
      normalMap: tTireNrm,
      normalScale: new THREE.Vector2(1.5, 1.5),
      roughnessMap: tTireRgh,
      aoMap: tTireAo,
      roughness: 0.86,
      metalness: 0.02,
    });

    const leatherMat = new THREE.MeshStandardMaterial({
      map: tLeathAlb,
      normalMap: tLeathNrm,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: tLeathRgh,
      roughness: 0.66,
      metalness: 0.0,
    });

    // Photographic Chipped Olive-Green Painted Steel Dash (IMG_4315 signature cockpit look!)
    const dashMetalMat = new THREE.MeshStandardMaterial({
      map: tDashAlb,
      normalMap: tDashNrm,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: tDashRgh,
      roughness: 0.62,
      metalness: 0.26,
      envMapIntensity: 0.85,
    });

    const jerrycanMat = new THREE.MeshStandardMaterial({
      color: 0x8e2116,
      normalMap: tDashNrm,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.44,
      metalness: 0.28,
    });

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x24282b,
      normalMap: tMetalNrm,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: tMetalRgh,
      roughness: 0.44,
      metalness: 0.78,
    });

    // Live Render-to-Texture Reflective Mirror Material (DoubleSide guarantees rear-facing mirror planes are NEVER culled!)
    this.mirrorRT.texture.wrapS = THREE.RepeatWrapping;
    this.mirrorRT.texture.repeat.x = -1;
    this.mirrorRT.texture.offset.x = 1;
    this.mirrorMat = new THREE.MeshBasicMaterial({
      map: this.mirrorRT.texture,
      color: 0xdce4e8,
      side: THREE.DoubleSide,
    });

    // Dynamic Windshield Glass with Rain-Droplet Mask!
    this.windshieldMat = new THREE.MeshPhysicalMaterial({
      color: 0x9ab4be,
      transparent: true,
      opacity: 0.20,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      alphaMap: null,
      map: this.windshieldTex,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.headlightEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0xfff4d6,
      emissive: 0xffe4a8,
      emissiveIntensity: 0.3,
      roughness: 0.12,
    });
    this.taillightEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0x8a100c,
      emissive: 0xd81810,
      emissiveIntensity: 0.25,
      roughness: 0.18,
    });

    this.gaugeMats = [
      new THREE.MeshStandardMaterial({ map: tGaugeSpd, emissiveMap: tGaugeSpd, emissive: 0xffe8c2, emissiveIntensity: 0.42, roughness: 0.28, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ map: tGaugeRpm, emissiveMap: tGaugeRpm, emissive: 0xffe8c2, emissiveIntensity: 0.42, roughness: 0.28, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ map: tGaugeFuel, emissiveMap: tGaugeFuel, emissive: 0xffe8c2, emissiveIntensity: 0.42, roughness: 0.28, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ map: tGaugeTmp, emissiveMap: tGaugeTmp, emissive: 0xffe8c2, emissiveIntensity: 0.42, roughness: 0.28, side: THREE.DoubleSide }),
    ];

    this.model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const mn = o.material ? o.material.name : '';
      if (mn === 'Mat_BodyPaint') o.material = this.bodyPaintMat;
      else if (mn === 'Mat_HoodLivery') o.material = this.hoodLiveryMat;
      else if (mn === 'Mat_AlloyRim') o.material = this.rimMat;
      else if (mn === 'Mat_TireRubber') o.material = tireMat;
      else if (mn === 'Mat_LeatherDark') o.material = leatherMat;
      else if (mn === 'Mat_DashPainted') o.material = dashMetalMat;
      else if (mn === 'Mat_JerrycanRed') o.material = jerrycanMat;
      else if (mn === 'Mat_SteelArmor' || mn === 'Mat_ChassisIron') o.material = steelMat;
      else if (mn === 'Mat_MirrorGlass') { o.material = this.mirrorMat; o.castShadow = false; }
      else if (mn === 'Mat_WindshieldGlass') { o.material = this.windshieldMat; o.castShadow = false; }
      else if (mn === 'Mat_WindowGlass') { o.castShadow = false; }
      else if (mn === 'Mat_HeadlightEmissive') o.material = this.headlightEmissiveMat;
      else if (mn === 'Mat_TaillightEmissive') o.material = this.taillightEmissiveMat;
      else if (mn === 'Mat_GaugeSpeed') o.material = this.gaugeMats[0];
      else if (mn === 'Mat_GaugeRpm') o.material = this.gaugeMats[1];
      else if (mn === 'Mat_GaugeFuel') o.material = this.gaugeMats[2];
      else if (mn === 'Mat_GaugeTemp') o.material = this.gaugeMats[3];
    });

    // Grounded soft contact shadow decal directly beneath chassis so the truck NEVER floats visually!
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
      new THREE.PlaneGeometry(2.55, 5.1),
      new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, opacity: 0.78 })
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.y = 0.04;
    this.root.add(this.contactShadow);

    // Real Optical Headlight SpotLights + Subtle Volumetric Atmospheric Beam Cones!
    this._setupHeadlights();

    // Initialize Physics-Driven 3D Particle Pool (organic dust puffs + jagged mud clumps!)
    this._setupParticlePool();

    // Apply initial upgrades & place at Basecamp trailhead
    this.applyUpgrades();
    this.placeAt(trailCenterX(0), 0, 0);
  }

  _setupHeadlights() {
    this.spotLights = [];
    this.volumetricCones = [];
    const bodyRoot = this.nodes['Chassis_Body_Group'] || this.model;

    // Left & Right Optical Headlight SpotLights from recessed parabolic reflectors (ZERO fake cones!)
    for (const side of [-1, 1]) {
      const spot = new THREE.SpotLight(0xfff0cc, 0.0, 82, Math.PI * 0.27, 0.62, 1.2);
      spot.position.set(side * 0.65, 0.95, 2.14);
      const tgt = new THREE.Object3D();
      tgt.position.set(side * 1.15, -0.35, 26.0);
      bodyRoot.add(tgt);
      spot.target = tgt;
      bodyRoot.add(spot);
      this.spotLights.push(spot);
    }

    // Auxiliary Roof LED Light Bar SpotLight (active when Upgrade_LightBar is installed!)
    this.roofSpot = new THREE.SpotLight(0xeef6ff, 0.0, 105, Math.PI * 0.34, 0.55, 1.15);
    this.roofSpot.position.set(0, 2.02, 0.54);
    const roofTgt = new THREE.Object3D();
    roofTgt.position.set(0, -0.45, 36.0);
    bodyRoot.add(roofTgt);
    this.roofSpot.target = roofTgt;
    bodyRoot.add(this.roofSpot);

    // Subtle Cockpit Instrument Warm Ambient Light so 3D interior gauges remain readable at night
    this.cabinLight = new THREE.PointLight(0xffcf8a, 0.5, 2.4, 2.0);
    this.cabinLight.position.set(0.28, 1.48, 0.24);
    bodyRoot.add(this.cabinLight);
  }

  _setupParticlePool() {
    this.dustTex = this.texLoader.load(TEX_BASE + 'particle_dust_puff.png');
    this.dustTex.colorSpace = THREE.SRGBColorSpace;
    this.mudTex = this.texLoader.load(TEX_BASE + 'particle_mud_clump.png');
    this.mudTex.colorSpace = THREE.SRGBColorSpace;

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
        size: 0.4,
        grow: 1.0,
        gravity: 6.0,
        maxAlpha: 0.7,
      });
    }
    this.particleCursor = 0;
  }

  emitParticle(pos, vel, kind, size = 0.45, life = 0.7) {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % this.maxParticles;
    p.pos.copy(pos);
    p.vel.copy(vel);
    p.life = life;
    p.maxLife = life;
    p.size = size;
    const mat = p.sprite.material;
    if (kind === 'mud') {
      mat.map = this.mudTex;
      mat.color.setHex(0x4a3524);
      p.gravity = 13.5;
      p.grow = 0.65;
      p.maxAlpha = 0.90;
    } else if (kind === 'water') {
      mat.map = this.dustTex;
      mat.color.setHex(0xdaf0f8);
      p.gravity = 11.0;
      p.grow = 1.65;
      p.maxAlpha = 0.76;
    } else if (kind === 'gravel') {
      mat.map = this.mudTex;
      mat.color.setHex(0x6b675e);
      p.gravity = 16.0;
      p.grow = 0.4;
      p.maxAlpha = 0.85;
    } else {
      // dry trail dust plume
      mat.map = this.dustTex;
      mat.color.setHex(0xa89275);
      p.gravity = 1.2;
      p.grow = 2.6;
      p.maxAlpha = 0.48;
    }
    mat.rotation = Math.random() * Math.PI * 2;
    p.sprite.position.copy(pos);
    p.sprite.scale.set(size, size, 1);
    p.sprite.visible = true;
  }

  applyUpgrades() {
    const pf = PAINT_FINISHES.find((p) => p.id === this.upgrades.paint) || PAINT_FINISHES[0];
    if (this.bodyPaintMat) {
      this.bodyPaintMat.color.setHex(pf.hex);
      this.bodyPaintMat.metalness = pf.metal;
      this.bodyPaintMat.roughness = pf.rough;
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

    this.liftHeight = this.upgrades.liftKit ? 0.09 : 0.0;
    const tireScale = this.upgrades.mudTires ? 1.07 : 1.0;
    this.wheelRadius = 0.44 * tireScale;
    ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR'].forEach((n) => {
      if (this.nodes[n]) this.nodes[n].scale.setScalar(tireScale);
    });
  }

  placeAt(x, z, yaw = null, overrideY = null) {
    const t = trailTangent(z);
    this.yaw = yaw !== null ? yaw : Math.atan2(t.x, t.z);
    const groundY = overrideY !== null ? overrideY : sampleTerrain(x, z).height;
    this.pos.set(x, groundY + 0.01, z);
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
      this.wheelState[i].dropY = 0.44;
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
      const springK = 38000;
      const damperC = 6400;
      const staticSag = 0.14;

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
          // Exact model-space hub alignment: 0.44 at static equilibrium sag (0.14m), articulating 0.30..0.56 cleanly!
          ws.dropY = THREE.MathUtils.clamp(0.44 + (clampedPen - staticSag), 0.30, 0.56);

          const fSpring = Math.max(0, clampedPen * springK + compVel * damperC);
          totalNormalForce += fSpring;
          // RHS Pitch (+X left thumb): front (+Z) lift -> NEGATIVE pitch
          pitchTorque -= off.z * fSpring * 0.46;
          // RHS Roll (+Z forward thumb): left (+X) lift -> POSITIVE roll! (Fixed inverted sign bug!)
          rollTorque += off.x * fSpring * 0.58;

          const sp = SURFACE_PHYSICS[s.surface] || SURFACE_PHYSICS.Dirt;
          avgGrip += sp.grip;
          avgDrag += sp.drag;
          if (i === 0 || s.surface === 'WetMud' || s.surface === 'Water' || s.surface === 'Rock') {
            domSurface = s.surface;
          }
          this.currentZone = s.zone;
        } else {
          ws.compression += (0 - ws.compression) * Math.min(1, sdt * 12);
          ws.grounded = false;
          ws.dropY += (0.30 - ws.dropY) * Math.min(1, sdt * 14);
        }
      }

      // Stabilizer anti-roll bar restoring force across left/right pairs (planted heavy 4x4 feel!)
      const frontAntiRoll = (this.wheelState[0].compression - this.wheelState[1].compression) * 1400;
      const rearAntiRoll  = (this.wheelState[2].compression - this.wheelState[3].compression) * 1400;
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

        const activeRatio = (this.gear < 0 ? 3.85 : gearRatios[this.gear - 1]) * rangeMult;
        const targetRpm = THREE.MathUtils.clamp(
          820 + (Math.abs(fwdSpeed) / this.wheelRadius) * activeRatio * 44 + (input.throttle * 1150) + (this.gear < 0 ? input.brake * 900 : 0),
          780, 5600
        );
        this.rpm += (targetRpm - this.rpm) * Math.min(1, sdt * 7.5);

        const rpmNorm = (this.rpm - 800) / 4800;
        const torqueCurve = 0.74 + 0.26 * Math.sin(rpmNorm * Math.PI * 0.85);
        const topSpeed = (this.lowRange4L ? 8.5 : 22.0) * (this.airedDown18Psi ? 0.88 : 1.0);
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
            driveForce = (460 * activeRatio * 3.7 * torqueCurve * gov * fuelMult * input.throttle) / this.wheelRadius;
            this.fuel = Math.max(0, this.fuel - sdt * (0.00055 + input.throttle * 0.00095));
          }
        } else if (input.brake > 0.01) {
          if (fwdSpeed > 0.30) {
            driveForce = -this.mass * 11.5 * input.brake;
          } else if (this.gear < 0) {
            const revGov = fwdSpeed < -6.5 ? 0 : 1;
            driveForce = -(340 * 3.8 * 3.5 * input.brake * revGov) / this.wheelRadius;
          } else {
            // Standstill hill-hold brake during the 0.20s pause before Reverse engages
            driveForce = -fwdSpeed * this.mass * 18.0 - gFwd * this.mass;
          }
        } else {
          // Natural engine braking + gentle standstill static rolling resistance (NEVER auto-drives!)
          driveForce = -fwdSpeed * (this.lowRange4L ? 520 : 160);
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
        const wheelBase = 2.68;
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

      // 7. Integrate 3D World Position, Solid Obstacle Collisions & Ground Clamp
      this.pos.addScaledVector(this.vel, sdt);
      this.pos.x = THREE.MathUtils.clamp(this.pos.x, -76, 76);
      this.pos.z = THREE.MathUtils.clamp(this.pos.z, -24, 182);

      // Solid 2-sphere chassis collision against 3D tree trunks, canyon cliffs, camp tent & far convoy truck!
      const colliders = (this.world && this.world.solidColliders) ? this.world.solidColliders : [];
      if (colliders.length > 0) {
        const sinY = Math.sin(this.yaw), cosY = Math.cos(this.yaw);
        const probes = [
          { x: this.pos.x + sinY * 1.32, z: this.pos.z + cosY * 1.32, r: 0.94 },
          { x: this.pos.x - sinY * 1.32, z: this.pos.z - cosY * 1.32, r: 0.94 },
        ];
        for (let ci = 0; ci < colliders.length; ci++) {
          const col = colliders[ci];
          const maxCheck = col.r + 2.6;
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
                  if (this.onCollision) this.onCollision(impact, col.kind);
                }
              }
            }
          }
        }
      }

      const centerGround = sampleTerrain(this.pos.x, this.pos.z).height;
      const minChassisY = centerGround - 0.04 + this.liftHeight * 0.4;
      if (this.pos.y < minChassisY) {
        this.pos.y = minChassisY;
        if (this.vel.y < 0) this.vel.y *= -0.10;
      }

      // Spin visual wheels proportionally to ground speed + wheelspin!
      const spinVel = fwdSpeed + (input.throttle > 0.1 && this.wheelState[0].slip > 0.65 ? input.throttle * 4.5 : 0);
      this.wheelSpin += (spinVel / this.wheelRadius) * sdt;
    }

    // Engine thermal gauge & persistent tire tracks + physics-driven 3D particles!
    const targetTemp = 0.36 + (this.rpm / 5600) * 0.38 + (this.lowRange4L ? 0.08 : 0);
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

    for (let i = 0; i < 4; i++) {
      const ws = this.wheelState[i];
      if (!ws.grounded) continue;
      const sideSign = (i === 0 || i === 2) ? 1 : -1; // +X is left, -X is right
      // Persistent tire tracks in Dirt/Mud/Grass matching actual 4 wheel contact positions!
      if (absSpd > 0.25 && (ws.surface === 'Dirt' || ws.surface === 'Mud' || ws.surface === 'WetMud' || ws.surface === 'Grass')) {
        const trackIntensity = ws.surface === 'WetMud' ? 0.50 : (ws.surface === 'Mud' ? 0.38 : 0.20);
        this.world.stampTireTrack(i, ws.worldContact.x, ws.worldContact.z, trackIntensity, 0.36);
      }

      // Physics-driven wheel contact VFX (stops naturally when stationary!)
      const activeSpin = absSpd > 1.1 || (input.throttle > 0.15 && ws.slip > 0.52);
      if (activeSpin && Math.random() < Math.min(0.95, (absSpd * 0.13 + ws.slip * 0.55) * dt * 36)) {
        const pPos = ws.worldContact.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.18, 0.18, (Math.random() - 0.5) * 0.18));
        const kick = fwd.clone().multiplyScalar(-Math.max(1.5, absSpd * 0.58) - Math.random() * 2.6);
        // Outward fender rooster-tail arc (IMG_4317 muddy tire spray fan!)
        kick.addScaledVector(right, sideSign * (1.2 + Math.random() * 2.6));
        kick.y = 2.0 + Math.random() * 3.1 + ws.slip * 1.6;

        if (this.submergedDepth > 0.08 || ws.surface === 'Water') {
          this.emitParticle(pPos, kick.clone().multiplyScalar(1.15), 'water', 0.48 + Math.random() * 0.52, 0.68);
          if (i < 2) {
            // Secondary forward-outward bow-wave spray sheet on front tires!
            const bow = fwd.clone().multiplyScalar(absSpd * 0.45).addScaledVector(right, sideSign * (2.2 + Math.random() * 1.8));
            bow.y = 2.3 + Math.random() * 1.8;
            this.emitParticle(pPos, bow, 'water', 0.44 + Math.random() * 0.40, 0.58);
          }
          if (Math.random() < 0.25) this.addWindshieldDroplet(true);
        } else if (ws.surface === 'Mud' || ws.surface === 'WetMud') {
          this.emitParticle(pPos, kick, 'mud', 0.28 + Math.random() * 0.34, 0.72);
          // Backlit muddy water mist curtain fanning out of front wheel arches in wet monsoon mud (IMG_4317!)
          if (ws.surface === 'WetMud' || this.wetness > 0.45) {
            const sprayVel = kick.clone().multiplyScalar(0.92).addScaledVector(right, sideSign * 1.1);
            sprayVel.y += 0.6;
            this.emitParticle(pPos, sprayVel, 'water', 0.38 + Math.random() * 0.42, 0.58);
          }
          if (Math.random() < 0.18) this.addWindshieldDroplet(false);
        } else if (ws.surface === 'Rock') {
          this.emitParticle(pPos, kick.multiplyScalar(0.75), 'gravel', 0.16 + Math.random() * 0.18, 0.55);
        } else {
          this.emitParticle(pPos, kick.multiplyScalar(0.42), 'dust', 0.55 + Math.random() * 0.55, 0.95);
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

    if (this.nodes['Chassis_Body_Group']) {
      this.nodes['Chassis_Body_Group'].position.y = this.liftHeight;
    }

    const names = ['FL', 'FR', 'RL', 'RR'];
    for (let i = 0; i < 4; i++) {
      const kn = this.nodes['Knuckle_Wheel_' + names[i]];
      const wh = this.nodes['Wheel_' + names[i]];
      if (kn) {
        kn.position.y = this.wheelState[i].dropY + this.liftHeight * 0.25;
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

    // Pure Real Optical SpotLights (zero artificial geometric cones!)
    const lampsActive = this.headlightsOn || isNight;
    const spotPower = lampsActive ? (isNight ? 95.0 : 12.0) : 0.0;
    for (const sl of this.spotLights) sl.intensity = spotPower;
    if (this.roofSpot) this.roofSpot.intensity = (lampsActive && this.upgrades.lightBar) ? (isNight ? 115.0 : 14.0) : 0.0;
    if (this.headlightEmissiveMat) this.headlightEmissiveMat.emissiveIntensity = lampsActive ? 2.4 : 0.12;
    if (this.taillightEmissiveMat) this.taillightEmissiveMat.emissiveIntensity = braking ? 3.2 : (lampsActive ? 1.4 : 0.18);
    const gaugeGlow = isNight ? 0.95 : 0.36;
    for (const gm of this.gaugeMats) gm.emissiveIntensity = gaugeGlow;
    if (this.cabinLight) this.cabinLight.intensity = isNight ? 1.0 : 0.45;

    if (this.winchActive) {
      const fairlead = new THREE.Vector3(0, 0.68 + this.liftHeight, 2.34).applyMatrix4(this.root.matrixWorld);
      const posAttr = this.winchLine.geometry.attributes.position;
      posAttr.setXYZ(0, fairlead.x, fairlead.y, fairlead.z);
      posAttr.setXYZ(1, this.winchAnchor.x, this.winchAnchor.y, this.winchAnchor.z);
      posAttr.needsUpdate = true;
      this.winchLine.visible = true;
    }

    if (this.contactShadow) {
      const gY = sampleTerrain(this.pos.x, this.pos.z).height;
      this.contactShadow.position.y = Math.max(-0.5, gY - this.pos.y + 0.04);
    }
  }

  updateLiveMirrors(renderer, qualityTier) {
    this.mirrorFrameCounter++;
    const interval = qualityTier === 'HIGH' ? 2 : (qualityTier === 'MED' ? 4 : 8);
    if (this.mirrorFrameCounter % interval !== 0) return;

    this.root.updateMatrixWorld(true);
    const camLocalPos = new THREE.Vector3(0, 1.85 + this.liftHeight, -2.15);
    const lookLocalPos = new THREE.Vector3(0, 1.35 + this.liftHeight, -22.0);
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
    // Authentic IMG_4315 SnowRunner/Expeditions driver-seat framing:
    // Cleanly shows overhead sun-visor edge, rubber windshield gasket, left door hinges & red jerrycan,
    // weathered olive steel dash + all 4 chrome dials ABOVE the bottom HUD, sleek steering wheel, striped hood & wide gorge!
    outPos.set(0.34, 1.50 + this.liftHeight, -0.18).applyMatrix4(this.root.matrixWorld);
    outLook.set(0.14, 1.28 + this.liftHeight, 6.5).applyMatrix4(this.root.matrixWorld);
  }

  getBonnetCameraPose(outPos, outLook) {
    this.root.updateMatrixWorld(true);
    outPos.set(0.0, 1.62 + this.liftHeight, 0.72).applyMatrix4(this.root.matrixWorld);
    outLook.set(0.0, 1.18 + this.liftHeight, 12.0).applyMatrix4(this.root.matrixWorld);
  }

  getBumperCameraPose(outPos, outLook) {
    this.root.updateMatrixWorld(true);
    outPos.set(0.0, 0.88 + this.liftHeight, 2.38).applyMatrix4(this.root.matrixWorld);
    outLook.set(0.0, 0.72 + this.liftHeight, 14.0).applyMatrix4(this.root.matrixWorld);
  }

  getWheelCameraPose(outPos, outLook) {
    this.root.updateMatrixWorld(true);
    // Signature SnowRunner/Expeditions fender-mounted crawl cam showing front-left knobby tire, coilover spring & rock contact!
    outPos.set(1.52, 0.78 + this.liftHeight, -0.35).applyMatrix4(this.root.matrixWorld);
    outLook.set(0.75, 0.44 + this.liftHeight * 0.4, 3.8).applyMatrix4(this.root.matrixWorld);
  }
}
