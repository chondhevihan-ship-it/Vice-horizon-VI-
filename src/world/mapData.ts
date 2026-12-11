import {
  DistrictZone,
  EnterableBuildingDef,
  MapPoi,
  MaritimePortDef,
  MissionDef,
  ProtagonistId,
  ProtagonistProfile,
  TransitStationDef,
  Vec2,
  VehicleClass,
  WeaponId,
  WeaponSpec,
} from '../types/game';

export const ARMY_BASE_BOUNDS = {
  minX: -715,
  maxX: -385,
  minZ: -645,
  maxZ: -315,
};

export const WORLD_HALF_SIZE = 2100;
export const MAP_HALF_SPAN = 2200;

// Shared Inland Lake & Wetland Bayou definitions (used by CityBuilder, GameEngine, FullMapModal & Minimap)
export const LAKE_LEONIDA = {
  cx: -560,
  cz: -1480,
  rx: 290,
  rz: 205,
};

export const GRASSRIVERS_BAYOUS: Array<{ cx: number; cz: number; rx: number; rz: number }> = [
  { cx: -1310, cz: -260, rx: 105, rz: 140 },
  { cx: -1610, cz: 320, rx: 110, rz: 175 },
];

export const LEONIDA_KEYS_ISLANDS: Array<{
  id: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}> = [
  { id: 'key_largo', name: 'Key Largo', minX: -420, maxX: 220, minZ: 1400, maxZ: 1560 },
  { id: 'marathon_key', name: 'Marathon Key', minX: -1020, maxX: -580, minZ: 1600, maxZ: 1760 },
  { id: 'key_west', name: 'Key West', minX: -1860, maxX: -1220, minZ: 1740, maxZ: 1990 },
];

export const HELIPADS: Array<{ id: string; name: string; x: number; z: number; military?: boolean }> = [
  { id: 'pad_ocean_beach', name: 'Ocean Beach Helipad', x: 635, z: -120 },
  { id: 'pad_starfish', name: 'Starfish Island Helipad', x: 270, z: 25 },
  { id: 'pad_port', name: 'Port Leonida Helipad', x: 95, z: 380 },
  { id: 'pad_army_1', name: 'Fort Leonida Pad Alpha', x: -450, z: -500, military: true },
  { id: 'pad_army_2', name: 'Fort Leonida Pad Bravo', x: -412, z: -500, military: true },
  { id: 'pad_airport', name: 'Vice Intl Airport Pad', x: -120, z: 790 },
  { id: 'pad_emerald', name: 'Emerald Key Resort Pad', x: 1020, z: -220 },
  { id: 'pad_everglades', name: 'Grassrivers Outpost Pad', x: -1060, z: -240 },
  { id: 'pad_gellhorn', name: 'Port Gellhorn Coastal Pad', x: -1340, z: -1580 },
  { id: 'pad_kalaga', name: 'Mount Kalaga Ranger Pad', x: -560, z: -1800 },
  { id: 'pad_key_west', name: 'Key West Sunset Pad', x: -1340, z: 1800 },
];

// Paved North-South Avenue X coordinates & East-West Street Z coordinates
export const ROAD_X = [-1760, -1460, -1160, -960, -760, -560, -360, -160, 40, 440, 560, 900, 1080];
export const ROAD_Z = [-1820, -1480, -1060, -840, -460, -240, -60, 140, 340, 520, 740, 1020, 1480, 1680, 1860];

// Bridges connecting Mainland <-> Starfish <-> Ocean Beach <-> Emerald Key, North Bay/Lake Coast, & Overseas Highway
export const BRIDGE_Z_LINES = [-60, 140];
export const EAST_BRIDGE_Z_LINES = [-60, 340];
export const NORTH_BRIDGE_Z_LINES = [-1820, -1480, -840];

export const PROTAGONISTS: Record<ProtagonistId, ProtagonistProfile> = {
  lucia: {
    id: 'lucia',
    firstName: 'Lucia',
    lastName: 'Vega',
    fullName: 'Lucia Vega',
    role: 'Tactical Strategist & Wheelman',
    bio: 'Raised in the neon glow of Ocean Beach, Lucia plans every score down to the second and drives like she owns the causeway.',
    accentHex: '#FB7185',
    jacketColor: 0xe11d48,
    shirtColor: 0xf8fafc,
    pantsColor: 0x1e293b,
    skinColor: 0xc6865c,
    hairColor: 0x1a120b,
    safehousePos: { x: 465, y: 0, z: -120 },
    signatureVehicleClass: 'supercar',
    signatureVehicleName: 'Pegassi Vice Turismo',
    signatureVehicleColor: 0xf43f5e,
  },
  jason: {
    id: 'jason',
    firstName: 'Jason',
    lastName: 'Mercer',
    fullName: 'Jason Mercer',
    role: 'Ex-Recon Driver & Enforcer',
    bio: 'From the Keys and Grassrivers to Port Gellhorn and Downtown Vice, Jason handles heavy heat, high-speed intercepts, and off-grid extractions.',
    accentHex: '#38BDF8',
    jacketColor: 0x0f766e,
    shirtColor: 0xf1f5f9,
    pantsColor: 0x334155,
    skinColor: 0xdba982,
    hairColor: 0x452b18,
    safehousePos: { x: -325, y: 0, z: -200 },
    signatureVehicleClass: 'muscle',
    signatureVehicleName: 'Vapid Leonida Dominator',
    signatureVehicleColor: 0x0ea5e9,
  },
};

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  unarmed: {
    id: 'unarmed',
    name: 'Unarmed',
    shortLabel: 'Fists',
    damage: 25,
    fireRateMs: 380,
    range: 4,
    spread: 0,
    ammoMax: 0,
    color: '#E2E8F0',
  },
  pistol: {
    id: 'pistol',
    name: 'Vice 9mm Tactical',
    shortLabel: '9mm Pistol',
    damage: 42,
    fireRateMs: 260,
    range: 95,
    spread: 0.015,
    ammoMax: 120,
    color: '#FBBF24',
  },
  smg: {
    id: 'smg',
    name: 'Leonida MPX SMG',
    shortLabel: 'Tactical SMG',
    damage: 28,
    fireRateMs: 95,
    range: 80,
    spread: 0.04,
    ammoMax: 300,
    color: '#FB7185',
  },
  emp: {
    id: 'emp',
    name: 'Shockwave Carbine',
    shortLabel: 'EMP Rifle',
    damage: 85,
    fireRateMs: 650,
    range: 115,
    spread: 0.008,
    ammoMax: 45,
    color: '#38BDF8',
  },
};

export const DISTRICTS: DistrictZone[] = [
  {
    id: 'mount_kalaga',
    name: 'Mount Kalaga',
    subtitle: 'Northern Wilderness Peaks & Ranger Trails',
    minX: -1150,
    maxX: 200,
    minZ: -2060,
    maxZ: -1740,
    colorHex: '#22C55E',
  },
  {
    id: 'port_gellhorn',
    name: 'Port Gellhorn',
    subtitle: 'Western Gulf Coast City, Motels & Airstrip',
    minX: -1980,
    maxX: -1150,
    minZ: -1860,
    maxZ: -900,
    colorHex: '#F59E0B',
  },
  {
    id: 'ambrosia_lake',
    name: 'Ambrosia & Lake Leonida',
    subtitle: 'Inland Sea, Sugar Refinery & Lakeside Highway',
    minX: -1150,
    maxX: 160,
    minZ: -1740,
    maxZ: -1120,
    colorHex: '#06B6D4',
  },
  {
    id: 'grassrivers',
    name: 'Grassrivers',
    subtitle: 'Cypress Wetlands, Bayous & Gator Parkway',
    minX: -1920,
    maxX: -720,
    minZ: -900,
    maxZ: 720,
    colorHex: '#4ADE80',
  },
  {
    id: 'ocean_beach',
    name: 'Ocean Beach',
    subtitle: 'Art Deco Strip & Atlantic Coast',
    minX: 380,
    maxX: 760,
    minZ: -640,
    maxZ: 640,
    colorHex: '#FB7185',
  },
  {
    id: 'emerald_key',
    name: 'Emerald Key',
    subtitle: 'Luxury Barrier Island & Yacht Resorts',
    minX: 830,
    maxX: 1260,
    minZ: -560,
    maxZ: 560,
    colorHex: '#2DD4BF',
  },
  {
    id: 'starfish_island',
    name: 'Starfish Island',
    subtitle: 'Biscayne Bay Luxury Estates',
    minX: 160,
    maxX: 380,
    minZ: -200,
    maxZ: 240,
    colorHex: '#FBBF24',
  },
  {
    id: 'downtown_vice',
    name: 'Downtown Vice',
    subtitle: 'Financial Skyline & Metro Plaza',
    minX: -410,
    maxX: 160,
    minZ: -320,
    maxZ: 180,
    colorHex: '#38BDF8',
  },
  {
    id: 'wynwood_neon',
    name: 'Wynwood Arts',
    subtitle: 'Neon Warehouses & Nightlife',
    minX: -720,
    maxX: -410,
    minZ: -320,
    maxZ: 180,
    colorHex: '#C084FC',
  },
  {
    id: 'port_leonida',
    name: 'Vice Port',
    subtitle: 'Deepwater Cargo & Cruise Terminal',
    minX: -720,
    maxX: 160,
    minZ: 180,
    maxZ: 660,
    colorHex: '#F97316',
  },
  {
    id: 'vice_intl_airport',
    name: 'Vice Intl Airport',
    subtitle: 'Dual Jumbo Runways, Concourse & Air Freight',
    minX: -720,
    maxX: 160,
    minZ: 660,
    maxZ: 1250,
    colorHex: '#60A5FA',
  },
  {
    id: 'army_base',
    name: 'Fort Leonida Army Base',
    subtitle: 'Restricted Airbase & Tactical Compound',
    minX: -720,
    maxX: -375,
    minZ: -680,
    maxZ: -310,
    colorHex: '#84CC16',
  },
  {
    id: 'north_coral_keys',
    name: 'North Coral Keys',
    subtitle: 'Coastal Resort Highway & Executive Airstrip',
    minX: -720,
    maxX: 760,
    minZ: -1860,
    maxZ: -640,
    colorHex: '#34D399',
  },
  {
    id: 'south_cape',
    name: 'Cape Vice Marina',
    subtitle: 'Southern Lighthouse & Overseas Gate',
    minX: 380,
    maxX: 720,
    minZ: 640,
    maxZ: 1220,
    colorHex: '#F472B6',
  },
  {
    id: 'key_largo_marathon',
    name: 'Upper Leonida Keys',
    subtitle: 'Key Largo, Seven Mile Bridge & Marathon',
    minX: -1060,
    maxX: 300,
    minZ: 1360,
    maxZ: 1780,
    colorHex: '#22D3EE',
  },
  {
    id: 'key_west',
    name: 'Key West',
    subtitle: 'Southernmost Point, Sunset Pier & Island Strip',
    minX: -1900,
    maxX: -1160,
    minZ: 1720,
    maxZ: 2040,
    colorHex: '#FB923C',
  },
];

export function getDistrictAt(x: number, z: number): DistrictZone {
  // Check Lake Leonida inland sea first
  const ldx = (x - LAKE_LEONIDA.cx) / LAKE_LEONIDA.rx;
  const ldz = (z - LAKE_LEONIDA.cz) / LAKE_LEONIDA.rz;
  if (ldx * ldx + ldz * ldz <= 1) {
    return {
      id: 'lake_leonida',
      name: 'Lake Leonida',
      subtitle: 'Inland Freshwater Sea',
      minX: LAKE_LEONIDA.cx - LAKE_LEONIDA.rx,
      maxX: LAKE_LEONIDA.cx + LAKE_LEONIDA.rx,
      minZ: LAKE_LEONIDA.cz - LAKE_LEONIDA.rz,
      maxZ: LAKE_LEONIDA.cz + LAKE_LEONIDA.rz,
      colorHex: '#06B6D4',
    };
  }

  for (const d of DISTRICTS) {
    if (x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ) {
      return d;
    }
  }
  return {
    id: 'atlantic_bay',
    name: 'Leonida Waters',
    subtitle: 'Open Atlantic, Biscayne Bay & Keys Reef',
    minX: -2200,
    maxX: 2200,
    minZ: -2200,
    maxZ: 2200,
    colorHex: '#0EA5E9',
  };
}

export const MISSIONS: MissionDef[] = [
  {
    id: 'm_ocean_escape',
    title: 'Neon Strip Run',
    protagonistHint: 'lucia',
    district: 'Ocean Beach',
    description:
      'Collect the encrypted ledger on Ocean Drive and race across the Causeway to the Downtown Vice drop.',
    startX: 455,
    startZ: -160,
    targetX: -145,
    targetZ: -45,
    rewardCash: 25000,
    timeLimitSec: 110,
    type: 'heist_drive',
    dialogueStart: 'Lucia: Ledger is hot. Keep it pinned down Ocean Drive and hit the Starfish bridge!',
    dialogueComplete: 'Lucia: Clean handoff. Twenty-five grand wired straight to our burner account.',
  },
  {
    id: 'm_port_smuggler',
    title: 'Vice Port Manifest',
    protagonistHint: 'jason',
    district: 'Vice Port',
    description:
      'Grab the cartel crate at Container Berth 4 and haul it out to the North Bay airstrip before security locks the docks.',
    startX: -345,
    startZ: 355,
    targetX: -345,
    targetZ: -445,
    rewardCash: 40000,
    timeLimitSec: 130,
    type: 'smuggler_run',
    dialogueStart: 'Jason: Cargo secured. Cutting north through Downtown—watch the cross-streets.',
    dialogueComplete: 'Jason: Package delivered. Nobody even got our plates.',
  },
  {
    id: 'm_starfish_vault',
    title: 'Starfish Island Score',
    protagonistHint: 'duo',
    district: 'Starfish Island',
    description:
      'Hit the Biscayne collector villa on Starfish Island, trigger a heat response, and evade VCPD across Vice Beach.',
    startX: 270,
    startZ: -45,
    targetX: 545,
    targetZ: 325,
    rewardCash: 65000,
    timeLimitSec: 145,
    type: 'pursuit_escape',
    dialogueStart: 'Lucia: Watch is in the bag—Jason, take the East Causeway and lose the cruisers!',
    dialogueComplete: 'Jason: Heat is off. Sixty-five large—drinks on Ocean Beach tonight.',
  },
  {
    id: 'm_wynwood_blitz',
    title: 'Wynwood Midnight Blitz',
    protagonistHint: 'lucia',
    district: 'Wynwood Arts',
    description:
      'Deliver custom EMP hardware from Wynwood Neon Alley to the Vice Port Pier.',
    startX: -545,
    startZ: -45,
    targetX: 55,
    targetZ: 505,
    rewardCash: 35000,
    timeLimitSec: 120,
    type: 'vip_intercept',
    dialogueStart: 'Lucia: Hardware is live in the trunk. Keep the speed up through the south turnpike.',
    dialogueComplete: 'Lucia: Crew has the gear. Port network is ours whenever we want it.',
  },
  {
    id: 'm_everglades_airlift',
    title: 'Grassrivers Gator Run',
    protagonistHint: 'jason',
    district: 'Grassrivers',
    description:
      'Haul off-grid contraband from Gator Parkway deep in Grassrivers to Vice International Airport Hangar 2.',
    startX: -1140,
    startZ: -220,
    targetX: -280,
    targetZ: 760,
    rewardCash: 55000,
    timeLimitSec: 165,
    type: 'smuggler_run',
    dialogueStart: 'Jason: Out of the swamp and straight down the West Turnpike to Vice Intl!',
    dialogueComplete: 'Jason: Wheels up on the tarmac. Fifty-five thousand banked.',
  },
  {
    id: 'm_emerald_resort',
    title: 'Emerald Key High-Roller',
    protagonistHint: 'duo',
    district: 'Emerald Key',
    description:
      'Acquire the VIP yacht codes on Emerald Key and speed north up the Coral Keys highway to Lakefront Resort.',
    startX: 920,
    startZ: -45,
    targetX: 540,
    targetZ: -1460,
    rewardCash: 75000,
    timeLimitSec: 195,
    type: 'heist_drive',
    dialogueStart: 'Lucia: Codes secured! Cross Atlantic Bridge and rocket north up Ocean Highway!',
    dialogueComplete: 'Lucia: Clean getaway at the Coral Keys. Seventy-five grand in the vault.',
  },
  {
    id: 'm_gellhorn_convoy',
    title: 'Port Gellhorn Pawn Heist',
    protagonistHint: 'jason',
    district: 'Port Gellhorn',
    description:
      'Knock over the armored drop behind Uncle Jack’s in Port Gellhorn and deliver the haul around Lake Leonida to Ambrosia Refinery.',
    startX: -1480,
    startZ: -1460,
    targetX: -140,
    targetZ: -1460,
    rewardCash: 90000,
    timeLimitSec: 210,
    type: 'pursuit_escape',
    dialogueStart: 'Jason: Gellhorn cops are swarming—hug Lake Leonida north or south to Ambrosia!',
    dialogueComplete: 'Jason: Lost the cruisers in the cane fields. Ninety grand clear!',
  },
  {
    id: 'm_overseas_keywest',
    title: 'Overseas Keys Express',
    protagonistHint: 'duo',
    district: 'Key West',
    description:
      'Blaze down the Overseas Highway across Key Largo, Seven Mile Bridge, and Marathon to deliver the syndicate briefcase at Key West Pier.',
    startX: 430,
    startZ: 1020,
    targetX: -1740,
    targetZ: 1850,
    rewardCash: 120000,
    timeLimitSec: 260,
    type: 'heist_drive',
    dialogueStart: 'Lucia: Floor it across Seven Mile Bridge—all the way to Key West Sunset Pier!',
    dialogueComplete: 'Jason: One-twenty large at the Southernmost Point. Kings of Leonida!',
  },
];

export const MAP_POIS: MapPoi[] = [
  ...MISSIONS.map((m) => ({
    id: `poi_${m.id}`,
    type: 'mission' as const,
    title: m.title,
    subtitle: `${m.district} · $${(m.rewardCash / 1000).toFixed(0)}k`,
    x: m.startX,
    z: m.startZ,
    districtId: m.district,
    missionId: m.id,
  })),
  {
    id: 'poi_safehouse_lucia',
    type: 'safehouse',
    title: 'Ocean Beach Penthouse',
    subtitle: 'Lucia Safehouse · Garage',
    x: PROTAGONISTS.lucia.safehousePos.x,
    z: PROTAGONISTS.lucia.safehousePos.z,
    districtId: 'ocean_beach',
  },
  {
    id: 'poi_safehouse_jason',
    type: 'safehouse',
    title: 'Downtown Loft',
    subtitle: 'Jason Safehouse · Armory',
    x: PROTAGONISTS.jason.safehousePos.x,
    z: PROTAGONISTS.jason.safehousePos.z,
    districtId: 'downtown_vice',
  },
  {
    id: 'poi_garage_vice',
    type: 'garage',
    title: 'Vice Customs & Motors',
    subtitle: 'Exotic Supercar Showroom',
    x: -145,
    z: -225,
    districtId: 'downtown_vice',
  },
  {
    id: 'poi_dock_marina',
    type: 'dock',
    title: 'Vice Pier Marina',
    subtitle: 'Speedboat Launch',
    x: 615,
    z: 140,
    districtId: 'ocean_beach',
  },
  {
    id: 'poi_dock_emerald',
    type: 'dock',
    title: 'Emerald Key Yacht Club',
    subtitle: 'Outer Atlantic Boat Launch',
    x: 1185,
    z: 140,
    districtId: 'emerald_key',
  },
  {
    id: 'poi_dock_gellhorn',
    type: 'dock',
    title: 'Port Gellhorn Gulf Marina',
    subtitle: 'Western Gulf Speedboat Pier',
    x: -1965,
    z: -1480,
    districtId: 'port_gellhorn',
  },
  {
    id: 'poi_dock_keywest',
    type: 'dock',
    title: 'Key West Sunset Pier',
    subtitle: 'Southernmost Boat Launch',
    x: -1835,
    z: 1860,
    districtId: 'key_west',
  },
  {
    id: 'poi_stunt_causeway',
    type: 'stunt',
    title: 'Biscayne Bay Mega Ramp',
    subtitle: 'Stunt Jump',
    x: 110,
    z: -60,
    districtId: 'downtown_vice',
  },
  {
    id: 'poi_stunt_port',
    type: 'stunt',
    title: 'Vice Port Cargo Sky Jump',
    subtitle: 'Stunt Jump',
    x: -260,
    z: 340,
    districtId: 'port_leonida',
  },
  {
    id: 'poi_stunt_everglades',
    type: 'stunt',
    title: 'Grassrivers Swamp Jump',
    subtitle: 'Bayou Parkway Stunt Jump',
    x: -960,
    z: 140,
    districtId: 'grassrivers',
  },
  {
    id: 'poi_stunt_sevenmile',
    type: 'stunt',
    title: 'Seven Mile Bridge Sky Jump',
    subtitle: 'Overseas Highway Stunt Jump',
    x: -360,
    z: 1580,
    districtId: 'key_largo_marathon',
  },
  {
    id: 'poi_landmark_starfish',
    type: 'landmark',
    title: 'Starfish Mansions',
    subtitle: 'Biscayne Bay Estates',
    x: 270,
    z: 40,
    districtId: 'starfish_island',
  },
  {
    id: 'poi_landmark_lighthouse',
    type: 'landmark',
    title: 'Cape Vice Lighthouse',
    subtitle: 'Peninsula Beacon Overlook',
    x: 560,
    z: 1080,
    districtId: 'south_cape',
  },
  {
    id: 'poi_landmark_kalaga',
    type: 'landmark',
    title: 'Mount Kalaga Lookout',
    subtitle: 'Highland Peaks & Ranger Station',
    x: -560,
    z: -1860,
    districtId: 'mount_kalaga',
  },
  {
    id: 'poi_landmark_ambrosia',
    type: 'landmark',
    title: 'Ambrosia Allied Crystal Refinery',
    subtitle: 'Lake Leonida East Shore',
    x: -110,
    z: -1440,
    districtId: 'ambrosia_lake',
  },
  {
    id: 'poi_landmark_southernmost',
    type: 'landmark',
    title: 'Key West Southernmost Buoy',
    subtitle: 'Iconic Leonida Keys Monument',
    x: -1540,
    z: 1960,
    districtId: 'key_west',
  },
  {
    id: 'poi_army_base',
    type: 'military',
    title: 'Fort Leonida Army Base',
    subtitle: 'Restricted Zone · Jets & Tanks (4★)',
    x: -545,
    z: -485,
    districtId: 'army_base',
  },
  {
    id: 'poi_north_airfield',
    type: 'airfield',
    title: 'North Bay Executive Airfield',
    subtitle: 'Private Jets & Prop Planes',
    x: -260,
    z: -545,
    districtId: 'north_coral_keys',
  },
  {
    id: 'poi_vice_intl',
    type: 'airfield',
    title: 'Vice International Airport',
    subtitle: 'Dual Jumbo Runways & Concourse',
    x: -220,
    z: 860,
    districtId: 'vice_intl_airport',
  },
  {
    id: 'poi_gellhorn_airfield',
    type: 'airfield',
    title: 'Port Gellhorn Airfield',
    subtitle: 'Gulf Coast Charter Runway',
    x: -1620,
    z: -1340,
    districtId: 'port_gellhorn',
  },
  {
    id: 'poi_keywest_airfield',
    type: 'airfield',
    title: 'Key West Island Airstrip',
    subtitle: 'Southernmost Seaplane & Jet Strip',
    x: -1580,
    z: 1925,
    districtId: 'key_west',
  },
  {
    id: 'poi_helipad_beach',
    type: 'helipad',
    title: 'Ocean Beach Helipad',
    subtitle: 'Swift Deluxe Chopper Pad',
    x: 635,
    z: -120,
    districtId: 'ocean_beach',
  },
  {
    id: 'poi_helipad_port',
    type: 'helipad',
    title: 'Vice Port Helipad',
    subtitle: 'Bayfront Air Support Pad',
    x: 95,
    z: 380,
    districtId: 'port_leonida',
  },
  {
    id: 'poi_helipad_airport',
    type: 'helipad',
    title: 'Vice Intl Helipad',
    subtitle: 'Airport Executive Pad',
    x: -120,
    z: 790,
    districtId: 'vice_intl_airport',
  },
  {
    id: 'poi_helipad_emerald',
    type: 'helipad',
    title: 'Emerald Key Helipad',
    subtitle: 'Island Resort Sky Pad',
    x: 1020,
    z: -220,
    districtId: 'emerald_key',
  },
  {
    id: 'poi_helipad_everglades',
    type: 'helipad',
    title: 'Grassrivers Outpost Helipad',
    subtitle: 'West Wetlands Chopper Pad',
    x: -1060,
    z: -240,
    districtId: 'grassrivers',
  },
  {
    id: 'poi_helipad_gellhorn',
    type: 'helipad',
    title: 'Port Gellhorn Helipad',
    subtitle: 'Northwest Precinct Sky Pad',
    x: -1340,
    z: -1580,
    districtId: 'port_gellhorn',
  },
  {
    id: 'poi_helipad_kalaga',
    type: 'helipad',
    title: 'Mount Kalaga Ranger Pad',
    subtitle: 'Highland Forest Rescue Pad',
    x: -560,
    z: -1800,
    districtId: 'mount_kalaga',
  },
  {
    id: 'poi_helipad_keywest',
    type: 'helipad',
    title: 'Key West Sunset Helipad',
    subtitle: 'Southernmost Chopper Pad',
    x: -1340,
    z: 1800,
    districtId: 'key_west',
  },
  {
    id: 'poi_bldg_penthouse',
    type: 'building',
    title: 'Ocean Beach Penthouse (Enterable)',
    subtitle: 'Lucia Interior · Armor & Cash Stash',
    x: 472,
    z: -120,
    districtId: 'ocean_beach',
  },
  {
    id: 'poi_bldg_loft',
    type: 'building',
    title: 'Downtown Safehouse Loft (Enterable)',
    subtitle: 'Jason Interior · Armory & Gear',
    x: -325,
    z: -182,
    districtId: 'downtown_vice',
  },
  {
    id: 'poi_bldg_club',
    type: 'building',
    title: 'Club Neon Vice (Enterable)',
    subtitle: 'Wynwood Nightclub · VIP Lounge',
    x: -535,
    z: -140,
    districtId: 'wynwood_neon',
  },
  {
    id: 'poi_bldg_precinct',
    type: 'building',
    title: 'VCPD Central Precinct (Enterable)',
    subtitle: 'Downtown Police HQ · Evidence Room',
    x: 22,
    z: -155,
    districtId: 'downtown_vice',
  },
  {
    id: 'poi_bldg_airport',
    type: 'building',
    title: 'Vice Intl Concourse (Enterable)',
    subtitle: 'Airport Terminal & Pilot Lounge',
    x: -280,
    z: 762,
    districtId: 'vice_intl_airport',
  },
  {
    id: 'poi_bldg_pawn',
    type: 'building',
    title: "Uncle Jack's Pawn & Gun (Enterable)",
    subtitle: 'Port Gellhorn Shop · Weapons & Cash',
    x: -1440,
    z: -1540,
    districtId: 'port_gellhorn',
  },
  {
    id: 'poi_bldg_bunker',
    type: 'building',
    title: 'Fort Leonida Ops Bunker (Enterable)',
    subtitle: 'Army Base Command Center',
    x: -616,
    z: -495,
    districtId: 'army_base',
  },
  {
    id: 'poi_station_bus_central',
    type: 'station',
    title: 'Vice Central Bus & Taxi Hub',
    subtitle: 'Downtown Transit Station',
    x: -140,
    z: -60,
    districtId: 'downtown_vice',
  },
  {
    id: 'poi_station_bus_beach',
    type: 'station',
    title: 'Ocean Beach Transit Stop',
    subtitle: 'Bus & Taxi Coastal Station',
    x: 440,
    z: -240,
    districtId: 'ocean_beach',
  },
  {
    id: 'poi_station_bus_gellhorn',
    type: 'station',
    title: 'Port Gellhorn Bus & Taxi Plaza',
    subtitle: 'Northwest Transit Terminal',
    x: -1460,
    z: -1480,
    districtId: 'port_gellhorn',
  },
  {
    id: 'poi_port_cape_vice',
    type: 'dock',
    title: 'Cape Vice Cargo Port',
    subtitle: 'Container Terminal · Cargo Ships & Money Runs',
    x: 720,
    z: 805,
    districtId: 'south_cape',
  },
  {
    id: 'poi_port_coral_north',
    type: 'dock',
    title: 'North Coral Deepwater Harbor',
    subtitle: 'Shipping Port & Luxury Yacht Pier',
    x: 720,
    z: -1480,
    districtId: 'north_coral_keys',
  },
  {
    id: 'poi_port_west_vice',
    type: 'dock',
    title: 'Vice Bay Container Terminal',
    subtitle: 'West Shipping Dock · Cargo Ships',
    x: -756,
    z: 880,
    districtId: 'vice_intl_airport',
  },
];

export const MARITIME_PORTS: MaritimePortDef[] = [
  {
    id: 'port_cape_vice',
    name: 'Cape Vice Cargo Port',
    district: 'South Cape & Pier',
    dockX: 720,
    dockZ: 805,
    berthX: 792,
    berthZ: 805,
    berthYaw: 0,
    side: 'east',
  },
  {
    id: 'port_emerald_key',
    name: 'Emerald Key Cruise Port',
    district: 'Emerald Key',
    dockX: 1232,
    dockZ: 140,
    berthX: 1318,
    berthZ: 140,
    berthYaw: 0,
    side: 'east',
  },
  {
    id: 'port_coral_north',
    name: 'Coral Keys North Harbor',
    district: 'North Coral Keys',
    dockX: 720,
    dockZ: -1480,
    berthX: 790,
    berthZ: -1480,
    berthYaw: Math.PI,
    side: 'east',
  },
  {
    id: 'port_gellhorn',
    name: 'Port Gellhorn Freight Port',
    district: 'Port Gellhorn',
    dockX: -2022,
    dockZ: -1480,
    berthX: -2105,
    berthZ: -1480,
    berthYaw: Math.PI,
    side: 'west',
  },
  {
    id: 'port_key_west',
    name: 'Key West Cruise & Cargo Port',
    district: 'Key West',
    dockX: -1902,
    dockZ: 1860,
    berthX: -1985,
    berthZ: 1860,
    berthYaw: 0,
    side: 'west',
  },
  {
    id: 'port_west_vice',
    name: 'Vice Bay Container Terminal',
    district: 'Vice Port',
    dockX: -756,
    dockZ: 880,
    berthX: -835,
    berthZ: 880,
    berthYaw: Math.PI,
    side: 'west',
  },
];

export const ENTERABLE_BUILDINGS: EnterableBuildingDef[] = [
  {
    id: 'bldg_lucia_penthouse',
    name: 'Ocean Beach Penthouse',
    subtitle: 'Lucia’s Oceanfront Condo · Armor & Stash',
    districtId: 'ocean_beach',
    doorX: 472,
    doorZ: -120,
    doorYaw: -Math.PI / 2,
    interiorX: 3100,
    interiorZ: 0,
    width: 24,
    depth: 20,
    height: 5.5,
    wallColor: 0xf1f5f9,
    floorColor: 0x334155,
    accentColor: 0xf43f5e,
    style: 'penthouse',
    pickupLabel: 'Armor + Medkit',
  },
  {
    id: 'bldg_jason_loft',
    name: 'Downtown Tactical Loft',
    subtitle: 'Jason’s Safehouse · Armory & Gear',
    districtId: 'downtown_vice',
    doorX: -325,
    doorZ: -182,
    doorYaw: Math.PI,
    interiorX: 3200,
    interiorZ: 0,
    width: 24,
    depth: 20,
    height: 5.2,
    wallColor: 0x1e293b,
    floorColor: 0x292524,
    accentColor: 0x38bdf8,
    style: 'loft',
    pickupLabel: 'Full Ammo + Armor',
  },
  {
    id: 'bldg_club_neon',
    name: 'Club Neon Vice',
    subtitle: 'Wynwood VIP Lounge & Dance Floor',
    districtId: 'wynwood_neon',
    doorX: -535,
    doorZ: -140,
    doorYaw: Math.PI / 2,
    interiorX: 3300,
    interiorZ: 0,
    width: 28,
    depth: 24,
    height: 6.5,
    wallColor: 0x0f172a,
    floorColor: 0x111827,
    accentColor: 0xc084fc,
    style: 'club',
    pickupLabel: '+$2,500 VIP Tip & Stamina',
  },
  {
    id: 'bldg_vcpd_precinct',
    name: 'VCPD Central Precinct',
    subtitle: 'Downtown Police HQ · Tactical Locker',
    districtId: 'downtown_vice',
    doorX: 22,
    doorZ: -155,
    doorYaw: -Math.PI / 2,
    interiorX: 3400,
    interiorZ: 0,
    width: 26,
    depth: 22,
    height: 5.5,
    wallColor: 0xe2e8f0,
    floorColor: 0x1e293b,
    accentColor: 0x3b82f6,
    style: 'police',
    pickupLabel: 'VCPD Body Armor + Ammo',
  },
  {
    id: 'bldg_vice_airport',
    name: 'Vice International Terminal',
    subtitle: 'Passenger Concourse & Pilot Check-In',
    districtId: 'vice_intl_airport',
    doorX: -280,
    doorZ: 762,
    doorYaw: Math.PI,
    interiorX: 3500,
    interiorZ: 0,
    width: 34,
    depth: 24,
    height: 7.0,
    wallColor: 0xcbd5e1,
    floorColor: 0x0f172a,
    accentColor: 0x38bdf8,
    style: 'airport',
    pickupLabel: '+$1,500 Flight Voucher + Health',
  },
  {
    id: 'bldg_gellhorn_pawn',
    name: "Uncle Jack's Pawn & Gun",
    subtitle: 'Port Gellhorn Counter · Gear & Safe',
    districtId: 'port_gellhorn',
    doorX: -1440,
    doorZ: -1540,
    doorYaw: Math.PI / 2,
    interiorX: 3600,
    interiorZ: 0,
    width: 22,
    depth: 18,
    height: 5.0,
    wallColor: 0x78350f,
    floorColor: 0x3f2e21,
    accentColor: 0xf59e0b,
    style: 'pawn',
    pickupLabel: 'SMG + EMP Ammo + $3,000',
  },
  {
    id: 'bldg_army_bunker',
    name: 'Fort Leonida Command Bunker',
    subtitle: 'Restricted Ops Center & Armory',
    districtId: 'army_base',
    doorX: -616,
    doorZ: -495,
    doorYaw: Math.PI / 2,
    interiorX: 3700,
    interiorZ: 0,
    width: 28,
    depth: 22,
    height: 5.2,
    wallColor: 0x334155,
    floorColor: 0x1e293b,
    accentColor: 0x84cc16,
    style: 'bunker',
    pickupLabel: 'Full Heavy Armor + EMP Ammo',
  },
];

export const TRANSIT_STATIONS: TransitStationDef[] = [
  { id: 'st_downtown', name: 'Downtown Metro Station', district: 'Downtown Vice', x: -160, z: -60, kinds: ['taxi', 'bus'] },
  { id: 'st_ocean_beach', name: 'Ocean Drive Station', district: 'Ocean Beach', x: 440, z: -240, kinds: ['taxi', 'bus'] },
  { id: 'st_starfish', name: 'Starfish Causeway Stop', district: 'Starfish Island', x: 270, z: -60, kinds: ['taxi', 'bus'] },
  { id: 'st_wynwood', name: 'Wynwood Arts Plaza', district: 'Wynwood Arts', x: -560, z: -60, kinds: ['taxi', 'bus'] },
  { id: 'st_vice_port', name: 'Vice Port Terminal', district: 'Vice Port', x: -160, z: 340, kinds: ['taxi', 'bus'] },
  { id: 'st_emerald', name: 'Emerald Key Resort Gate', district: 'Emerald Key', x: 900, z: -60, kinds: ['taxi', 'bus'] },
  { id: 'st_vcia_ground', name: 'Vice Intl Arrivals Curb', district: 'Vice Intl Airport', x: -280, z: 740, kinds: ['taxi', 'bus'] },
  { id: 'st_coral_north', name: 'North Coral Keys Station', district: 'North Coral Keys', x: 440, z: -1060, kinds: ['taxi', 'bus'] },
  { id: 'st_ambrosia', name: 'Ambrosia Lakefront Stop', district: 'Ambrosia & Lake Leonida', x: -160, z: -1480, kinds: ['taxi', 'bus'] },
  { id: 'st_gellhorn', name: 'Port Gellhorn Transit Hub', district: 'Port Gellhorn', x: -1460, z: -1480, kinds: ['taxi', 'bus'] },
  { id: 'st_key_largo', name: 'Key Largo Overseas Stop', district: 'Upper Leonida Keys', x: -60, z: 1480, kinds: ['taxi', 'bus'] },
  { id: 'st_key_west', name: 'Key West Mallory Station', district: 'Key West', x: -1460, z: 1860, kinds: ['taxi', 'bus'] },
  // Pilot Airfield Stations
  { id: 'air_vcia', name: 'Vice International Runway 09L', district: 'Vice Intl Airport', x: -280, z: 920, kinds: ['pilot'] },
  { id: 'air_north_bay', name: 'North Bay Executive Strip', district: 'North Coral Keys', x: -260, z: -560, kinds: ['pilot'] },
  { id: 'air_gellhorn', name: 'Port Gellhorn Gulf Airfield', district: 'Port Gellhorn', x: -1620, z: -1340, kinds: ['pilot'] },
  { id: 'air_key_west', name: 'Key West Island Airstrip', district: 'Key West', x: -1580, z: 1925, kinds: ['pilot'] },
  // Maritime Sea Ports (Ship Captain Cargo & Cruise Routes)
  { id: 'sea_cape_vice', name: 'Cape Vice Cargo Port', district: 'South Cape & Pier', x: 792, z: 805, kinds: ['captain'] },
  { id: 'sea_emerald', name: 'Emerald Key Cruise Port', district: 'Emerald Key', x: 1318, z: 140, kinds: ['captain'] },
  { id: 'sea_coral_north', name: 'Coral Keys North Harbor', district: 'North Coral Keys', x: 790, z: -1480, kinds: ['captain'] },
  { id: 'sea_gellhorn', name: 'Port Gellhorn Freight Port', district: 'Port Gellhorn', x: -2105, z: -1480, kinds: ['captain'] },
  { id: 'sea_key_west', name: 'Key West Cruise & Cargo Port', district: 'Key West', x: -1985, z: 1860, kinds: ['captain'] },
  { id: 'sea_west_vice', name: 'Vice Bay Container Terminal', district: 'Vice Port', x: -835, z: 880, kinds: ['captain'] },
];

export const STUNT_RAMPS: Array<{
  id: string;
  name: string;
  x: number;
  z: number;
  rotY: number;
  width: number;
  length: number;
  height: number;
}> = [
  { id: 'ramp_bay', name: 'Biscayne Bay Sky Jump', x: 110, z: -60, rotY: Math.PI / 2, width: 10, length: 18, height: 4.5 },
  { id: 'ramp_port', name: 'Vice Port Container Launch', x: -260, z: 340, rotY: 0, width: 10, length: 16, height: 4.0 },
  { id: 'ramp_beach', name: 'Ocean Drive Dune Booster', x: 560, z: 220, rotY: Math.PI, width: 9, length: 15, height: 3.8 },
  { id: 'ramp_wynwood', name: 'Wynwood Rooftop Alley Ramp', x: -490, z: -60, rotY: -Math.PI / 2, width: 9, length: 16, height: 4.2 },
  { id: 'ramp_everglades', name: 'Grassrivers Gator Sky Jump', x: -960, z: 140, rotY: 0, width: 10, length: 18, height: 4.6 },
  { id: 'ramp_emerald', name: 'Emerald Key Reef Jump', x: 850, z: 340, rotY: Math.PI / 2, width: 10, length: 18, height: 4.4 },
  { id: 'ramp_gellhorn', name: 'Port Gellhorn Overpass Launch', x: -1460, z: -1240, rotY: Math.PI, width: 10, length: 18, height: 4.8 },
  { id: 'ramp_sevenmile', name: 'Seven Mile Bridge Sky Jump', x: -360, z: 1580, rotY: 0, width: 10, length: 18, height: 5.0 },
];

export interface VehicleSpawnDef {
  id: string;
  name: string;
  vehicleClass: VehicleClass;
  color: number;
  x: number;
  z: number;
  yaw: number;
}

export const INITIAL_VEHICLE_SPAWNS: VehicleSpawnDef[] = [
  {
    id: 'veh_lucia_hero',
    name: 'Pegassi Vice Turismo',
    vehicleClass: 'supercar',
    color: 0xf43f5e,
    x: 446,
    z: -125,
    yaw: Math.PI,
  },
  {
    id: 'veh_jason_hero',
    name: 'Vapid Leonida Dominator',
    vehicleClass: 'muscle',
    color: 0x0ea5e9,
    x: -350,
    z: -215,
    yaw: Math.PI / 2,
  },
  {
    id: 'veh_beach_hyper',
    name: 'Grotti Carbonizzare',
    vehicleClass: 'supercar',
    color: 0xfbbf24,
    x: 452,
    z: -45,
    yaw: 0,
  },
  {
    id: 'veh_downtown_suv',
    name: 'Gallivanter Baller LE',
    vehicleClass: 'suv',
    color: 0xe2e8f0,
    x: -152,
    z: -195,
    yaw: Math.PI,
  },
  {
    id: 'veh_wynwood_muscle',
    name: 'Bravado Gauntlet Hellfire',
    vehicleClass: 'muscle',
    color: 0xa855f7,
    x: -552,
    z: -95,
    yaw: 0,
  },
  {
    id: 'veh_starfish_exotic',
    name: 'Dewbauchee Vagner',
    vehicleClass: 'supercar',
    color: 0x10b981,
    x: 270,
    z: -35,
    yaw: -Math.PI / 2,
  },
  {
    id: 'veh_port_suv',
    name: 'Declasse Granger 3600',
    vehicleClass: 'suv',
    color: 0xf97316,
    x: -352,
    z: 320,
    yaw: 0,
  },
  {
    id: 'veh_everglades_suv',
    name: 'Canis Mesa Swamp 4x4',
    vehicleClass: 'suv',
    color: 0x4ade80,
    x: -1150,
    z: -200,
    yaw: 0,
  },
  {
    id: 'veh_emerald_exotic',
    name: 'Overflod Entity XF',
    vehicleClass: 'supercar',
    color: 0x2dd4bf,
    x: 912,
    z: -30,
    yaw: 0,
  },
  {
    id: 'veh_keys_muscle',
    name: 'Imponte Dukes GT',
    vehicleClass: 'muscle',
    color: 0xf472b6,
    x: 545,
    z: -1020,
    yaw: Math.PI,
  },
  {
    id: 'veh_gellhorn_muscle',
    name: 'Declasse Tulip M-100',
    vehicleClass: 'muscle',
    color: 0xf59e0b,
    x: -1452,
    z: -1495,
    yaw: Math.PI / 2,
  },
  {
    id: 'veh_ambrosia_suv',
    name: 'Vapid Sandking XL',
    vehicleClass: 'suv',
    color: 0x06b6d4,
    x: -152,
    z: -1455,
    yaw: Math.PI,
  },
  {
    id: 'veh_keylargo_super',
    name: 'Pegassi Zentorno',
    vehicleClass: 'supercar',
    color: 0x22d3ee,
    x: 42,
    z: 1472,
    yaw: -Math.PI / 2,
  },
  {
    id: 'veh_keywest_classic',
    name: 'Coquette Sunset Classic',
    vehicleClass: 'supercar',
    color: 0xfb923c,
    x: -1468,
    z: 1852,
    yaw: Math.PI / 2,
  },
  {
    id: 'veh_vcpd_downtown',
    name: 'VCPD Interceptor',
    vehicleClass: 'police',
    color: 0x0f172a,
    x: 32,
    z: -80,
    yaw: Math.PI / 2,
  },
  {
    id: 'veh_gellhorn_police',
    name: 'Port Gellhorn PD Cruiser',
    vehicleClass: 'police',
    color: 0x1e293b,
    x: -1472,
    z: -1440,
    yaw: 0,
  },
  {
    id: 'veh_speedboat_pier',
    name: 'Shitzu Vice Jetmax',
    vehicleClass: 'speedboat',
    color: 0x22d3ee,
    x: 695,
    z: 140,
    yaw: Math.PI / 2,
  },
  {
    id: 'veh_speedboat_emerald',
    name: 'Lampadati Toro Yacht',
    vehicleClass: 'speedboat',
    color: 0xf8fafc,
    x: 1250,
    z: 140,
    yaw: Math.PI / 2,
  },
  {
    id: 'veh_speedboat_gellhorn',
    name: 'Kurtz Gulf Speeder',
    vehicleClass: 'speedboat',
    color: 0xf59e0b,
    x: -2045,
    z: -1480,
    yaw: -Math.PI / 2,
  },
  {
    id: 'veh_speedboat_keywest',
    name: 'Dinka Marquis Cruiser',
    vehicleClass: 'speedboat',
    color: 0xfb7185,
    x: -1925,
    z: 1860,
    yaw: -Math.PI / 2,
  },
  // Helicopters on Helipads
  {
    id: 'heli_ocean_beach',
    name: 'Buckingham Swift Deluxe',
    vehicleClass: 'helicopter',
    color: 0xf8fafc,
    x: 635,
    z: -120,
    yaw: -Math.PI / 2,
  },
  {
    id: 'heli_starfish',
    name: 'Volatus Executive Heli',
    vehicleClass: 'helicopter',
    color: 0x0f172a,
    x: 270,
    z: 25,
    yaw: 0,
  },
  {
    id: 'heli_port',
    name: 'VCPD Air Support',
    vehicleClass: 'helicopter',
    color: 0x1e293b,
    x: 95,
    z: 380,
    yaw: Math.PI,
  },
  {
    id: 'heli_airport',
    name: 'Frogger Sky Charter',
    vehicleClass: 'helicopter',
    color: 0x38bdf8,
    x: -120,
    z: 790,
    yaw: Math.PI / 2,
  },
  {
    id: 'heli_emerald',
    name: 'SuperVolito Resort Heli',
    vehicleClass: 'helicopter',
    color: 0x2dd4bf,
    x: 1020,
    z: -220,
    yaw: -Math.PI / 2,
  },
  {
    id: 'heli_everglades',
    name: 'Maverick Swamp Recon',
    vehicleClass: 'helicopter',
    color: 0xfbbf24,
    x: -1060,
    z: -240,
    yaw: 0,
  },
  {
    id: 'heli_gellhorn',
    name: 'PGPD Patrol Chopper',
    vehicleClass: 'helicopter',
    color: 0xf59e0b,
    x: -1340,
    z: -1580,
    yaw: Math.PI,
  },
  {
    id: 'heli_kalaga',
    name: 'Kalaga Forestry Rescue Heli',
    vehicleClass: 'helicopter',
    color: 0x22c55e,
    x: -560,
    z: -1800,
    yaw: 0,
  },
  {
    id: 'heli_keywest',
    name: 'Keys Sunset Tour Heli',
    vehicleClass: 'helicopter',
    color: 0xfb923c,
    x: -1340,
    z: 1800,
    yaw: -Math.PI / 2,
  },
  // Executive Airstrips, Port Gellhorn, Key West & Vice International Airport Aircraft
  {
    id: 'jet_north_luxor',
    name: 'Buckingham Luxor Private Jet',
    vehicleClass: 'jet',
    color: 0xf8fafc,
    x: -260,
    z: -565,
    yaw: 0,
  },
  {
    id: 'plane_north_prop',
    name: 'Mammatus Vice Cruiser',
    vehicleClass: 'plane',
    color: 0x38bdf8,
    x: -222,
    z: -530,
    yaw: 0,
  },
  {
    id: 'jet_intl_nimbus',
    name: 'Buckingham Nimbus Charter Jet',
    vehicleClass: 'jet',
    color: 0xf1f5f9,
    x: -440,
    z: 920,
    yaw: Math.PI / 2,
  },
  {
    id: 'jet_intl_shamal',
    name: 'Shamal Executive Jet',
    vehicleClass: 'jet',
    color: 0xf43f5e,
    x: -240,
    z: 1120,
    yaw: Math.PI / 2,
  },
  {
    id: 'plane_intl_cuban',
    name: 'Cuban 800 Twin-Prop',
    vehicleClass: 'plane',
    color: 0xf59e0b,
    x: -60,
    z: 920,
    yaw: Math.PI / 2,
  },
  {
    id: 'plane_gellhorn_dodo',
    name: 'Dodo Gulf Coast Prop',
    vehicleClass: 'plane',
    color: 0x38bdf8,
    x: -1620,
    z: -1340,
    yaw: Math.PI / 2,
  },
  {
    id: 'jet_keywest_vestra',
    name: 'Buckingham Vestra Keys Jet',
    vehicleClass: 'jet',
    color: 0xfacc15,
    x: -1580,
    z: 1925,
    yaw: Math.PI / 2,
  },
  // Vice Metro Taxis & City Buses
  {
    id: 'taxi_downtown',
    name: 'Vice Checker Cab',
    vehicleClass: 'taxi',
    color: 0xfacc15,
    x: -148,
    z: -74,
    yaw: 0,
  },
  {
    id: 'taxi_beach',
    name: 'Ocean Beach Taxi Cab',
    vehicleClass: 'taxi',
    color: 0xfacc15,
    x: 448,
    z: -222,
    yaw: Math.PI,
  },
  {
    id: 'taxi_airport',
    name: 'VCIA Airport Express Cab',
    vehicleClass: 'taxi',
    color: 0xfacc15,
    x: -262,
    z: 744,
    yaw: Math.PI / 2,
  },
  {
    id: 'taxi_gellhorn',
    name: 'Port Gellhorn Yellow Cab',
    vehicleClass: 'taxi',
    color: 0xfacc15,
    x: -1448,
    z: -1494,
    yaw: Math.PI / 2,
  },
  {
    id: 'taxi_keywest',
    name: 'Keys Island Cab',
    vehicleClass: 'taxi',
    color: 0xfacc15,
    x: -1446,
    z: 1868,
    yaw: -Math.PI / 2,
  },
  {
    id: 'bus_central',
    name: 'Leonida Metro Coach 101',
    vehicleClass: 'bus',
    color: 0x0284c7,
    x: -174,
    z: -60,
    yaw: Math.PI / 2,
  },
  {
    id: 'bus_beach',
    name: 'Ocean Drive Shuttle Bus',
    vehicleClass: 'bus',
    color: 0x0ea5e9,
    x: 432,
    z: -256,
    yaw: 0,
  },
  {
    id: 'bus_gellhorn',
    name: 'Port Gellhorn Transit Bus',
    vehicleClass: 'bus',
    color: 0x0284c7,
    x: -1476,
    z: -1466,
    yaw: 0,
  },
  {
    id: 'bus_airport',
    name: 'VCIA SkyBus Express',
    vehicleClass: 'bus',
    color: 0x0284c7,
    x: -310,
    z: 744,
    yaw: -Math.PI / 2,
  },
  // Fort Leonida Army Base Heavy Fleet (Fire Strike Jets, Attack Helicopters, Tanks & Mil-Spec Trucks)
  {
    id: 'jet_army_fire_1',
    name: 'P-996 Lazer Fire Jet',
    vehicleClass: 'fighter_jet',
    color: 0x475569,
    x: -645,
    z: -560,
    yaw: Math.PI / 2,
  },
  {
    id: 'jet_army_fire_2',
    name: 'F-160 Raiju Fire Strike Jet',
    vehicleClass: 'fighter_jet',
    color: 0x334155,
    x: -555,
    z: -560,
    yaw: Math.PI / 2,
  },
  {
    id: 'plane_army_titan',
    name: 'Titan Recon Turboprop',
    vehicleClass: 'plane',
    color: 0x4d5d42,
    x: -455,
    z: -560,
    yaw: Math.PI / 2,
  },
  {
    id: 'heli_army_hunter_1',
    name: 'FH-1 Hunter Army Gunship',
    vehicleClass: 'army_heli',
    color: 0x3f4d36,
    x: -450,
    z: -500,
    yaw: Math.PI / 2,
  },
  {
    id: 'heli_army_hunter_2',
    name: 'AH-64 Savage Army Chopper',
    vehicleClass: 'army_heli',
    color: 0x4d5d42,
    x: -412,
    z: -500,
    yaw: Math.PI / 2,
  },
  {
    id: 'tank_army_rhino_1',
    name: 'TM-02 Rhino Battle Tank',
    vehicleClass: 'tank',
    color: 0x4b583b,
    x: -535,
    z: -445,
    yaw: Math.PI / 2,
  },
  {
    id: 'tank_army_rhino_2',
    name: 'Khanjali Heavy Tank',
    vehicleClass: 'tank',
    color: 0x3f4d36,
    x: -585,
    z: -435,
    yaw: 0,
  },
  {
    id: 'mil_humvee_1',
    name: 'Patriot Mil-Spec Cruiser',
    vehicleClass: 'military',
    color: 0x4d5d42,
    x: -495,
    z: -445,
    yaw: Math.PI / 2,
  },
  {
    id: 'mil_humvee_2',
    name: 'Crusader Tactical 4x4',
    vehicleClass: 'military',
    color: 0x3f4d36,
    x: -445,
    z: -435,
    yaw: 0,
  },
  // Drivable Ocean Ships berthed at State of Leonida Ports
  {
    id: 'ship_cape_cargo',
    name: 'MV Leonida Container Ship',
    vehicleClass: 'cargo_ship',
    color: 0xd97706,
    x: 792,
    z: 805,
    yaw: 0,
  },
  {
    id: 'ship_emerald_ferry',
    name: 'Biscayne Star Cruise Ferry',
    vehicleClass: 'ferry_ship',
    color: 0xf8fafc,
    x: 1318,
    z: 140,
    yaw: 0,
  },
  {
    id: 'ship_coral_yacht',
    name: 'Aquila Superyacht',
    vehicleClass: 'yacht',
    color: 0xf1f5f9,
    x: 790,
    z: -1480,
    yaw: Math.PI,
  },
  {
    id: 'ship_gellhorn_cargo',
    name: 'Gulf Heavy Freighter Ship',
    vehicleClass: 'cargo_ship',
    color: 0x0284c7,
    x: -2105,
    z: -1480,
    yaw: Math.PI,
  },
  {
    id: 'ship_keywest_ferry',
    name: 'Keys Horizon Passenger Ship',
    vehicleClass: 'ferry_ship',
    color: 0x14b8a6,
    x: -1985,
    z: 1860,
    yaw: 0,
  },
  {
    id: 'ship_westvice_cargo',
    name: 'Vice Port Atlantic Carrier',
    vehicleClass: 'cargo_ship',
    color: 0xe11d48,
    x: -835,
    z: 880,
    yaw: Math.PI,
  },
];

function isRoadNodeValid(rx: number, rz: number): boolean {
  // Northern Mainland + Port Gellhorn + Lake Leonida Rim (excluding inside Lake Leonida!)
  if (rx <= 40 && rz >= -1820 && rz <= 520) {
    // Keep nodes out of Lake Leonida water center (rx: -760..-360 at z = -1480)
    if (rz === -1480 && rx >= -760 && rx <= -360) return false;
    return true;
  }
  // Vice International Airport perimeter (-760..40, z: 740..1020)
  if (rx >= -760 && rx <= 40 && (rz === 740 || rz === 1020)) return true;

  // Ocean Beach + North Coral Keys + Cape Vice Peninsula (rx = 440, 560)
  if ((rx === 440 || rx === 560) && rz >= -1820 && rz <= 1020) return true;
  if (rx === 440 && rz === 1480) return true; // Cape Vice -> Key Largo bridge junction

  // Emerald Key Barrier Island
  if ((rx === 900 || rx === 1080) && rz >= -460 && rz <= 520) return true;

  // Overseas Highway & Leonida Keys
  if (rz === 1480 && rx >= -360 && rx <= 440) return true; // Key Largo
  if (rz === 1680 && rx >= -960 && rx <= -360) return true; // Seven Mile -> Marathon
  if (rz === 1860 && rx >= -1760 && rx <= -960) return true; // Bahia Honda -> Key West

  return false;
}

// Road-network GPS route planner across all islands, Overseas Highway, Lake Leonida & Port Gellhorn
export function computeGpsRoute(from: Vec2, to: Vec2): Vec2[] {
  const nodes: Vec2[] = [];
  for (const rx of ROAD_X) {
    for (const rz of ROAD_Z) {
      if (!isRoadNodeValid(rx, rz)) continue;
      nodes.push({ x: rx, z: rz });
    }
  }
  for (const bz of BRIDGE_Z_LINES) {
    nodes.push({ x: 270, z: bz });
  }

  const nearestNode = (p: Vec2): number => {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < nodes.length; i++) {
      const dx = nodes[i].x - p.x;
      const dz = nodes[i].z - p.z;
      const d = dx * dx + dz * dz;
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  const startIdx = nearestNode(from);
  const endIdx = nearestNode(to);
  if (startIdx === endIdx) return [from, to];

  const adj: Array<Array<{ to: number; cost: number }>> = nodes.map(() => []);
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i];
      const b = nodes[j];
      const sameX = Math.abs(a.x - b.x) < 1;
      const sameZ = Math.abs(a.z - b.z) < 1;
      if (!sameX && !sameZ) continue;

      if (sameZ) {
        const minX = Math.min(a.x, b.x);
        const maxX = Math.max(a.x, b.x);
        // Prevent horizontal jump straight across Lake Leonida at z = -1480
        if (a.z === -1480 && minX < -300 && maxX > -900 && maxX - minX > 350) continue;

        // Mainland (40) <-> Ocean Beach (440) water crossing
        if (minX < 400 && maxX > 100 && a.z < 1400) {
          const okBay =
            BRIDGE_Z_LINES.includes(a.z) || NORTH_BRIDGE_Z_LINES.includes(a.z);
          if (!okBay) continue;
        }
        // Ocean Beach (560) <-> Emerald Key (900) water crossing
        if (minX < 840 && maxX > 620) {
          if (!EAST_BRIDGE_Z_LINES.includes(a.z)) continue;
        }
        const dist = Math.abs(a.x - b.x);
        if (dist <= 420) {
          adj[i].push({ to: j, cost: dist });
          adj[j].push({ to: i, cost: dist });
        }
      } else if (sameX) {
        const minZ = Math.min(a.z, b.z);
        const maxZ = Math.max(a.z, b.z);
        // Prevent vertical edges crossing Lake Leonida water
        if (a.x >= -760 && a.x <= -360 && minZ < -1480 && maxZ > -1480) continue;
        // Prevent mainland/Grassrivers streets jumping open ocean to the Keys except Cape Vice (440) and Seven Mile (-360, -960)
        if (minZ < 1400 && maxZ >= 1480 && a.x !== 440) continue;

        const dist = Math.abs(a.z - b.z);
        if (dist <= 480) {
          adj[i].push({ to: j, cost: dist });
          adj[j].push({ to: i, cost: dist });
        }
      }
    }
  }

  const n = nodes.length;
  const dist = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const visited = new Uint8Array(n);
  dist[startIdx] = 0;

  for (let step = 0; step < n; step++) {
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      if (!visited[i] && dist[i] < best) {
        best = dist[i];
        u = i;
      }
    }
    if (u === -1 || u === endIdx) break;
    visited[u] = 1;
    for (const edge of adj[u]) {
      const nd = dist[u] + edge.cost;
      if (nd < dist[edge.to]) {
        dist[edge.to] = nd;
        prev[edge.to] = u;
      }
    }
  }

  const path: Vec2[] = [];
  let curr = endIdx;
  if (prev[curr] !== -1 || curr === startIdx) {
    while (curr !== -1) {
      path.push(nodes[curr]);
      curr = prev[curr];
    }
    path.reverse();
    return [from, ...path, to];
  }
  return [from, to];
}
