// OFFROAD: EXPEDITION — Physical HDRI Lighting, Atmospheric Sky Scattering,
// Volumetric Cloud Dome, Soft Cascaded-Style Following Shadows & 3D World Rain.

import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { Sky } from 'three/addons/objects/Sky.js';

const HDRI_BASE = '../ThirdParty/ThreeJS/assets/hdri/';

export const ENV_PRESETS = {
  day: {
    label: 'DAYLIGHT',
    hdri: 'quarry_01_1k.hdr',
    sunElev: 31,
    sunAzim: 52,
    sunColor: 0xfff2dc,
    sunIntensity: 2.55,
    hemiSky: 0x90b4ca,
    hemiGround: 0x2c2a21,
    hemiIntensity: 0.56,
    fogColor: 0x8ea2ae,
    fogDensity: 0.0056,
    exposure: 0.94,
    bgIntensity: 0.84,
    envIntensity: 0.72,
    cloudDarkness: 0.14,
  },
  monsoon: {
    label: 'MONSOON STORM',
    hdri: 'quarry_01_1k.hdr',
    sunElev: 24,
    sunAzim: 58,
    sunColor: 0xc2d4e0,
    sunIntensity: 1.45,
    hemiSky: 0x5f7482,
    hemiGround: 0x1b1e19,
    hemiIntensity: 0.62,
    fogColor: 0x4b5c64,
    fogDensity: 0.0110,
    exposure: 0.90,
    bgIntensity: 0.56,
    envIntensity: 0.62,
    cloudDarkness: 0.72,
  },
  golden: {
    label: 'GOLDEN HOUR',
    hdri: 'spruit_sunrise_1k.hdr',
    sunElev: 17,
    sunAzim: 64,
    sunColor: 0xffb268,
    sunIntensity: 2.65,
    hemiSky: 0x98826e,
    hemiGround: 0x2a2117,
    hemiIntensity: 0.50,
    fogColor: 0x8e745e,
    fogDensity: 0.0060,
    exposure: 0.95,
    bgIntensity: 0.86,
    envIntensity: 0.75,
    cloudDarkness: 0.26,
  },
  night: {
    label: 'NIGHT TRAIL',
    hdri: 'moonless_golf_1k.hdr',
    sunElev: 28,
    sunAzim: 215,
    sunColor: 0x6c94c8,
    sunIntensity: 0.30,
    hemiSky: 0x162438,
    hemiGround: 0x080b0e,
    hemiIntensity: 0.24,
    fogColor: 0x091018,
    fogDensity: 0.012,
    exposure: 0.96,
    bgIntensity: 0.75,
    envIntensity: 0.42,
    cloudDarkness: 0.84,
  },
  workshop: {
    label: 'WORKSHOP STUDIO',
    hdri: 'quarry_01_1k.hdr',
    sunElev: 48,
    sunAzim: 42,
    sunColor: 0xfff4e4,
    sunIntensity: 0.95,
    hemiSky: 0xd8d2c8,
    hemiGround: 0x262422,
    hemiIntensity: 0.58,
    fogColor: 0x16181a,
    fogDensity: 0.0005,
    exposure: 0.94,
    bgIntensity: 0.15,
    envIntensity: 0.26,
    cloudDarkness: 0.0,
  },
};

export class HighlandsLighting {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem.compileEquirectangularShader();
    this.rgbeLoader = new RGBELoader();
    this.hdriCache = new Map();

    // Physical Directional Sun / Moon with crisp soft PCF shadows
    this.sunLight = new THREE.DirectionalLight(0xfff0d8, 2.15);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 140;
    const d = 32;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;
    this.sunTarget = new THREE.Object3D();
    scene.add(this.sunTarget);
    this.sunLight.target = this.sunTarget;
    scene.add(this.sunLight);

    // Hemisphere indirect sky/ground bounce
    this.hemiLight = new THREE.HemisphereLight(0x8db2c8, 0x333024, 0.58);
    scene.add(this.hemiLight);

    // Sky kept hidden in favor of true photographic Poly Haven CC0 HDRI skies (zero nuclear HDR blowout!)
    this.sky = new Sky();
    this.sky.scale.setScalar(600);
    this.sky.visible = false;
    scene.add(this.sky);

    // Volumetric Procedural Cloud Dome (layered fBm clouds drifting gently across HDRI sky!)
    this._buildCloudDome();

    // 3D World-Space Falling Rain Particles (stays OUTSIDE vehicle cabin!)
    this._build3DRain();

    this.currentPresetKey = 'day';
    this.rainIntensity = 0.0;
    this.sunDir = new THREE.Vector3(0.5, 0.6, 0.6).normalize();
    this._presetSeq = 0;
    this._tmpRainVec = new THREE.Vector3();
  }

  _buildCloudDome() {
    const geom = new THREE.SphereGeometry(420, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.48);
    this.cloudUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.4, 0.5, 0.6) },
      uDarkness: { value: 0.2 },
      uCoverage: { value: 0.46 },
      uNight: { value: 0.0 },
    };
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      uniforms: this.cloudUniforms,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform float uDarkness;
        uniform float uCoverage;
        uniform float uNight;
        varying vec3 vWorldDir;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                     mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        float fbm(vec2 p) {
          float s = 0.0, a = 0.5;
          for (int i = 0; i < 4; i++) {
            s += a * noise(p);
            p = p * 2.04 + vec2(11.3, 7.7);
            a *= 0.5;
          }
          return s;
        }
        void main() {
          vec3 dir = normalize(vWorldDir);
          if (dir.y < 0.06) discard;
          vec2 uv = dir.xz / (dir.y + 0.18) * 1.3 + vec2(uTime * 0.012, uTime * 0.006);
          float d1 = fbm(uv);
          float d2 = fbm(uv * 2.0 - vec2(uTime * 0.008, 0.0));
          float density = smoothstep(1.0 - uCoverage, 0.94, d1 * 0.72 + d2 * 0.34);

          float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
          float silver = pow(sunDot, 8.0) * 0.28;
          vec3 baseLit = mix(vec3(0.76, 0.79, 0.82), vec3(0.34, 0.39, 0.44), uDarkness);
          vec3 baseShadow = mix(vec3(0.42, 0.47, 0.52), vec3(0.16, 0.20, 0.24), uDarkness);
          vec3 col = mix(baseShadow, baseLit, clamp(d2 * 0.85 + silver, 0.0, 1.0));
          col = mix(col, vec3(0.05, 0.07, 0.12), uNight);

          float horizonFade = smoothstep(0.06, 0.28, dir.y);
          gl_FragColor = vec4(col, density * horizonFade * 0.62);
        }
      `,
    });
    this.cloudDome = new THREE.Mesh(geom, mat);
    this.cloudDome.name = 'VolumetricCloudDome';
    this.scene.add(this.cloudDome);
  }

  _build3DRain() {
    const count = 800;
    const positions = new Float32Array(count * 6);
    this.rainSeeds = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      this.rainSeeds[i * 4 + 0] = (Math.random() - 0.5) * 34;
      this.rainSeeds[i * 4 + 1] = Math.random() * 18;
      this.rainSeeds[i * 4 + 2] = (Math.random() - 0.5) * 34;
      this.rainSeeds[i * 4 + 3] = 14 + Math.random() * 8;
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xc8dce8,
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(geom, mat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);
  }

  async _getEnvTexture(filename) {
    if (this.hdriCache.has(filename)) return this.hdriCache.get(filename);
    const hdr = await this.rgbeLoader.loadAsync(HDRI_BASE + filename);
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const envRT = this.pmrem.fromEquirectangular(hdr);
    hdr.dispose();
    const res = { envMap: envRT.texture, rt: envRT };
    this.hdriCache.set(filename, res);
    return res;
  }

  async applyPreset(key) {
    const seq = ++this._presetSeq;
    const p = ENV_PRESETS[key] || ENV_PRESETS.day;
    this.currentPresetKey = key;

    const phi = THREE.MathUtils.degToRad(90 - p.sunElev);
    const theta = THREE.MathUtils.degToRad(p.sunAzim);
    this.sunDir.setFromSphericalCoords(1, phi, theta).normalize();

    const isWorkshop = key === 'workshop';
    const isNight = key === 'night';
    this.sky.visible = false;
    this.cloudDome.visible = !isWorkshop;

    this.cloudUniforms.uSunDir.value.copy(this.sunDir);
    this.cloudUniforms.uDarkness.value = p.cloudDarkness;
    this.cloudUniforms.uCoverage.value = key === 'monsoon' ? 0.72 : (key === 'night' ? 0.36 : 0.44);
    this.cloudUniforms.uNight.value = isNight ? 1.0 : 0.0;

    this.sunLight.color.setHex(p.sunColor);
    this.sunLight.intensity = p.sunIntensity;
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;

    this.scene.fog = new THREE.FogExp2(p.fogColor, p.fogDensity);
    this.renderer.toneMappingExposure = p.exposure;
    this.scene.environmentIntensity = p.envIntensity;
    this.scene.backgroundIntensity = p.bgIntensity;
    this.rainIntensity = (key === 'monsoon') ? 1.0 : 0.0;

    // Real Poly Haven CC0 HDRI drives BOTH physical IBL reflections AND photographic sky dome!
    try {
      const env = await this._getEnvTexture(p.hdri);
      // Guard against stale async resolution if user switched weather/workshop mid-load
      if (seq !== this._presetSeq) return;
      this.scene.environment = env.envMap;
      this.scene.background = isWorkshop ? new THREE.Color(0x16191c) : env.envMap;
    } catch (err) {
      console.warn('[Lighting] HDRI load fallback:', err);
    }
  }

  setQualityTier(tier) {
    const mapRes = tier === 'HIGH' ? 2048 : (tier === 'MED' ? 1024 : 512);
    if (this.sunLight.shadow.mapSize.x !== mapRes) {
      this.sunLight.shadow.mapSize.set(mapRes, mapRes);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
  }

  update(dt, anchorPos, vehicleMatrixInv = null) {
    this.cloudUniforms.uTime.value += dt;
    this.cloudDome.position.set(anchorPos.x, 0, anchorPos.z);

    // Follow anchor smoothly with directional shadow frustum so shadows stay crisp around the vehicle!
    const snap = 0.5;
    const tx = Math.round(anchorPos.x / snap) * snap;
    const tz = Math.round(anchorPos.z / snap) * snap;
    this.sunTarget.position.set(tx, anchorPos.y, tz);
    this.sunLight.position.set(
      tx + this.sunDir.x * 55,
      anchorPos.y + Math.max(12, this.sunDir.y * 55),
      tz + this.sunDir.z * 55
    );
    this.sunTarget.updateMatrixWorld();

    // Update 3D world-space rain streaks outside vehicle cabin!
    this.rainLines.visible = this.rainIntensity > 0.05 && this.currentPresetKey !== 'workshop';
    if (this.rainLines.visible) {
      const posAttr = this.rainLines.geometry.attributes.position;
      const arr = posAttr.array;
      const count = this.rainSeeds.length / 4;
      const tmp = this._tmpRainVec;
      for (let i = 0; i < count; i++) {
        let rx = this.rainSeeds[i * 4 + 0];
        let ry = this.rainSeeds[i * 4 + 1] - this.rainSeeds[i * 4 + 3] * dt;
        let rz = this.rainSeeds[i * 4 + 2];
        if (ry < -1.5) ry += 18.0;
        this.rainSeeds[i * 4 + 1] = ry;

        const wx = anchorPos.x + rx;
        const wy = anchorPos.y + ry;
        const wz = anchorPos.z + rz;

        // Keep rain STRICTLY outside the 3D cabin interior!
        let insideCabin = false;
        if (vehicleMatrixInv) {
          tmp.set(wx, wy, wz).applyMatrix4(vehicleMatrixInv);
          if (Math.abs(tmp.x) < 1.05 && tmp.y > 0.45 && tmp.y < 2.1 && tmp.z > -2.1 && tmp.z < 1.1) {
            insideCabin = true;
          }
        }
        const idx = i * 6;
        if (insideCabin) {
          arr[idx] = arr[idx + 1] = arr[idx + 2] = arr[idx + 3] = arr[idx + 4] = arr[idx + 5] = -9999;
        } else {
          arr[idx + 0] = wx;
          arr[idx + 1] = wy;
          arr[idx + 2] = wz;
          arr[idx + 3] = wx - 0.14;
          arr[idx + 4] = wy - 0.58;
          arr[idx + 5] = wz - 0.08;
        }
      }
      posAttr.needsUpdate = true;
    }
  }
}
