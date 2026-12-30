// OFFROAD: EXPEDITION — BGMI-Style Real-Time 3D Cinematic Game Intro Director
// Orchestrates a 4-shot real-time WebGL 2.0 cinematic flythrough inside the live Highlands 3D world:
//   Shot 1 (0.0–2.9s): Golden Sunset aerial sweep across the planar-reflected River Gorge + Studio Crest
//   Shot 2 (2.9–5.7s): Low-angle Rocky Pass Hero Reveal with suspension articulation & headlight/diesel ignition
//   Shot 3 (5.7–8.1s): First-Person 3D Cockpit ignition rev, steering check, wiper sweep & live mirrors
//   Shot 4 (8.1–11.2s): Elevated Basecamp crane swoop seamlessly locking into the Lobby camera + Title Slam
// Supports instant Skip (button / Space / Enter / Escape), Replay from Lobby, procedural Web Audio score,
// golden drifting ember particles, and optional external H.264 .mp4 trailer playback (?introVideo=<url>).

import * as THREE from 'three';
import { trailCenterX } from './terrain.js?v=20261230d';

export const INTRO_DURATION = 11.2;

const SHOTS = [
  {
    id: 0,
    start: 0.0,
    end: 2.9,
    camCode: 'CAM 01/04 · AERIAL DRONE',
    intelTitle: 'THE HIGHLANDS · RIVER GORGE',
    intelSub: 'ELEV 1,420 M · REAL-TIME 3D PBR & PLANAR WATER',
    weather: 'golden',
  },
  {
    id: 1,
    start: 2.9,
    end: 5.7,
    camCode: 'CAM 02/04 · HERO RIG DOLLY',
    intelTitle: 'APEX SCOUT 4×4 · EXPEDITION CLASS',
    intelSub: '4L LOW-RANGE · LOCKED DIFF · 37" MUD-TERRAIN',
    weather: 'golden',
  },
  {
    id: 2,
    start: 5.7,
    end: 8.1,
    camCode: 'CAM 03/04 · COCKPIT TELEMETRY',
    intelTitle: 'DRIVETRAIN & WINCH SYSTEMS ONLINE',
    intelSub: '6-DOF RAYCAST SUSPENSION · LIVE REAR-VIEW MIRRORS',
    weather: 'day',
  },
  {
    id: 3,
    start: 8.1,
    end: INTRO_DURATION,
    camCode: 'CAM 04/04 · BASECAMP CRANE',
    intelTitle: 'HIGHLANDS BASECAMP · EXPEDITION READY',
    intelSub: 'EVERY TRAIL HAS A STORY · TAP TO DEPLOY',
    weather: 'day',
  },
];

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutQuad(t) {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

export class IntroCinematicDirector {
  constructor(app) {
    this.app = app;
    this.active = false;
    this.elapsed = 0;
    this.currentShotIdx = -1;
    this.ignitionTriggered = false;
    this.titleSlamTriggered = false;
    this.videoMode = false;

    this._tmpPos = new THREE.Vector3();
    this._tmpLook = new THREE.Vector3();
    this._lastDrumBeat = -1;

    // Ember particle overlay canvas
    this.fxCanvas = document.getElementById('intro-fx-canvas');
    this.fxCtx = this.fxCanvas ? this.fxCanvas.getContext('2d') : null;
    this.embers = [];
    for (let i = 0; i < 42; i++) {
      this.embers.push({
        x: Math.random(),
        y: Math.random(),
        vx: 0.012 + Math.random() * 0.032,
        vy: -(0.025 + Math.random() * 0.055),
        r: 1.0 + Math.random() * 2.4,
        alpha: 0.25 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
      });
    }
    this._resizeFxCanvas();
    window.addEventListener('resize', () => this._resizeFxCanvas());
  }

  _resizeFxCanvas() {
    if (!this.fxCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.fxCanvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    this.fxCanvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
  }

  _playImpactBoom(freqStart = 128, freqEnd = 34, gainPeak = 0.26, dur = 0.55) {
    const audio = this.app.audio;
    if (!audio || !audio.started || audio.muted || !audio.ctx || audio.ctx.state === 'suspended') return;
    const ctx = audio.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqStart, t);
    osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    g.gain.setValueAtTime(gainPeak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.06);
    osc.connect(g);
    g.connect(audio.master);
    osc.start(t);
    osc.stop(t + dur + 0.08);
  }

  _playTacticalDrum() {
    const audio = this.app.audio;
    if (!audio || !audio.started || audio.muted || !audio.ctx || audio.ctx.state === 'suspended') return;
    const ctx = audio.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(86, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.14);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(audio.master);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  _playDieselIgnitionRev() {
    const audio = this.app.audio;
    if (!audio || !audio.started || audio.muted || !audio.ctx || audio.ctx.state === 'suspended') return;
    const ctx = audio.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(42, t);
    osc.frequency.exponentialRampToValueAtTime(118, t + 0.42);
    osc.frequency.exponentialRampToValueAtTime(64, t + 1.15);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(340, t);
    flt.frequency.linearRampToValueAtTime(760, t + 0.42);
    flt.frequency.linearRampToValueAtTime(300, t + 1.15);
    g.gain.setValueAtTime(0.01, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.25);
    osc.connect(flt);
    flt.connect(g);
    g.connect(audio.master);
    osc.start(t);
    osc.stop(t + 1.3);
  }

  _triggerFlash() {
    const flash = document.getElementById('intro-flash');
    if (!flash) return;
    flash.classList.remove('pop');
    void flash.offsetWidth; // restart CSS animation cleanly
    flash.classList.add('pop');
  }

  start(optionalVideoUrl = null) {
    this.active = true;
    this.elapsed = 0;
    this.currentShotIdx = -1;
    this.ignitionTriggered = false;
    this.titleSlamTriggered = false;
    this._lastDrumBeat = -1;
    this.videoMode = false;

    const overlay = document.getElementById('intro-overlay');
    if (overlay) {
      overlay.classList.remove('hidden', 'closing');
    }

    // Optional external H.264 MP4 trailer mode (?introVideo=...)
    const videoEl = document.getElementById('intro-video');
    if (optionalVideoUrl && videoEl) {
      this.videoMode = true;
      videoEl.src = optionalVideoUrl;
      videoEl.muted = true;
      videoEl.classList.remove('hidden');
      videoEl.onended = () => this.finish();
      videoEl.onerror = () => {
        // Graceful fallback to live 3D cinematic if video URL unavailable!
        this.videoMode = false;
        videoEl.classList.add('hidden');
      };
      videoEl.play().catch(() => {
        this.videoMode = false;
        videoEl.classList.add('hidden');
      });
    } else if (videoEl) {
      videoEl.pause();
      videoEl.classList.add('hidden');
    }

    this.app.orbit.enabled = false;
    this._syncSoundButton();
    // Apply shot 0 immediately so frame 0 renders cleanly at the River Gorge!
    this._enterShot(0);
    this.update(0);
  }

  _syncSoundButton() {
    const btn = document.getElementById('btn-intro-sound');
    if (!btn) return;
    const on = this.app.audio && !this.app.audio.muted;
    btn.textContent = on ? '🔊 SOUND' : '🔇 MUTED';
    btn.classList.toggle('active', on);
  }

  toggleSound() {
    this.app.audio.init();
    this.app.audio.toggleMute();
    this._syncSoundButton();
  }

  skip() {
    if (!this.active) return;
    this.finish();
  }

  finish() {
    if (!this.active) return;
    this.active = false;
    const videoEl = document.getElementById('intro-video');
    if (videoEl) {
      videoEl.pause();
      videoEl.classList.add('hidden');
    }
    const overlay = document.getElementById('intro-overlay');
    if (overlay) overlay.classList.add('hidden');

    // Restore clean vehicle lights/wipers/steer and enter the interactive 3D Basecamp Lobby!
    const v = this.app.vehicle;
    v.headlightsOn = (this.app.weatherKey === 'night');
    v.wipersOn = (this.app.weatherKey === 'monsoon');
    v.steerAngle = 0;
    v.rpm = 820;
    this.app.enterLobby();
  }

  _enterShot(idx) {
    this.currentShotIdx = idx;
    const shot = SHOTS[idx];
    if (!shot) return;

    const app = this.app;
    const v = app.vehicle;

    // Apply atmospheric lighting preset for this cinematic shot
    app.lighting.applyPreset(shot.weather).then(() => {
      if (app.world) app.world.syncLighting(app.lighting.sunDir, app.lighting.sunLight.color, false);
    });

    if (idx > 0) {
      this._triggerFlash();
      this._playImpactBoom(120 - idx * 12, 32, 0.24, 0.52);
    } else {
      this._playImpactBoom(108, 30, 0.22, 0.65);
    }

    // Update lower-third BGMI tactical intel callout
    const camEl = document.getElementById('intro-cam-code');
    const tEl = document.getElementById('intro-intel-title');
    const sEl = document.getElementById('intro-intel-sub');
    const intelBox = document.getElementById('intro-intel-box');
    if (camEl) camEl.textContent = shot.camCode;
    if (tEl) tEl.textContent = idx === 1 ? `${v.spec?.name || 'APEX SCOUT 4×4'} · EXPEDITION CLASS` : shot.intelTitle;
    if (sEl) sEl.textContent = idx === 1 ? `${v.spec?.subtitle || shot.intelSub}` : shot.intelSub;
    if (intelBox) {
      intelBox.classList.remove('slide-in');
      void intelBox.offsetWidth;
      intelBox.classList.add('slide-in');
    }

    // Stage 3D actors cleanly per shot!
    if (idx === 0) {
      // River Gorge Aerial Sweep — keep character hidden; park rig out of sight at Basecamp
      app.campShop.setCharacterVisible(false);
      v.headlightsOn = false;
      v.wipersOn = false;
      v.placeAt(trailCenterX(2), 2.0, 0.0);
    } else if (idx === 1) {
      // Rocky Pass Hero Reveal — stage TRAIL SCOUT 4x4 articulated across the granite boulders!
      app.campShop.setCharacterVisible(false);
      v.headlightsOn = false;
      v.wipersOn = false;
      v.mudAmount = 0.22;
      v.placeAt(trailCenterX(81.5) - 0.45, 81.5);
      // Step 22 frames so all 4 coilovers & knobby tires settle onto the real 3D fractured boulders!
      for (let i = 0; i < 22; i++) {
        v.stepPhysics(1 / 60, { steer: -0.18, throttle: 0.0, brake: 0.6, handbrake: true }, 0, false);
      }
      v.speedMps = 0;
      v.vel.set(0, 0, 0);
    } else if (idx === 2) {
      // Cockpit Ignition — stage overlooking the scenic river crossing canyon!
      app.campShop.setCharacterVisible(false);
      v.headlightsOn = true;
      v.wipersOn = true;
      v.placeAt(trailCenterX(99.5), 99.5);
      for (let i = 0; i < 12; i++) {
        v.stepPhysics(1 / 60, { steer: 0, throttle: 0, brake: 1, handbrake: true }, 0, false);
      }
      v.speedMps = 0;
      v.vel.set(0, 0, 0);
    } else if (idx === 3) {
      // Basecamp Hero Crane Arrival — stage character + TRAIL SCOUT 4x4 at exact Lobby pose!
      app.campShop.setCharacterVisible(true);
      v.headlightsOn = false;
      v.wipersOn = false;
      v.mudAmount = 0.08;
      v.steerAngle = 0.14;
      const cx = trailCenterX(0);
      v.placeAt(cx - 0.5, 0.2, 0.35);
    }
  }

  // Deterministic seek helper for QA/screenshot verification!
  seekTo(seconds) {
    if (!this.active) this.start();
    this.elapsed = Math.max(0, Math.min(INTRO_DURATION - 0.05, seconds));
    let targetIdx = 0;
    for (let i = 0; i < SHOTS.length; i++) {
      if (this.elapsed >= SHOTS[i].start) targetIdx = i;
    }
    if (targetIdx !== this.currentShotIdx) {
      this._enterShot(targetIdx);
    }
    this.update(0);
  }

  update(dt) {
    if (!this.active) return;

    this.elapsed += dt;

    // Progress bar & live tactical timecode
    const pct = clamp01(this.elapsed / INTRO_DURATION) * 100;
    const bar = document.getElementById('intro-progress-fill');
    if (bar) bar.style.width = `${pct.toFixed(1)}%`;
    const tcEl = document.getElementById('intro-timecode');
    if (tcEl) {
      const secs = Math.floor(this.elapsed);
      const frames = Math.floor((this.elapsed - secs) * 30);
      tcEl.textContent = `00:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
    }

    // Subtle rhythmic BGMI war-drum pulse every 0.65s
    const beatIdx = Math.floor(this.elapsed / 0.65);
    if (beatIdx !== this._lastDrumBeat && this.elapsed < INTRO_DURATION - 1.2) {
      this._lastDrumBeat = beatIdx;
      if (beatIdx > 0) this._playTacticalDrum();
    }

    // Studio Crest (0.15s – 2.1s) & Hero Title Slam (8.35s – 10.65s) visibility
    const crestEl = document.getElementById('intro-studio-crest');
    if (crestEl) {
      const showCrest = this.elapsed >= 0.15 && this.elapsed <= 2.15;
      crestEl.classList.toggle('visible', showCrest);
    }
    const titleEl = document.getElementById('intro-hero-title');
    if (titleEl) {
      const showTitle = this.elapsed >= 8.35 && this.elapsed <= 10.75;
      titleEl.classList.toggle('visible', showTitle);
      if (showTitle && !this.titleSlamTriggered) {
        this.titleSlamTriggered = true;
        this._playImpactBoom(95, 28, 0.30, 0.85);
      }
    }

    // Letterbox smooth retract in final 0.55s before seamless handoff to Lobby!
    const overlay = document.getElementById('intro-overlay');
    if (overlay) {
      overlay.classList.toggle('closing', this.elapsed >= INTRO_DURATION - 0.55);
    }

    if (this.elapsed >= INTRO_DURATION && !this.videoMode) {
      this.finish();
      return;
    }

    // Advance shot transitions
    let desiredIdx = 0;
    for (let i = 0; i < SHOTS.length; i++) {
      if (this.elapsed >= SHOTS[i].start) desiredIdx = i;
    }
    if (desiredIdx !== this.currentShotIdx) {
      this._enterShot(desiredIdx);
    }

    // Animate real-time 3D camera + vehicle effects for the active shot
    const shot = SHOTS[this.currentShotIdx];
    const localT = clamp01((this.elapsed - shot.start) / Math.max(0.01, shot.end - shot.start));
    const app = this.app;
    const cam = app.camera;
    const v = app.vehicle;

    if (this.currentShotIdx === 0) {
      // SHOT 01: Sweeping low aerial flyover across the sunlit planar-reflected Highlands River Gorge!
      const e = easeInOutQuad(localT);
      const zCam = THREE.MathUtils.lerp(97.0, 114.5, e);
      const xCam = trailCenterX(zCam) + THREE.MathUtils.lerp(-5.2, 3.6, e);
      const yCam = THREE.MathUtils.lerp(8.4, 4.8, e);
      const zLook = zCam + 18.0;
      const xLook = trailCenterX(zLook) + THREE.MathUtils.lerp(1.5, -0.5, e);
      cam.fov = THREE.MathUtils.lerp(50, 44, e);
      cam.updateProjectionMatrix();
      cam.position.set(xCam, yCam, zCam);
      cam.lookAt(xLook, 2.35, zLook);

      // Keep planar river water active during Shot 01!
      app.world.update(dt, 0.15, cam.position, false);
      v._syncVisualTransform(dt, false, false);
    } else if (this.currentShotIdx === 1) {
      // SHOT 02: Heroic low-angle dolly arc around TRAIL SCOUT 4x4 perched on Rocky Pass boulders!
      const e = easeOutCubic(localT);
      const angle = THREE.MathUtils.lerp(-0.92, 0.55, e);
      const radius = THREE.MathUtils.lerp(5.2, 4.35, e);
      const cy = THREE.MathUtils.lerp(0.95, 1.55, e);
      cam.fov = THREE.MathUtils.lerp(44, 40, e);
      cam.updateProjectionMatrix();
      cam.position.set(
        v.pos.x + Math.sin(v.yaw + angle) * radius,
        v.pos.y + cy,
        v.pos.z + Math.cos(v.yaw + angle) * radius
      );
      cam.lookAt(v.pos.x, v.pos.y + 1.05, v.pos.z + 0.15);

      // Dramatic diesel ignition & headlight snap ON at t = 3.65s!
      if (this.elapsed >= 3.65 && !this.ignitionTriggered) {
        this.ignitionTriggered = true;
        v.headlightsOn = true;
        this._playDieselIgnitionRev();
      }
      v.rpm = this.elapsed >= 3.65 ? (1150 + Math.sin((this.elapsed - 3.65) * 7.5) * 650 + 900 * Math.exp(-(this.elapsed - 3.65) * 1.4)) : 820;
      v.steerAngle = Math.sin(localT * Math.PI) * 0.34;
      v._syncVisualTransform(dt, false, false);
      app.world.update(dt, 0.15, v.pos, false);
    } else if (this.currentShotIdx === 2) {
      // SHOT 03: First-Person 3D Cockpit — live dials revving, steering wheel check, wipers sweeping!
      v.steerAngle = Math.sin(localT * Math.PI * 2.0) * 0.38;
      v.rpm = 900 + Math.sin(localT * Math.PI) * 3100;
      v.wipersOn = true;
      v.headlightsOn = true;
      v._syncVisualTransform(dt, false, false);

      v.getCockpitCameraPose(this._tmpPos, this._tmpLook);
      // Slight cinematic micro-pan inside cabin toward instrument gauges & river view
      this._tmpLook.x += Math.sin(localT * Math.PI) * 0.35;
      cam.fov = THREE.MathUtils.lerp(66, 62, easeInOutQuad(localT));
      cam.updateProjectionMatrix();
      cam.position.copy(this._tmpPos);
      cam.lookAt(this._tmpLook);

      app.world.update(dt, 0.18, v.pos, false);
      v.updateLiveMirrors(app.renderer, app.qualityTier);
    } else {
      // SHOT 04: Sweeping crane swoop down into the EXACT Living 3D Highlands Basecamp Lobby pose!
      const e = easeOutCubic(localT);
      const cx = trailCenterX(0);
      const startPos = this._tmpPos.set(cx + 12.2, 10.6, 14.5);
      const endPos = new THREE.Vector3(cx + 4.3, 4.15, 6.2);
      const startLook = new THREE.Vector3(cx - 0.8, 3.8, -1.5);
      const endLook = new THREE.Vector3(cx + 0.55, 3.25, 0.55);

      cam.fov = THREE.MathUtils.lerp(52, 44, e);
      cam.updateProjectionMatrix();
      cam.position.lerpVectors(startPos, endPos, e);
      this._tmpLook.lerpVectors(startLook, endLook, e);
      cam.lookAt(this._tmpLook);

      v.rpm = 820;
      v._syncVisualTransform(dt, false, false);
      app.world.update(dt, 0.14, v.pos, false);
    }

    // Update animated golden embers overlay
    this._renderEmbers(dt);
  }

  _renderEmbers(dt) {
    if (!this.fxCtx || !this.fxCanvas) return;
    const ctx = this.fxCtx;
    const w = this.fxCanvas.width;
    const h = this.fxCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle warm anamorphic amber horizon glint during Title Slam / Studio Crest
    const burst = (this.elapsed < 2.2) || (this.elapsed > 8.3 && this.elapsed < 10.8);
    if (burst) {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.44);
      grad.addColorStop(0, 'rgba(242, 169, 46, 0.13)');
      grad.addColorStop(0.5, 'rgba(217, 122, 38, 0.04)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    for (const p of this.embers) {
      p.x += (p.vx + Math.sin(this.elapsed * 2.2 + p.phase) * 0.01) * dt;
      p.y += p.vy * dt;
      if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
      if (p.x > 1.05) p.x = -0.05;
      const flicker = 0.6 + 0.4 * Math.sin(this.elapsed * 7.5 + p.phase);
      const a = p.alpha * flicker * (burst ? 0.95 : 0.55);
      const px = p.x * w;
      const py = p.y * h;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 188, 92, ${a.toFixed(3)})`;
      ctx.fill();
    }
  }
}
