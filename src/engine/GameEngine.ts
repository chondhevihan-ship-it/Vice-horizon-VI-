import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  ActiveJobState,
  ActiveMissionState,
  CareerType,
  EnterableBuildingDef,
  GameHudSnapshot,
  GraphicsQuality,
  HudEntityBlip,
  MissionDef,
  ProtagonistId,
  ProtagonistLiveState,
  RadioStationId,
  SaveSlotMeta,
  TimePresetId,
  Vec2,
  VehicleClass,
  WeaponId,
} from '../types/game';
import { buildViceCityWorld, BuiltWorld, getSurfaceHeightAt, isWaterCoordinate, StaticCollider } from '../world/CityBuilder';
import {
  ARMY_BASE_BOUNDS,
  computeGpsRoute,
  ENTERABLE_BUILDINGS,
  getDistrictAt,
  INITIAL_VEHICLE_SPAWNS,
  MARITIME_PORTS,
  MISSIONS,
  PROTAGONISTS,
  ROAD_X,
  ROAD_Z,
  TRANSIT_STATIONS,
  WEAPONS,
  WORLD_HALF_SIZE,
} from '../world/mapData';
import { CharacterRig, createCharacterRig, createVehicleRig, VehicleRig } from '../world/models';
import { createProceduralTextures, ProceduralTextureSet } from '../world/textures';
import { AudioEngine } from './AudioEngine';

// Reusable scratch math objects (zero per-frame GC allocation)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();

interface VehicleEntity {
  id: string;
  name: string;
  vehicleClass: VehicleClass;
  rig: VehicleRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  steerAngle: number;
  wheelSpin: number;
  rotorSpin: number;
  pitch: number;
  roll: number;
  isAiTraffic: boolean;
  isPolice: boolean;
  isMilitary: boolean;
  isAircraft: boolean;
  isTank: boolean;
  isBoat: boolean;
  isShip: boolean;
  isAmbientFlight?: boolean;
  flightPhase?: number;
  aiAxis: 'x' | 'z';
  aiDir: 1 | -1;
  aiSpeed: number;
  health: number;
  maxHealth: number;
  destroyed: boolean;
  respawnTimer: number;
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
  baseColor: number;
  wasAirborne: boolean;
  peakVyDown: number;
  waterSubmergedTimer: number;
  maxSpeed: number;
  accel: number;
}

interface ProjectileEntity {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  kind: 'tank_shell' | 'missile';
  life: number;
  blastRadius: number;
}

interface PedestrianEntity {
  rig: CharacterRig;
  x: number;
  z: number;
  yaw: number;
  targetYaw: number;
  speed: number;
  roamTimer: number;
  idleTimer: number;
  walkPhase: number;
  fleeTimer: number;
  homeX: number;
  homeZ: number;
  roamRadius: number;
}

interface PursuitOfficer {
  id: string;
  role: 'police' | 'soldier';
  rig: CharacterRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  walkPhase: number;
  homeX: number;
  homeZ: number;
  isDynamicPursuit: boolean;
  fireCooldown: number;
}

interface ParticleFx {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface SwitchTransition {
  active: boolean;
  targetId: ProtagonistId;
  elapsed: number;
  duration: number;
  fromPos: THREE.Vector3;
  toPos: THREE.Vector3;
}

const TIME_PRESETS: Record<
  TimePresetId,
  {
    skyTop: number;
    skyHorizon: number;
    fogColor: number;
    fogDensity: number;
    sunColor: number;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    neonIntensity: number;
    windowEmissive: number;
    exposure: number;
    bloomStrength: number;
  }
> = {
  golden_hour: {
    skyTop: 0x1e2959,
    skyHorizon: 0xfb7185,
    fogColor: 0xe07a7a,
    fogDensity: 0.00072,
    sunColor: 0xffb36b,
    sunIntensity: 2.35,
    sunPos: [220, 88, -160],
    hemiSky: 0xfda4af,
    hemiGround: 0x334155,
    hemiIntensity: 0.88,
    neonIntensity: 2.4,
    windowEmissive: 0.65,
    exposure: 1.08,
    bloomStrength: 0.42,
  },
  tropical_noon: {
    skyTop: 0x0284c7,
    skyHorizon: 0xbae6fd,
    fogColor: 0xa5d8f3,
    fogDensity: 0.00052,
    sunColor: 0xfffbeb,
    sunIntensity: 2.6,
    sunPos: [140, 220, 110],
    hemiSky: 0x7dd3fc,
    hemiGround: 0x64748b,
    hemiIntensity: 0.95,
    neonIntensity: 0.9,
    windowEmissive: 0.15,
    exposure: 1.0,
    bloomStrength: 0.22,
  },
  vice_night: {
    skyTop: 0x030712,
    skyHorizon: 0x311042,
    fogColor: 0x130b24,
    fogDensity: 0.00095,
    sunColor: 0x818cf8,
    sunIntensity: 0.9,
    sunPos: [-160, 140, -140],
    hemiSky: 0x38bdf8,
    hemiGround: 0x0f172a,
    hemiIntensity: 0.65,
    neonIntensity: 3.4,
    windowEmissive: 1.15,
    exposure: 1.2,
    bloomStrength: 0.65,
  },
  neon_storm: {
    skyTop: 0x0f172a,
    skyHorizon: 0x1e3a5f,
    fogColor: 0x17253d,
    fogDensity: 0.0012,
    sunColor: 0x93c5fd,
    sunIntensity: 1.1,
    sunPos: [100, 140, 140],
    hemiSky: 0x38bdf8,
    hemiGround: 0x1e293b,
    hemiIntensity: 0.72,
    neonIntensity: 3.2,
    windowEmissive: 1.0,
    exposure: 1.12,
    bloomStrength: 0.58,
  },
};

export class GameEngine {
  private container: HTMLElement;
  private onHudUpdate: (snap: GameHudSnapshot) => void;
  private onToggleMap?: () => void;
  private onToggleSwitchWheel?: () => void;
  private onToggleWeaponWheel?: () => void;
  private onTogglePhone?: () => void;
  private onTogglePause?: () => void;

  private isSoftwareGl = false;
  private renderer!: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private skyMat!: THREE.ShaderMaterial;

  private textures!: ProceduralTextureSet;
  private world!: BuiltWorld;
  public audio = new AudioEngine();

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private lastHudPush = 0;
  private simTime = 0;

  // Game State
  private isPlaying = false;
  private isPaused = false;
  private activeProtagonist: ProtagonistId = 'lucia';
  private protagonists!: Record<ProtagonistId, ProtagonistLiveState>;
  private protagonistRigs!: Record<ProtagonistId, CharacterRig>;
  private playerVy = 0;
  private playerGrounded = true;
  private playerWalkPhase = 0;

  private vehicles: VehicleEntity[] = [];
  private pedestrians: PedestrianEntity[] = [];
  private pursuitOfficers: PursuitOfficer[] = [];
  private particles: ParticleFx[] = [];
  private particleGeo = new THREE.SphereGeometry(0.28, 6, 6);
  private projectiles: ProjectileEntity[] = [];
  private projectileGeo = new THREE.SphereGeometry(0.32, 8, 8);

  // Mission Beacons, Career Beacon & Custom Waypoint Marker
  private missionBeacons = new Map<string, THREE.Group>();
  private targetBeacon!: THREE.Group;
  private waypointBeacon!: THREE.Group;
  private jobBeacon!: THREE.Group;

  // Gameplay Systems
  private activeWeapon: WeaponId = 'pistol';
  private ammo: Record<WeaponId, number> = {
    unarmed: 0,
    pistol: 999,
    smg: 999,
    emp: 999,
  };
  private lastFireTime = 0;
  private muzzleFlashTimer = 0;
  private aimHoldTimer = 0;

  private wantedLevel = 0;
  private crimeReason: string | null = null;
  private wantedHeatTimer = 0;
  private wantedEvadeTimer = 0;
  private armyAlertCooldown = 0;
  private arrestProximityTimer = 0;

  private statusOverlay: 'arrested' | 'wasted' | null = null;
  private statusCountdownSec = 0;
  private statusMessage: string | null = null;

  private radioStation: RadioStationId = 'wave103';
  private timePreset: TimePresetId = 'golden_hour';
  private graphicsQuality: GraphicsQuality = 'ultra';

  private waypoint: Vec2 | null = null;
  private gpsRoute: Vec2[] = [];

  private activeMission: ActiveMissionState | null = null;
  private completedMissionIds: string[] = [];
  private activeJob: ActiveJobState | null = null;
  private totalCareerJobs = 0;
  private jobHoldTimer = 0;

  private insideBuildingId: string | null = null;
  private pickupCooldowns = new Map<string, number>();
  private autoSaveAccumulator = 0;

  private subtitleBanner: { speaker: string; text: string; accent: string } | null = null;
  private subtitleTimer = 0;
  private stuntMessage: string | null = null;
  private stuntTimer = 0;
  private wasAirborneInCar = false;
  private airStartTime = 0;
  private lastEnterExitToggleTime = 0;

  private switchTrans: SwitchTransition = {
    active: false,
    targetId: 'lucia',
    elapsed: 0,
    duration: 1.55,
    fromPos: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
  };

  // Input & Camera Orbit
  private keys: Record<string, boolean> = {};
  private touchInput = {
    moveX: 0,
    moveY: 0,
    steer: 0,
    throttle: 0,
    brake: 0,
    handbrake: false,
    jump: false,
    firing: false,
    ascend: false,
    descend: false,
  };
  private camYaw = Math.PI;
  private camPitch = 0.28;
  private camDistanceScale = 1.0;
  private cameraSensitivity = 1.0;
  private invertCamY = false;
  private lastCamDragTime = 0;
  private isDraggingCam = false;
  private activeCamPointerId: number | null = null;
  private activeCamPointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerDownPos = { x: 0, y: 0, moved: false };
  private webglError: string | null = null;

  constructor(
    container: HTMLElement,
    callbacks: {
      onHudUpdate: (snap: GameHudSnapshot) => void;
      onToggleMap?: () => void;
      onToggleSwitchWheel?: () => void;
      onToggleWeaponWheel?: () => void;
      onTogglePhone?: () => void;
      onTogglePause?: () => void;
    },
  ) {
    this.container = container;
    this.onHudUpdate = callbacks.onHudUpdate;
    this.onToggleMap = callbacks.onToggleMap;
    this.onToggleSwitchWheel = callbacks.onToggleSwitchWheel;
    this.onToggleWeaponWheel = callbacks.onToggleWeaponWheel;
    this.onTogglePhone = callbacks.onTogglePhone;
    this.onTogglePause = callbacks.onTogglePause;

    this.loadSavedProgress();
    this.initThree();
  }

  private static readonly SAVE_KEYS = {
    autosave: 'vice_horizon_autosave_v2',
    slot_1: 'vice_horizon_slot_1',
    slot_2: 'vice_horizon_slot_2',
    slot_3: 'vice_horizon_slot_3',
  } as const;

  private buildDefaultProtagonists(): Record<ProtagonistId, ProtagonistLiveState> {
    return {
      lucia: {
        id: 'lucia',
        x: PROTAGONISTS.lucia.safehousePos.x,
        y: 0,
        z: PROTAGONISTS.lucia.safehousePos.z,
        yaw: Math.PI,
        health: 100,
        armor: 75,
        stamina: 100,
        cash: 12500,
        inVehicleId: null,
      },
      jason: {
        id: 'jason',
        x: PROTAGONISTS.jason.safehousePos.x,
        y: 0,
        z: PROTAGONISTS.jason.safehousePos.z,
        yaw: Math.PI / 2,
        health: 100,
        armor: 100,
        stamina: 100,
        cash: 9800,
        inVehicleId: null,
      },
    };
  }

  private applySavedData(parsed: Record<string, unknown>) {
    const defaults = this.buildDefaultProtagonists();
    if (
      parsed.activeProtagonist === 'lucia' ||
      parsed.activeProtagonist === 'jason'
    ) {
      this.activeProtagonist = parsed.activeProtagonist;
    }

    const savedProts = parsed.protagonists as Partial<Record<ProtagonistId, Partial<ProtagonistLiveState>>> | undefined;
    if (savedProts?.lucia) {
      const sl = savedProts.lucia;
      defaults.lucia = {
        ...defaults.lucia,
        x: typeof sl.x === 'number' && Number.isFinite(sl.x) ? sl.x : defaults.lucia.x,
        y: typeof sl.y === 'number' && Number.isFinite(sl.y) ? Math.max(0, sl.y) : 0,
        z: typeof sl.z === 'number' && Number.isFinite(sl.z) ? sl.z : defaults.lucia.z,
        yaw: typeof sl.yaw === 'number' && Number.isFinite(sl.yaw) ? sl.yaw : defaults.lucia.yaw,
        health: typeof sl.health === 'number' ? THREE.MathUtils.clamp(sl.health, 20, 100) : 100,
        armor: typeof sl.armor === 'number' ? THREE.MathUtils.clamp(sl.armor, 0, 100) : defaults.lucia.armor,
        stamina: typeof sl.stamina === 'number' ? THREE.MathUtils.clamp(sl.stamina, 20, 100) : 100,
        cash: typeof sl.cash === 'number' ? Math.max(0, Math.round(sl.cash)) : defaults.lucia.cash,
        inVehicleId: null,
      };
    } else if (typeof parsed.luciaCash === 'number') {
      defaults.lucia.cash = Math.max(0, Math.round(parsed.luciaCash));
    }

    if (savedProts?.jason) {
      const sj = savedProts.jason;
      defaults.jason = {
        ...defaults.jason,
        x: typeof sj.x === 'number' && Number.isFinite(sj.x) ? sj.x : defaults.jason.x,
        y: typeof sj.y === 'number' && Number.isFinite(sj.y) ? Math.max(0, sj.y) : 0,
        z: typeof sj.z === 'number' && Number.isFinite(sj.z) ? sj.z : defaults.jason.z,
        yaw: typeof sj.yaw === 'number' && Number.isFinite(sj.yaw) ? sj.yaw : defaults.jason.yaw,
        health: typeof sj.health === 'number' ? THREE.MathUtils.clamp(sj.health, 20, 100) : 100,
        armor: typeof sj.armor === 'number' ? THREE.MathUtils.clamp(sj.armor, 0, 100) : defaults.jason.armor,
        stamina: typeof sj.stamina === 'number' ? THREE.MathUtils.clamp(sj.stamina, 20, 100) : 100,
        cash: typeof sj.cash === 'number' ? Math.max(0, Math.round(sj.cash)) : defaults.jason.cash,
        inVehicleId: null,
      };
    } else if (typeof parsed.jasonCash === 'number') {
      defaults.jason.cash = Math.max(0, Math.round(parsed.jasonCash));
    }

    this.protagonists = defaults;
    if (Array.isArray(parsed.completedMissions)) {
      this.completedMissionIds = parsed.completedMissions.filter(
        (id): id is string => typeof id === 'string',
      );
    }
    if (typeof parsed.totalCareerJobs === 'number') {
      this.totalCareerJobs = Math.max(0, Math.round(parsed.totalCareerJobs));
    }
    if (
      parsed.activeWeapon === 'unarmed' ||
      parsed.activeWeapon === 'pistol' ||
      parsed.activeWeapon === 'smg' ||
      parsed.activeWeapon === 'emp'
    ) {
      this.activeWeapon = parsed.activeWeapon;
    }
    if (
      parsed.radioStation === 'wave103' ||
      parsed.radioStation === 'vice_bounce' ||
      parsed.radioStation === 'leonida_lofi' ||
      parsed.radioStation === 'off'
    ) {
      this.radioStation = parsed.radioStation;
    }
    if (
      parsed.timePreset === 'golden_hour' ||
      parsed.timePreset === 'tropical_noon' ||
      parsed.timePreset === 'vice_night' ||
      parsed.timePreset === 'neon_storm'
    ) {
      this.timePreset = parsed.timePreset;
    }
    if (
      parsed.graphicsQuality === 'ultra' ||
      parsed.graphicsQuality === 'high' ||
      parsed.graphicsQuality === 'performance'
    ) {
      this.graphicsQuality = parsed.graphicsQuality;
    }
    if (typeof parsed.cameraSensitivity === 'number') {
      this.cameraSensitivity = THREE.MathUtils.clamp(parsed.cameraSensitivity, 0.3, 3.0);
    }
    if (typeof parsed.invertCamY === 'boolean') {
      this.invertCamY = parsed.invertCamY;
    }
  }

  private loadSavedProgress() {
    this.protagonists = this.buildDefaultProtagonists();
    this.completedMissionIds = [];
    this.totalCareerJobs = 0;

    try {
      const rawV2 = localStorage.getItem(GameEngine.SAVE_KEYS.autosave);
      if (rawV2) {
        this.applySavedData(JSON.parse(rawV2));
        return;
      }
      const rawV1 = localStorage.getItem('vice_horizon_save_v1');
      if (rawV1) {
        this.applySavedData(JSON.parse(rawV1));
      }
    } catch {
      // ignore storage errors
    }
  }

  private buildSavePayload(label: string) {
    return {
      version: 2,
      label,
      savedAt: Date.now(),
      activeProtagonist: this.activeProtagonist,
      protagonists: {
        lucia: { ...this.protagonists.lucia, inVehicleId: null },
        jason: { ...this.protagonists.jason, inVehicleId: null },
      },
      completedMissions: this.completedMissionIds,
      totalCareerJobs: this.totalCareerJobs,
      activeWeapon: this.activeWeapon,
      radioStation: this.radioStation,
      timePreset: this.timePreset,
      graphicsQuality: this.graphicsQuality,
      cameraSensitivity: this.cameraSensitivity,
      invertCamY: this.invertCamY,
    };
  }

  private saveProgress() {
    try {
      localStorage.setItem(
        GameEngine.SAVE_KEYS.autosave,
        JSON.stringify(this.buildSavePayload('Auto-Save')),
      );
    } catch {
      // ignore
    }
  }

  private getSaveSlotsMeta(): SaveSlotMeta[] {
    const entries: Array<{ id: keyof typeof GameEngine.SAVE_KEYS; defaultLabel: string }> = [
      { id: 'autosave', defaultLabel: 'Auto-Save' },
      { id: 'slot_1', defaultLabel: 'Save Slot 1' },
      { id: 'slot_2', defaultLabel: 'Save Slot 2' },
      { id: 'slot_3', defaultLabel: 'Save Slot 3' },
    ];
    const metas: SaveSlotMeta[] = [];
    for (const item of entries) {
      try {
        const raw = localStorage.getItem(GameEngine.SAVE_KEYS[item.id]);
        if (!raw) continue;
        const p = JSON.parse(raw);
        const luciaCash = p.protagonists?.lucia?.cash ?? p.luciaCash ?? 0;
        const jasonCash = p.protagonists?.jason?.cash ?? p.jasonCash ?? 0;
        metas.push({
          slotId: item.id,
          label: typeof p.label === 'string' ? p.label : item.defaultLabel,
          savedAt: typeof p.savedAt === 'number' ? p.savedAt : Date.now(),
          activeProtagonist:
            p.activeProtagonist === 'jason' ? 'jason' : 'lucia',
          totalCash: Math.round(luciaCash + jasonCash),
          completedMissions: Array.isArray(p.completedMissions)
            ? p.completedMissions.length
            : 0,
          careerJobs: typeof p.totalCareerJobs === 'number' ? p.totalCareerJobs : 0,
        });
      } catch {
        // ignore invalid save slot
      }
    }
    return metas;
  }

  public saveToSlot(slotId: 'autosave' | 'slot_1' | 'slot_2' | 'slot_3'): boolean {
    const labels = {
      autosave: 'Auto-Save',
      slot_1: 'Save Slot 1',
      slot_2: 'Save Slot 2',
      slot_3: 'Save Slot 3',
    };
    try {
      localStorage.setItem(
        GameEngine.SAVE_KEYS[slotId],
        JSON.stringify(this.buildSavePayload(labels[slotId])),
      );
      this.audio.playChime('switch');
      this.showSubtitle('Progress Saved', `Game saved to ${labels[slotId]} ($${this.protagonists[this.activeProtagonist].cash.toLocaleString()}).`, '#10B981');
      this.pushHudSnapshot();
      return true;
    } catch {
      return false;
    }
  }

  public loadFromSlot(slotId: 'autosave' | 'slot_1' | 'slot_2' | 'slot_3'): boolean {
    try {
      const raw = localStorage.getItem(GameEngine.SAVE_KEYS[slotId]);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      this.insideBuildingId = null;
      this.activeMission = null;
      this.activeJob = null;
      this.targetBeacon.visible = false;
      this.jobBeacon.visible = false;
      this.setWaypoint(null);
      this.clearWantedLevel();
      this.statusOverlay = null;
      this.statusMessage = null;
      this.applySavedData(parsed);

      for (const pid of ['lucia', 'jason'] as const) {
        const pr = this.protagonists[pid];
        if (isWaterCoordinate(pr.x, pr.z)) {
          pr.x = PROTAGONISTS[pid].safehousePos.x;
          pr.z = PROTAGONISTS[pid].safehousePos.z;
          pr.y = 0;
        }
        const rig = this.protagonistRigs[pid];
        rig.group.visible = true;
        rig.bodyGroup.position.y = 0;
        rig.group.position.set(pr.x, pr.y, pr.z);
        rig.group.rotation.y = pr.yaw;
      }

      this.applyTimePreset(this.timePreset);
      this.setGraphicsQuality(this.graphicsQuality);
      this.audio.setRadioStation(this.radioStation);
      this.camYaw = this.protagonists[this.activeProtagonist].yaw;
      this.isPlaying = true;
      this.isPaused = false;
      this.audio.playChime('mission');
      this.showSubtitle(
        'Save Loaded',
        `Loaded ${parsed.label ?? slotId} · ${PROTAGONISTS[this.activeProtagonist].fullName}`,
        '#38BDF8',
      );
      this.pushHudSnapshot();
      return true;
    } catch {
      return false;
    }
  }

  public resetAllProgress() {
    this.insideBuildingId = null;
    this.activeMission = null;
    this.activeJob = null;
    this.targetBeacon.visible = false;
    this.jobBeacon.visible = false;
    this.setWaypoint(null);
    this.clearWantedLevel();
    this.statusOverlay = null;
    this.statusMessage = null;
    this.activeProtagonist = 'lucia';
    this.protagonists = this.buildDefaultProtagonists();
    this.completedMissionIds = [];
    this.totalCareerJobs = 0;
    this.activeWeapon = 'pistol';
    for (const pid of ['lucia', 'jason'] as const) {
      const pr = this.protagonists[pid];
      const rig = this.protagonistRigs[pid];
      rig.group.visible = true;
      rig.bodyGroup.position.y = 0;
      rig.group.position.set(pr.x, pr.y, pr.z);
      rig.group.rotation.y = pr.yaw;
    }
    this.camYaw = this.protagonists.lucia.yaw;
    this.saveProgress();
    this.showSubtitle('New Story Started', 'Fresh campaign initialized across State of Leonida.', '#FB7185');
    this.pushHudSnapshot();
  }

  private initThree() {
    // 1. Software WebGL probe
    this.isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      this.webglError = 'WebGL 3D context could not be initialized on this browser.';
      this.pushHudSnapshot();
      return;
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // WebGL context loss safety
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.webglError = '3D Graphics context lost. Attempting recovery...';
      this.pushHudSnapshot();
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.webglError = null;
      this.pushHudSnapshot();
    });

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.2, 4800);

    // Studio/Global Environment IBL via RoomEnvironment (mandatory on all devices)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // UE5 Lumen-inspired Sky Dome Shader
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(0x1e2959) },
        uHorizonColor: { value: new THREE.Color(0xfb7185) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          float t = pow(clamp(h, 0.0, 1.0), 0.55);
          vec3 col = mix(uHorizonColor, uTopColor, t);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(4200, 24, 16), this.skyMat);
    this.scene.add(skyDome);

    this.scene.fog = new THREE.FogExp2(0xe07a7a, 0.00072);

    // Warm Sun Key Light + Cool Hemisphere Bounce
    this.hemiLight = new THREE.HemisphereLight(0xfda4af, 0x334155, 0.88);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffb36b, 2.35);
    this.sunLight.position.set(220, 88, -160);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    const d = 110;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 480;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Procedural Textures & Massive Vice City World
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.world = buildViceCityWorld(this.scene, this.textures);

    // Build Protagonist Rigs (both Lucia & Jason exist simultaneously in Leonida)
    this.protagonistRigs = {
      lucia: createCharacterRig(PROTAGONISTS.lucia, this.textures.contactShadowMap),
      jason: createCharacterRig(PROTAGONISTS.jason, this.textures.contactShadowMap),
    };
    this.protagonistRigs.lucia.group.position.set(
      this.protagonists.lucia.x,
      0,
      this.protagonists.lucia.z,
    );
    this.protagonistRigs.jason.group.position.set(
      this.protagonists.jason.x,
      0,
      this.protagonists.jason.z,
    );
    this.scene.add(this.protagonistRigs.lucia.group, this.protagonistRigs.jason.group);

    // Spawn Hero & Parked Vehicles
    for (const sp of INITIAL_VEHICLE_SPAWNS) {
      this.spawnVehicle(sp.id, sp.name, sp.vehicleClass, sp.color, sp.x, sp.z, sp.yaw, false);
    }

    // Spawn Autonomous Traffic Vehicles (34 across Port Gellhorn, Lake Leonida, Kalaga, Grassrivers, Vice City, Emerald Key & Leonida Keys)
    const trafficPalette = [0xf8fafc, 0x94a3b8, 0x334155, 0xf59e0b, 0x14b8a6, 0xec4899, 0x6366f1];
    const trafficClasses: VehicleClass[] = ['muscle', 'suv', 'supercar', 'suv', 'muscle'];
    const customTrafficSpots: Array<{ axis: 'x' | 'z'; dir: 1 | -1; x: number; z: number }> = [
      { axis: 'x', dir: 1, x: -1620, z: -1815 }, // Mount Kalaga / Gellhorn Pkwy
      { axis: 'x', dir: -1, x: -320, z: -1825 }, // Mount Kalaga North Shore
      { axis: 'z', dir: 1, x: -1755, z: -1400 }, // Port Gellhorn West Ave
      { axis: 'z', dir: -1, x: -1465, z: -1100 }, // Port Gellhorn Main St
      { axis: 'z', dir: 1, x: -955, z: -1350 }, // West Lake Leonida Pkwy
      { axis: 'z', dir: -1, x: -165, z: -1420 }, // Ambrosia East Lake Shore
      { axis: 'x', dir: -1, x: -120, z: 1475 }, // Key Largo Overseas Hwy
      { axis: 'x', dir: 1, x: -780, z: 1685 }, // Marathon Key Seven Mile
      { axis: 'x', dir: -1, x: -1480, z: 1855 }, // Key West Sunset Hwy
      { axis: 'z', dir: 1, x: 445, z: 1280 }, // Overseas Bridge Southbound
    ];
    for (let i = 0; i < 34; i++) {
      let axis: 'x' | 'z';
      let dir: 1 | -1;
      let x: number;
      let z: number;
      if (i < customTrafficSpots.length) {
        const sp = customTrafficSpots[i];
        axis = sp.axis;
        dir = sp.dir;
        x = sp.x;
        z = sp.z;
      } else {
        axis = i % 2 === 0 ? 'z' : 'x';
        dir = i % 3 === 0 ? -1 : 1;
        const laneOffset = dir === 1 ? 5 : -5;
        const rx = ROAD_X[i % ROAD_X.length];
        const rz = ROAD_Z[(i * 2) % ROAD_Z.length];
        x = axis === 'z' ? rx + laneOffset : -620 + ((i * 135) % 700);
        z = axis === 'x' ? rz + laneOffset : -760 + ((i * 155) % 1480);
        if (axis === 'z') {
          if (rx < -720) z = -1500 + ((i * 230) % 1900);
          else if (rx >= 830) z = -360 + ((i * 160) % 760);
        } else if (rz >= -460 && rz <= 520 && i % 4 === 3) {
          x = 870 + ((i * 45) % 210);
        }
      }
      if (isWaterCoordinate(x, z)) {
        const laneOffset = dir === 1 ? 5 : -5;
        x = -160 + laneOffset;
        z = -60 + laneOffset;
      }
      const yaw = axis === 'z' ? (dir === 1 ? 0 : Math.PI) : dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      const cls = trafficClasses[i % trafficClasses.length];
      this.spawnVehicle(
        `traffic_${i}`,
        cls === 'supercar' ? 'Infernus Classic' : cls === 'suv' ? 'Cavalcade XL' : 'Sabre Turbo',
        cls,
        trafficPalette[i % trafficPalette.length],
        x,
        z,
        yaw,
        true,
      );
    }

    // Spawn 2 Ambient Sky Aircraft (Executive Jet & Chopper flying across State of Leonida)
    const ambientJet = this.spawnVehicle(
      'ambient_sky_jet',
      'Luxor Skyliner',
      'jet',
      0xf8fafc,
      200,
      -100,
      0,
      false,
    );
    ambientJet.isAmbientFlight = true;
    ambientJet.flightPhase = 0;
    ambientJet.y = 135;

    const ambientHeli = this.spawnVehicle(
      'ambient_sky_heli',
      'Vice News Chopper',
      'helicopter',
      0x38bdf8,
      -120,
      80,
      0,
      false,
    );
    ambientHeli.isAmbientFlight = true;
    ambientHeli.flightPhase = 1.6;
    ambientHeli.y = 92;

    // Spawn 76 Lively Roaming Citizens across all 16 State of Leonida districts
    const roamHubs: Array<{ x: number; z: number; r: number }> = [
      { x: 520, z: -140, r: 95 },    // Ocean Drive
      { x: 635, z: 40, r: 75 },      // Vice Beach Sand
      { x: 705, z: 140, r: 24 },     // Vice Pier Boardwalk
      { x: 270, z: 25, r: 65 },      // Starfish Island Plaza
      { x: -160, z: -120, r: 120 },  // Downtown Vice
      { x: -340, z: -180, r: 95 },   // Downtown West
      { x: -550, z: -40, r: 95 },    // Wynwood Neon
      { x: -240, z: 360, r: 110 },   // Vice Port
      { x: -180, z: -840, r: 110 },  // North Bay & Coral Keys
      { x: 500, z: -1200, r: 85 },   // Coral Keys Resort Strip
      { x: -280, z: 745, r: 95 },    // Vice International Airport Concourse
      { x: 960, z: 20, r: 110 },     // Emerald Key Boulevard
      { x: 1150, z: -80, r: 75 },    // Emerald Key Sands
      { x: -1040, z: -220, r: 95 },  // Grassrivers Outpost
      { x: 530, z: 960, r: 85 },     // Cape Vice Marina
      { x: -1460, z: -1480, r: 110 }, // Port Gellhorn Strip
      { x: -1740, z: -1480, r: 90 }, // Port Gellhorn Waterfront
      { x: -150, z: -1460, r: 85 },  // Ambrosia Lakefront
      { x: -560, z: -1810, r: 70 },  // Mount Kalaga Ranger Station
      { x: -120, z: 1480, r: 80 },   // Key Largo Plaza
      { x: -760, z: 1680, r: 70 },   // Marathon Key
      { x: -1520, z: 1860, r: 95 },  // Key West Sunset Strip
    ];
    const pedJackets = [
      0xf43f5e, 0x38bdf8, 0xfbbf24, 0x10b981, 0xa855f7, 0xf8fafc, 0xf97316, 0xec4899,
    ];
    const pedPants = [0x1e293b, 0x334155, 0x0f172a, 0x475569, 0x78350f];
    for (let i = 0; i < 76; i++) {
      const hub = roamHubs[i % roamHubs.length];
      const rig = createCharacterRig(
        {
          id: i % 2 === 0 ? 'lucia' : 'jason',
          jacketColor: pedJackets[i % pedJackets.length],
          shirtColor: 0xffffff,
          pantsColor: pedPants[i % pedPants.length],
          skinColor: i % 3 === 0 ? 0x8d5524 : i % 3 === 1 ? 0xc6865c : 0xe5b899,
          hairColor: i % 4 === 0 ? 0x78350f : 0x1c1917,
        },
        this.textures.contactShadowMap,
        'civilian',
      );
      const angle = (i / 76) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 6 + Math.random() * (hub.r * 0.65);
      let x = hub.x + Math.cos(angle) * dist;
      let z = hub.z + Math.sin(angle) * dist;
      if (isWaterCoordinate(x, z)) {
        x = hub.x;
        z = hub.z;
      }
      this.resolveStaticCollisionsForPoint({ x, z }, 0.6);
      const yaw = Math.random() * Math.PI * 2;
      rig.group.position.set(x, Math.max(0, getSurfaceHeightAt(x, z)), z);
      this.scene.add(rig.group);
      this.pedestrians.push({
        rig,
        x,
        z,
        yaw,
        targetYaw: yaw,
        speed: 1.45 + Math.random() * 0.9,
        roamTimer: 2 + Math.random() * 5,
        idleTimer: Math.random() < 0.25 ? 1.2 : 0,
        walkPhase: Math.random() * Math.PI * 2,
        fleeTimer: 0,
        homeX: hub.x,
        homeZ: hub.z,
        roamRadius: hub.r,
      });
    }

    // Spawn Permanent Patrol Police Officers (Vice City, Port Gellhorn, Ambrosia, Airport, Emerald Key, Key West) + Army Base Soldiers
    const patrolSpots: Array<{ role: 'police' | 'soldier'; x: number; z: number }> = [
      { role: 'police', x: 465, z: -60 },
      { role: 'police', x: -160, z: -150 },
      { role: 'police', x: 35, z: -55 },
      { role: 'police', x: -280, z: 745 },
      { role: 'police', x: 920, z: -55 },
      { role: 'police', x: -1460, z: -1480 },
      { role: 'police', x: -155, z: -1480 },
      { role: 'police', x: -1460, z: 1860 },
      { role: 'soldier', x: -405, z: -460 },
      { role: 'soldier', x: -560, z: -345 },
      { role: 'soldier', x: -545, z: -475 },
    ];
    patrolSpots.forEach((sp, idx) => {
      this.spawnPursuitOfficer(`patrol_${idx}`, sp.role, sp.x, sp.z, false);
    });

    // Mission Beacons & GPS Waypoint Pillar
    this.createBeacons();

    // Post-processing Composer (Hardware GPU only)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.42,
        0.45,
        0.82,
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    this.applyTimePreset('golden_hour');

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.pushHudSnapshot();
    this.tick();
  }

  private createBeacons() {
    const createCylinderBeacon = (color: number, radius = 3.2) => {
      const grp = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(radius * 0.72, radius, 28),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.14;
      grp.add(ring);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.45, radius * 0.45, 52, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      beam.position.y = 26;
      grp.add(beam);
      return grp;
    };

    for (const m of MISSIONS) {
      const b = createCylinderBeacon(0xfbbf24, 3.6);
      b.position.set(m.startX, 0, m.startZ);
      this.scene.add(b);
      this.missionBeacons.set(m.id, b);
    }

    this.targetBeacon = createCylinderBeacon(0x10b981, 4.2);
    this.targetBeacon.visible = false;
    this.scene.add(this.targetBeacon);

    this.waypointBeacon = createCylinderBeacon(0xc084fc, 3.0);
    this.waypointBeacon.visible = false;
    this.scene.add(this.waypointBeacon);

    this.jobBeacon = createCylinderBeacon(0xfacc15, 4.5);
    this.jobBeacon.visible = false;
    this.scene.add(this.jobBeacon);
  }

  private spawnPursuitOfficer(
    id: string,
    role: 'police' | 'soldier',
    x: number,
    z: number,
    isDynamicPursuit: boolean,
  ): PursuitOfficer {
    const rig = createCharacterRig(
      role === 'soldier'
        ? {
            id: 'jason',
            jacketColor: 0x4d5d42,
            shirtColor: 0x3f4d36,
            pantsColor: 0x36412d,
            skinColor: 0xdba982,
            hairColor: 0x1c1917,
          }
        : {
            id: 'jason',
            jacketColor: 0x1e3a8a,
            shirtColor: 0x0f172a,
            pantsColor: 0x0f172a,
            skinColor: 0xc6865c,
            hairColor: 0x1c1917,
          },
      this.textures.contactShadowMap,
      role,
    );
    rig.weaponMesh.visible = true;
    const y = Math.max(0, getSurfaceHeightAt(x, z));
    rig.group.position.set(x, y, z);
    this.scene.add(rig.group);

    const officer: PursuitOfficer = {
      id,
      role,
      rig,
      x,
      y,
      z,
      yaw: Math.random() * Math.PI * 2,
      walkPhase: Math.random() * Math.PI * 2,
      homeX: x,
      homeZ: z,
      isDynamicPursuit,
      fireCooldown: 1 + Math.random(),
    };
    this.pursuitOfficers.push(officer);
    return officer;
  }

  private spawnVehicle(
    id: string,
    name: string,
    vehicleClass: VehicleClass,
    color: number,
    x: number,
    z: number,
    yaw: number,
    isAiTraffic: boolean,
  ): VehicleEntity {
    const isShip =
      vehicleClass === 'cargo_ship' ||
      vehicleClass === 'ferry_ship' ||
      vehicleClass === 'yacht';
    const isBoat = isShip || vehicleClass === 'speedboat';

    const rig = createVehicleRig(vehicleClass, color, this.textures.contactShadowMap);
    const y = Math.max(isBoat ? -0.45 : 0, getSurfaceHeightAt(x, z));
    rig.group.position.set(x, y, z);
    rig.group.rotation.y = yaw;
    this.scene.add(rig.group);

    const maxSpeed =
      vehicleClass === 'fighter_jet'
        ? 104
        : vehicleClass === 'jet'
          ? 88
          : vehicleClass === 'plane'
            ? 64
            : vehicleClass === 'army_heli'
              ? 62
              : vehicleClass === 'supercar'
                ? 58
                : vehicleClass === 'police'
                  ? 55
                  : vehicleClass === 'helicopter'
                    ? 52
                    : vehicleClass === 'muscle'
                      ? 50
                      : vehicleClass === 'military'
                        ? 46
                        : vehicleClass === 'taxi'
                          ? 45
                          : vehicleClass === 'speedboat'
                            ? 44
                            : vehicleClass === 'yacht'
                              ? 39
                              : vehicleClass === 'ferry_ship'
                                ? 33
                                : vehicleClass === 'bus'
                                  ? 31
                                  : vehicleClass === 'cargo_ship'
                                    ? 28
                                    : vehicleClass === 'tank'
                                      ? 24
                                      : 42;
    const accel =
      vehicleClass === 'fighter_jet'
        ? 44
        : vehicleClass === 'jet'
          ? 36
          : vehicleClass === 'supercar'
            ? 30
            : vehicleClass === 'police'
              ? 27
              : vehicleClass === 'taxi'
                ? 25
                : vehicleClass === 'plane'
                  ? 24
                  : vehicleClass === 'muscle'
                    ? 25
                    : vehicleClass === 'yacht'
                      ? 17
                      : vehicleClass === 'bus'
                        ? 16
                        : vehicleClass === 'ferry_ship'
                          ? 13
                          : vehicleClass === 'cargo_ship'
                            ? 10
                            : vehicleClass === 'tank'
                              ? 17
                              : 21;
    const maxHealth =
      vehicleClass === 'cargo_ship'
        ? 420
        : vehicleClass === 'tank'
          ? 350
          : vehicleClass === 'ferry_ship'
            ? 280
            : vehicleClass === 'yacht'
              ? 200
              : vehicleClass === 'army_heli' || vehicleClass === 'fighter_jet' || vehicleClass === 'bus'
                ? 170
                : 110;

    const entity: VehicleEntity = {
      id,
      name,
      vehicleClass,
      rig,
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw,
      steerAngle: 0,
      wheelSpin: 0,
      rotorSpin: 0,
      pitch: 0,
      roll: 0,
      isAiTraffic,
      isPolice: vehicleClass === 'police',
      isMilitary:
        vehicleClass === 'military' ||
        vehicleClass === 'tank' ||
        vehicleClass === 'army_heli' ||
        vehicleClass === 'fighter_jet' ||
        id.includes('army'),
      isAircraft:
        vehicleClass === 'helicopter' ||
        vehicleClass === 'army_heli' ||
        vehicleClass === 'plane' ||
        vehicleClass === 'jet' ||
        vehicleClass === 'fighter_jet',
      isTank: vehicleClass === 'tank',
      isBoat,
      isShip,
      aiAxis: Math.abs(Math.sin(yaw)) > 0.5 ? 'x' : 'z',
      aiDir: Math.cos(yaw) >= 0 && Math.sin(yaw) >= 0 ? 1 : -1,
      aiSpeed: 13 + Math.random() * 6,
      health: maxHealth,
      maxHealth,
      destroyed: false,
      respawnTimer: 0,
      spawnX: x,
      spawnZ: z,
      spawnYaw: yaw,
      baseColor: color,
      wasAirborne: false,
      peakVyDown: 0,
      waterSubmergedTimer: 0,
      maxSpeed,
      accel,
    };
    this.vehicles.push(entity);
    return entity;
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    const dom = this.renderer.domElement;
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('wheel', this.handleWheel, { passive: false });
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.webglError = 'Graphics context paused by browser. Tap reload or switch back to resume 3D rendering.';
    this.pushHudSnapshot();
  };

  private handleContextRestored = () => {
    this.webglError = null;
    this.pushHudSnapshot();
  };

  private handleWheel = (e: WheelEvent) => {
    if (!this.isPlaying || this.isPaused) return;
    e.preventDefault();
    this.camDistanceScale = THREE.MathUtils.clamp(
      this.camDistanceScale + e.deltaY * 0.001,
      0.65,
      1.85,
    );
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w, h);
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (!this.isPlaying || this.isPaused || this.statusOverlay !== null) return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.audio.unlock();
    if (e.button === 2) {
      this.fireWeapon();
      return;
    }
    if (e.button === 0) {
      this.pointerDownPos = { x: e.clientX, y: e.clientY, moved: false };
      this.activeCamPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activeCamPointers.size === 1) {
        this.isDraggingCam = true;
        this.activeCamPointerId = e.pointerId;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.lastPinchDist = null;
        this.lastCamDragTime = performance.now();
      } else if (this.activeCamPointers.size === 2) {
        const pts = Array.from(this.activeCamPointers.values());
        this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        this.isDraggingCam = false;
      }
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.isPlaying || this.isPaused) return;
    if (!this.activeCamPointers.has(e.pointerId)) return;

    this.activeCamPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 12) {
      this.pointerDownPos.moved = true;
    }

    // Two-finger pinch-to-zoom on touch screens
    if (this.activeCamPointers.size >= 2) {
      const pts = Array.from(this.activeCamPointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (this.lastPinchDist !== null && this.lastPinchDist > 8) {
        const delta = this.lastPinchDist - dist;
        this.camDistanceScale = THREE.MathUtils.clamp(
          this.camDistanceScale + delta * 0.0045,
          0.65,
          1.85,
        );
      }
      this.lastPinchDist = dist;
      this.lastCamDragTime = performance.now();
      return;
    }

    if (!this.isDraggingCam || e.pointerId !== this.activeCamPointerId) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.lastCamDragTime = performance.now();

    const sens = this.cameraSensitivity;
    const ySign = this.invertCamY ? -1 : 1;
    // Unrestricted 360-degree horizontal orbit + wide vertical spherical pitch
    this.camYaw -= dx * 0.0065 * sens;
    this.camPitch = THREE.MathUtils.clamp(
      this.camPitch + dy * 0.0048 * sens * ySign,
      -0.18,
      1.25,
    );
  };

  private handlePointerUp = (e: PointerEvent) => {
    const wasMouseClick =
      e.button === 0 &&
      e.pointerType === 'mouse' &&
      !this.pointerDownPos.moved &&
      this.isPlaying &&
      !this.isPaused;

    this.activeCamPointers.delete(e.pointerId);
    this.lastPinchDist = null;
    if (this.activeCamPointers.size === 1) {
      const [remainingId, pos] = Array.from(this.activeCamPointers.entries())[0];
      this.activeCamPointerId = remainingId;
      this.lastPointerX = pos.x;
      this.lastPointerY = pos.y;
      this.isDraggingCam = true;
    } else if (this.activeCamPointers.size === 0) {
      this.isDraggingCam = false;
      this.activeCamPointerId = null;
    }

    if (wasMouseClick) {
      this.fireWeapon();
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
    if (!this.isPlaying || e.repeat) return;
    this.audio.unlock();

    if (e.code === 'Escape') {
      this.onTogglePause?.();
      return;
    }
    if (e.code === 'KeyM') {
      this.onToggleMap?.();
      return;
    }
    if (e.code === 'Tab') {
      e.preventDefault();
      this.onToggleSwitchWheel?.();
      return;
    }
    if (e.code === 'KeyQ') {
      this.onToggleWeaponWheel?.();
      return;
    }
    if (e.code === 'KeyP') {
      this.onTogglePhone?.();
      return;
    }
    if (this.isPaused) return;

    if (e.code === 'KeyF') {
      this.toggleEnterExitVehicle();
    } else if (e.code === 'KeyB') {
      this.toggleCareerDuty();
    } else if (e.code === 'KeyR') {
      this.cycleRadio();
    } else if (e.code === 'KeyH') {
      if (this.protagonists[this.activeProtagonist].inVehicleId) {
        this.audio.playHorn();
        const p = this.protagonists[this.activeProtagonist];
        for (const ped of this.pedestrians) {
          if (Math.hypot(ped.x - p.x, ped.z - p.z) < 22) {
            ped.fleeTimer = 3.5;
          }
        }
      }
    } else if (e.code === 'KeyE') {
      this.triggerPrimaryAction();
    } else if (e.code === 'Digit1') {
      this.selectWeapon('unarmed');
    } else if (e.code === 'Digit2') {
      this.selectWeapon('pistol');
    } else if (e.code === 'Digit3') {
      this.selectWeapon('smg');
    } else if (e.code === 'Digit4') {
      this.selectWeapon('emp');
    } else if (e.code === 'KeyC') {
      this.resetCamera();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  // --- Public API for React UI ---

  public startGame(initialProtagonist?: ProtagonistId) {
    if (initialProtagonist) {
      this.activeProtagonist = initialProtagonist;
    }
    this.camYaw = this.protagonists[this.activeProtagonist].yaw;
    this.isPlaying = true;
    this.isPaused = false;
    this.audio.unlock();
    this.showSubtitle(
      PROTAGONISTS[this.activeProtagonist].fullName,
      this.activeProtagonist === 'lucia'
        ? 'Ocean Drive is glowing tonight. Let’s check the map for a score.'
        : 'Got the Dominator fueled up in Downtown. Ready whenever you are, Lucia.',
      PROTAGONISTS[this.activeProtagonist].accentHex,
    );
    this.pushHudSnapshot();
  }

  public setPaused(paused: boolean) {
    this.isPaused = paused;
    this.keys = {};
    this.activeCamPointers.clear();
    this.isDraggingCam = false;
    this.activeCamPointerId = null;
    this.lastPinchDist = null;
    this.touchInput = {
      moveX: 0,
      moveY: 0,
      steer: 0,
      throttle: 0,
      brake: 0,
      handbrake: false,
      jump: false,
      firing: false,
      ascend: false,
      descend: false,
    };
    this.pushHudSnapshot();
  }

  public setTouchMove(x: number, y: number) {
    this.audio.unlock();
    this.touchInput.moveX = THREE.MathUtils.clamp(x, -1, 1);
    this.touchInput.moveY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public setTouchDrive(
    patch: Partial<{
      steer: number;
      throttle: number;
      brake: number;
      handbrake: boolean;
      ascend: boolean;
      descend: boolean;
    }>,
  ) {
    this.audio.unlock();
    if (patch.steer !== undefined) this.touchInput.steer = patch.steer;
    if (patch.throttle !== undefined) this.touchInput.throttle = patch.throttle;
    if (patch.brake !== undefined) this.touchInput.brake = patch.brake;
    if (patch.handbrake !== undefined) this.touchInput.handbrake = patch.handbrake;
    if (patch.ascend !== undefined) this.touchInput.ascend = patch.ascend;
    if (patch.descend !== undefined) this.touchInput.descend = patch.descend;
  }

  public setTouchJump(active: boolean) {
    this.audio.unlock();
    this.touchInput.jump = active;
  }

  public setTouchFiring(active: boolean) {
    this.audio.unlock();
    this.touchInput.firing = active;
    if (active) {
      this.fireWeapon();
    }
  }

  public triggerEnterExitVehicle() {
    this.audio.unlock();
    this.toggleEnterExitVehicle();
  }

  public triggerBuildingEnterExit() {
    this.audio.unlock();
    const p = this.protagonists[this.activeProtagonist];
    if (p.inVehicleId) return;

    if (this.insideBuildingId !== null) {
      const b = ENTERABLE_BUILDINGS.find((item) => item.id === this.insideBuildingId);
      const zone = this.world.interiorZones.find((z) => z.buildingId === this.insideBuildingId);
      if (b && zone) {
        p.x = b.doorX + Math.sin(b.doorYaw) * 2.3;
        p.z = b.doorZ + Math.cos(b.doorYaw) * 2.3;
        p.y = Math.max(0, getSurfaceHeightAt(p.x, p.z));
        p.yaw = b.doorYaw;
        this.camYaw = b.doorYaw;
        this.insideBuildingId = null;
        this.playerVy = 0;
        this.playerGrounded = true;
        this.protagonistRigs[this.activeProtagonist].group.position.set(p.x, p.y, p.z);
        this.showSubtitle(b.name, 'Stepped back outside onto the street.', '#38BDF8');
        this.pushHudSnapshot();
      }
      return;
    }

    const nearB = this.findNearbyEnterableBuilding();
    if (nearB) {
      this.insideBuildingId = nearB.id;
      p.x = nearB.interiorX;
      p.z = nearB.interiorZ + nearB.depth * 0.32;
      p.y = 0;
      p.yaw = Math.PI;
      this.camYaw = Math.PI;
      this.playerVy = 0;
      this.playerGrounded = true;
      this.protagonistRigs[this.activeProtagonist].group.position.set(p.x, 0, p.z);
      this.showSubtitle(nearB.name, `${nearB.subtitle} · Grab the glowing stash or walk to EXIT.`, '#22C55E');
      this.pushHudSnapshot();
    }
  }

  public triggerPrimaryAction() {
    this.audio.unlock();
    const p = this.protagonists[this.activeProtagonist];
    if (!p.inVehicleId) {
      if (this.insideBuildingId !== null) {
        const zone = this.world.interiorZones.find((z) => z.buildingId === this.insideBuildingId);
        if (zone && Math.hypot(p.x - zone.exitX, p.z - zone.exitZ) < 3.4) {
          this.triggerBuildingEnterExit();
          return;
        }
      } else if (this.findNearbyEnterableBuilding()) {
        this.triggerBuildingEnterExit();
        return;
      }
    }
    const nearM = !p.inVehicleId ? this.findNearbyMission() : null;
    if (nearM && !this.activeMission) {
      this.startMission(nearM);
    } else {
      this.fireWeapon();
    }
  }

  public triggerHorn() {
    this.audio.unlock();
    if (this.protagonists[this.activeProtagonist].inVehicleId) {
      this.audio.playHorn();
      const p = this.protagonists[this.activeProtagonist];
      for (const ped of this.pedestrians) {
        if (Math.hypot(ped.x - p.x, ped.z - p.z) < 22) {
          ped.fleeTimer = 3.5;
        }
      }
    }
  }

  public resetCamera() {
    this.camYaw = this.protagonists[this.activeProtagonist].yaw;
    this.camPitch = 0.28;
    this.camDistanceScale = 1.0;
  }

  public setCameraSensitivity(sens: number) {
    this.cameraSensitivity = THREE.MathUtils.clamp(sens, 0.3, 3.0);
    this.saveProgress();
    this.pushHudSnapshot();
  }

  public setInvertCamY(invert: boolean) {
    this.invertCamY = invert;
    this.saveProgress();
    this.pushHudSnapshot();
  }

  public switchProtagonist(targetId: ProtagonistId) {
    if (targetId === this.activeProtagonist || this.switchTrans.active) return;
    this.audio.playChime('switch');

    const currP = this.protagonists[this.activeProtagonist];
    const nextP = this.protagonists[targetId];

    this.switchTrans = {
      active: true,
      targetId,
      elapsed: 0,
      duration: 1.45,
      fromPos: new THREE.Vector3(currP.x, currP.y, currP.z),
      toPos: new THREE.Vector3(nextP.x, nextP.y, nextP.z),
    };
    this.isPaused = false;
    this.pushHudSnapshot();
  }

  public selectWeapon(w: WeaponId) {
    this.activeWeapon = w;
    this.pushHudSnapshot();
  }

  public cycleRadio() {
    const order: RadioStationId[] = ['wave103', 'vice_bounce', 'leonida_lofi', 'off'];
    const idx = order.indexOf(this.radioStation);
    this.radioStation = order[(idx + 1) % order.length];
    this.audio.setRadioStation(this.radioStation);
    this.pushHudSnapshot();
  }

  public setRadioStation(station: RadioStationId) {
    this.radioStation = station;
    this.audio.setRadioStation(station);
    this.pushHudSnapshot();
  }

  public applyTimePreset(preset: TimePresetId) {
    this.timePreset = preset;
    const cfg = TIME_PRESETS[preset];
    this.skyMat.uniforms.uTopColor.value.setHex(cfg.skyTop);
    this.skyMat.uniforms.uHorizonColor.value.setHex(cfg.skyHorizon);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(cfg.fogColor);
      this.scene.fog.density = cfg.fogDensity;
    }
    this.sunLight.color.setHex(cfg.sunColor);
    this.sunLight.intensity = cfg.sunIntensity;
    this.sunLight.position.set(...cfg.sunPos);
    this.hemiLight.color.setHex(cfg.hemiSky);
    this.hemiLight.groundColor.setHex(cfg.hemiGround);
    this.hemiLight.intensity = cfg.hemiIntensity;
    this.renderer.toneMappingExposure = cfg.exposure;

    for (const nm of this.world.neonMats) {
      nm.emissiveIntensity = cfg.neonIntensity;
    }
    this.world.skyscraperMat.emissiveIntensity = cfg.windowEmissive;
    if (this.bloomPass) {
      this.bloomPass.strength = cfg.bloomStrength;
    }
    this.pushHudSnapshot();
  }

  public setGraphicsQuality(q: GraphicsQuality) {
    this.graphicsQuality = q;
    if (!this.isSoftwareGl) {
      this.renderer.setPixelRatio(
        q === 'ultra' ? Math.min(window.devicePixelRatio, 2) : q === 'high' ? 1.25 : 1,
      );
      this.renderer.shadowMap.enabled = q !== 'performance';
      if (this.bloomPass) {
        this.bloomPass.enabled = q !== 'performance';
      }
    }
    this.pushHudSnapshot();
  }

  public setWaypoint(pos: Vec2 | null) {
    this.waypoint = pos;
    if (pos) {
      const p = this.protagonists[this.activeProtagonist];
      this.gpsRoute = computeGpsRoute({ x: p.x, z: p.z }, pos);
      this.waypointBeacon.position.set(pos.x, 0, pos.z);
      this.waypointBeacon.visible = true;
    } else {
      this.gpsRoute = [];
      this.waypointBeacon.visible = false;
    }
    this.pushHudSnapshot();
  }

  public deliverVehicleNearPlayer(vehicleClass: VehicleClass) {
    if (this.insideBuildingId !== null) {
      this.triggerBuildingEnterExit();
    }
    const p = this.protagonists[this.activeProtagonist];
    const isAir =
      vehicleClass === 'helicopter' ||
      vehicleClass === 'army_heli' ||
      vehicleClass === 'plane' ||
      vehicleClass === 'jet' ||
      vehicleClass === 'fighter_jet';
    const isWaterVessel =
      vehicleClass === 'speedboat' ||
      vehicleClass === 'yacht' ||
      vehicleClass === 'ferry_ship' ||
      vehicleClass === 'cargo_ship';

    const names: Record<VehicleClass, string> = {
      supercar: 'Pegassi Vice Turismo',
      muscle: 'Vapid Leonida Dominator',
      suv: 'Gallivanter Baller LE',
      police: 'VCPD Interceptor',
      taxi: 'Kaufman Vice Cab',
      bus: 'Leonida Metro Transit Bus',
      speedboat: 'Shitzu Vice Jetmax',
      yacht: 'Sunseeker Leonida Superyacht',
      ferry_ship: 'Biscayne Passenger Ferry',
      cargo_ship: 'Maersk Leonida Cargo Ship',
      helicopter: 'Buckingham Swift Deluxe',
      army_heli: 'FH-1 Hunter Attack Gunship',
      plane: 'Mammatus Vice Cruiser',
      jet: 'Buckingham Luxor Private Jet',
      fighter_jet: 'P-996 Lazer Fire Strike Jet',
      military: 'Patriot Mil-Spec Cruiser',
      tank: 'TM-02 Rhino Battle Tank',
    };
    const colors: Record<VehicleClass, number> = {
      supercar: 0xf43f5e,
      muscle: 0x0ea5e9,
      suv: 0xf8fafc,
      police: 0x0f172a,
      taxi: 0xfacc15,
      bus: 0x0284c7,
      speedboat: 0x22d3ee,
      yacht: 0xf8fafc,
      ferry_ship: 0xf8fafc,
      cargo_ship: 0xb91c1c,
      helicopter: 0xf8fafc,
      army_heli: 0x365314,
      plane: 0x38bdf8,
      jet: 0xf8fafc,
      fighter_jet: 0x64748b,
      military: 0x4d5d42,
      tank: 0x4d5d42,
    };

    let spawnX = THREE.MathUtils.clamp(
      p.x + Math.sin(p.yaw) * (isAir ? 13.5 : isWaterVessel ? 18 : 7.0),
      -WORLD_HALF_SIZE + 25,
      WORLD_HALF_SIZE - 25,
    );
    let spawnZ = THREE.MathUtils.clamp(
      p.z + Math.cos(p.yaw) * (isAir ? 13.5 : isWaterVessel ? 18 : 7.0),
      -WORLD_HALF_SIZE + 25,
      WORLD_HALF_SIZE - 25,
    );
    let spawnYaw = p.yaw;
    let dockedAtName: string | null = null;

    if (isWaterVessel && !isWaterCoordinate(spawnX, spawnZ)) {
      const nearestPort = MARITIME_PORTS.reduce((best, port) =>
        Math.hypot(port.berthX - p.x, port.berthZ - p.z) <
        Math.hypot(best.berthX - p.x, best.berthZ - p.z)
          ? port
          : best,
      );
      spawnX = nearestPort.berthX;
      spawnZ = nearestPort.berthZ;
      spawnYaw = nearestPort.berthYaw;
      dockedAtName = nearestPort.name;
    }

    const v = this.spawnVehicle(
      `delivered_${Date.now()}`,
      names[vehicleClass],
      vehicleClass,
      colors[vehicleClass],
      spawnX,
      spawnZ,
      spawnYaw,
      false,
    );

    if (dockedAtName) {
      p.inVehicleId = v.id;
      p.x = v.x;
      p.y = v.y;
      p.z = v.z;
      p.yaw = v.yaw;
      this.camYaw = v.yaw;
      this.showSubtitle(
        dockedAtName,
        `Boarded ${names[vehicleClass]} at harbor berth! Press B for Ship Cargo Routes.`,
        '#22D3EE',
      );
    } else {
      this.showSubtitle(
        isWaterVessel
          ? 'Leonida Port Authority'
          : isAir
            ? 'Leonida Air Charter'
            : 'Vice Customs Delivery',
        `${names[vehicleClass]} dropped right ahead of your GPS.`,
        '#38BDF8',
      );
    }
    this.pushHudSnapshot();
  }

  public fastTravelTo(x: number, z: number) {
    this.insideBuildingId = null;
    const p = this.protagonists[this.activeProtagonist];
    if (p.inVehicleId) {
      const v = this.vehicles.find((veh) => veh.id === p.inVehicleId);
      if (v) {
        v.x = x;
        v.z = z;
        v.vx = 0;
        v.vy = 0;
        v.vz = 0;
        v.y = Math.max(v.isBoat ? -0.45 : 0, getSurfaceHeightAt(x, z));
        v.rig.group.position.set(v.x, v.y, v.z);
      }
    }
    p.x = x;
    p.z = z;
    p.y = Math.max(0, getSurfaceHeightAt(x, z));
    this.protagonistRigs[this.activeProtagonist].group.position.set(p.x, p.y, p.z);
    this.pushHudSnapshot();
  }

  public toggleCareerDuty() {
    this.audio.unlock();
    if (this.activeJob) {
      this.activeJob = null;
      this.jobBeacon.visible = false;
      this.setWaypoint(null);
      this.showSubtitle('Shift Ended', 'You went off-duty from transit operations.', '#94A3B8');
      this.pushHudSnapshot();
      return;
    }

    const p = this.protagonists[this.activeProtagonist];
    const v = p.inVehicleId ? this.vehicles.find((veh) => veh.id === p.inVehicleId) : null;
    if (!v) return;

    if (v.vehicleClass === 'taxi') {
      this.beginCareerLeg('taxi', v.x, v.z);
    } else if (v.vehicleClass === 'bus') {
      this.beginCareerLeg('bus', v.x, v.z);
    } else if (v.isAircraft) {
      this.beginCareerLeg('pilot', v.x, v.z);
    } else if (v.isBoat) {
      this.beginCareerLeg('captain', v.x, v.z);
    }
  }

  public startCareerShift(career: CareerType) {
    this.audio.unlock();
    this.insideBuildingId = null;
    const p = this.protagonists[this.activeProtagonist];

    const needClass: VehicleClass =
      career === 'taxi'
        ? 'taxi'
        : career === 'bus'
          ? 'bus'
          : career === 'pilot'
            ? 'plane'
            : 'cargo_ship';

    let v = p.inVehicleId ? this.vehicles.find((veh) => veh.id === p.inVehicleId) : null;
    const rightAlready =
      v &&
      !v.destroyed &&
      (career === 'pilot'
        ? v.isAircraft
        : career === 'captain'
          ? v.isBoat
          : v.vehicleClass === needClass);

    if (!rightAlready) {
      let spawnX: number;
      let spawnZ: number;
      let spawnYaw = 0;

      if (career === 'captain') {
        const nearestPort = MARITIME_PORTS.reduce((best, port) =>
          Math.hypot(port.berthX - p.x, port.berthZ - p.z) <
          Math.hypot(best.berthX - p.x, best.berthZ - p.z)
            ? port
            : best,
        );
        spawnX = nearestPort.berthX;
        spawnZ = nearestPort.berthZ;
        spawnYaw = nearestPort.berthYaw;
      } else {
        const startStations = TRANSIT_STATIONS.filter((s) => s.kinds.includes(career));
        const nearest =
          startStations.reduce((best, s) =>
            Math.hypot(s.x - p.x, s.z - p.z) < Math.hypot(best.x - p.x, best.z - p.z) ? s : best,
          ) || startStations[0];
        spawnX = nearest.x;
        spawnZ = nearest.z;
        spawnYaw = career === 'pilot' ? Math.PI / 2 : 0;
      }

      const vehName =
        career === 'taxi'
          ? 'Kaufman Vice Cab'
          : career === 'bus'
            ? 'Leonida Metro Transit Bus'
            : career === 'pilot'
              ? 'Mammatus Airliner'
              : 'Maersk Leonida Cargo Ship';
      const vehColor =
        career === 'taxi'
          ? 0xfacc15
          : career === 'bus'
            ? 0x0284c7
            : career === 'pilot'
              ? 0xf8fafc
              : 0xb91c1c;

      v = this.spawnVehicle(
        `career_${career}_${Date.now()}`,
        vehName,
        needClass,
        vehColor,
        spawnX,
        spawnZ,
        spawnYaw,
        false,
      );
      p.inVehicleId = v.id;
      p.x = v.x;
      p.y = v.y;
      p.z = v.z;
      p.yaw = v.yaw;
      this.camYaw = v.yaw;
    }

    if (!v) return;
    this.activeJob = null;
    this.beginCareerLeg(career, v.x, v.z);
    this.pushHudSnapshot();
  }

  private beginCareerLeg(career: CareerType, fromX: number, fromZ: number, lastStationId?: string) {
    const pool = TRANSIT_STATIONS.filter((s) => s.kinds.includes(career) && s.id !== lastStationId);
    const farPool = pool.filter((s) => Math.hypot(s.x - fromX, s.z - fromZ) > 300);
    const choices = farPool.length > 0 ? farPool : pool;
    const nextStation = choices[Math.floor(Math.random() * choices.length)] || TRANSIT_STATIONS[0];

    const prevEarnings = this.activeJob?.totalEarned ?? 0;
    const prevLegs = this.activeJob?.completedLegs ?? 0;

    if (career === 'taxi') {
      const destPool = TRANSIT_STATIONS.filter(
        (s) => s.kinds.includes('taxi') && s.id !== nextStation.id && Math.hypot(s.x - nextStation.x, s.z - nextStation.z) > 320,
      );
      const drop = destPool[Math.floor(Math.random() * destPool.length)] || TRANSIT_STATIONS[0];
      const dist = Math.hypot(drop.x - nextStation.x, drop.z - nextStation.z);
      const payout = Math.round((950 + dist * 1.4) / 50) * 50;

      this.activeJob = {
        career: 'taxi',
        phase: 'pickup',
        pickupStation: nextStation,
        dropoffStation: drop,
        payoutCash: payout,
        completedLegs: prevLegs,
        totalEarned: prevEarnings,
      };
      this.jobBeacon.position.set(nextStation.x, 0, nextStation.z);
      this.jobBeacon.visible = true;
      this.setWaypoint({ x: nextStation.x, z: nextStation.z });
      this.showSubtitle(
        'Kaufman Dispatch · Taxi',
        `Pick up fare at ${nextStation.name} -> ${drop.name} ($${payout.toLocaleString()})`,
        '#FACC15',
      );
    } else if (career === 'bus') {
      const dist = Math.hypot(nextStation.x - fromX, nextStation.z - fromZ);
      const payout = Math.round((1100 + dist * 1.2) / 50) * 50;
      this.activeJob = {
        career: 'bus',
        phase: 'dropoff',
        pickupStation: nextStation,
        dropoffStation: nextStation,
        payoutCash: payout,
        completedLegs: prevLegs,
        totalEarned: prevEarnings,
      };
      this.jobBeacon.position.set(nextStation.x, 0, nextStation.z);
      this.jobBeacon.visible = true;
      this.setWaypoint({ x: nextStation.x, z: nextStation.z });
      this.showSubtitle(
        'Leonida Metro Transit · Bus',
        `Drive to ${nextStation.name} (${nextStation.district}) · Pays $${payout.toLocaleString()}`,
        '#38BDF8',
      );
    } else if (career === 'captain') {
      const dist = Math.hypot(nextStation.x - fromX, nextStation.z - fromZ);
      const payout = Math.round((5200 + dist * 2.2) / 100) * 100;
      this.activeJob = {
        career: 'captain',
        phase: 'dropoff',
        pickupStation: nextStation,
        dropoffStation: nextStation,
        payoutCash: payout,
        completedLegs: prevLegs,
        totalEarned: prevEarnings,
      };
      this.jobBeacon.position.set(nextStation.x, 0, nextStation.z);
      this.jobBeacon.visible = true;
      this.setWaypoint({ x: nextStation.x, z: nextStation.z });
      this.showSubtitle(
        'Leonida Maritime Authority · Captain',
        `Sail port cargo route to ${nextStation.name} · Pays $${payout.toLocaleString()}`,
        '#22D3EE',
      );
    } else {
      const dist = Math.hypot(nextStation.x - fromX, nextStation.z - fromZ);
      const payout = Math.round((4500 + dist * 2.5) / 100) * 100;
      this.activeJob = {
        career: 'pilot',
        phase: 'dropoff',
        pickupStation: nextStation,
        dropoffStation: nextStation,
        payoutCash: payout,
        completedLegs: prevLegs,
        totalEarned: prevEarnings,
      };
      this.jobBeacon.position.set(nextStation.x, 0, nextStation.z);
      this.jobBeacon.visible = true;
      this.setWaypoint({ x: nextStation.x, z: nextStation.z });
      this.showSubtitle(
        'Leonida Air Charter · Pilot',
        `Fly & land smoothly at ${nextStation.name} · Charter pays $${payout.toLocaleString()}`,
        '#2DD4BF',
      );
    }
    this.jobHoldTimer = 0;
  }

  private cleanupPursuitUnits() {
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      if (v.id.startsWith('cop_pursuit_')) {
        this.scene.remove(v.rig.group);
        this.vehicles.splice(i, 1);
      }
    }
    for (let i = this.pursuitOfficers.length - 1; i >= 0; i--) {
      const off = this.pursuitOfficers[i];
      if (off.isDynamicPursuit) {
        this.scene.remove(off.rig.group);
        this.pursuitOfficers.splice(i, 1);
      }
    }
  }

  public clearWantedLevel() {
    this.wantedLevel = 0;
    this.crimeReason = null;
    this.wantedHeatTimer = 0;
    this.wantedEvadeTimer = 0;
    this.cleanupPursuitUnits();
    this.pushHudSnapshot();
  }

  public refillVitals() {
    const p = this.protagonists[this.activeProtagonist];
    p.health = 100;
    p.armor = 100;
    p.stamina = 100;
    this.showSubtitle(
      PROTAGONISTS[this.activeProtagonist].fullName,
      'Health, armor, and stamina restored to 100%.',
      '#10B981',
    );
    this.pushHudSnapshot();
  }

  public startMissionById(missionId: string) {
    const m = MISSIONS.find((item) => item.id === missionId);
    if (m) {
      this.fastTravelTo(m.startX, m.startZ);
      this.startMission(m);
    }
  }

  // --- Gameplay Actions ---

  private findNearbyVehicle(): VehicleEntity | null {
    if (this.insideBuildingId !== null) return null;
    const p = this.protagonists[this.activeProtagonist];
    let best: VehicleEntity | null = null;
    let bestScore = Infinity;
    for (const v of this.vehicles) {
      if (v.destroyed || v.isAmbientFlight) continue;
      const maxRange = Math.max(5.2, v.rig.length * 0.62);
      const d = Math.hypot(v.x - p.x, v.z - p.z);
      if (d < maxRange && d < bestScore) {
        bestScore = d;
        best = v;
      }
    }
    return best;
  }

  private findNearbyEnterableBuilding(): EnterableBuildingDef | null {
    if (this.insideBuildingId !== null) return null;
    const p = this.protagonists[this.activeProtagonist];
    if (p.inVehicleId) return null;
    for (const b of ENTERABLE_BUILDINGS) {
      if (Math.hypot(b.doorX - p.x, b.doorZ - p.z) < 4.5) {
        return b;
      }
    }
    return null;
  }

  private findNearbyMission(): MissionDef | null {
    if (this.insideBuildingId !== null) return null;
    const p = this.protagonists[this.activeProtagonist];
    for (const m of MISSIONS) {
      if (Math.hypot(m.startX - p.x, m.startZ - p.z) < 6.5) {
        return m;
      }
    }
    return null;
  }

  private isPointInsideBuildingCollider(x: number, z: number, radius = 0.7): boolean {
    for (const c of this.world.colliders) {
      const closestX = THREE.MathUtils.clamp(x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(z, c.minZ, c.maxZ);
      const dx = x - closestX;
      const dz = z - closestZ;
      if (dx * dx + dz * dz < radius * radius) return true;
    }
    return false;
  }

  private toggleEnterExitVehicle() {
    if (this.statusOverlay !== null) return;
    if (this.insideBuildingId !== null) {
      const p = this.protagonists[this.activeProtagonist];
      const zone = this.world.interiorZones.find((z) => z.buildingId === this.insideBuildingId);
      if (zone && Math.hypot(p.x - zone.exitX, p.z - zone.exitZ) < 4.5) {
        this.triggerBuildingEnterExit();
      } else {
        this.showSubtitle('Inside Building', 'Walk to the green EXIT mat and press E to step outside.', '#22C55E');
      }
      return;
    }
    const now = performance.now();
    if (now - this.lastEnterExitToggleTime < 220) return;
    this.lastEnterExitToggleTime = now;

    const p = this.protagonists[this.activeProtagonist];
    const rig = this.protagonistRigs[this.activeProtagonist];

    if (p.inVehicleId) {
      const v = this.vehicles.find((veh) => veh.id === p.inVehicleId);
      p.inVehicleId = null;

      if (v) {
        const sideOffset = Math.max(2.35, v.rig.width * 0.72 + 0.65);
        const rearOffset = Math.max(3.1, v.rig.length * 0.56 + 0.8);
        const nearPort = v.isBoat
          ? MARITIME_PORTS.find((port) => Math.hypot(port.dockX - v.x, port.dockZ - v.z) < 95)
          : undefined;

        const candidates: Array<[number, number]> = [
          ...(nearPort ? ([[nearPort.dockX, nearPort.dockZ]] as Array<[number, number]>) : []),
          [v.x - Math.cos(v.yaw) * sideOffset, v.z + Math.sin(v.yaw) * sideOffset],
          [v.x + Math.cos(v.yaw) * sideOffset, v.z - Math.sin(v.yaw) * sideOffset],
          [v.x - Math.sin(v.yaw) * rearOffset, v.z - Math.cos(v.yaw) * rearOffset],
          [v.x + Math.sin(v.yaw) * rearOffset, v.z + Math.cos(v.yaw) * rearOffset],
          [v.x - Math.cos(v.yaw) * (sideOffset + 1.4), v.z + Math.sin(v.yaw) * (sideOffset + 1.4)],
          [v.x + Math.cos(v.yaw) * (sideOffset + 1.4), v.z - Math.sin(v.yaw) * (sideOffset + 1.4)],
        ];
        let chosenX = candidates[0][0];
        let chosenZ = candidates[0][1];
        for (const [cx, cz] of candidates) {
          const maxB = v.isBoat ? WORLD_HALF_SIZE + 200 : WORLD_HALF_SIZE - 2;
          const clampedX = THREE.MathUtils.clamp(cx, -maxB, maxB);
          const clampedZ = THREE.MathUtils.clamp(cz, -maxB, maxB);
          if (!this.isPointInsideBuildingCollider(clampedX, clampedZ, 0.75) && (!isWaterCoordinate(clampedX, clampedZ) || v.isBoat)) {
            chosenX = clampedX;
            chosenZ = clampedZ;
            break;
          }
        }
        p.x = chosenX;
        p.z = chosenZ;
        this.resolveStaticCollisionsForPoint(p, 0.65);

        const groundY = Math.max(0, getSurfaceHeightAt(p.x, p.z));
        if (v.y > groundY + 3.5) {
          p.y = v.y;
          this.playerVy = -2.0;
          this.playerGrounded = false;
          this.showSubtitle(
            'Parachute Deployed',
            'Gliding safely toward Leonida below.',
            '#38BDF8',
          );
        } else {
          p.y = groundY;
          this.playerVy = 0;
          this.playerGrounded = true;
        }
      }

      // Restore upright standing pose cleanly
      rig.group.visible = true;
      rig.bodyGroup.position.y = 0;
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.leftArm.rotation.x = 0;
      rig.rightArm.rotation.x = 0;
      rig.group.position.set(p.x, p.y, p.z);
      rig.group.rotation.y = p.yaw;

      if (this.activeJob) {
        this.showSubtitle(
          'Vehicle Left',
          `Return to your ${this.activeJob.career} vehicle to continue your shift!`,
          '#FBBF24',
        );
      }
    } else {
      const v = this.findNearbyVehicle();
      if (!v) return;
      p.inVehicleId = v.id;
      v.isAiTraffic = false;
      v.isAmbientFlight = false;
      this.playerVy = 0;
      this.playerGrounded = true;

      if (v.isMilitary || v.id.includes('army')) {
        this.raiseWanted(5, 'Military Hardware Theft');
        this.showSubtitle(
          'Fort Leonida Alert',
          `Commandeered ${v.name}! Fire cannon/missiles with Click or E!`,
          '#84CC16',
        );
      } else if (v.isPolice) {
        this.raiseWanted(2, 'Stolen VCPD Cruiser');
        this.showSubtitle('VCPD Dispatch', 'Stolen Interceptor reported on frequency!', '#EF4444');
      } else if (v.id.startsWith('traffic_')) {
        this.raiseWanted(1, 'Vehicle Theft');
      } else if (v.isShip) {
        this.showSubtitle(
          v.name,
          'W/S Sail · A/D Steer · Press B for Ship Cargo Port Voyages · Click/E Shoot · F Exit',
          '#22D3EE',
        );
      } else if (v.vehicleClass === 'speedboat') {
        this.showSubtitle(
          v.name,
          'W/S Throttle · A/D Steer · Press B for Maritime Routes · Click/E Shoot · F Exit',
          '#22D3EE',
        );
      } else if (v.vehicleClass === 'taxi' || v.vehicleClass === 'bus') {
        this.showSubtitle(
          v.name,
          'Press B or tap Duty to start station-to-station fares! Click / E to drive-by shoot.',
          '#FACC15',
        );
      } else if (v.isAircraft) {
        this.showSubtitle(
          v.name,
          v.vehicleClass === 'helicopter' || v.vehicleClass === 'army_heli'
            ? 'Space / Climb ↑ lift · Shift / ↓ land carefully (hard landings blast!) · B Pilot Duty'
            : 'W / Gas speed · Space / Climb ↑ takeoff · Land gently on wheels (bad landings blast!)',
          '#38BDF8',
        );
      }
    }
    this.pushHudSnapshot();
  }

  public fireWeapon() {
    const p = this.protagonists[this.activeProtagonist];
    const now = performance.now();
    const inVeh = p.inVehicleId ? this.vehicles.find((v) => v.id === p.inVehicleId) : null;

    if (inVeh) {
      if (inVeh.destroyed) return;

      // 1. Heavy Tank 120mm Explosive Cannon
      if (inVeh.vehicleClass === 'tank') {
        if (now - this.lastFireTime < 820) return;
        this.lastFireTime = now;
        const aimYaw = this.camYaw;
        const pitchRad = THREE.MathUtils.clamp(-this.camPitch + 0.14, -0.18, 0.42);
        const dirX = Math.sin(aimYaw) * Math.cos(pitchRad);
        const dirY = Math.sin(pitchRad);
        const dirZ = Math.cos(aimYaw) * Math.cos(pitchRad);

        const shellMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const shellMesh = new THREE.Mesh(this.projectileGeo, shellMat);
        const sx = inVeh.x + Math.sin(aimYaw) * 5.2;
        const sy = inVeh.y + 2.05;
        const sz = inVeh.z + Math.cos(aimYaw) * 5.2;
        shellMesh.position.set(sx, sy, sz);
        this.scene.add(shellMesh);
        this.projectiles.push({
          mesh: shellMesh,
          x: sx,
          y: sy,
          z: sz,
          vx: dirX * 115,
          vy: dirY * 115,
          vz: dirZ * 115,
          kind: 'tank_shell',
          life: 0,
          blastRadius: 11.5,
        });
        this.spawnSparkBurst(sx, sy, sz, 0xf97316, 12);
        this.audio.playExplosion(false);
        this.raiseWanted(3, 'Tank Cannon Fire');
        return;
      }

      // 2. Army Attack Helicopter & Fighter Jet Twin Rockets / Missiles
      if (inVeh.vehicleClass === 'army_heli' || inVeh.vehicleClass === 'fighter_jet') {
        if (now - this.lastFireTime < 340) return;
        this.lastFireTime = now;
        const aimYaw = inVeh.yaw;
        const aimPitch =
          inVeh.vehicleClass === 'army_heli' ? -0.12 + inVeh.pitch : -inVeh.pitch;
        const dirX = Math.sin(aimYaw);
        const dirY = Math.sin(aimPitch);
        const dirZ = Math.cos(aimYaw);

        const missileMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
        for (const side of [-1.8, 1.8]) {
          const mMesh = new THREE.Mesh(this.projectileGeo, missileMat);
          const sx = inVeh.x + Math.cos(aimYaw) * side + dirX * 3.8;
          const sy = inVeh.y + 1.25;
          const sz = inVeh.z - Math.sin(aimYaw) * side + dirZ * 3.8;
          mMesh.position.set(sx, sy, sz);
          mMesh.scale.set(0.85, 0.85, 2.2);
          this.scene.add(mMesh);
          this.projectiles.push({
            mesh: mMesh,
            x: sx,
            y: sy,
            z: sz,
            vx: dirX * 140 + inVeh.vx * 0.4,
            vy: dirY * 140,
            vz: dirZ * 140 + inVeh.vz * 0.4,
            kind: 'missile',
            life: 0,
            blastRadius: 9.0,
          });
        }
        this.audio.playWeaponFire('emp');
        this.raiseWanted(3, 'Military Air Strike');
        return;
      }
    }

    // 3. Drive-By Firearm Shooting (360° aim inside cars/boats/ships) OR On-Foot Shooting
    const weaponToUse: WeaponId = inVeh && this.activeWeapon === 'unarmed' ? 'pistol' : this.activeWeapon;
    const spec = WEAPONS[weaponToUse];
    if (now - this.lastFireTime < spec.fireRateMs) return;

    this.lastFireTime = now;
    if (weaponToUse !== 'unarmed') {
      this.muzzleFlashTimer = 0.08;
      this.aimHoldTimer = 0.35;
    }

    this.audio.playWeaponFire(weaponToUse);

    if (weaponToUse !== 'unarmed') {
      this.raiseWanted(1, inVeh ? 'Drive-By Gunfire' : 'Public Gunfire');
    }

    const aimYaw = inVeh ? this.camYaw : p.yaw;
    const dirX = Math.sin(aimYaw) + (Math.random() - 0.5) * spec.spread;
    const dirZ = Math.cos(aimYaw) + (Math.random() - 0.5) * spec.spread;
    const startX = p.x + dirX * (inVeh ? 1.5 : 0.9);
    const startY = inVeh ? p.y + 1.35 : p.y + 1.35;
    const startZ = p.z + dirZ * (inVeh ? 1.5 : 0.9);

    if (weaponToUse !== 'unarmed') {
      this.spawnSparkBurst(
        startX + dirX * 12,
        startY,
        startZ + dirZ * 12,
        weaponToUse === 'emp' ? 0x38bdf8 : 0xfbbf24,
        6,
      );
    }

    // Check officer hit
    for (const off of this.pursuitOfficers) {
      const dx = off.x - p.x;
      const dz = off.z - p.z;
      const proj = dx * dirX + dz * dirZ;
      if (proj > 0 && proj < spec.range && Math.abs(dx * dirZ - dz * dirX) < 1.25) {
        this.spawnSparkBurst(off.x, off.y + 1.2, off.z, 0xef4444, 8);
        off.x += dirX * 2.4;
        off.z += dirZ * 2.4;
        this.raiseWanted(3, 'Assault on Officer');
        break;
      }
    }

    // Check pedestrian hit / panic nearby crowd
    for (const ped of this.pedestrians) {
      const dx = ped.x - p.x;
      const dz = ped.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (weaponToUse !== 'unarmed' && dist < 34) {
        ped.fleeTimer = 5.0;
      }
      const proj = dx * dirX + dz * dirZ;
      if (proj > 0 && proj < spec.range && Math.abs(dx * dirZ - dz * dirX) < 1.1) {
        this.spawnSparkBurst(ped.x, 1.1, ped.z, 0xfbbf24, 6);
        ped.x += dirX * 2.0;
        ped.z += dirZ * 2.0;
        ped.fleeTimer = 6.5;
        this.raiseWanted(2, 'Assault on Citizen');
        break;
      }
    }

    // Check vehicle hit along ray (ignore own vehicle!)
    for (const v of this.vehicles) {
      if (v.id === p.inVehicleId || v.destroyed) continue;
      const dx = v.x - p.x;
      const dz = v.z - p.z;
      const proj = dx * dirX + dz * dirZ;
      if (proj > 0 && proj < spec.range) {
        const perp = Math.abs(dx * dirZ - dz * dirX);
        if (perp < v.rig.width * 0.78) {
          this.spawnSparkBurst(v.x, v.y + 1.1, v.z, 0xf97316, 10);
          v.vx += dirX * (weaponToUse === 'emp' ? 16 : 4);
          v.vz += dirZ * (weaponToUse === 'emp' ? 16 : 4);
          v.health -= spec.damage * 0.45;
          if (v.health <= 0) {
            this.explodeVehicle(v, `${v.name} destroyed!`);
          }
          if (v.isMilitary) this.raiseWanted(4, 'Attack on Military Asset');
          else if (v.isPolice) this.raiseWanted(2, 'Attack on VCPD Unit');
          break;
        }
      }
    }

    // Check destructibles
    for (const prop of this.world.destructibles) {
      if (prop.broken) continue;
      const dx = prop.x - p.x;
      const dz = prop.z - p.z;
      const proj = dx * dirX + dz * dirZ;
      if (proj > 0 && proj < spec.range && Math.abs(dx * dirZ - dz * dirX) < 1.2) {
        prop.broken = true;
        prop.vx = dirX * 14;
        prop.vy = 9;
        prop.vz = dirZ * 14;
        break;
      }
    }
  }

  private raiseWanted(minStars: number, reason?: string) {
    if (this.wantedLevel < minStars) {
      this.wantedLevel = Math.min(5, minStars);
    } else if (this.wantedHeatTimer > 5 && this.wantedLevel < 5) {
      this.wantedLevel++;
      this.wantedHeatTimer = 0;
    }
    if (reason) {
      this.crimeReason = reason;
    }
    this.wantedEvadeTimer = 0;

    const p = this.protagonists[this.activeProtagonist];

    // Ensure enough active Police Interceptors exist nearby
    const spawnMax = WORLD_HALF_SIZE - 50;
    const activeCops = this.vehicles.filter((v) => v.isPolice && v.id.startsWith('cop_pursuit_'));
    const neededCars = Math.min(5, this.wantedLevel);
    if (activeCops.length < neededCars) {
      const angle = Math.random() * Math.PI * 2;
      const sx = THREE.MathUtils.clamp(p.x + Math.cos(angle) * 90, -spawnMax, spawnMax);
      const sz = THREE.MathUtils.clamp(p.z + Math.sin(angle) * 90, -spawnMax, spawnMax);
      if (!isWaterCoordinate(sx, sz)) {
        this.spawnVehicle(
          `cop_pursuit_${Date.now()}_${Math.random()}`,
          'VCPD Interceptor',
          'police',
          0x0f172a,
          sx,
          sz,
          Math.atan2(p.x - sx, p.z - sz),
          false,
        );
      }
    }

    // Ensure running Police Officers / Army Soldiers chase directly behind player as crime rises
    const dynamicOfficers = this.pursuitOfficers.filter((o) => o.isDynamicPursuit);
    const targetOfficers =
      this.wantedLevel === 1
        ? 2
        : this.wantedLevel === 2
          ? 4
          : this.wantedLevel === 3
            ? 6
            : 8;
    const nearArmyBase =
      p.x >= ARMY_BASE_BOUNDS.minX - 60 &&
      p.x <= ARMY_BASE_BOUNDS.maxX + 60 &&
      p.z >= ARMY_BASE_BOUNDS.minZ - 60 &&
      p.z <= ARMY_BASE_BOUNDS.maxZ + 60;
    const spawnRole: 'police' | 'soldier' =
      nearArmyBase || this.wantedLevel >= 4 ? 'soldier' : 'police';

    for (let i = dynamicOfficers.length; i < targetOfficers; i++) {
      const behindAngle = p.yaw + Math.PI + (Math.random() - 0.5) * 1.4;
      const dist = 22 + Math.random() * 14;
      const sx = THREE.MathUtils.clamp(p.x + Math.sin(behindAngle) * dist, -spawnMax, spawnMax);
      const sz = THREE.MathUtils.clamp(p.z + Math.cos(behindAngle) * dist, -spawnMax, spawnMax);
      if (!isWaterCoordinate(sx, sz)) {
        this.spawnPursuitOfficer(
          `officer_pursuit_${Date.now()}_${i}_${Math.random()}`,
          spawnRole,
          sx,
          sz,
          true,
        );
      }
    }
  }

  private startMission(m: MissionDef) {
    this.activeMission = {
      mission: m,
      phase: 'go_to_target',
      timeRemainingSec: m.timeLimitSec,
    };
    this.targetBeacon.position.set(m.targetX, 0, m.targetZ);
    this.targetBeacon.visible = true;
    this.setWaypoint({ x: m.targetX, z: m.targetZ });
    this.showSubtitle(
      PROTAGONISTS[this.activeProtagonist].fullName,
      m.dialogueStart,
      PROTAGONISTS[this.activeProtagonist].accentHex,
    );
    if (m.type === 'pursuit_escape') {
      this.raiseWanted(3);
    }
    this.pushHudSnapshot();
  }

  private completeMission() {
    if (!this.activeMission) return;
    const m = this.activeMission.mission;
    const p = this.protagonists[this.activeProtagonist];
    p.cash += m.rewardCash;
    if (!this.completedMissionIds.includes(m.id)) {
      this.completedMissionIds.push(m.id);
    }
    this.saveProgress();
    this.audio.playChime('mission');
    this.showSubtitle(
      `MISSION PASSED · +$${m.rewardCash.toLocaleString()}`,
      m.dialogueComplete,
      '#10B981',
    );
    this.activeMission = null;
    this.targetBeacon.visible = false;
    this.setWaypoint(null);
    this.pushHudSnapshot();
  }

  private showSubtitle(speaker: string, text: string, accent: string) {
    this.subtitleBanner = { speaker, text, accent };
    this.subtitleTimer = 6.0;
  }

  private spawnSparkBurst(x: number, y: number, z: number, colorHex: number, count: number, spread = 9) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(x, y, z);
      m.scale.setScalar(0.55 + Math.random() * 0.85);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * spread,
        vy: 2 + Math.random() * (spread * 0.7),
        vz: (Math.random() - 0.5) * spread,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
      });
    }
  }

  private explodeAt(x: number, y: number, z: number, radius: number) {
    this.audio.playExplosion(radius >= 10);
    this.spawnSparkBurst(x, y + 0.8, z, 0xf97316, 18, 18);
    this.spawnSparkBurst(x, y + 1.2, z, 0xfef08a, 12, 14);
    this.spawnSparkBurst(x, y + 1.6, z, 0x1e293b, 14, 12);

    // Shockwave radius damage & knockback
    for (const ped of this.pedestrians) {
      const d = Math.hypot(ped.x - x, ped.z - z);
      if (d < radius) {
        const pushYaw = Math.atan2(ped.x - x, ped.z - z);
        ped.x += Math.sin(pushYaw) * 6;
        ped.z += Math.cos(pushYaw) * 6;
        ped.fleeTimer = 8;
      }
    }
    for (const off of this.pursuitOfficers) {
      const d = Math.hypot(off.x - x, off.z - z);
      if (d < radius) {
        const pushYaw = Math.atan2(off.x - x, off.z - z);
        off.x += Math.sin(pushYaw) * 7;
        off.z += Math.cos(pushYaw) * 7;
      }
    }
    for (const prop of this.world.destructibles) {
      if (!prop.broken && Math.hypot(prop.x - x, prop.z - z) < radius) {
        prop.broken = true;
        prop.vx = (prop.x - x) * 3;
        prop.vy = 14;
        prop.vz = (prop.z - z) * 3;
      }
    }
    for (const v of this.vehicles) {
      if (v.destroyed || v.isAmbientFlight) continue;
      const d = Math.hypot(v.x - x, v.z - z);
      if (d < radius && d > 0.2) {
        const push = (1 - d / radius) * 24;
        const ang = Math.atan2(v.x - x, v.z - z);
        v.vx += Math.sin(ang) * push;
        v.vz += Math.cos(ang) * push;
        v.health -= (1 - d / radius) * 75;
        if (v.health <= 0) {
          this.explodeVehicle(v, `${v.name} caught in chain blast!`);
        }
      }
    }
  }

  private explodeVehicle(v: VehicleEntity, reason: string) {
    if (v.destroyed) return;
    v.destroyed = true;
    v.health = 0;
    v.respawnTimer = 14;
    v.rig.paintMat.color.setHex(0x1e293b);
    if (v.rig.afterburners) {
      for (const ab of v.rig.afterburners) ab.visible = false;
    }

    const p = this.protagonists[this.activeProtagonist];
    const rig = this.protagonistRigs[this.activeProtagonist];

    if (p.inVehicleId === v.id) {
      p.inVehicleId = null;
      p.x = v.x - Math.cos(v.yaw) * 3.4;
      p.z = v.z + Math.sin(v.yaw) * 3.4;
      p.y = Math.max(0, getSurfaceHeightAt(p.x, p.z));
      this.playerVy = 6;
      this.playerGrounded = false;
      rig.group.visible = true;
      rig.bodyGroup.position.y = 0;
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.leftArm.rotation.x = 0;
      rig.rightArm.rotation.x = 0;
      rig.group.position.set(p.x, p.y, p.z);

      const blastDmg = 60;
      if (p.armor > 0) {
        const absorb = Math.min(p.armor, blastDmg);
        p.armor -= absorb;
        p.health = Math.max(0, p.health - (blastDmg - absorb));
      } else {
        p.health = Math.max(0, p.health - blastDmg);
      }

      if (this.activeJob && (this.activeJob.career === 'pilot' || this.activeJob.career === 'captain')) {
        this.activeJob = null;
        this.jobBeacon.visible = false;
        this.setWaypoint(null);
      }
      this.stuntMessage = 'VEHICLE BLASTED!';
      this.stuntTimer = 3.5;
      this.showSubtitle('MAYDAY · VEHICLE EXPLOSION', reason, '#EF4444');
      if (p.health <= 0) {
        this.triggerWasted();
      }
    }

    v.vy = 8.5;
    this.explodeAt(v.x, v.y, v.z, v.isAircraft || v.isTank || v.isShip ? 12.5 : 8.5);
    this.pushHudSnapshot();
  }

  private triggerArrest() {
    if (this.statusOverlay !== null) return;
    const p = this.protagonists[this.activeProtagonist];
    const rig = this.protagonistRigs[this.activeProtagonist];
    const fine = Math.min(200, p.cash);
    p.cash = Math.max(0, p.cash - 200);
    p.inVehicleId = null;
    this.arrestProximityTimer = 0;

    rig.group.visible = true;
    rig.bodyGroup.position.y = 0;
    rig.leftLeg.rotation.x = 0;
    rig.rightLeg.rotation.x = 0;
    rig.leftArm.rotation.x = 0;
    rig.rightArm.rotation.x = 0;

    this.statusOverlay = 'arrested';
    this.statusCountdownSec = 1.0;
    this.statusMessage = `ARRESTED BY VCPD · -$${fine} Fine`;
    this.clearWantedLevel();
    this.audio.playChime('switch');
    this.showSubtitle('ARRESTED · 1s HOLD', `VCPD fined $${fine}. Back on the street in 1 second!`, '#38BDF8');
    this.saveProgress();
    this.pushHudSnapshot();
  }

  private triggerWasted() {
    if (this.statusOverlay !== null) return;
    const p = this.protagonists[this.activeProtagonist];
    const rig = this.protagonistRigs[this.activeProtagonist];
    const fee = Math.min(200, p.cash);
    p.cash = Math.max(0, p.cash - 200);
    p.health = 0;
    p.inVehicleId = null;
    this.arrestProximityTimer = 0;

    rig.group.visible = true;
    rig.bodyGroup.position.y = 0;
    this.statusOverlay = 'wasted';
    this.statusCountdownSec = 1.4;
    this.statusMessage = `WASTED · -$${fee} Medical Evac`;
    this.clearWantedLevel();
    this.audio.playExplosion(false);
    this.showSubtitle('WASTED', `Critical trauma! Airlifted to safehouse (-$${fee}).`, '#EF4444');
    this.saveProgress();
    this.pushHudSnapshot();
  }

  // --- Main Simulation & Render Loop ---

  private tick = () => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05); // clamp physics step for stability
    this.simTime += dt;

    // Ocean wave animation always runs (including title backdrop)
    this.world.oceanUniforms.uTime.value = this.simTime;

    if (this.isPlaying && !this.isPaused) {
      this.updateSimulation(dt);
    } else if (!this.isPlaying) {
      // Slow cinematic aerial orbit over Vice City Ocean Drive for Title Screen
      const orbitA = this.simTime * 0.08;
      this.camera.position.set(
        470 + Math.cos(orbitA) * 120,
        52 + Math.sin(orbitA * 0.7) * 10,
        -120 + Math.sin(orbitA) * 140,
      );
      this.camera.lookAt(380, 12, -80);
    }

    if (this.composer && !this.isSoftwareGl && this.graphicsQuality !== 'performance') {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateSimulation(dt: number) {
    const p = this.protagonists[this.activeProtagonist];
    const rig = this.protagonistRigs[this.activeProtagonist];

    // Periodic Auto-Save
    this.autoSaveAccumulator += dt;
    if (this.autoSaveAccumulator >= 25) {
      this.autoSaveAccumulator = 0;
      this.saveProgress();
    }

    // 1-Second Arrest or Wasted Recovery Sequence
    if (this.statusOverlay !== null) {
      this.statusCountdownSec = Math.max(0, this.statusCountdownSec - dt);
      if (this.statusCountdownSec <= 0) {
        const prevMode = this.statusOverlay;
        this.statusOverlay = null;
        this.statusMessage = null;
        if (prevMode === 'wasted') {
          const home = PROTAGONISTS[this.activeProtagonist].safehousePos;
          p.x = home.x;
          p.y = home.y;
          p.z = home.z;
          p.health = 100;
          p.armor = 50;
          p.stamina = 100;
          rig.group.position.set(p.x, p.y, p.z);
        } else {
          if (isWaterCoordinate(p.x, p.z)) {
            const home = PROTAGONISTS[this.activeProtagonist].safehousePos;
            p.x = home.x;
            p.y = home.y;
            p.z = home.z;
          } else {
            p.y = Math.max(0, getSurfaceHeightAt(p.x, p.z));
          }
          p.health = Math.max(40, p.health);
          rig.group.position.set(p.x, p.y, p.z);
        }
        this.saveProgress();
        this.pushHudSnapshot();
      } else {
        this.pushHudSnapshotIfDue();
      }
      return;
    }

    // Timers
    if (this.subtitleTimer > 0) {
      this.subtitleTimer -= dt;
      if (this.subtitleTimer <= 0) this.subtitleBanner = null;
    }
    if (this.stuntTimer > 0) {
      this.stuntTimer -= dt;
      if (this.stuntTimer <= 0) this.stuntMessage = null;
    }
    if (this.aimHoldTimer > 0) {
      this.aimHoldTimer -= dt;
    }
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      rig.muzzleFlash.visible = this.muzzleFlashTimer > 0;
    } else {
      rig.muzzleFlash.visible = false;
    }

    // Character Switch Aerial Camera Choreography
    if (this.switchTrans.active) {
      this.switchTrans.elapsed += dt;
      const t = Math.min(1, this.switchTrans.elapsed / this.switchTrans.duration);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const arcHeight = Math.sin(t * Math.PI) * 165;

      _v1.lerpVectors(this.switchTrans.fromPos, this.switchTrans.toPos, ease);
      this.camera.position.set(_v1.x, 18 + arcHeight, _v1.z + 24);
      this.camera.lookAt(_v1.x, 2, _v1.z);

      if (t >= 1) {
        this.switchTrans.active = false;
        this.activeProtagonist = this.switchTrans.targetId;
        const np = this.protagonists[this.activeProtagonist];
        this.camYaw = np.yaw;
        this.showSubtitle(
          PROTAGONISTS[this.activeProtagonist].fullName,
          this.activeProtagonist === 'lucia'
            ? 'Back in control. Let’s move.'
            : 'I’ve got the wheel from here.',
          PROTAGONISTS[this.activeProtagonist].accentHex,
        );
      }
      this.pushHudSnapshotIfDue();
      return;
    }

    // Rotate Army Base ATC radar dishes
    for (const dish of this.world.radarDishes) {
      dish.rotation.y += dt * 1.4;
    }

    // Army Base Restricted Zone Check
    if (this.armyAlertCooldown > 0) {
      this.armyAlertCooldown -= dt;
    }
    const inArmyBase =
      p.x >= ARMY_BASE_BOUNDS.minX &&
      p.x <= ARMY_BASE_BOUNDS.maxX &&
      p.z >= ARMY_BASE_BOUNDS.minZ &&
      p.z <= ARMY_BASE_BOUNDS.maxZ;
    if (inArmyBase && p.y < 55) {
      if (this.wantedLevel < 4) {
        this.raiseWanted(4, 'Restricted Army Base');
        this.showSubtitle(
          'Fort Leonida Military Alert',
          'Restricted compound! Army troops & armored response inbound!',
          '#84CC16',
        );
      } else if (this.armyAlertCooldown <= 0) {
        this.armyAlertCooldown = 4.5;
        this.raiseWanted(4, 'Restricted Army Base');
      }
    }

    // Rotate floating interior pickup crystals
    for (const z of this.world.interiorZones) {
      z.pickupMesh.rotation.y += dt * 2.2;
      const cd = this.pickupCooldowns.get(z.buildingId) ?? 0;
      z.pickupMesh.visible = cd <= this.simTime;
    }

    // Check interior pickup collection if inside a building
    if (this.insideBuildingId !== null && !p.inVehicleId) {
      const zone = this.world.interiorZones.find((z) => z.buildingId === this.insideBuildingId);
      const b = ENTERABLE_BUILDINGS.find((item) => item.id === this.insideBuildingId);
      if (zone && b && Math.hypot(p.x - zone.pickupX, p.z - zone.pickupZ) < 2.2) {
        const readyAt = this.pickupCooldowns.get(b.id) ?? 0;
        if (this.simTime >= readyAt) {
          this.pickupCooldowns.set(b.id, this.simTime + 45);
          p.health = 100;
          p.armor = 100;
          p.stamina = 100;
          let bonusCash = 0;
          if (b.style === 'club') bonusCash = 2500;
          else if (b.style === 'airport') bonusCash = 1500;
          else if (b.style === 'pawn') bonusCash = 3000;
          if (bonusCash > 0) {
            p.cash += bonusCash;
            this.saveProgress();
          }
          this.audio.playChime('mission');
          this.spawnSparkBurst(zone.pickupX, 1.4, zone.pickupZ, b.accentColor, 14);
          this.showSubtitle(b.name, `Collected ${b.pickupLabel}!`, '#22C55E');
        }
      }
    }

    // Update Player (On-Foot, Driving, or Flying)
    let speedMph = 0;
    let rpmRatio = 0;
    let isDrifting = false;

    if (p.inVehicleId) {
      const v = this.vehicles.find((veh) => veh.id === p.inVehicleId);
      if (v && !v.destroyed) {
        const res = v.isAircraft
          ? this.updatePlayerAircraftPhysics(v, dt)
          : this.updatePlayerVehiclePhysics(v, dt);
        speedMph = res.speedMph;
        rpmRatio = res.rpmRatio;
        isDrifting = res.isDrifting;
        p.x = v.x;
        p.y = v.y;
        p.z = v.z;
        p.yaw = v.yaw;

        // Aim tank 360° turret toward camera view
        if (v.isTank && v.rig.turretPivot) {
          v.rig.turretPivot.rotation.y = this.camYaw - v.yaw;
        }

        // Keep protagonist visibly seated inside the vehicle cabin / ship helm
        const so = v.rig.seatOffset;
        const cosY = Math.cos(v.yaw);
        const sinY = Math.sin(v.yaw);
        const worldSeatX = v.x + cosY * so.x + sinY * so.z;
        const worldSeatZ = v.z - sinY * so.x + cosY * so.z;
        const isAimingDriveBy = this.muzzleFlashTimer > 0 || this.aimHoldTimer > 0;
        rig.group.visible = !v.isTank && v.vehicleClass !== 'fighter_jet';
        rig.group.position.set(worldSeatX, v.y + so.y, worldSeatZ);
        rig.group.rotation.y = isAimingDriveBy ? this.camYaw : v.yaw;
        rig.bodyGroup.position.y = -0.26;
        rig.leftLeg.rotation.x = -Math.PI * 0.44;
        rig.rightLeg.rotation.x = -Math.PI * 0.44;
        rig.leftArm.rotation.x = -Math.PI * 0.28;
        if (isAimingDriveBy) {
          rig.weaponMesh.visible = true;
          rig.rightArm.rotation.x = -Math.PI * 0.46;
        } else {
          rig.weaponMesh.visible = false;
          rig.rightArm.rotation.x = -Math.PI * 0.28;
        }

        if (this.touchInput.firing || this.keys['KeyE']) {
          this.fireWeapon();
        }
      } else {
        p.inVehicleId = null;
        rig.group.visible = true;
        rig.bodyGroup.position.y = 0;
        rig.leftLeg.rotation.x = 0;
        rig.rightLeg.rotation.x = 0;
      }
    } else {
      this.updateOnFootPhysics(p, rig, dt);
      if (this.touchInput.firing) {
        this.fireWeapon();
      }
    }

    // Update Explosive Tank Shells & Gunship/Fighter Missiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life += dt;
      if (pr.kind === 'tank_shell') {
        pr.vy -= 9.5 * dt;
      }
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.z += pr.vz * dt;
      pr.mesh.position.set(pr.x, pr.y, pr.z);

      let detonated = pr.life > 3.6 || pr.y <= Math.max(-0.5, getSurfaceHeightAt(pr.x, pr.z));
      if (!detonated && this.isPointInsideBuildingCollider(pr.x, pr.z, 0.4) && pr.y < 36) {
        detonated = true;
      }
      if (!detonated) {
        for (const v of this.vehicles) {
          if (v.id === p.inVehicleId || v.destroyed || v.isAmbientFlight) continue;
          if (Math.abs(v.y + 1.1 - pr.y) < 2.2 && Math.hypot(v.x - pr.x, v.z - pr.z) < Math.max(2.2, v.rig.width * 0.85)) {
            detonated = true;
            break;
          }
        }
      }
      if (detonated) {
        this.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
        this.explodeAt(pr.x, Math.max(0, pr.y), pr.z, pr.blastRadius);
      }
    }

    // Update AI Traffic, Ambient Sky Aircraft, Police Vehicles & Damaged Wreck Respawns
    let nearestCopDist = Infinity;
    for (const v of this.vehicles) {
      if (v.destroyed) {
        v.vy -= 22 * dt;
        v.y = Math.max(getSurfaceHeightAt(v.x, v.z), v.y + v.vy * dt);
        v.vx *= Math.exp(-3 * dt);
        v.vz *= Math.exp(-3 * dt);
        v.x += v.vx * dt;
        v.z += v.vz * dt;
        v.rig.group.position.set(v.x, v.y, v.z);
        if (Math.random() < 0.25) {
          this.spawnSparkBurst(v.x, v.y + 0.9, v.z, 0x334155, 1, 3);
        }
        v.respawnTimer -= dt;
        if (v.respawnTimer <= 0) {
          v.destroyed = false;
          v.health = v.maxHealth;
          v.x = v.spawnX;
          v.z = v.spawnZ;
          v.y = Math.max(0, getSurfaceHeightAt(v.x, v.z));
          v.vx = 0;
          v.vy = 0;
          v.vz = 0;
          v.pitch = 0;
          v.roll = 0;
          v.yaw = v.spawnYaw;
          v.waterSubmergedTimer = 0;
          v.rig.paintMat.color.setHex(v.baseColor);
          v.rig.group.position.set(v.x, v.y, v.z);
          v.rig.group.rotation.y = v.yaw;
          v.rig.bodyPivot.rotation.set(0, 0, 0);
        }
        continue;
      }

      // Emit engine smoke when hull is heavily damaged
      if (v.health < v.maxHealth * 0.45 && Math.random() < 0.32) {
        this.spawnSparkBurst(v.x, v.y + 1.0, v.z, 0x475569, 1, 2.5);
      }

      if (v.id === p.inVehicleId) continue;

      if (v.isAmbientFlight) {
        v.flightPhase = (v.flightPhase ?? 0) + dt * (v.vehicleClass === 'jet' ? 0.085 : 0.065);
        const rx = v.vehicleClass === 'jet' ? 1480 : 980;
        const rz = v.vehicleClass === 'jet' ? 1380 : 880;
        const nx = Math.cos(v.flightPhase) * rx;
        const nz = Math.sin(v.flightPhase) * rz;
        v.yaw = Math.atan2(nx - v.x, nz - v.z);
        v.x = nx;
        v.z = nz;
        v.rig.group.position.set(v.x, v.y, v.z);
        v.rig.group.rotation.y = v.yaw;
        v.rig.bodyPivot.rotation.z = 0.18;
      } else if (v.isPolice && this.wantedLevel > 0 && v.id.startsWith('cop_pursuit_')) {
        const dist = this.updatePolicePursuit(v, p, dt);
        if (dist < nearestCopDist) nearestCopDist = dist;
      } else if (v.isAiTraffic) {
        this.updateAiTraffic(v, dt);
      } else {
        // Parked vehicle / moored ship / landed aircraft damping
        v.vx *= Math.exp(-3 * dt);
        v.vz *= Math.exp(-3 * dt);
        v.x += v.vx * dt;
        v.z += v.vz * dt;
        const groundY = Math.max(v.isBoat ? -0.45 : 0, getSurfaceHeightAt(v.x, v.z));
        v.y = THREE.MathUtils.damp(v.y, groundY, 10, dt);
        v.rig.bodyPivot.rotation.x = THREE.MathUtils.damp(v.rig.bodyPivot.rotation.x, 0, 6, dt);
        v.rig.bodyPivot.rotation.z = THREE.MathUtils.damp(v.rig.bodyPivot.rotation.z, 0, 6, dt);
        v.rig.group.position.set(v.x, v.y, v.z);
        v.rig.group.rotation.y = v.yaw;
      }

      // Spin rotors / propellers on ambient or parked aircraft
      if (v.isAircraft && v.rig.rotors) {
        const spinRate = v.isAmbientFlight ? 26 : 0;
        if (spinRate > 0) {
          v.rotorSpin += dt * spinRate;
          for (const r of v.rig.rotors) {
            if (r.name === 'tailRotor') r.rotation.x = v.rotorSpin * 1.4;
            else if (r.name === 'noseProp') r.rotation.z = v.rotorSpin * 1.6;
            else r.rotation.y = v.rotorSpin;
          }
        }
      }

      // Police siren strobe
      if (v.isPolice && v.rig.sirenRedMat && v.rig.sirenBlueMat) {
        const flash = this.wantedLevel > 0 || v.id === p.inVehicleId;
        if (flash) {
          const phase = Math.sin(this.simTime * 18) > 0;
          v.rig.sirenRedMat.emissiveIntensity = phase ? 4.2 : 0.3;
          v.rig.sirenBlueMat.emissiveIntensity = phase ? 0.3 : 4.2;
        } else {
          v.rig.sirenRedMat.emissiveIntensity = 0.6;
          v.rig.sirenBlueMat.emissiveIntensity = 0.6;
        }
      }
    }

    // Vehicle-to-Vehicle Collisions (skip ambient high-altitude aircraft)
    for (let i = 0; i < this.vehicles.length; i++) {
      const a = this.vehicles[i];
      if (a.isAmbientFlight || a.destroyed) continue;
      for (let j = i + 1; j < this.vehicles.length; j++) {
        const b = this.vehicles[j];
        if (b.isAmbientFlight || b.destroyed) continue;
        if (Math.abs(a.y - b.y) > 4.2) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        const minSep = a.isAircraft || b.isAircraft ? 5.2 : 3.2;
        if (dist > 0.01 && dist < minSep) {
          const nx = dx / dist;
          const nz = dz / dist;
          const push = (minSep - dist) * 0.5;
          a.x -= nx * push;
          a.z -= nz * push;
          b.x += nx * push;
          b.z += nz * push;

          const relSpeed = Math.hypot(a.vx - b.vx, a.vz - b.vz);
          if (relSpeed > 12 && (a.id === p.inVehicleId || b.id === p.inVehicleId)) {
            this.spawnSparkBurst((a.x + b.x) * 0.5, a.y + 0.9, (a.z + b.z) * 0.5, 0xfbbf24, 6);
            if (b.isPolice || a.isPolice) {
              this.raiseWanted(2, 'Ramming VCPD Cruiser');
            } else if (relSpeed > 22) {
              this.raiseWanted(1, 'Reckless Collision');
            }
          }
          if (relSpeed > 28) {
            const colDmg = (relSpeed - 24) * 1.4;
            if (!a.isTank) a.health -= colDmg;
            if (!b.isTank) b.health -= colDmg;
            if (a.health <= 0) this.explodeVehicle(a, 'Violent high-speed crash!');
            if (b.health <= 0) this.explodeVehicle(b, 'Violent high-speed crash!');
          }
          const avgVx = (a.vx + b.vx) * 0.45;
          const avgVz = (a.vz + b.vz) * 0.45;
          a.vx = avgVx - nx * 4;
          a.vz = avgVz - nz * 4;
          b.vx = avgVx + nx * 4;
          b.vz = avgVz + nz * 4;
        }
      }
    }

    // Free-Roaming Citizens (wander organically, pause, dodge buildings/water, flee chaos)
    for (const ped of this.pedestrians) {
      const distPlayer = Math.hypot(ped.x - p.x, ped.z - p.z);

      if (p.inVehicleId && p.y < 3 && distPlayer < 2.2 && speedMph > 12) {
        ped.fleeTimer = 5.5;
        const pushYaw = Math.atan2(ped.x - p.x, ped.z - p.z);
        ped.x += Math.sin(pushYaw) * 2.5;
        ped.z += Math.cos(pushYaw) * 2.5;
        this.spawnSparkBurst(ped.x, 1.0, ped.z, 0xfbbf24, 5);
        this.raiseWanted(2, 'Hit & Run');
      }

      if (ped.fleeTimer > 0) {
        ped.fleeTimer -= dt;
        const awayYaw = Math.atan2(ped.x - p.x, ped.z - p.z);
        ped.yaw = awayYaw;
        const nx = ped.x + Math.sin(awayYaw) * 6.4 * dt;
        const nz = ped.z + Math.cos(awayYaw) * 6.4 * dt;
        if (!isWaterCoordinate(nx, nz)) {
          ped.x = nx;
          ped.z = nz;
        }
        ped.walkPhase += dt * 11;
      } else if (ped.idleTimer > 0) {
        ped.idleTimer -= dt;
        ped.walkPhase = 0;
        if (ped.idleTimer <= 0) {
          ped.targetYaw = Math.random() * Math.PI * 2;
          ped.roamTimer = 2.5 + Math.random() * 5.0;
        }
      } else {
        ped.roamTimer -= dt;
        if (ped.roamTimer <= 0) {
          if (Math.random() < 0.28) {
            ped.idleTimer = 1.0 + Math.random() * 2.0;
          } else {
            ped.targetYaw = ped.yaw + (Math.random() - 0.5) * 2.2;
            ped.roamTimer = 2.5 + Math.random() * 4.5;
          }
        }

        const dxHome = ped.homeX - ped.x;
        const dzHome = ped.homeZ - ped.z;
        if (Math.hypot(dxHome, dzHome) > ped.roamRadius) {
          ped.targetYaw = Math.atan2(dxHome, dzHome);
        }

        const yawDiff = Math.atan2(
          Math.sin(ped.targetYaw - ped.yaw),
          Math.cos(ped.targetYaw - ped.yaw),
        );
        ped.yaw += yawDiff * Math.min(1, 3.8 * dt);

        const nx = ped.x + Math.sin(ped.yaw) * ped.speed * dt;
        const nz = ped.z + Math.cos(ped.yaw) * ped.speed * dt;
        if (isWaterCoordinate(nx, nz)) {
          ped.targetYaw = Math.atan2(ped.homeX - ped.x, ped.homeZ - ped.z);
          ped.yaw = ped.targetYaw;
        } else {
          ped.x = nx;
          ped.z = nz;
        }
        ped.walkPhase += dt * (ped.speed * 3.2);

        if (distPlayer < 5.5 && speedMph > 22 && p.y < 4) {
          ped.fleeTimer = 3.5;
        }
      }

      this.resolveStaticCollisionsForPoint(ped, 0.55);
      ped.rig.group.position.set(ped.x, Math.max(0, getSurfaceHeightAt(ped.x, ped.z)), ped.z);
      ped.rig.group.rotation.y = ped.yaw;
      const limbAmp = ped.idleTimer > 0 && ped.fleeTimer <= 0 ? 0 : 0.55;
      ped.rig.leftLeg.rotation.x = Math.sin(ped.walkPhase) * limbAmp;
      ped.rig.rightLeg.rotation.x = -Math.sin(ped.walkPhase) * limbAmp;
      ped.rig.leftArm.rotation.x = -Math.sin(ped.walkPhase) * (limbAmp * 0.72);
      ped.rig.rightArm.rotation.x = Math.sin(ped.walkPhase) * (limbAmp * 0.72);
    }

    // Running Foot Police & Army Soldiers
    const nearestOfficerDist = this.updatePursuitOfficers(p, dt);
    const closestAuthorityDist = Math.min(nearestCopDist, nearestOfficerDist);

    // Police Arrest Proximity Check (1-Second Hold + -$200 Fine when cornered)
    if (this.wantedLevel >= 1 && p.y < 14 && this.statusOverlay === null) {
      const officerClose = nearestOfficerDist < 3.4 && (!p.inVehicleId || speedMph < 10);
      const copCarClose = nearestCopDist < 5.8 && speedMph < 8;
      if (officerClose || copCarClose) {
        this.arrestProximityTimer += dt;
        if (this.arrestProximityTimer >= 0.35) {
          this.triggerArrest();
          return;
        }
      } else {
        this.arrestProximityTimer = 0;
      }
    } else {
      this.arrestProximityTimer = 0;
    }

    // Destructible props physics
    for (const prop of this.world.destructibles) {
      if (!prop.broken) {
        const d = Math.hypot(prop.x - p.x, prop.z - p.z);
        if (d < 2.2 && p.y < 3 && (p.inVehicleId || speedMph > 5)) {
          prop.broken = true;
          prop.vx = (prop.x - p.x) * 8;
          prop.vy = 7;
          prop.vz = (prop.z - p.z) * 8;
        }
      } else if (prop.mesh.visible) {
        prop.vy -= 22 * dt;
        prop.mesh.position.x += prop.vx * dt;
        prop.mesh.position.y += prop.vy * dt;
        prop.mesh.position.z += prop.vz * dt;
        prop.mesh.rotation.x += dt * 7;
        prop.mesh.rotation.z += dt * 5;
        if (prop.mesh.position.y < -4) {
          prop.mesh.visible = false;
        }
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const fx = this.particles[i];
      fx.life += dt;
      if (fx.life >= fx.maxLife) {
        this.scene.remove(fx.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      fx.vy -= 9 * dt;
      fx.mesh.position.x += fx.vx * dt;
      fx.mesh.position.y += fx.vy * dt;
      fx.mesh.position.z += fx.vz * dt;
      const s = 1 - fx.life / fx.maxLife;
      fx.mesh.scale.setScalar(Math.max(0.05, s));
    }

    // Wanted Cooldown Logic
    if (this.wantedLevel > 0) {
      this.wantedHeatTimer += dt;
      if (closestAuthorityDist > 85 || p.y > 55) {
        this.wantedEvadeTimer += dt;
        if (this.wantedEvadeTimer >= 12) {
          this.clearWantedLevel();
          this.showSubtitle('VCPD Radio', 'Suspect visual lost. Units returning to patrol.', '#94A3B8');
        }
      } else {
        this.wantedEvadeTimer = Math.max(0, this.wantedEvadeTimer - dt * 1.5);
      }
    }

    // Active Mission Logic
    if (this.activeMission) {
      this.activeMission.timeRemainingSec -= dt;
      const m = this.activeMission.mission;
      const distTarget = Math.hypot(p.x - m.targetX, p.z - m.targetZ);

      if (this.activeMission.phase === 'go_to_target' && distTarget < 8.5) {
        if (m.type === 'pursuit_escape' && this.wantedLevel > 0) {
          this.activeMission.phase = 'escape_cops';
          this.targetBeacon.visible = false;
          this.showSubtitle('Mission Update', 'Drop the VCPD heat to lock in the score!', '#FBBF24');
        } else {
          this.completeMission();
        }
      } else if (this.activeMission.phase === 'escape_cops' && this.wantedLevel === 0) {
        this.completeMission();
      } else if (this.activeMission.timeRemainingSec <= 0) {
        this.showSubtitle('Mission Failed', `${m.title} timed out. Head back to the marker to retry.`, '#EF4444');
        this.activeMission = null;
        this.targetBeacon.visible = false;
        this.setWaypoint(null);
      }
    } else {
      // Auto-clear waypoint when player arrives (if no career job owns waypoint)
      if (!this.activeJob && this.waypoint && Math.hypot(p.x - this.waypoint.x, p.z - this.waypoint.z) < 8) {
        this.setWaypoint(null);
      }
    }

    // Active Career Dispatch Logic (Taxi Driver, Bus Driver, Pilot, Ship Captain)
    if (this.activeJob && p.inVehicleId) {
      const inVeh = this.vehicles.find((v) => v.id === p.inVehicleId);
      const job = this.activeJob;
      const rightVehicle =
        inVeh &&
        !inVeh.destroyed &&
        (job.career === 'pilot'
          ? inVeh.isAircraft
          : job.career === 'captain'
            ? inVeh.isBoat
            : inVeh.vehicleClass === job.career);

      if (rightVehicle && inVeh) {
        const targetStation = job.phase === 'pickup' ? job.pickupStation : job.dropoffStation;
        const distToStop = Math.hypot(inVeh.x - targetStation.x, inVeh.z - targetStation.z);
        const targetRadius = job.career === 'pilot' ? 42 : job.career === 'captain' ? 38 : 12;
        const maxStopSpeed = job.career === 'pilot' ? 45 : job.career === 'captain' ? 28 : 16;
        const groundedCheck =
          job.career !== 'pilot' || inVeh.y <= Math.max(0, getSurfaceHeightAt(inVeh.x, inVeh.z)) + 1.8;

        if (distToStop < targetRadius && speedMph < maxStopSpeed && groundedCheck) {
          this.jobHoldTimer += dt;
          if (this.jobHoldTimer >= (job.career === 'pilot' || job.career === 'captain' ? 0.65 : 1.0)) {
            this.jobHoldTimer = 0;
            if (job.career === 'taxi' && job.phase === 'pickup') {
              job.phase = 'dropoff';
              this.jobBeacon.position.set(job.dropoffStation.x, 0, job.dropoffStation.z);
              this.setWaypoint({ x: job.dropoffStation.x, z: job.dropoffStation.z });
              this.audio.playChime('switch');
              this.showSubtitle(
                'Fare Boarded!',
                `Drive customer to ${job.dropoffStation.name} ($${job.payoutCash.toLocaleString()})`,
                '#FACC15',
              );
            } else {
              p.cash += job.payoutCash;
              job.completedLegs += 1;
              job.totalEarned += job.payoutCash;
              this.totalCareerJobs += 1;
              this.saveProgress();
              this.audio.playChime('mission');
              this.stuntMessage = `${job.career.toUpperCase()} PAYOUT · +$${job.payoutCash.toLocaleString()}`;
              this.stuntTimer = 3.2;
              this.beginCareerLeg(job.career, inVeh.x, inVeh.z, targetStation.id);
            }
          }
        } else {
          this.jobHoldTimer = 0;
        }
      }
    }

    // Animate Mission & Job Beacons
    for (const [id, b] of this.missionBeacons.entries()) {
      b.visible = !this.activeMission && !this.completedMissionIds.includes(id);
      b.rotation.y += dt * 1.2;
    }
    if (this.targetBeacon.visible) this.targetBeacon.rotation.y += dt * 1.8;
    if (this.waypointBeacon.visible) this.waypointBeacon.rotation.y += dt * 1.5;
    if (this.jobBeacon.visible) this.jobBeacon.rotation.y += dt * 1.8;

    // Update Shadow Camera to Follow Active Player Tightly (Crisp UE5-style shadows everywhere!)
    const cfg = TIME_PRESETS[this.timePreset];
    this.sunLight.position.set(p.x + cfg.sunPos[0] * 0.45, cfg.sunPos[1], p.z + cfg.sunPos[2] * 0.45);
    this.sunLight.target.position.set(p.x, 0, p.z);

    // Smooth GTA 360-Degree Spherical Orbit Follow Camera with Speed FOV Widening & Interior Clamp
    const inVeh = Boolean(p.inVehicleId);
    const inInterior = this.insideBuildingId !== null;
    const baseDist = inInterior ? 3.3 : inVeh ? 9.8 + Math.min(3.4, speedMph * 0.03) : 5.4;
    const camDist = inInterior ? Math.min(3.6, baseDist * this.camDistanceScale) : baseDist * this.camDistanceScale;

    // Gentle auto-align behind vehicle only when driving fast & not actively dragging 360 cam
    if (inVeh && !this.isDraggingCam && speedMph > 8 && performance.now() - this.lastCamDragTime > 1400) {
      const yawDiff = Math.atan2(Math.sin(p.yaw - this.camYaw), Math.cos(p.yaw - this.camYaw));
      this.camYaw += yawDiff * Math.min(1, 2.2 * dt);
    }

    const horizDist = Math.cos(this.camPitch) * camDist;
    let vertDist = Math.sin(this.camPitch) * camDist + (inVeh ? 1.85 : 1.75);
    if (inInterior) {
      vertDist = THREE.MathUtils.clamp(vertDist, 1.0, 2.6);
    }

    _camPos.set(
      p.x - Math.sin(this.camYaw) * horizDist,
      Math.max(p.y + 0.5, p.y + vertDist),
      p.z - Math.cos(this.camYaw) * horizDist,
    );
    if (inInterior) {
      const zZone = this.world.interiorZones.find((z) => z.buildingId === this.insideBuildingId);
      if (zZone) {
        _camPos.x = THREE.MathUtils.clamp(_camPos.x, zZone.minX + 0.2, zZone.maxX - 0.2);
        _camPos.z = THREE.MathUtils.clamp(_camPos.z, zZone.minZ + 0.2, zZone.maxZ - 0.2);
        _camPos.y = Math.min(_camPos.y, zZone.height - 0.5);
      }
    }
    _camTarget.set(p.x, p.y + (inVeh ? 1.35 : 1.5), p.z);

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camPos.x, 12, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camPos.y, 12, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camPos.z, 12, dt);
    this.camera.lookAt(_camTarget);

    const targetFov = inVeh ? 62 + Math.min(14, speedMph * 0.14) : 58;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
      this.camera.updateProjectionMatrix();
    }

    // Audio Update
    const sirenLevel =
      this.wantedLevel > 0 ? THREE.MathUtils.clamp(1 - closestAuthorityDist / 120, 0.15, 1) : 0;
    this.audio.updateDrivingAudio(inVeh, rpmRatio, sirenLevel, this.simTime);

    this.pushHudSnapshotIfDue(speedMph, rpmRatio, isDrifting);
  }

  private updatePlayerAircraftPhysics(v: VehicleEntity, dt: number) {
    const keyThrottle =
      (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
      (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const keySteer =
      (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) -
      (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0);
    const ascendInput = Boolean(this.keys['Space']) || this.touchInput.ascend;
    const descendInput =
      Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.keys['ControlLeft']) ||
      this.touchInput.descend;

    const throttle = THREE.MathUtils.clamp(
      keyThrottle + (this.touchInput.throttle - this.touchInput.brake),
      -1,
      1,
    );
    const steerInput = THREE.MathUtils.clamp(keySteer + this.touchInput.steer, -1, 1);

    const fwdX = Math.sin(v.yaw);
    const fwdZ = Math.cos(v.yaw);
    const fwdSpeed = v.vx * fwdX + v.vz * fwdZ;
    const groundY = Math.max(0, getSurfaceHeightAt(v.x, v.z));
    const airborne = v.y > groundY + 0.6;

    let pitchTarget = 0;
    let rollTarget = 0;

    if (v.vehicleClass === 'helicopter' || v.vehicleClass === 'army_heli') {
      // Responsive Helicopter & Gunship Hover, Ascend/Descend, & Forward Tilt Flight
      v.yaw += steerInput * 1.9 * dt;
      const movePower = throttle > 0 ? 36 : throttle < 0 ? 24 : 0;
      if (throttle !== 0) {
        v.vx += fwdX * Math.sign(throttle) * movePower * dt;
        v.vz += fwdZ * Math.sign(throttle) * movePower * dt;
      }
      v.vx *= Math.exp(-1.15 * dt);
      v.vz *= Math.exp(-1.15 * dt);

      const hSpeed = Math.hypot(v.vx, v.vz);
      if (hSpeed > v.maxSpeed) {
        const s = v.maxSpeed / hSpeed;
        v.vx *= s;
        v.vz *= s;
      }

      const targetVy = ascendInput ? 16 : descendInput ? -15 : airborne ? 0 : -1.5;
      v.vy = THREE.MathUtils.damp(v.vy, targetVy, 5.5, dt);

      pitchTarget = throttle * 0.28;
      rollTarget = steerInput * 0.36;
      v.rotorSpin += dt * (airborne || ascendInput || throttle !== 0 ? 34 : 12);
    } else {
      // Fixed-Wing Prop Plane, Executive Jet & Supersonic Fire Strike Fighter Jet
      const yawRate = airborne ? 1.55 : 1.95;
      v.yaw += steerInput * yawRate * dt;

      if (throttle > 0) {
        const thrust = v.accel * (1 - Math.min(0.6, Math.abs(fwdSpeed) / v.maxSpeed));
        v.vx += fwdX * thrust * dt;
        v.vz += fwdZ * thrust * dt;
      } else if (throttle < 0) {
        const brakeDrag = airborne ? 14 : 26;
        v.vx -= fwdX * brakeDrag * dt;
        v.vz -= fwdZ * brakeDrag * dt;
      }

      const curFwd = v.vx * fwdX + v.vz * fwdZ;
      const clampedFwd = THREE.MathUtils.clamp(
        curFwd * Math.exp(-(airborne ? 0.16 : 0.45) * dt),
        airborne ? 12 : -10,
        v.maxSpeed,
      );
      v.vx = fwdX * clampedFwd;
      v.vz = fwdZ * clampedFwd;

      if (ascendInput) {
        const liftReady = Math.abs(clampedFwd) > 7 || airborne;
        v.vy = THREE.MathUtils.damp(v.vy, liftReady ? 18 : 6, 5, dt);
        pitchTarget = -0.26;
      } else if (descendInput) {
        v.vy = THREE.MathUtils.damp(v.vy, -17, 5, dt);
        pitchTarget = 0.25;
      } else if (airborne) {
        v.vy = THREE.MathUtils.damp(v.vy, clampedFwd > 14 ? 0 : -4.5, 4, dt);
      } else {
        v.vy = 0;
      }

      rollTarget = airborne ? steerInput * 0.52 : steerInput * 0.06;
      v.rotorSpin += dt * (14 + Math.abs(clampedFwd) * 0.7);

      // Flickering Jet Fire Afterburner Plumes
      if (v.rig.afterburners) {
        const thrusting = throttle > 0 || clampedFwd > 16;
        for (const flame of v.rig.afterburners) {
          flame.visible = thrusting;
          if (thrusting) {
            const lenScale = 0.8 + (Math.abs(clampedFwd) / v.maxSpeed) * 0.9 + Math.random() * 0.35;
            flame.scale.set(1, lenScale, 1);
          }
        }
      }
    }

    if (airborne) {
      v.wasAirborne = true;
      v.peakVyDown = Math.min(v.peakVyDown, v.vy);
    }

    v.x = THREE.MathUtils.clamp(v.x + v.vx * dt, -WORLD_HALF_SIZE, WORLD_HALF_SIZE);
    v.z = THREE.MathUtils.clamp(v.z + v.vz * dt, -WORLD_HALF_SIZE, WORLD_HALF_SIZE);
    v.y = THREE.MathUtils.clamp(v.y + v.vy * dt, groundY, 260);

    // Check Bad Landing / Hard Touchdown Blast!
    if (v.y <= groundY + 0.08 && v.wasAirborne) {
      const hardSlam = v.peakVyDown < -13.2;
      const steepAngle = Math.abs(v.pitch) > 0.35 || Math.abs(v.roll) > 0.44;
      const roughTouch = v.peakVyDown < -8.0 || Math.abs(v.pitch) > 0.24 || Math.abs(v.roll) > 0.28;

      if (hardSlam || steepAngle || (isWaterCoordinate(v.x, v.z) && v.peakVyDown < -6.5)) {
        v.wasAirborne = false;
        v.peakVyDown = 0;
        this.explodeVehicle(v, 'BAD LANDING! Aircraft slammed into the surface and blasted!');
        return { speedMph: 0, rpmRatio: 0, isDrifting: false };
      } else if (roughTouch) {
        const dmg = Math.round(28 + Math.abs(v.peakVyDown) * 3.5);
        v.health -= dmg;
        this.spawnSparkBurst(v.x, v.y + 0.5, v.z, 0xf97316, 10);
        this.showSubtitle('ROUGH LANDING!', `Hull damaged (${Math.max(0, Math.round((v.health / v.maxHealth) * 100))}% left). Level out before touchdown!`, '#F59E0B');
        if (v.health <= 0) {
          v.wasAirborne = false;
          v.peakVyDown = 0;
          this.explodeVehicle(v, 'Hull buckled on hard landing!');
          return { speedMph: 0, rpmRatio: 0, isDrifting: false };
        }
      }
      v.wasAirborne = false;
      v.peakVyDown = 0;
    }

    if (v.y <= groundY + 0.05 && v.vy < 0) {
      v.y = groundY;
      v.vy = 0;
    }

    // Low-altitude building crash blast check
    if (v.y < 32) {
      const impact = this.resolveStaticCollisions(v, 2.8);
      if (impact > 26) {
        this.explodeVehicle(v, 'CRASHED INTO STRUCTURE! Aircraft exploded on impact!');
        return { speedMph: 0, rpmRatio: 0, isDrifting: false };
      }
    }

    v.pitch = THREE.MathUtils.damp(v.pitch, pitchTarget, 6, dt);
    v.roll = THREE.MathUtils.damp(v.roll, rollTarget, 6, dt);
    v.rig.group.position.set(v.x, v.y, v.z);
    v.rig.group.rotation.y = v.yaw;
    v.rig.bodyPivot.rotation.x = v.pitch;
    v.rig.bodyPivot.rotation.z = v.roll;

    if (v.rig.rotors) {
      for (const r of v.rig.rotors) {
        if (r.name === 'tailRotor') r.rotation.x = v.rotorSpin * 1.4;
        else if (r.name === 'noseProp') r.rotation.z = v.rotorSpin * 1.6;
        else r.rotation.y = v.rotorSpin;
      }
    }

    const totalSpeedMs = Math.hypot(v.vx, v.vz, v.vy * 0.5);
    const speedMph = Math.round(totalSpeedMs * 2.45);
    const rpmRatio = THREE.MathUtils.clamp(totalSpeedMs / v.maxSpeed, 0.12, 1);
    return { speedMph, rpmRatio, isDrifting: false };
  }

  private updatePursuitOfficers(p: ProtagonistLiveState, dt: number): number {
    let nearestDist = Infinity;
    for (const off of this.pursuitOfficers) {
      const dx = p.x - off.x;
      const dz = p.z - off.z;
      const dist = Math.hypot(dx, dz);
      if (dist < nearestDist) nearestDist = dist;

      if (this.wantedLevel > 0) {
        // Relocate dynamic foot officers behind the player if player outruns them far away
        if (off.isDynamicPursuit && dist > 92 && p.y < 25) {
          const behindYaw = p.yaw + Math.PI + (Math.random() - 0.5) * 1.2;
          const maxBound = WORLD_HALF_SIZE - 50;
          const rx = THREE.MathUtils.clamp(p.x + Math.sin(behindYaw) * 28, -maxBound, maxBound);
          const rz = THREE.MathUtils.clamp(p.z + Math.cos(behindYaw) * 28, -maxBound, maxBound);
          if (!isWaterCoordinate(rx, rz)) {
            off.x = rx;
            off.z = rz;
          }
        }

        const desiredYaw = Math.atan2(dx, dz);
        off.yaw = desiredYaw;
        const chaseSpeed =
          (off.role === 'soldier' ? 7.6 : 6.7) + this.wantedLevel * 0.68;

        if (dist > 2.4) {
          const nx = off.x + Math.sin(desiredYaw) * chaseSpeed * dt;
          const nz = off.z + Math.cos(desiredYaw) * chaseSpeed * dt;
          if (!isWaterCoordinate(nx, nz)) {
            off.x = nx;
            off.z = nz;
          }
          off.walkPhase += dt * 13;
        } else {
          off.walkPhase += dt * 4;
        }

        // Pursuit shots when close & wanted >= 2★
        if (dist < 24 && p.y < 14 && this.wantedLevel >= 2) {
          off.fireCooldown -= dt;
          if (off.fireCooldown <= 0) {
            off.fireCooldown = Math.max(0.55, 1.8 - this.wantedLevel * 0.22);
            this.spawnSparkBurst(
              off.x + Math.sin(off.yaw) * 1.1,
              off.y + 1.35,
              off.z + Math.cos(off.yaw) * 1.1,
              0xfbbf24,
              3,
            );
            const dmg = p.inVehicleId ? 2 : 5;
            if (p.armor > 0) {
              p.armor = Math.max(0, p.armor - dmg);
            } else {
              p.health = Math.max(0, p.health - dmg);
            }
            if (p.health <= 0) {
              this.triggerWasted();
              break;
            }
          }
        }
      } else {
        // Calm foot patrol around home coordinates
        const patrolTargetX = off.homeX + Math.cos(this.simTime * 0.35 + off.homeZ) * 11;
        const patrolTargetZ = off.homeZ + Math.sin(this.simTime * 0.35 + off.homeX) * 11;
        const pdx = patrolTargetX - off.x;
        const pdz = patrolTargetZ - off.z;
        if (Math.hypot(pdx, pdz) > 0.6) {
          off.yaw = Math.atan2(pdx, pdz);
          off.x += Math.sin(off.yaw) * 1.5 * dt;
          off.z += Math.cos(off.yaw) * 1.5 * dt;
          off.walkPhase += dt * 4.5;
        }
      }

      this.resolveStaticCollisionsForPoint(off, 0.55);
      off.y = Math.max(0, getSurfaceHeightAt(off.x, off.z));
      off.rig.group.position.set(off.x, off.y, off.z);
      off.rig.group.rotation.y = off.yaw;

      const swing = Math.sin(off.walkPhase) * (this.wantedLevel > 0 ? 0.78 : 0.45);
      off.rig.leftLeg.rotation.x = swing;
      off.rig.rightLeg.rotation.x = -swing;
      off.rig.leftArm.rotation.x = -swing * 0.7;
      off.rig.rightArm.rotation.x = this.wantedLevel > 0 ? -Math.PI * 0.38 : swing * 0.5;
    }
    return nearestDist;
  }

  private updatePlayerVehiclePhysics(v: VehicleEntity, dt: number) {
    const keyThrottle =
      (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
      (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const keySteer =
      (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) -
      (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0);

    const throttle = THREE.MathUtils.clamp(
      keyThrottle + (this.touchInput.throttle - this.touchInput.brake),
      -1,
      1,
    );
    const steerInput = THREE.MathUtils.clamp(keySteer + this.touchInput.steer, -1, 1);
    const handbrake = Boolean(this.keys['Space']) || this.touchInput.handbrake;

    const fwdX = Math.sin(v.yaw);
    const fwdZ = Math.cos(v.yaw);
    const rightX = Math.cos(v.yaw);
    const rightZ = -Math.sin(v.yaw);

    const fwdSpeed = v.vx * fwdX + v.vz * fwdZ;
    const latSpeed = v.vx * rightX + v.vz * rightZ;

    // Steering angle damping
    const maxSteer = 0.56;
    const speedSteerScale = THREE.MathUtils.clamp(1 - Math.abs(fwdSpeed) / 75, 0.42, 1);
    v.steerAngle = THREE.MathUtils.damp(v.steerAngle, steerInput * maxSteer * speedSteerScale, 12, dt);

    // Acceleration & Braking
    const groundAtCar = getSurfaceHeightAt(v.x, v.z);
    const isInDeepWater = isWaterCoordinate(v.x, v.z);
    const airborne = v.y > groundAtCar + 0.35;

    let pitchTarget = 0;
    let rollTarget = 0;

    if (!airborne) {
      if (throttle > 0) {
        const power = v.accel * (1 - Math.min(0.75, Math.abs(fwdSpeed) / v.maxSpeed));
        v.vx += fwdX * power * dt;
        v.vz += fwdZ * power * dt;
        pitchTarget = -0.045;
      } else if (throttle < 0) {
        if (fwdSpeed > 2) {
          // Strong braking
          v.vx -= fwdX * 36 * dt;
          v.vz -= fwdZ * 36 * dt;
          pitchTarget = 0.065;
        } else {
          // Reverse
          v.vx -= fwdX * 15 * dt;
          v.vz -= fwdZ * 15 * dt;
          pitchTarget = 0.03;
        }
      }

      // Realistic Lateral Tire Grip vs Handbrake Drift
      const grip = handbrake ? 2.1 : v.vehicleClass === 'supercar' ? 9.5 : 7.6;
      const newLatSpeed = latSpeed * Math.exp(-grip * dt);
      const drag = handbrake ? 2.6 : 0.45;
      const newFwdSpeed = fwdSpeed * Math.exp(-drag * dt);

      v.vx = fwdX * newFwdSpeed + rightX * newLatSpeed;
      v.vz = fwdZ * newFwdSpeed + rightZ * newLatSpeed;

      // Turn yaw proportional to forward speed
      const turnFactor = THREE.MathUtils.clamp(fwdSpeed / 8, -1.2, 1.2);
      const driftBoost = handbrake ? 1.38 : 1.0;
      v.yaw += v.steerAngle * turnFactor * 2.75 * driftBoost * dt;

      rollTarget = steerInput * Math.min(0.085, Math.abs(fwdSpeed) * 0.0022);
    }

    // Tire smoke particles when drifting hard OR wake foam behind boats/ships
    const isDrifting = !airborne && !v.isBoat && (handbrake || Math.abs(latSpeed) > 6.5) && Math.abs(fwdSpeed) > 8;
    if (isDrifting && Math.random() < 0.45) {
      this.spawnSparkBurst(v.x - fwdX * 1.5, v.y + 0.25, v.z - fwdZ * 1.5, 0xcbd5e1, 1);
    } else if (v.isBoat && Math.abs(fwdSpeed) > 6 && Math.random() < 0.55) {
      this.spawnSparkBurst(
        v.x - fwdX * (v.rig.length * 0.46),
        v.y + 0.2,
        v.z - fwdZ * (v.rig.length * 0.46),
        0xe0f2fe,
        1,
        4,
      );
    }

    // Vertical Gravity & Stunt Ramps (with ship deepwater keep-out)
    const prevX = v.x;
    const prevZ = v.z;
    v.x += v.vx * dt;
    v.z += v.vz * dt;

    // World boundary clamp (ships & boats have open ocean ring beyond beaches)
    const maxCoord = v.isBoat ? WORLD_HALF_SIZE + 220 : WORLD_HALF_SIZE;
    v.x = THREE.MathUtils.clamp(v.x, -maxCoord, maxCoord);
    v.z = THREE.MathUtils.clamp(v.z, -maxCoord, maxCoord);

    if (v.isShip && !isWaterCoordinate(v.x, v.z)) {
      v.x = prevX;
      v.z = prevZ;
      v.vx *= -0.28;
      v.vz *= -0.28;
    }

    // Water restriction & flood damage for land cars (boats/ships sail freely; cars flood & blast)
    if (!v.isBoat && isInDeepWater && v.y <= 0.1) {
      v.vx *= 0.92;
      v.vz *= 0.92;
      if (!v.isTank) {
        v.waterSubmergedTimer += dt;
        v.health -= 24 * dt;
        if (v.waterSubmergedTimer > 3.6 || v.health <= 0) {
          this.explodeVehicle(v, 'Engine flooded & shorted out in deep water!');
          return { speedMph: 0, rpmRatio: 0, isDrifting: false };
        }
      }
    } else {
      v.waterSubmergedTimer = 0;
    }

    // Static Building Collisions & High-Speed Wall Crash Damage
    const colRadius =
      v.vehicleClass === 'cargo_ship'
        ? 4.2
        : v.isShip
          ? 3.2
          : v.vehicleClass === 'bus'
            ? 2.4
            : 1.75;
    const impact = this.resolveStaticCollisions(v, colRadius);
    if (impact > 27 && !v.isTank && !v.isShip) {
      const crashDmg = Math.round((impact - 23) * 2.6);
      v.health -= crashDmg;
      this.spawnSparkBurst(v.x, v.y + 0.8, v.z, 0xf97316, 8);
      if (v.health <= 0) {
        this.explodeVehicle(v, 'High-speed wall impact detonated the fuel tank!');
        return { speedMph: 0, rpmRatio: 0, isDrifting: false };
      }
    }

    const nextGround = getSurfaceHeightAt(v.x, v.z);
    const waveBob = v.isBoat
      ? -0.45 + Math.sin(this.simTime * 1.8 + v.x * 0.04) * (v.isShip ? 0.12 : 0.07)
      : nextGround;
    const minSurfaceY = v.isBoat && isWaterCoordinate(v.x, v.z) ? waveBob : nextGround;

    // Launch upward when driving fast off a ramp lip
    if (!airborne && nextGround > v.y + 0.02 && Math.abs(fwdSpeed) > 16) {
      v.vy = Math.max(v.vy, Math.abs(fwdSpeed) * 0.34);
    }

    v.vy -= 22 * dt;
    if (v.y > minSurfaceY + 0.4) {
      v.peakVyDown = Math.min(v.peakVyDown, v.vy);
    }
    v.y += v.vy * dt;

    if (v.y <= minSurfaceY) {
      if (this.wasAirborneInCar) {
        if (v.peakVyDown < -18.5 && !v.isTank) {
          this.wasAirborneInCar = false;
          v.peakVyDown = 0;
          this.explodeVehicle(v, 'BAD LANDING! Vehicle exploded from violent vertical drop!');
          return { speedMph: 0, rpmRatio: 0, isDrifting: false };
        } else if (v.peakVyDown < -12.5 && !v.isTank) {
          v.health -= Math.round((Math.abs(v.peakVyDown) - 10) * 4.5);
          this.spawnSparkBurst(v.x, v.y + 0.4, v.z, 0xf97316, 9);
          if (v.health <= 0) {
            this.wasAirborneInCar = false;
            v.peakVyDown = 0;
            this.explodeVehicle(v, 'Chassis crushed on hard landing!');
            return { speedMph: 0, rpmRatio: 0, isDrifting: false };
          }
        }
        const airDuration = this.simTime - this.airStartTime;
        if (airDuration > 0.9) {
          const bonus = Math.round(airDuration * 1200);
          this.protagonists[this.activeProtagonist].cash += bonus;
          this.stuntMessage = `INSANE STUNT BONUS · +$${bonus.toLocaleString()}`;
          this.stuntTimer = 3.5;
          this.saveProgress();
        }
        v.pitch = 0.08;
      }
      this.wasAirborneInCar = false;
      v.peakVyDown = 0;
      v.y = minSurfaceY;
      v.vy = 0;
    } else if (v.y > minSurfaceY + 0.7 && !this.wasAirborneInCar) {
      this.wasAirborneInCar = true;
      this.airStartTime = this.simTime;
    }

    // Animate rig suspension, wheels, and brake lights
    v.pitch = THREE.MathUtils.damp(v.pitch, pitchTarget, 8, dt);
    v.roll = THREE.MathUtils.damp(v.roll, rollTarget, 8, dt);
    v.rig.group.position.set(v.x, v.y, v.z);
    v.rig.group.rotation.y = v.yaw;
    v.rig.bodyPivot.rotation.x = v.pitch;
    v.rig.bodyPivot.rotation.z = v.roll;

    v.wheelSpin += fwdSpeed * dt * 2.2;
    for (const w of v.rig.wheels) {
      w.rotation.x = v.wheelSpin;
    }
    for (const fp of v.rig.frontSteerPivots) {
      fp.rotation.y = v.steerAngle;
    }

    v.rig.brakeLightMat.emissiveIntensity = throttle < 0 || handbrake ? 3.5 : 1.0;

    const totalSpeedMs = Math.hypot(v.vx, v.vz);
    const speedMph = Math.round(totalSpeedMs * 2.237);
    const rpmRatio = THREE.MathUtils.clamp((totalSpeedMs / v.maxSpeed) * 1.15, 0.08, 1);

    return { speedMph, rpmRatio, isDrifting };
  }

  private updateOnFootPhysics(p: ProtagonistLiveState, rig: CharacterRig, dt: number) {
    const keyFwd = (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) - (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const keyRight = (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) - (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);

    const moveFwd = THREE.MathUtils.clamp(keyFwd + this.touchInput.moveY, -1, 1);
    const moveRight = THREE.MathUtils.clamp(keyRight + this.touchInput.moveX, -1, 1);
    const stickMag = Math.hypot(this.touchInput.moveX, this.touchInput.moveY);
    const sprinting =
      (Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']) || stickMag > 0.78) &&
      p.stamina > 5;

    const interiorZone =
      this.insideBuildingId !== null
        ? this.world.interiorZones.find((z) => z.buildingId === this.insideBuildingId) ?? null
        : null;
    const inWater = !interiorZone && isWaterCoordinate(p.x, p.z);
    const moveSpeed = inWater ? 3.4 : sprinting ? 10.5 : 5.6;

    if (sprinting && (moveFwd !== 0 || moveRight !== 0)) {
      p.stamina = Math.max(0, p.stamina - 18 * dt);
    } else {
      p.stamina = Math.min(100, p.stamina + 14 * dt);
    }

    if (Math.abs(moveFwd) > 0.08 || Math.abs(moveRight) > 0.08) {
      const inputAngle = Math.atan2(moveRight, moveFwd);
      const moveAngle = this.camYaw - inputAngle;

      const yawDiff = Math.atan2(Math.sin(moveAngle - p.yaw), Math.cos(moveAngle - p.yaw));
      p.yaw += yawDiff * Math.min(1, 10 * dt);

      const mag = Math.min(1, Math.hypot(moveFwd, moveRight));
      p.x += Math.sin(moveAngle) * moveSpeed * mag * dt;
      p.z += Math.cos(moveAngle) * moveSpeed * mag * dt;
      this.playerWalkPhase += dt * (sprinting ? 13 : 8);
    } else {
      this.playerWalkPhase = 0;
    }

    if ((this.keys['Space'] || this.touchInput.jump) && this.playerGrounded && !inWater) {
      this.playerVy = 8.4;
      this.playerGrounded = false;
    }

    this.playerVy -= 22 * dt;
    p.y += this.playerVy * dt;

    let floorY = 0;
    if (interiorZone) {
      p.x = THREE.MathUtils.clamp(p.x, interiorZone.minX, interiorZone.maxX);
      p.z = THREE.MathUtils.clamp(p.z, interiorZone.minZ, interiorZone.maxZ);
      this.resolveStaticCollisionsForList(p, 0.55, interiorZone.colliders);
      floorY = 0;
    } else {
      p.x = THREE.MathUtils.clamp(p.x, -WORLD_HALF_SIZE, WORLD_HALF_SIZE);
      p.z = THREE.MathUtils.clamp(p.z, -WORLD_HALF_SIZE, WORLD_HALF_SIZE);
      this.resolveStaticCollisionsForPoint(p, 0.55);
      floorY = getSurfaceHeightAt(p.x, p.z);
    }

    if (p.y - floorY > 4 && this.playerVy < -7.5) {
      this.playerVy = -7.5;
    }
    if (p.y <= floorY) {
      p.y = floorY;
      this.playerVy = 0;
      this.playerGrounded = true;
    }

    rig.group.visible = true;
    rig.bodyGroup.position.y = 0;
    rig.group.position.set(p.x, p.y, p.z);
    rig.group.rotation.y = p.yaw;

    const moving = moveFwd !== 0 || moveRight !== 0;
    const swing = moving ? Math.sin(this.playerWalkPhase) * (sprinting ? 0.85 : 0.55) : 0;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.leftArm.rotation.x = -swing * 0.7;

    if (this.activeWeapon !== 'unarmed') {
      rig.weaponMesh.visible = true;
      rig.rightArm.rotation.x = -Math.PI * 0.42;
    } else {
      rig.weaponMesh.visible = false;
      rig.rightArm.rotation.x = swing * 0.7;
    }
  }

  private updateAiTraffic(v: VehicleEntity, dt: number) {
    const bound = WORLD_HALF_SIZE - 80;
    if (v.aiAxis === 'z') {
      v.vz = v.aiDir * v.aiSpeed;
      v.vx = 0;
      v.yaw = v.aiDir === 1 ? 0 : Math.PI;
      const nz = v.z + v.vz * dt;
      if (nz > bound || isWaterCoordinate(v.x, nz + 14)) {
        v.aiDir = -1;
      } else if (nz < -bound || isWaterCoordinate(v.x, nz - 14)) {
        v.aiDir = 1;
      } else {
        v.z = nz;
      }
    } else {
      v.vx = v.aiDir * v.aiSpeed;
      v.vz = 0;
      v.yaw = v.aiDir === 1 ? Math.PI / 2 : -Math.PI / 2;
      const nx = v.x + v.vx * dt;
      if (nx > bound || isWaterCoordinate(nx + 14, v.z)) {
        v.aiDir = -1;
      } else if (nx < -bound || isWaterCoordinate(nx - 14, v.z)) {
        v.aiDir = 1;
      } else {
        v.x = nx;
      }
    }
    const groundY = Math.max(0, getSurfaceHeightAt(v.x, v.z));
    v.y = THREE.MathUtils.damp(v.y, groundY, 10, dt);
    v.rig.group.position.set(v.x, v.y, v.z);
    v.rig.group.rotation.y = v.yaw;
    v.wheelSpin += v.aiSpeed * dt * 2.0;
    for (const w of v.rig.wheels) w.rotation.x = v.wheelSpin;
  }

  private updatePolicePursuit(cop: VehicleEntity, target: ProtagonistLiveState, dt: number): number {
    const dx = target.x - cop.x;
    const dz = target.z - cop.z;
    const dist = Math.hypot(dx, dz);
    const desiredYaw = Math.atan2(dx, dz);
    const yawDiff = Math.atan2(Math.sin(desiredYaw - cop.yaw), Math.cos(desiredYaw - cop.yaw));

    cop.yaw += THREE.MathUtils.clamp(yawDiff, -2.4 * dt, 2.4 * dt);
    const chaseSpeed = dist > 16 ? 34 : 18;
    const fwdX = Math.sin(cop.yaw);
    const fwdZ = Math.cos(cop.yaw);

    cop.vx = THREE.MathUtils.damp(cop.vx, fwdX * chaseSpeed, 3.5, dt);
    cop.vz = THREE.MathUtils.damp(cop.vz, fwdZ * chaseSpeed, 3.5, dt);

    const nx = cop.x + cop.vx * dt;
    const nz = cop.z + cop.vz * dt;
    if (!isWaterCoordinate(nx, nz)) {
      cop.x = nx;
      cop.z = nz;
    } else {
      cop.yaw += Math.PI * 0.5;
    }
    this.resolveStaticCollisions(cop, 1.7);
    cop.y = Math.max(0, getSurfaceHeightAt(cop.x, cop.z));
    cop.rig.group.position.set(cop.x, cop.y, cop.z);
    cop.rig.group.rotation.y = cop.yaw;
    cop.wheelSpin += chaseSpeed * dt * 2.2;
    for (const w of cop.rig.wheels) w.rotation.x = cop.wheelSpin;
    return dist;
  }

  private resolveStaticCollisions(v: VehicleEntity, radius: number): number {
    let maxImpact = 0;
    for (const c of this.world.colliders) {
      const closestX = THREE.MathUtils.clamp(v.x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(v.z, c.minZ, c.maxZ);
      const dx = v.x - closestX;
      const dz = v.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const nx = dx / dist;
        const nz = dz / dist;
        v.x = closestX + nx * radius;
        v.z = closestZ + nz * radius;
        const dot = v.vx * nx + v.vz * nz;
        if (dot < 0) {
          maxImpact = Math.max(maxImpact, -dot);
          v.vx -= 1.35 * dot * nx;
          v.vz -= 1.35 * dot * nz;
        }
      }
    }
    return maxImpact;
  }

  private resolveStaticCollisionsForPoint(p: { x: number; z: number }, radius: number) {
    this.resolveStaticCollisionsForList(p, radius, this.world.colliders);
  }

  private resolveStaticCollisionsForList(
    p: { x: number; z: number },
    radius: number,
    list: StaticCollider[],
  ) {
    for (const c of list) {
      const closestX = THREE.MathUtils.clamp(p.x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(p.z, c.minZ, c.maxZ);
      const dx = p.x - closestX;
      const dz = p.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq) || 0.001;
        p.x = closestX + (dx / dist) * radius;
        p.z = closestZ + (dz / dist) * radius;
      }
    }
  }

  private pushHudSnapshotIfDue(speedMph = 0, rpmRatio = 0, isDrifting = false) {
    const now = performance.now();
    if (now - this.lastHudPush < 75) return; // ~13Hz React HUD updates
    this.lastHudPush = now;
    this.pushHudSnapshot(speedMph, rpmRatio, isDrifting);
  }

  public pushHudSnapshot(speedMph = 0, rpmRatio = 0, isDrifting = false) {
    const p = this.protagonists[this.activeProtagonist];
    const inVeh = p.inVehicleId ? this.vehicles.find((v) => v.id === p.inVehicleId) : null;
    const nearVeh = !inVeh ? this.findNearbyVehicle() : null;
    const nearMission = !this.activeMission ? this.findNearbyMission() : null;
    const nearBldg = !inVeh ? this.findNearbyEnterableBuilding() : null;
    const insideBldg = this.insideBuildingId
      ? ENTERABLE_BUILDINGS.find((b) => b.id === this.insideBuildingId) ?? null
      : null;
    const insideZone = this.insideBuildingId
      ? this.world.interiorZones.find((z) => z.buildingId === this.insideBuildingId) ?? null
      : null;
    const nearExit = Boolean(
      insideZone && Math.hypot(p.x - insideZone.exitX, p.z - insideZone.exitZ) < 3.4,
    );

    const district = insideBldg
      ? { name: insideBldg.name }
      : getDistrictAt(p.x, p.z);

    if (this.waypoint && Math.random() < 0.25) {
      this.gpsRoute = computeGpsRoute({ x: p.x, z: p.z }, this.waypoint);
    }

    const otherId: ProtagonistId = this.activeProtagonist === 'lucia' ? 'jason' : 'lucia';
    const otherP = this.protagonists[otherId];

    const blips: HudEntityBlip[] = [
      {
        id: `partner_${otherId}`,
        x: otherP.x,
        z: otherP.z,
        type: 'partner',
        color: PROTAGONISTS[otherId].accentHex,
      },
    ];

    for (const m of MISSIONS) {
      if (!this.completedMissionIds.includes(m.id)) {
        blips.push({
          id: m.id,
          x: m.startX,
          z: m.startZ,
          type: 'mission',
          color: '#FBBF24',
        });
      }
    }

    for (const b of ENTERABLE_BUILDINGS) {
      blips.push({
        id: b.id,
        x: b.doorX,
        z: b.doorZ,
        type: 'building',
        color: '#22C55E',
      });
    }

    for (const v of this.vehicles) {
      if (v.id === p.inVehicleId || v.isAmbientFlight || v.destroyed) continue;
      if (v.isPolice && this.wantedLevel > 0 && v.id.startsWith('cop_pursuit_')) {
        blips.push({ id: v.id, x: v.x, z: v.z, type: 'police', color: '#EF4444' });
      } else if (!v.isAiTraffic) {
        blips.push({
          id: v.id,
          x: v.x,
          z: v.z,
          type: 'vehicle',
          color: v.isMilitary ? '#84CC16' : v.vehicleClass === 'taxi' || v.vehicleClass === 'bus' ? '#FACC15' : '#E2E8F0',
        });
      }
    }

    if (this.wantedLevel > 0) {
      for (const off of this.pursuitOfficers) {
        blips.push({
          id: off.id,
          x: off.x,
          z: off.z,
          type: 'police',
          color: off.role === 'soldier' ? '#84CC16' : '#3B82F6',
        });
      }
    }

    const gearNum = speedMph < 2 ? 'N' : speedMph < 22 ? '1' : speedMph < 44 ? '2' : speedMph < 70 ? '3' : speedMph < 98 ? '4' : '5';
    const inVehicleCategory: GameHudSnapshot['inVehicleCategory'] = inVeh
      ? inVeh.vehicleClass === 'helicopter' || inVeh.vehicleClass === 'army_heli'
        ? 'helicopter'
        : inVeh.vehicleClass === 'plane' ||
            inVeh.vehicleClass === 'jet' ||
            inVeh.vehicleClass === 'fighter_jet'
          ? 'plane'
          : inVeh.isShip
            ? 'ship'
            : inVeh.vehicleClass === 'speedboat'
              ? 'boat'
              : inVeh.vehicleClass === 'tank'
                ? 'tank'
                : 'car'
      : null;

    const canToggleDuty = Boolean(
      inVeh &&
        (inVeh.vehicleClass === 'taxi' ||
          inVeh.vehicleClass === 'bus' ||
          inVeh.isAircraft ||
          inVeh.isBoat),
    );

    this.onHudUpdate({
      isPlaying: this.isPlaying,
      isPaused: this.isPaused,
      isSwitchingCharacter: this.switchTrans.active,
      activeProtagonist: this.activeProtagonist,
      protagonists: {
        lucia: { ...this.protagonists.lucia },
        jason: { ...this.protagonists.jason },
      },
      currentDistrict: district.name,
      speedMph,
      altitudeM: Math.max(0, Math.round(p.y)),
      rpmRatio,
      gear: gearNum,
      isDrifting,
      inVehicleName: inVeh ? inVeh.name : null,
      inVehicleClass: inVeh ? inVeh.vehicleClass : null,
      inVehicleCategory,
      vehicleHealthPct: inVeh ? Math.max(0, Math.round((inVeh.health / inVeh.maxHealth) * 100)) : 100,
      canVehicleShoot: Boolean(inVeh),
      nearbyVehicleName: nearVeh ? nearVeh.name : null,
      nearbyBuildingName: nearBldg ? nearBldg.name : null,
      insideBuildingName: insideBldg ? insideBldg.name : null,
      nearBuildingExit: nearExit,
      nearbyMission: nearMission,
      activeMission: this.activeMission ? { ...this.activeMission } : null,
      completedMissionIds: [...this.completedMissionIds],
      canToggleDuty,
      activeJob: this.activeJob ? { ...this.activeJob } : null,
      totalCareerJobs: this.totalCareerJobs,
      wantedLevel: this.wantedLevel,
      crimeReason: this.crimeReason,
      wantedCooldownProgress: this.wantedEvadeTimer / 12,
      isWantedFlashing: this.wantedLevel > 0 && this.wantedEvadeTimer > 1.5,
      statusOverlay: this.statusOverlay,
      statusCountdownSec: this.statusCountdownSec,
      statusMessage: this.statusMessage,
      saveSlots: this.getSaveSlotsMeta(),
      activeWeapon: this.activeWeapon,
      ammo: { ...this.ammo },
      radioStation: this.radioStation,
      timePreset: this.timePreset,
      graphicsQuality: this.graphicsQuality,
      cameraSensitivity: this.cameraSensitivity,
      invertCamY: this.invertCamY,
      isSoftwareGl: this.isSoftwareGl,
      waypoint: this.waypoint,
      gpsRoute: this.gpsRoute,
      playerPos: { x: p.x, y: p.y, z: p.z },
      playerYaw: p.yaw,
      cameraYaw: this.camYaw,
      blips,
      subtitleBanner: this.subtitleBanner,
      stuntMessage: this.stuntMessage,
      webglError: this.webglError,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer?.domElement?.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer?.domElement?.removeEventListener('wheel', this.handleWheel);
    this.renderer?.domElement?.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer?.domElement?.removeEventListener('webglcontextrestored', this.handleContextRestored);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);

    this.audio.dispose();
    this.particleGeo.dispose();
    this.projectileGeo.dispose();
    if (this.world) this.world.dispose();
    if (this.textures) this.textures.dispose();
    if (this.composer) this.composer.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentNode === this.container) {
        this.container.removeChild(this.renderer.domElement);
      }
    }
  }
}
