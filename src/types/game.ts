export type ProtagonistId = 'lucia' | 'jason';

export type WeaponId = 'unarmed' | 'pistol' | 'smg' | 'emp';

export type TimePresetId = 'golden_hour' | 'tropical_noon' | 'vice_night' | 'neon_storm';

export type GraphicsQuality = 'ultra' | 'high' | 'performance';

export type RadioStationId = 'wave103' | 'vice_bounce' | 'leonida_lofi' | 'off';

export type VehicleClass =
  | 'supercar'
  | 'muscle'
  | 'police'
  | 'suv'
  | 'taxi'
  | 'bus'
  | 'speedboat'
  | 'yacht'
  | 'ferry_ship'
  | 'cargo_ship'
  | 'helicopter'
  | 'army_heli'
  | 'plane'
  | 'jet'
  | 'fighter_jet'
  | 'military'
  | 'tank';

export type CareerType = 'taxi' | 'bus' | 'pilot' | 'captain';

export interface ActiveJobState {
  career: CareerType;
  phase: 'pickup' | 'dropoff';
  pickupStation: TransitStationDef;
  dropoffStation: TransitStationDef;
  payoutCash: number;
  completedLegs: number;
  totalEarned: number;
}

export interface EnterableBuildingDef {
  id: string;
  name: string;
  subtitle: string;
  districtId: string;
  doorX: number;
  doorZ: number;
  doorYaw: number;
  interiorX: number;
  interiorZ: number;
  width: number;
  depth: number;
  height: number;
  wallColor: number;
  floorColor: number;
  accentColor: number;
  style: 'penthouse' | 'loft' | 'club' | 'police' | 'airport' | 'pawn' | 'bunker';
  pickupLabel: string;
}

export interface TransitStationDef {
  id: string;
  name: string;
  district: string;
  x: number;
  z: number;
  kinds: CareerType[];
}

export interface MaritimePortDef {
  id: string;
  name: string;
  district: string;
  dockX: number;
  dockZ: number;
  berthX: number;
  berthZ: number;
  berthYaw: number;
  side: 'east' | 'west';
}

export interface SaveSlotMeta {
  slotId: string;
  label: string;
  savedAt: number;
  activeProtagonist: ProtagonistId;
  totalCash: number;
  completedMissions: number;
  careerJobs: number;
}

export interface Vec2 {
  x: number;
  z: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ProtagonistProfile {
  id: ProtagonistId;
  firstName: string;
  lastName: string;
  fullName: string;
  role: string;
  bio: string;
  accentHex: string;
  jacketColor: number;
  shirtColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  safehousePos: Vec3;
  signatureVehicleClass: VehicleClass;
  signatureVehicleName: string;
  signatureVehicleColor: number;
}

export interface ProtagonistLiveState {
  id: ProtagonistId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  health: number;
  armor: number;
  stamina: number;
  cash: number;
  inVehicleId: string | null;
}

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  shortLabel: string;
  damage: number;
  fireRateMs: number;
  range: number;
  spread: number;
  ammoMax: number;
  color: string;
}

export interface DistrictZone {
  id: string;
  name: string;
  subtitle: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  colorHex: string;
}

export type MapPoiType =
  | 'mission'
  | 'safehouse'
  | 'garage'
  | 'stunt'
  | 'landmark'
  | 'dock'
  | 'helipad'
  | 'airfield'
  | 'military'
  | 'building'
  | 'station';

export interface MapPoi {
  id: string;
  type: MapPoiType;
  title: string;
  subtitle: string;
  x: number;
  z: number;
  districtId: string;
  missionId?: string;
}

export interface MissionDef {
  id: string;
  title: string;
  protagonistHint: ProtagonistId | 'duo';
  district: string;
  description: string;
  startX: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  rewardCash: number;
  timeLimitSec: number;
  type: 'heist_drive' | 'pursuit_escape' | 'smuggler_run' | 'vip_intercept';
  dialogueStart: string;
  dialogueComplete: string;
}

export interface ActiveMissionState {
  mission: MissionDef;
  phase: 'go_to_target' | 'escape_cops';
  timeRemainingSec: number;
}

export interface HudEntityBlip {
  id: string;
  x: number;
  z: number;
  type: 'vehicle' | 'police' | 'partner' | 'mission' | 'waypoint' | 'station' | 'building';
  color: string;
}

export interface GameHudSnapshot {
  isPlaying: boolean;
  isPaused: boolean;
  isSwitchingCharacter: boolean;
  activeProtagonist: ProtagonistId;
  protagonists: Record<ProtagonistId, ProtagonistLiveState>;
  currentDistrict: string;
  speedMph: number;
  altitudeM: number;
  rpmRatio: number;
  gear: string;
  isDrifting: boolean;
  inVehicleName: string | null;
  inVehicleClass: VehicleClass | null;
  inVehicleCategory: 'car' | 'boat' | 'ship' | 'helicopter' | 'plane' | 'tank' | null;
  vehicleHealthPct: number;
  canVehicleShoot: boolean;
  nearbyVehicleName: string | null;
  nearbyBuildingName: string | null;
  insideBuildingName: string | null;
  nearBuildingExit: boolean;
  canToggleDuty: boolean;
  activeJob: ActiveJobState | null;
  totalCareerJobs: number;
  nearbyMission: MissionDef | null;
  activeMission: ActiveMissionState | null;
  completedMissionIds: string[];
  wantedLevel: number;
  crimeReason: string | null;
  wantedCooldownProgress: number; // 0..1 while evading
  isWantedFlashing: boolean;
  statusOverlay: 'arrested' | 'wasted' | null;
  statusCountdownSec: number;
  statusMessage: string | null;
  saveSlots: SaveSlotMeta[];
  activeWeapon: WeaponId;
  ammo: Record<WeaponId, number>;
  radioStation: RadioStationId;
  timePreset: TimePresetId;
  graphicsQuality: GraphicsQuality;
  cameraSensitivity: number;
  invertCamY: boolean;
  isSoftwareGl: boolean;
  waypoint: Vec2 | null;
  gpsRoute: Vec2[];
  playerPos: Vec3;
  playerYaw: number;
  cameraYaw: number;
  blips: HudEntityBlip[];
  subtitleBanner: { speaker: string; text: string; accent: string } | null;
  stuntMessage: string | null;
  webglError: string | null;
}
