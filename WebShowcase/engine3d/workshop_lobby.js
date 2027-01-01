// OFFROAD: EXPEDITION — Living 3D Highlands Basecamp Character (Mixamo Rigged Soldier.glb)
// & Interactive 3D Concrete Automotive Workshop Bay with Real 3D Part Inspection Cameras.

import * as THREE from 'three';
import { baseTerrainHeight, trailCenterX } from './terrain.js?v=20261231a';

const TEX_BASE = '../Assets/_Project/Art/Textures/';
export const WORKSHOP_ORIGIN = new THREE.Vector3(-180, 0, 0);

// Close-up component inspection camera presets inside the 3D Workshop!
export const WORKSHOP_CAMERAS = {
  overview:   { pos: [ 4.9, 2.35, 5.5], target: [ 0.75, 1.12, -0.25] },
  front:      { pos: [ 2.1, 1.35, 4.3], target: [ 0.0, 0.85,  1.8] },
  wheels:     { pos: [ 3.2, 0.82, 2.1], target: [ 0.7, 0.52,  1.25] },
  roof:       { pos: [ 3.8, 3.15, 2.6], target: [ 0.0, 1.92, -0.3] },
  interior:   { pos: [ 1.6, 1.65, 0.45], target: [ 0.2, 1.24,  0.38] },
  suspension: { pos: [ 2.6, 0.72, 2.9], target: [ 0.4, 0.56,  1.34] },
};

export const CHARACTER_OUTFITS = [
  { id: 'ranger',   name: 'HIGHLAND RANGER', tint: 0x3f523a, jacket: 0x3f523a, pants: 0x2a2e2c, pack: 0x5c4a34 },
  { id: 'desert',   name: 'SAHYADRI KHAKI',  tint: 0x8f7e5f, jacket: 0x8f7e5f, pants: 0x363b30, pack: 0x453b2c },
  { id: 'tactical', name: 'MONSOON RIDER',   tint: 0x2f3c46, jacket: 0x2f3c46, pants: 0x1e2226, pack: 0x3a4248 },
  { id: 'rescue',   name: 'SUMMIT RESCUE',   tint: 0xb85524, jacket: 0xb85524, pants: 0x242c36, pack: 0x2a2e30 },
];

export class ExpeditionCharacterAndWorkshop {
  constructor(scene, gltfLoader, textureLoader) {
    this.scene = scene;
    this.gltfLoader = gltfLoader;
    this.texLoader = textureLoader;

    this.characterRoot = null;
    this.mixer = null;
    this.charMeshes = [];
    this.charUniforms = {
      uJacketCol: { value: new THREE.Color(0x3f523a) },
      uPantsCol:  { value: new THREE.Color(0x2a2e2c) },
    };
    this.packMat = null;
    this.capMat = null;
    this.workshopGroup = new THREE.Group();
    this.workshopGroup.name = 'AutomotiveWorkshop3D';
    this.workshopGroup.position.copy(WORKSHOP_ORIGIN);
    scene.add(this.workshopGroup);
  }

  async build() {
    await this._loadRiggedCharacter();
    this._buildConcreteWorkshopBay();
  }

  async _loadRiggedCharacter() {
    // Load Mixamo skeletal rig & restyle materials from glossy sci-fi armor into matte woven Indian expedition gear!
    const gltf = await this.gltfLoader.loadAsync('../ThirdParty/ThreeJS/assets/models/Soldier.glb');
    const char = gltf.scene;
    char.name = 'ExpeditionDriverCharacter';
    char.scale.setScalar(1.02);

    const clothMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.05,
      envMapIntensity: 0.45,
    });
    const cx = trailCenterX(0) + 2.38;
    const cz = 0.95;
    const groundY = baseTerrainHeight(cx, cz);
    this.charUniforms.uBaseY = { value: groundY };

    clothMat.onBeforeCompile = (shader) => {
      shader.uniforms.uJacketCol = this.charUniforms.uJacketCol;
      shader.uniforms.uPantsCol = this.charUniforms.uPantsCol;
      shader.uniforms.uBaseY = this.charUniforms.uBaseY;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nuniform float uBaseY;\nvarying float vBodyH;\nvarying vec3 vWorldPos;`)
        .replace('#include <project_vertex>', `
          vec4 wpChar = modelMatrix * vec4(transformed, 1.0);
          vBodyH = wpChar.y - uBaseY;
          vWorldPos = wpChar.xyz;
          #include <project_vertex>
        `);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `
          #include <common>
          uniform vec3 uJacketCol;
          uniform vec3 uPantsCol;
          varying float vBodyH;
          varying vec3 vWorldPos;
        `)
        .replace('#include <map_fragment>', `
          // True skinned world-space meters above boots (0.00m..1.80m — immune to Mixamo Z-up/cm bind pose!)
          float h = clamp(vBodyH, 0.0, 2.0);
          vec3 bootsCol = vec3(0.14, 0.09, 0.06);
          vec3 beltCol  = vec3(0.08, 0.07, 0.06);
          vec3 skinCol  = vec3(0.42, 0.27, 0.18); // Natural warm Indian bronze skin tone on neck/face!
          vec3 hairCol  = vec3(0.06, 0.05, 0.05);
          float weave = 0.93 + 0.07 * sin(vWorldPos.x * 80.0 + vWorldPos.z * 80.0) * cos(vWorldPos.y * 85.0);

          vec3 col = mix(bootsCol, uPantsCol, smoothstep(0.19, 0.27, h));
          col = mix(col, beltCol, smoothstep(0.87, 0.92, h) * (1.0 - smoothstep(0.96, 1.01, h)));
          col = mix(col, uJacketCol, smoothstep(0.97, 1.04, h));
          col = mix(col, skinCol, smoothstep(1.44, 1.50, h));
          col = mix(col, hairCol, smoothstep(1.64, 1.70, h));
          diffuseColor.rgb = col * weave;
        `);
    };

    const goggleMat = new THREE.MeshStandardMaterial({
      color: 0x161c20,
      roughness: 0.22,
      metalness: 0.65,
      envMapIntensity: 0.9,
    });

    let spineBone = null;
    let headBone = null;
    char.traverse((o) => {
      if (o.isBone) {
        if (/Spine2/i.test(o.name)) spineBone = o;
        else if (/^mixamorig:?Head$/i.test(o.name)) headBone = o;
      }
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        const isVisor = /visor/i.test(o.name) || /visor/i.test(o.material?.name || '');
        o.material = isVisor ? goggleMat : clothMat;
        this.charMeshes.push(o);
      }
    });

    // Attach sleek 3D 45L Expedition Trekking Backpack + Rolled Tarp + Radio Antenna onto Spine2 bone!
    this.packMat = new THREE.MeshStandardMaterial({ color: 0x453b2c, roughness: 0.88, metalness: 0.05 });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x1b1e1c, roughness: 0.9 });
    const tarpMat = new THREE.MeshStandardMaterial({ color: 0x3b4d36, roughness: 0.82 });
    if (spineBone) {
      const packGrp = new THREE.Group();
      packGrp.name = 'ExplorerBackpack3D';
      packGrp.scale.setScalar(100);
      packGrp.position.set(0, 5, -13);
      const mainBag = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.36, 0.14), this.packMat);
      const topFlap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.15), strapMat);
      topFlap.position.set(0, 0.17, -0.01);
      const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.28, 10), tarpMat);
      bedroll.rotation.z = Math.PI / 2;
      bedroll.position.set(0, 0.22, -0.02);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, 0.30, 5), strapMat);
      ant.position.set(0.10, 0.28, 0.01);
      packGrp.add(mainBag, topFlap, bedroll, ant);
      spineBone.add(packGrp);
    }
    // Attach snug Trail Expedition Cap + Mini Headlamp onto Head bone!
    this.capMat = new THREE.MeshStandardMaterial({ color: 0x364932, roughness: 0.86, metalness: 0.04 });
    if (headBone) {
      const capGrp = new THREE.Group();
      capGrp.name = 'ExplorerTrailCap3D';
      capGrp.scale.setScalar(100);
      capGrp.position.set(0, 11.8, 0.8);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.104, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.54), this.capMat);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.012, 0.10), this.capMat);
      brim.position.set(0, 0.004, 0.095);
      brim.rotation.x = 0.09;
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, 0.020, 0.020),
        new THREE.MeshStandardMaterial({ color: 0x222628, emissive: 0xffd280, emissiveIntensity: 0.85 })
      );
      lamp.position.set(0, 0.038, 0.095);
      capGrp.add(dome, brim, lamp);
      headBone.add(capGrp);
    }

    // Position Explorer beside the rig facing heroically 3/4 toward the player camera (Soldier.glb faces local -Z!)
    char.position.set(cx, groundY, cz);
    char.rotation.y = Math.PI + 0.34;
    this.scene.add(char);
    this.characterRoot = char;

    // Subtle warm lobby showcase key light illuminating BOTH explorer and dark SUV bodywork!
    this.lobbyHeroLight = new THREE.PointLight(0xffdcb0, 2.4, 12, 1.5);
    this.lobbyHeroLight.position.set(cx + 1.6, groundY + 2.6, cz + 2.8);
    this.scene.add(this.lobbyHeroLight);

    // Play genuine skeletal Idle animation clip!
    if (gltf.animations && gltf.animations.length > 0) {
      this.mixer = new THREE.AnimationMixer(char);
      const idleClip = gltf.animations.find((c) => /idle/i.test(c.name)) || gltf.animations[0];
      const action = this.mixer.clipAction(idleClip);
      action.play();
    }
  }

  setCharacterOutfit(outfitId) {
    const o = CHARACTER_OUTFITS.find((c) => c.id === outfitId) || CHARACTER_OUTFITS[0];
    this.charUniforms.uJacketCol.value.setHex(o.jacket);
    this.charUniforms.uPantsCol.value.setHex(o.pants);
    if (this.packMat) this.packMat.color.setHex(o.pack);
    if (this.capMat) this.capMat.color.setHex(o.jacket);
  }

  setCharacterVisible(vis) {
    if (this.characterRoot) this.characterRoot.visible = vis;
    if (this.lobbyHeroLight) this.lobbyHeroLight.visible = vis;
  }

  setWorkshopVisible(vis) {
    if (this.workshopGroup) this.workshopGroup.visible = vis;
  }

  _makeSignTexture(title, sub, accent = '#e08a2e', bg = '#161b1f') {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 160;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.fillStyle = '#f2e8d2';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 76);
    ctx.fillStyle = accent;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(sub, 256, 120);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  _makeTrailMapTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 320;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#141a18';
    ctx.fillRect(0, 0, 512, 320);
    // Subtle topo contour grid lines
    ctx.strokeStyle = 'rgba(130, 165, 120, 0.20)';
    ctx.lineWidth = 1.5;
    for (let x = 24; x < 512; x += 36) { ctx.beginPath(); ctx.moveTo(x, 16); ctx.lineTo(x, 304); ctx.stroke(); }
    for (let y = 24; y < 320; y += 36) { ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(496, y); ctx.stroke(); }
    // Topo rings
    ctx.strokeStyle = 'rgba(222, 209, 182, 0.28)';
    for (let r = 28; r <= 120; r += 26) {
      ctx.beginPath(); ctx.ellipse(150, 140, r * 1.2, r * 0.72, 0.2, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(370, 175, r * 1.1, r * 0.65, -0.3, 0, Math.PI * 2); ctx.stroke();
    }
    // Winding Highlands extended expedition route line + 7 glowing amber sectors
    ctx.strokeStyle = '#e08a2e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(46, 272); ctx.bezierCurveTo(118, 224, 168, 184, 240, 170);
    ctx.bezierCurveTo(312, 156, 376, 118, 456, 64);
    ctx.stroke();
    const pts = [
      [46, 272, 'BASECAMP'],
      [114, 228, 'MUD PIT'],
      [182, 188, 'ROCK PASS'],
      [252, 166, 'RIVER'],
      [322, 142, 'TIMBER BRIDGE'],
      [390, 104, 'CLOUD PLATEAU'],
      [456, 64, "EAGLE'S PEAK"],
    ];
    ctx.font = 'bold 11px sans-serif';
    for (let i = 0; i < pts.length; i++) {
      const [px, py, lbl] = pts[i];
      ctx.fillStyle = '#f2a92e';
      ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ded1b6';
      ctx.fillText(lbl, Math.max(18, Math.min(410, px - 24)), py + (i % 2 === 0 ? -10 : 18));
    }
    ctx.fillStyle = '#f2e8d2';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('THE HIGHLANDS · 420M EXTENDED TOPO MAP', 24, 34);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  _makeDiagnosticScreenTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 160;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#091412';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#52d197';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('OBD-IV · TRAIL SCOUT 4x4', 14, 24);
    ctx.fillStyle = '#e08a2e';
    ctx.fillText('TORQUE: 460 NM · 4L READY', 14, 48);
    // Telemetry waveform graph
    ctx.strokeStyle = '#52d197';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let x = 14; x < 242; x += 6) {
      const y = 112 + Math.sin(x * 0.08) * 18 + Math.cos(x * 0.21) * 8;
      if (x === 14) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = '#9aa4a0';
    ctx.font = '11px monospace';
    ctx.fillText('DIFF LOCK: OK   WINCH: 12K LB', 14, 146);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  _buildConcreteWorkshopBay() {
    const loadRep = (file, isColor, rep = 4) => {
      const t = this.texLoader.load(TEX_BASE + file);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rep, rep);
      t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = 8;
      return t;
    };

    const concAlb = loadRep('concrete_garage_albedo.png', true, 5);
    const concNrm = loadRep('concrete_garage_normal.png', false, 5);
    const concRgh = loadRep('concrete_garage_roughness.png', false, 5);

    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x8e9296,
      map: concAlb,
      normalMap: concNrm,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: concRgh,
      roughness: 0.82,
      metalness: 0.05,
      envMapIntensity: 0.22,
    });

    // 1. Concrete workshop bay slab + recessed steel center oil-drain grate
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.workshopGroup.add(floor);

    const beamMat = new THREE.MeshStandardMaterial({ color: 0x2f353a, roughness: 0.48, metalness: 0.72 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x1d2124, roughness: 0.56, metalness: 0.65 });
    const grate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.015, 2.8), darkSteel);
    grate.position.set(0, 0.008, 0.1);
    grate.receiveShadow = true;
    this.workshopGroup.add(grate);
    for (let g = -1.2; g <= 1.2; g += 0.24) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.02, 0.05), beamMat);
      slat.position.set(0, 0.011, 0.1 + g);
      this.workshopGroup.add(slat);
    }

    // Safety bay perimeter stripes + corner hazard bollards
    const bayMat = new THREE.MeshStandardMaterial({ color: 0xc27622, roughness: 0.70, metalness: 0.06 });
    const bayLines = [
      [0, 0.008,  3.25, 4.5, 0.01, 0.10],
      [0, 0.008, -3.25, 4.5, 0.01, 0.10],
      [ 2.25, 0.008, 0, 0.10, 0.01, 6.5],
      [-2.25, 0.008, 0, 0.10, 0.01, 6.5],
    ];
    for (const [x, y, z, w, h, d] of bayLines) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bayMat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      this.workshopGroup.add(m);
    }

    // 2. Industrial Garage Walls with Lower Concrete Dado Wainscoting, Corrugated Upper Cladding & Steel Trusses!
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x262b30, roughness: 0.84, metalness: 0.22 });
    const dadoMat = new THREE.MeshStandardMaterial({ color: 0x3b4044, map: concAlb, roughness: 0.88, metalness: 0.06 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xb86d1e, roughness: 0.55, metalness: 0.35 });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 7.6, 0.4), wallMat);
    backWall.position.set(0, 3.8, -8.8);
    backWall.receiveShadow = true;
    this.workshopGroup.add(backWall);

    const backDado = new THREE.Mesh(new THREE.BoxGeometry(23.6, 1.55, 0.48), dadoMat);
    backDado.position.set(0, 0.78, -8.74);
    backDado.receiveShadow = true;
    this.workshopGroup.add(backDado);

    const backStripe = new THREE.Mesh(new THREE.BoxGeometry(23.6, 0.11, 0.50), trimMat);
    backStripe.position.set(0, 1.58, -8.73);
    this.workshopGroup.add(backStripe);

    // Side walls + concrete dado + steel H-beam columns + corrugated vertical ribs + frosted upper clerestory windows!
    const windowGlowMat = new THREE.MeshStandardMaterial({
      color: 0x7a8d96, emissive: 0x3c4c56, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.1,
    });
    for (const side of [-1, 1]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7.6, 22), wallMat);
      sideWall.position.set(side * 9.8, 3.8, 0);
      sideWall.receiveShadow = true;
      this.workshopGroup.add(sideWall);

      const sideDado = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.55, 21.8), dadoMat);
      sideDado.position.set(side * 9.74, 0.78, 0);
      sideDado.receiveShadow = true;
      this.workshopGroup.add(sideDado);

      const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.11, 21.8), trimMat);
      sideStripe.position.set(side * 9.73, 1.58, 0);
      this.workshopGroup.add(sideStripe);

      for (const cz of [-7.5, -2.5, 2.5, 7.5]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.36, 7.6, 0.36), beamMat);
        col.position.set(side * 9.45, 3.8, cz);
        col.castShadow = true;
        this.workshopGroup.add(col);
      }

      // Frosted clerestory industrial skylight windows along upper left/right walls
      for (const wz of [-5.0, 0.0, 5.0]) {
        const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 3.6), darkSteel);
        winFrame.position.set(side * 9.56, 5.15, wz);
        this.workshopGroup.add(winFrame);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 3.35), windowGlowMat);
        pane.position.set(side * 9.52, 5.15, wz);
        this.workshopGroup.add(pane);
      }
    }

    // Overhead Steel Roof Trusses, Ventilation Ducting & Suspended High-Bay Fixtures
    const ceilingSlab = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), darkSteel);
    ceilingSlab.rotation.x = Math.PI / 2;
    ceilingSlab.position.y = 7.4;
    this.workshopGroup.add(ceilingSlab);

    for (const tz of [-6.5, -2.2, 2.2, 6.5]) {
      const truss = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.30, 0.24), beamMat);
      truss.position.set(0, 6.65, tz);
      this.workshopGroup.add(truss);
    }
    const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 19.2, 12), new THREE.MeshStandardMaterial({ color: 0x5c646a, roughness: 0.42, metalness: 0.72 }));
    duct.rotation.x = Math.PI / 2;
    duct.position.set(-5.8, 6.15, 0);
    this.workshopGroup.add(duct);

    // 3. Giant Back-Wall Corrugated Roll-Up Industrial Bay Door + Glowing "BAY 01" Signage + Highlands Topo Wall Map!
    const shutterMat = new THREE.MeshStandardMaterial({ color: 0x383e44, roughness: 0.52, metalness: 0.62 });
    const shutterFrame = new THREE.Mesh(new THREE.BoxGeometry(6.6, 4.6, 0.26), darkSteel);
    shutterFrame.position.set(0, 2.3, -8.56);
    this.workshopGroup.add(shutterFrame);
    for (let s = 0; s < 14; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.26, 0.14), shutterMat);
      slat.position.set(0, 0.22 + s * 0.305, -8.46);
      slat.receiveShadow = true;
      this.workshopGroup.add(slat);
    }

    const baySignTex = this._makeSignTexture('BAY 01 · HIGHLANDS GARAGE', '4×4 EXPEDITION CUSTOMIZATION & SERVICE');
    const baySign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.55),
      new THREE.MeshStandardMaterial({ map: baySignTex, emissiveMap: baySignTex, emissive: 0xffffff, emissiveIntensity: 0.42, roughness: 0.45 })
    );
    baySign.position.set(0, 5.55, -8.52);
    this.workshopGroup.add(baySign);

    // Expedition Topo Route Board mounted on left visible garage wall (right behind vehicle in overview!)
    const mapTex = this._makeTrailMapTexture();
    const mapFrame = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.25, 3.5), darkSteel);
    mapFrame.position.set(-9.52, 3.05, -2.2);
    this.workshopGroup.add(mapFrame);
    const mapBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(3.32, 2.08),
      new THREE.MeshStandardMaterial({ map: mapTex, emissiveMap: mapTex, emissive: 0xffffff, emissiveIntensity: 0.42, roughness: 0.5 })
    );
    mapBoard.rotation.y = Math.PI / 2;
    mapBoard.position.set(-9.45, 3.05, -2.2);
    this.workshopGroup.add(mapBoard);

    // 4. Overhead Industrial LED Light Bars + Clean Neutral Automotive Studio SpotLights!
    const ledMat = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, emissive: 0xede6dc, emissiveIntensity: 0.90, roughness: 0.35 });
    for (const lx of [-2.8, 2.8]) {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 6.5), darkSteel);
      housing.position.set(lx, 5.72, 0);
      this.workshopGroup.add(housing);
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 6.2), ledMat);
      fixture.position.set(lx, 5.65, 0);
      this.workshopGroup.add(fixture);
    }

    const keySpot = new THREE.SpotLight(0xfff5e8, 32, 26, Math.PI * 0.44, 0.78, 1.4);
    keySpot.position.set(4.8, 5.8, 5.2);
    keySpot.target.position.set(0, 0.9, 0);
    keySpot.castShadow = true;
    keySpot.shadow.mapSize.set(1024, 1024);
    this.workshopGroup.add(keySpot, keySpot.target);

    const rimSpot = new THREE.SpotLight(0xefe6da, 18, 24, Math.PI * 0.48, 0.78, 1.4);
    rimSpot.position.set(-5.4, 5.0, -5.0);
    rimSpot.target.position.set(0, 1.1, 0);
    this.workshopGroup.add(rimSpot, rimSpot.target);

    // Subtle warm workbench & back-wall fill lights so every garage background detail reads crisply!
    const fillPt = new THREE.PointLight(0xfff2e0, 11, 20, 1.5);
    fillPt.position.set(-4.2, 3.6, 3.4);
    this.workshopGroup.add(fillPt);

    const backWallFill = new THREE.PointLight(0xffe7c8, 12, 18, 1.5);
    backWallFill.position.set(0.5, 4.4, -6.2);
    this.workshopGroup.add(backWallFill);

    // 5. Mechanic Workbench + Illuminated Pegboard Tool Wall + Glowing OBD Diagnostic Monitor (Rear-Left!)
    const cabMat = new THREE.MeshStandardMaterial({ color: 0x99251c, roughness: 0.34, metalness: 0.56 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xc8ced4, roughness: 0.18, metalness: 0.92 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5a38, roughness: 0.74, metalness: 0.04 });

    // Heavy steel-frame butcher-block workbench against back-left wall
    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.10, 0.95), woodMat);
    benchTop.position.set(-5.9, 0.96, -7.85);
    benchTop.castShadow = true;
    benchTop.receiveShadow = true;
    this.workshopGroup.add(benchTop);
    for (const bx of [-7.45, -4.35]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.94, 0.85), darkSteel);
      leg.position.set(bx, 0.47, -7.85);
      this.workshopGroup.add(leg);
    }
    const pegboard = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.35, 0.06), new THREE.MeshStandardMaterial({ color: 0x2e3439, roughness: 0.72, metalness: 0.45 }));
    pegboard.position.set(-5.9, 2.05, -8.52);
    this.workshopGroup.add(pegboard);
    // Mounted wrenches & shop tools silhouetted across pegboard
    for (let t = 0; t < 8; t++) {
      const tool = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36 + (t % 3) * 0.14, 0.04), chromeMat);
      tool.position.set(-7.1 + t * 0.34, 2.05 + (t % 2) * 0.12, -8.46);
      this.workshopGroup.add(tool);
    }
    // Glowing OBD-IV Diagnostic Monitor on workbench
    const monFrame = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.50, 0.06), darkSteel);
    monFrame.position.set(-5.2, 1.32, -7.85);
    monFrame.rotation.y = 0.28;
    this.workshopGroup.add(monFrame);
    const diagTex = this._makeDiagnosticScreenTexture();
    const monScr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.70, 0.42),
      new THREE.MeshStandardMaterial({ map: diagTex, emissiveMap: diagTex, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.2 })
    );
    monScr.position.set(-5.19, 1.32, -7.81);
    monScr.rotation.y = 0.28;
    this.workshopGroup.add(monScr);

    // Red Rolling Mechanic Tool Chest (angled cleanly on left side)
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.18, 0.74), cabMat);
    cab.position.set(-4.7, 0.62, -4.3);
    cab.rotation.y = 0.42;
    cab.castShadow = true;
    cab.receiveShadow = true;
    this.workshopGroup.add(cab);
    for (let d = 0; d < 4; d++) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.04, 0.05), chromeMat);
      handle.position.set(-4.54, 0.30 + d * 0.22, -3.94);
      handle.rotation.y = 0.42;
      this.workshopGroup.add(handle);
    }

    // 6. Upgraded Two-Post Hydraulic Vehicle Lift with Overhead Gantry, Control Box & Swinging Lift Arms!
    const liftMat = new THREE.MeshStandardMaterial({ color: 0xc9701c, roughness: 0.40, metalness: 0.64 });
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.30, 4.2, 0.30), liftMat);
      post.position.set(side * 2.62, 2.1, -0.35);
      post.castShadow = true;
      this.workshopGroup.add(post);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.76), beamMat);
      pad.position.set(side * 2.62, 0.045, -0.35);
      this.workshopGroup.add(pad);
      // Articulated hydraulic carriage & swing arms parked neatly near base
      const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.68, 0.38), darkSteel);
      carriage.position.set(side * 2.48, 0.52, -0.35);
      this.workshopGroup.add(carriage);
      for (const armDir of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.09, 1.05), beamMat);
        arm.position.set(side * 2.28, 0.20, -0.35 + armDir * 0.55);
        arm.rotation.y = side * armDir * 0.35;
        this.workshopGroup.add(arm);
      }
    }
    // Overhead hydraulic crossbar gantry connecting the two posts
    const gantry = new THREE.Mesh(new THREE.BoxGeometry(5.55, 0.24, 0.26), liftMat);
    gantry.position.set(0, 4.25, -0.35);
    this.workshopGroup.add(gantry);
    // Hydraulic motor/pump control box mounted on left post
    const pumpBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 0.34), darkSteel);
    pumpBox.position.set(-2.86, 1.48, -0.35);
    this.workshopGroup.add(pumpBox);

    // 7. Right-Side Multi-Tier Spare Tire & Beadlock Wheel Rack, 200L Oil Drums, Air Compressor & Rolling Floor Jack!
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: 0.86, metalness: 0.02 });
    const tireGeo = new THREE.TorusGeometry(0.37, 0.15, 14, 24);
    const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.22, 12);
    rimGeo.rotateX(Math.PI / 2);

    // Two-tier steel tire storage rack along rear-right wall
    const rackGroup = new THREE.Group();
    rackGroup.position.set(5.4, 0, -5.6);
    rackGroup.rotation.y = -0.32;
    for (const rx of [-1.4, 1.4]) {
      const upright = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.35, 0.72), beamMat);
      upright.position.set(rx, 1.18, 0);
      rackGroup.add(upright);
    }
    for (const ry of [0.35, 1.35]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.07, 0.68), darkSteel);
      shelf.position.set(0, ry, 0);
      rackGroup.add(shelf);
      for (let w = 0; w < 4; w++) {
        const sp = new THREE.Mesh(tireGeo, tireMat);
        sp.position.set(-0.96 + w * 0.64, ry + 0.42, 0);
        sp.rotation.y = Math.PI / 2;
        sp.castShadow = true;
        rackGroup.add(sp);
        const hub = new THREE.Mesh(rimGeo, chromeMat);
        hub.position.copy(sp.position);
        hub.rotation.z = Math.PI / 2;
        rackGroup.add(hub);
      }
    }
    this.workshopGroup.add(rackGroup);

    // 200L Expedition Fuel & Engine Oil Drums
    const drumGeo = new THREE.CylinderGeometry(0.30, 0.30, 0.92, 16);
    const drumSpecs = [
      { x: 6.4, z: -2.2, col: 0x3b4e34 }, // olive diesel drum
      { x: 6.8, z: -1.4, col: 0x8e291e }, // red synthetic oil drum
      { x: -6.8, z: -1.6, col: 0x334758 }, // blue coolant drum
    ];
    for (const ds of drumSpecs) {
      const dm = new THREE.Mesh(drumGeo, new THREE.MeshStandardMaterial({ color: ds.col, roughness: 0.46, metalness: 0.52 }));
      dm.position.set(ds.x, 0.46, ds.z);
      dm.castShadow = true;
      dm.receiveShadow = true;
      this.workshopGroup.add(dm);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.312, 0.312, 0.06, 16), chromeMat);
      band.position.set(ds.x, 0.52, ds.z);
      this.workshopGroup.add(band);
    }

    // Industrial Red Shop Air Compressor Tank (left mid-wall)
    const compTank = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.15, 16), cabMat);
    compTank.rotation.z = Math.PI / 2;
    compTank.position.set(-6.4, 0.38, -2.9);
    compTank.castShadow = true;
    this.workshopGroup.add(compTank);
    const compMotor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.30, 0.28), darkSteel);
    compMotor.position.set(-6.4, 0.72, -2.9);
    this.workshopGroup.add(compMotor);

    // Low-Profile Hydraulic Floor Jack resting neatly beside the bay
    const jackBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.78), cabMat);
    jackBody.position.set(3.25, 0.09, 2.35);
    jackBody.rotation.y = -0.55;
    jackBody.castShadow = true;
    this.workshopGroup.add(jackBody);
    const jackHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.18, 8), chromeMat);
    jackHandle.position.set(3.62, 0.58, 2.66);
    jackHandle.rotation.set(0.55, -0.55, -0.35);
    this.workshopGroup.add(jackHandle);
  }

  update(dt) {
    if (this.mixer) this.mixer.update(dt);
  }
}
