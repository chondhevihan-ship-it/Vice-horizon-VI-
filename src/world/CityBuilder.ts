import * as THREE from 'three';
import {
  ARMY_BASE_BOUNDS,
  BRIDGE_Z_LINES,
  EAST_BRIDGE_Z_LINES,
  ENTERABLE_BUILDINGS,
  GRASSRIVERS_BAYOUS,
  HELIPADS,
  LAKE_LEONIDA,
  LEONIDA_KEYS_ISLANDS,
  MARITIME_PORTS,
  NORTH_BRIDGE_Z_LINES,
  ROAD_X,
  ROAD_Z,
  STUNT_RAMPS,
  TRANSIT_STATIONS,
} from './mapData';
import { ProceduralTextureSet } from './textures';

export interface StaticCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

export interface DestructibleProp {
  id: string;
  mesh: THREE.Mesh;
  x: number;
  z: number;
  radius: number;
  broken: boolean;
  vx: number;
  vy: number;
  vz: number;
}

export interface InteriorZone {
  buildingId: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  exitX: number;
  exitZ: number;
  pickupX: number;
  pickupZ: number;
  pickupMesh: THREE.Mesh;
  colliders: StaticCollider[];
}

export interface BuiltWorld {
  colliders: StaticCollider[];
  interiorZones: InteriorZone[];
  destructibles: DestructibleProp[];
  oceanUniforms: { uTime: { value: number } };
  neonMats: THREE.MeshStandardMaterial[];
  radarDishes: THREE.Object3D[];
  skyscraperMat: THREE.MeshStandardMaterial;
  roadMat: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

const MOUNT_KALAGA_PEAKS: Array<{ x: number; z: number; radius: number; height: number }> = [
  { x: -840, z: -1955, radius: 108, height: 56 },
  { x: -380, z: -1968, radius: 122, height: 74 },
  { x: -15, z: -1945, radius: 94, height: 48 },
];

export function isWaterCoordinate(x: number, z: number): boolean {
  // 1. Inland Lake Leonida cutout
  const ldx = (x - LAKE_LEONIDA.cx) / LAKE_LEONIDA.rx;
  const ldz = (z - LAKE_LEONIDA.cz) / LAKE_LEONIDA.rz;
  if (ldx * ldx + ldz * ldz <= 1) return true;

  // 2. Grassrivers navigable swamp bayous
  for (const b of GRASSRIVERS_BAYOUS) {
    const bdx = (x - b.cx) / b.rx;
    const bdz = (z - b.cz) / b.rz;
    if (bdx * bdx + bdz * bdz <= 1) return true;
  }

  // 3. Mainland Core + Vice International Airport (x: -720..145, z: -1240..1250)
  if (x >= -720 && x <= 145 && z >= -1240 && z <= 1250) return false;

  // 4. North Leonida, Mount Kalaga & Ambrosia (x: -1150..145, z: -2060..-1240)
  if (x >= -1150 && x <= 145 && z >= -2060 && z <= -1240) return false;

  // 5. Port Gellhorn Gulf Coast City (x: -1980..-1150, z: -1860..-900)
  if (x >= -1980 && x <= -1150 && z >= -1860 && z <= -900) return false;

  // 6. Grassrivers Wetlands West & Southwest (x: -1920..-720, z: -900..720)
  if (x >= -1920 && x <= -720 && z >= -900 && z <= 720) return false;

  // 7. Starfish Island & Venetian Islands North
  if (x >= 195 && x <= 345 && z >= -155 && z <= 205) return false;
  if (x >= 205 && x <= 335 && z >= -520 && z <= -400) return false;
  if (x >= 205 && x <= 335 && z >= -900 && z <= -780) return false;

  // 8. Ocean Beach + North Coral Keys + Cape Vice Peninsula (x: 395..680, z: -1840..1220)
  if (x >= 395 && x <= 680 && z >= -1840 && z <= 1220) return false;

  // 9. Emerald Key Barrier Island (x: 830..1200, z: -560..560)
  if (x >= 830 && x <= 1200 && z >= -560 && z <= 560) return false;

  // 10. Leonida Keys Islands (Key Largo, Marathon Key, Key West)
  for (const isl of LEONIDA_KEYS_ISLANDS) {
    if (x >= isl.minX && x <= isl.maxX && z >= isl.minZ && z <= isl.maxZ) return false;
  }

  // 11. Causeway Bridges Mainland <-> Starfish/Venetian <-> Ocean Beach (x: 140..405)
  if (x >= 140 && x <= 405) {
    for (const bz of BRIDGE_Z_LINES) {
      if (Math.abs(z - bz) <= 12) return false;
    }
    for (const nbz of NORTH_BRIDGE_Z_LINES) {
      if (Math.abs(z - nbz) <= 12) return false;
    }
  }

  // 12. Atlantic Reef Bridges Ocean Beach <-> Emerald Key (x: 560..900)
  if (x >= 560 && x <= 900) {
    for (const eb of EAST_BRIDGE_Z_LINES) {
      if (Math.abs(z - eb) <= 12) return false;
    }
  }

  // 13. Overseas Highway Bridges (Cape Vice -> Key Largo -> Seven Mile -> Marathon -> Bahia Honda -> Key West)
  if (Math.abs(x - 440) <= 12 && z >= 1180 && z <= 1495) return false;
  if (Math.abs(z - 1480) <= 12 && x >= 210 && x <= 452) return false;
  if (Math.abs(x + 360) <= 12 && z >= 1480 && z <= 1695) return false;
  if (Math.abs(z - 1680) <= 12 && x >= -590 && x <= -348) return false;
  if (Math.abs(x + 960) <= 12 && z >= 1680 && z <= 1875) return false;
  if (Math.abs(z - 1860) <= 12 && x >= -1230 && x <= -948) return false;

  // 14. Wooden Boat Piers & Deepwater Concrete Maritime Port Docks
  if (x >= 675 && x <= 735 && z >= 128 && z <= 152) return false;
  if (x >= 1195 && x <= 1265 && z >= 128 && z <= 152) return false;
  if (x >= -2070 && x <= -1975 && z >= -1492 && z <= -1468) return false;
  if (x >= -1950 && x <= -1855 && z >= 1848 && z <= 1872) return false;
  if (x >= 675 && x <= 765 && z >= 775 && z <= 835) return false;
  if (x >= 675 && x <= 760 && z >= -1498 && z <= -1462) return false;
  if (x >= -795 && x <= -718 && z >= 860 && z <= 900) return false;

  return true;
}

export function getSurfaceHeightAt(x: number, z: number): number {
  // Check stunt ramps first
  for (const r of STUNT_RAMPS) {
    const dx = x - r.x;
    const dz = z - r.z;
    const cos = Math.cos(-r.rotY);
    const sin = Math.sin(-r.rotY);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;
    if (Math.abs(lx) <= r.width * 0.52 && Math.abs(lz) <= r.length * 0.5) {
      const t = (lz + r.length * 0.5) / r.length;
      return Math.max(0, t * r.height);
    }
  }

  // Mount Kalaga Peaks terrain elevation
  let peakHeight = 0;
  for (const pk of MOUNT_KALAGA_PEAKS) {
    const d = Math.hypot(x - pk.x, z - pk.z);
    if (d < pk.radius) {
      const h = (1 - d / pk.radius) * pk.height;
      if (h > peakHeight) peakHeight = h;
    }
  }
  if (peakHeight > 0) return peakHeight;

  // Slight arch on Biscayne Bay Bridges (x: 145..195 and 345..395)
  if (
    ((x > 145 && x < 195) || (x > 345 && x < 395)) &&
    (Math.abs(z - BRIDGE_Z_LINES[0]) <= 12 || Math.abs(z - BRIDGE_Z_LINES[1]) <= 12)
  ) {
    const spanCenter = x < 270 ? 170 : 370;
    const dist = Math.abs(x - spanCenter) / 25;
    return Math.max(0.25, (1 - dist * dist) * 2.4 + 0.25);
  }

  // Atlantic Reef Bridge slight arch
  if (
    x > 670 &&
    x < 835 &&
    (Math.abs(z - EAST_BRIDGE_Z_LINES[0]) <= 12 || Math.abs(z - EAST_BRIDGE_Z_LINES[1]) <= 12)
  ) {
    const dist = Math.abs(x - 752) / 82;
    return Math.max(0.25, (1 - dist * dist) * 2.6 + 0.25);
  }

  // Overseas Highway subtle bridge deck elevation
  if (
    (Math.abs(x - 440) <= 12 && z >= 1220 && z <= 1480) ||
    (Math.abs(z - 1480) <= 12 && x >= 220 && x <= 440) ||
    (Math.abs(x + 360) <= 12 && z >= 1560 && z <= 1680) ||
    (Math.abs(z - 1680) <= 12 && x >= -580 && x <= -360) ||
    (Math.abs(x + 960) <= 12 && z >= 1760 && z <= 1860) ||
    (Math.abs(z - 1860) <= 12 && x >= -1220 && x <= -960)
  ) {
    return 0.45;
  }

  if (isWaterCoordinate(x, z)) {
    return -0.6;
  }
  return 0.0;
}

export function buildViceCityWorld(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
): BuiltWorld {
  const colliders: StaticCollider[] = [];
  const interiorZones: InteriorZone[] = [];
  const destructibles: DestructibleProp[] = [];
  const neonMats: THREE.MeshStandardMaterial[] = [];
  const radarDishes: THREE.Object3D[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  // Helper: Extrude a planar XZ rectangle with optional elliptical water holes
  const createHoledLandMesh = (
    xMin: number,
    xMax: number,
    zMin: number,
    zMax: number,
    holes: Array<{ cx: number; cz: number; rx: number; rz: number }>,
    mat: THREE.Material,
    yTop = 0,
    depth = 2.2,
  ) => {
    const shape = new THREE.Shape();
    const yMin = -zMax;
    const yMax = -zMin;
    shape.moveTo(xMin, yMin);
    shape.lineTo(xMax, yMin);
    shape.lineTo(xMax, yMax);
    shape.lineTo(xMin, yMax);
    shape.closePath();

    for (const h of holes) {
      const path = new THREE.Path();
      path.absellipse(h.cx, -h.cz, h.rx, h.rz, 0, Math.PI * 2, true, 0);
      shape.holes.push(path);
    }

    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 28 });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = yTop - depth;
    mesh.receiveShadow = true;
    scene.add(mesh);
    disposables.push(geo);
    return mesh;
  };

  // 1. Massive Animated Ocean & Lake Leonida Water Plane (8800m x 8800m)
  const oceanUniforms = { uTime: { value: 0 } };
  const oceanGeo = new THREE.PlaneGeometry(8800, 8800, 160, 160);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.12,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.4,
  });
  oceanMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = oceanUniforms.uTime;
    shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float wave1 = sin(transformed.x * 0.045 + uTime * 1.4) * 0.28;
       float wave2 = cos(transformed.z * 0.052 + uTime * 1.1) * 0.24;
       transformed.y += wave1 + wave2;`,
    );
  };
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.y = -0.65;
  oceanMesh.receiveShadow = true;
  scene.add(oceanMesh);
  disposables.push(oceanGeo, oceanMat);

  // 2. State of Leonida Landmasses
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalkMap,
    color: 0xcbd5e1,
    roughness: 0.84,
    metalness: 0.05,
  });
  textures.sidewalkMap.repeat.set(70, 70);

  const sandMat = new THREE.MeshStandardMaterial({
    map: textures.sandMap,
    roughness: 0.92,
    metalness: 0.02,
  });
  textures.sandMap.repeat.set(16, 48);

  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x2f6f44,
    roughness: 0.9,
    metalness: 0.02,
  });

  const wetlandsMat = new THREE.MeshStandardMaterial({
    color: 0x284e32,
    roughness: 0.94,
    metalness: 0.02,
  });

  const mountainRockMat = new THREE.MeshStandardMaterial({
    color: 0x4b5563,
    roughness: 0.92,
    metalness: 0.04,
  });

  // 2A. Mainland Core + Vice Intl Airport (x: -720..145, z: -1240..1250)
  const mainlandGeo = new THREE.BoxGeometry(865, 2.2, 2490);
  const mainland = new THREE.Mesh(mainlandGeo, groundMat);
  mainland.position.set(-287.5, -1.1, 5);
  mainland.receiveShadow = true;
  scene.add(mainland);
  disposables.push(mainlandGeo, groundMat);

  // 2B. North Leonida, Mount Kalaga & Ambrosia with Lake Leonida carved out!
  createHoledLandMesh(-1150, 145, -2060, -1240, [LAKE_LEONIDA], wetlandsMat, -0.02, 2.2);

  // 2C. Port Gellhorn Northwest City (x: -1980..-1150, z: -1860..-900)
  const gellhornGeo = new THREE.BoxGeometry(830, 2.2, 960);
  const gellhornMesh = new THREE.Mesh(gellhornGeo, groundMat);
  gellhornMesh.position.set(-1565, -1.1, -1380);
  gellhornMesh.receiveShadow = true;
  scene.add(gellhornMesh);
  disposables.push(gellhornGeo);

  // 2D. Grassrivers Wetlands West & Southwest with navigable swamp bayous carved out!
  createHoledLandMesh(-1920, -720, -900, 720, GRASSRIVERS_BAYOUS, wetlandsMat, -0.02, 2.2);

  // 2E. Starfish Island + Venetian Islands North
  const starfishGeo = new THREE.BoxGeometry(150, 2.2, 360);
  const starfish = new THREE.Mesh(starfishGeo, grassMat);
  starfish.position.set(270, -1.1, 25);
  starfish.receiveShadow = true;
  scene.add(starfish);
  disposables.push(starfishGeo, grassMat, wetlandsMat, mountainRockMat);

  const venetianGeo = new THREE.BoxGeometry(130, 2.2, 120);
  for (const vz of [-460, -840]) {
    const ven = new THREE.Mesh(venetianGeo, grassMat);
    ven.position.set(270, -1.1, vz);
    ven.receiveShadow = true;
    scene.add(ven);
  }
  disposables.push(venetianGeo);

  // 2F. Ocean Beach + North Coral Keys + Cape Vice Peninsula (x: 395..680, z: -1840..1220)
  const beachUrbanGeo = new THREE.BoxGeometry(210, 2.2, 3060);
  const beachUrban = new THREE.Mesh(beachUrbanGeo, groundMat);
  beachUrban.position.set(500, -1.1, -310);
  beachUrban.receiveShadow = true;
  scene.add(beachUrban);
  disposables.push(beachUrbanGeo);

  const beachSandGeo = new THREE.BoxGeometry(75, 2.1, 3060);
  const beachSand = new THREE.Mesh(beachSandGeo, sandMat);
  beachSand.position.set(642.5, -1.12, -310);
  beachSand.receiveShadow = true;
  scene.add(beachSand);
  disposables.push(beachSandGeo, sandMat);

  // 2G. Emerald Key Barrier Island (x: 830..1200, z: -560..560)
  const emeraldGeo = new THREE.BoxGeometry(310, 2.2, 1120);
  const emeraldMesh = new THREE.Mesh(emeraldGeo, groundMat);
  emeraldMesh.position.set(985, -1.1, 0);
  emeraldMesh.receiveShadow = true;
  scene.add(emeraldMesh);
  const emeraldSandGeo = new THREE.BoxGeometry(65, 2.1, 1120);
  const emeraldSand = new THREE.Mesh(emeraldSandGeo, sandMat);
  emeraldSand.position.set(1170, -1.12, 0);
  emeraldSand.receiveShadow = true;
  scene.add(emeraldSand);
  disposables.push(emeraldGeo, emeraldSandGeo);

  // 2H. Leonida Keys Islands (Key Largo, Marathon Key, Key West) + Tropical Beaches
  for (const isl of LEONIDA_KEYS_ISLANDS) {
    const w = isl.maxX - isl.minX;
    const d = isl.maxZ - isl.minZ;
    const cx = (isl.minX + isl.maxX) * 0.5;
    const cz = (isl.minZ + isl.maxZ) * 0.5;

    const islGeo = new THREE.BoxGeometry(w, 2.2, d - 28);
    const islMesh = new THREE.Mesh(islGeo, groundMat);
    islMesh.position.set(cx, -1.1, cz - 14);
    islMesh.receiveShadow = true;
    scene.add(islMesh);

    const kSandGeo = new THREE.BoxGeometry(w, 2.1, 34);
    const kSand = new THREE.Mesh(kSandGeo, sandMat);
    kSand.position.set(cx, -1.12, isl.maxZ - 17);
    kSand.receiveShadow = true;
    scene.add(kSand);
    disposables.push(islGeo, kSandGeo);
  }

  // 2I. Mount Kalaga National Park 3D Terraced Mountain Peaks (z < -1860)
  for (const pk of MOUNT_KALAGA_PEAKS) {
    const skirtGeo = new THREE.ConeGeometry(pk.radius, pk.height * 0.65, 9);
    const skirt = new THREE.Mesh(skirtGeo, grassMat);
    skirt.position.set(pk.x, pk.height * 0.325 - 0.5, pk.z);
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    scene.add(skirt);

    const summitGeo = new THREE.ConeGeometry(pk.radius * 0.58, pk.height, 8);
    const summit = new THREE.Mesh(summitGeo, mountainRockMat);
    summit.position.set(pk.x, pk.height * 0.5 - 0.5, pk.z);
    summit.castShadow = true;
    summit.receiveShadow = true;
    scene.add(summit);
    disposables.push(skirtGeo, summitGeo);
  }

  // 2J. Wooden Boat Piers & Maritime Cargo Port Terminals + Cranes
  const pierMat = new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.82 });
  const concretePortMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78, metalness: 0.12 });
  const craneYellowMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.4 });
  const craneRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.35 });
  const portLightMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 2.0,
  });
  const pierGeo = new THREE.BoxGeometry(64, 0.5, 18);
  const longPierGeo = new THREE.BoxGeometry(96, 0.5, 18);
  const pierSpots: Array<[number, number, boolean]> = [
    [706, 140, false],
    [1232, 140, false],
    [-2022, -1480, true],
    [-1902, 1860, true],
  ];
  for (const [px, pz, long] of pierSpots) {
    const p = new THREE.Mesh(long ? longPierGeo : pierGeo, pierMat);
    p.position.set(px, 0.1, pz);
    p.receiveShadow = true;
    p.castShadow = true;
    scene.add(p);
  }

  // Concrete Port Terminals, Gantry Cranes & Container Stacks for MARITIME_PORTS
  const portDockGeo = new THREE.BoxGeometry(88, 1.4, 56);
  const craneLegGeo = new THREE.BoxGeometry(1.6, 15, 1.6);
  const craneBoomGeo = new THREE.BoxGeometry(28, 1.4, 2.6);
  const dockContainerGeo = new THREE.BoxGeometry(7.2, 2.8, 3.2);
  const bollardGeo = new THREE.CylinderGeometry(0.45, 0.55, 1.1, 8);
  const harborBeaconGeo = new THREE.SphereGeometry(0.85, 10, 10);

  for (const port of MARITIME_PORTS) {
    // Ensure new deepwater port docks get full concrete terminal apron
    if (
      port.id === 'port_cape_vice' ||
      port.id === 'port_coral_north' ||
      port.id === 'port_west_vice'
    ) {
      const dockApron = new THREE.Mesh(portDockGeo, concretePortMat);
      dockApron.position.set(port.dockX, 0.05, port.dockZ);
      dockApron.receiveShadow = true;
      dockApron.castShadow = true;
      scene.add(dockApron);
    }

    // Steel Gantry Cargo Crane & Boom overlooking water berth
    const craneX = port.side === 'east' ? port.dockX + 12 : port.dockX - 12;
    const craneZ = port.dockZ - 10;
    const gantryMat = port.side === 'east' ? craneYellowMat : craneRedMat;
    for (const [lx, lz] of [
      [-3.5, -3.5],
      [3.5, -3.5],
      [-3.5, 3.5],
      [3.5, 3.5],
    ]) {
      const leg = new THREE.Mesh(craneLegGeo, gantryMat);
      leg.position.set(craneX + lx, 7.5, craneZ + lz);
      leg.castShadow = true;
      scene.add(leg);
    }
    const boom = new THREE.Mesh(craneBoomGeo, gantryMat);
    boom.position.set(port.side === 'east' ? craneX + 8 : craneX - 8, 14.8, craneZ);
    boom.castShadow = true;
    scene.add(boom);

    // Dockside Container Stack (pushed safely inland so berth approach stays clear)
    const stackX = port.side === 'east' ? port.dockX - 18 : port.dockX + 18;
    const c1 = new THREE.Mesh(dockContainerGeo, craneRedMat);
    c1.position.set(stackX, 1.4, port.dockZ + 12);
    const c2 = new THREE.Mesh(dockContainerGeo, craneYellowMat);
    c2.position.set(stackX, 4.2, port.dockZ + 12);
    scene.add(c1, c2);
    colliders.push({
      minX: stackX - 3.8,
      maxX: stackX + 3.8,
      minZ: port.dockZ + 10.2,
      maxZ: port.dockZ + 13.8,
      height: 5.8,
    });

    // Glowing Harbor Entrance Beacon & Bollards
    const beaconX = port.side === 'east' ? port.dockX + 32 : port.dockX - 32;
    const bol = new THREE.Mesh(bollardGeo, concretePortMat);
    bol.position.set(beaconX, 0.7, port.dockZ + 8);
    const hb = new THREE.Mesh(harborBeaconGeo, portLightMat);
    hb.position.set(beaconX, 2.2, port.dockZ + 8);
    scene.add(bol, hb);
  }
  disposables.push(
    pierGeo,
    longPierGeo,
    pierMat,
    concretePortMat,
    craneYellowMat,
    craneRedMat,
    portLightMat,
    portDockGeo,
    craneLegGeo,
    craneBoomGeo,
    dockContainerGeo,
    bollardGeo,
    harborBeaconGeo,
  );

  // 3. Wet Reflective Asphalt Road & Highway Bridge Network
  const roadMat = new THREE.MeshPhysicalMaterial({
    map: textures.asphaltMap,
    roughnessMap: textures.asphaltRoughnessMap,
    roughness: 0.52,
    metalness: 0.1,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  disposables.push(roadMat);

  const roadWidth = 22;

  const addRoadStrip = (cx: number, cz: number, length: number, alongZ: boolean) => {
    const tex = textures.asphaltMap.clone();
    tex.needsUpdate = true;
    tex.repeat.set(1, Math.max(1, length / 32));
    const mat = roadMat.clone();
    mat.map = tex;

    const geo = new THREE.PlaneGeometry(roadWidth, length);
    geo.rotateX(-Math.PI / 2);
    if (!alongZ) geo.rotateY(Math.PI / 2);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, alongZ ? 0.03 : 0.035, cz);
    mesh.receiveShadow = true;
    scene.add(mesh);
    disposables.push(geo, mat, tex);
  };

  // North-South Avenues (cleanly segmented around Lake Leonida & open ocean)
  for (const rx of ROAD_X) {
    if (rx <= -1460) {
      // Port Gellhorn + Grassrivers West (-1820..520)
      addRoadStrip(rx, -650, 2340, true);
    } else if (rx === -1160 || rx === -960) {
      // West Lake Rim + Everglades (-1820..520)
      addRoadStrip(rx, -650, 2340, true);
    } else if (rx === -760) {
      // Grassrivers / Fort Leonida Border (-1060..1020)
      addRoadStrip(rx, -20, 2080, true);
    } else if (rx === -560 || rx === -360) {
      // Mainland Core (-1060..1020, stops south of Lake Leonida!)
      addRoadStrip(rx, -20, 2080, true);
    } else if (rx === -160 || rx === 40) {
      // East Lake Ambrosia Rim + Downtown + VCIA (-1820..1020)
      addRoadStrip(rx, -400, 2840, true);
    } else if (rx === 440 || rx === 560) {
      // Ocean Beach + Coral Keys + Cape Vice (-1820..1100)
      addRoadStrip(rx, -360, 2920, true);
    } else if (rx >= 830) {
      // Emerald Key (-500..540)
      addRoadStrip(rx, 20, 1040, true);
    }
  }

  // East-West Streets & Lakefront Highways
  for (const rz of ROAD_Z) {
    if (rz === -1820) {
      // Mount Kalaga / Gellhorn North Highway (-1800..140) + Coral Keys (-1820)
      addRoadStrip(-830, rz, 1940, false);
      addRoadStrip(502.5, rz, 195, false);
    } else if (rz === -1480) {
      // Lake Leonida Split Highway: Port Gellhorn West (-1900..-960) & Ambrosia East (-160..140) + Coral Keys
      addRoadStrip(-1430, rz, 940, false);
      addRoadStrip(-10, rz, 300, false);
      addRoadStrip(502.5, rz, 195, false);
    } else if (rz === -1060) {
      addRoadStrip(-830, rz, 1940, false);
      addRoadStrip(502.5, rz, 195, false);
    } else if (rz === -840) {
      addRoadStrip(-540, rz, 1360, false);
      addRoadStrip(502.5, rz, 195, false);
    } else if (rz >= -460 && rz <= 520) {
      addRoadStrip(-830, rz, 1940, false);
      addRoadStrip(502.5, rz, 195, false);
      addRoadStrip(985, rz, 290, false); // Emerald Key
    } else if (rz === 740 || rz === 1020) {
      addRoadStrip(-310, rz, 860, false);
      addRoadStrip(502.5, rz, 195, false);
    }
  }

  // Leonida Keys Island Roads (Key Largo, Marathon Key, Key West)
  addRoadStrip(-60, 1480, 620, false); // Key Largo (-370..250)
  addRoadStrip(-780, 1680, 400, false); // Marathon Key (-980..-580)
  addRoadStrip(-1520, 1860, 600, false); // Key West (-1820..-1220)

  // Bridges Helper (supports both East-West and North-South ocean spans!)
  const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.5 });
  const pillarGeo = new THREE.CylinderGeometry(1.4, 1.8, 8, 10);
  disposables.push(railMat, pillarGeo);

  const buildSpanBridge = (
    cx: number,
    cz: number,
    spanLen: number,
    alongZ: boolean,
    skipInnerStart = 0,
    skipInnerEnd = 0,
  ) => {
    const deckW = alongZ ? roadWidth + 2 : spanLen;
    const deckD = alongZ ? spanLen : roadWidth + 2;
    const deckGeo = new THREE.BoxGeometry(deckW, 0.72, deckD);
    const deck = new THREE.Mesh(deckGeo, roadMat);
    deck.position.set(cx, 0.25, cz);
    deck.receiveShadow = true;
    deck.castShadow = true;
    scene.add(deck);

    const railGeo = alongZ
      ? new THREE.BoxGeometry(0.6, 0.95, spanLen)
      : new THREE.BoxGeometry(spanLen, 0.95, 0.6);
    const r1 = new THREE.Mesh(railGeo, railMat);
    const r2 = r1.clone();
    if (alongZ) {
      r1.position.set(cx - roadWidth * 0.5 - 0.5, 0.9, cz);
      r2.position.set(cx + roadWidth * 0.5 + 0.5, 0.9, cz);
    } else {
      r1.position.set(cx, 0.9, cz - roadWidth * 0.5 - 0.5);
      r2.position.set(cx, 0.9, cz + roadWidth * 0.5 + 0.5);
    }
    scene.add(r1, r2);
    disposables.push(deckGeo, railGeo);

    const half = spanLen * 0.44;
    for (let t = -half; t <= half; t += 54) {
      const coord = (alongZ ? cz : cx) + t;
      if (skipInnerStart !== skipInnerEnd && coord > skipInnerStart && coord < skipInnerEnd) continue;
      const p1 = new THREE.Mesh(pillarGeo, railMat);
      const p2 = p1.clone();
      if (alongZ) {
        p1.position.set(cx - 8, -3.5, coord);
        p2.position.set(cx + 8, -3.5, coord);
      } else {
        p1.position.set(coord, -3.5, cz - 8);
        p2.position.set(coord, -3.5, cz + 8);
      }
      scene.add(p1, p2);
    }
  };

  // Biscayne Bay, Venetian & North Coral Bay Bridges (x: 135..410)
  for (const bz of [...BRIDGE_Z_LINES, ...NORTH_BRIDGE_Z_LINES]) {
    const skip = bz === -60 || bz === 140 || bz === -460 || bz === -840;
    buildSpanBridge(272, bz, 275, false, skip ? 205 : 0, skip ? 335 : 0);
  }
  // Atlantic Reef Bridges to Emerald Key (x: 560..900)
  for (const eb of EAST_BRIDGE_Z_LINES) {
    buildSpanBridge(730, eb, 345, false);
  }
  // Overseas Highway Bridges (Cape Vice -> Key Largo -> Seven Mile -> Marathon -> Bahia Honda -> Key West)
  buildSpanBridge(440, 1340, 290, true); // Cape Vice South Connector (z: 1195..1485)
  buildSpanBridge(330, 1480, 240, false); // Jewfish Bridge to Key Largo (x: 210..450)
  buildSpanBridge(-360, 1615, 150, true); // Seven Mile Bridge Southbound (z: 1540..1690)
  buildSpanBridge(-470, 1680, 240, false); // Seven Mile Bridge Westbound to Marathon (x: -590..-350)
  buildSpanBridge(-960, 1805, 130, true); // Bahia Honda Bridge Southbound (z: 1740..1870)
  buildSpanBridge(-1090, 1860, 280, false); // Bahia Honda Bridge Westbound to Key West (x: -1230..-950)

  // 4. Shared PBR Materials for Buildings & Neon
  const skyscraperMat = new THREE.MeshStandardMaterial({
    map: textures.skyscraperGlassMap,
    emissiveMap: textures.skyscraperEmissiveMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.55,
    roughness: 0.16,
    metalness: 0.78,
  });

  const artDecoMat = new THREE.MeshStandardMaterial({
    map: textures.artDecoMap,
    roughness: 0.52,
    metalness: 0.12,
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.85,
    metalness: 0.08,
  });

  const neonColors = [0xf43f5e, 0x38bdf8, 0xfbbf24, 0xc084fc, 0x2dd4bf];
  for (const nc of neonColors) {
    neonMats.push(
      new THREE.MeshStandardMaterial({
        color: nc,
        emissive: nc,
        emissiveIntensity: 2.2,
        roughness: 0.2,
      }),
    );
  }
  disposables.push(skyscraperMat, artDecoMat, concreteMat, ...neonMats);

  // Composite multi-part building builder with ground colliders
  const addCompositeBuilding = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    h: number,
    style: 'skyscraper' | 'artdeco' | 'mansion' | 'warehouse',
    neonIdx: number,
  ) => {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);
    const nMat = neonMats[neonIdx % neonMats.length];

    if (style === 'skyscraper') {
      const podiumH = Math.min(12, h * 0.2);
      const podium = new THREE.Mesh(new THREE.BoxGeometry(w, podiumH, d), concreteMat);
      podium.position.y = podiumH * 0.5;
      podium.castShadow = true;
      podium.receiveShadow = true;
      group.add(podium);

      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.88, h - podiumH, d * 0.88),
        skyscraperMat,
      );
      tower.position.y = podiumH + (h - podiumH) * 0.5;
      tower.castShadow = true;
      tower.receiveShadow = true;
      group.add(tower);

      const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 1.1, d * 0.9), nMat);
      crown.position.y = h + 0.55;
      group.add(crown);

      const penthouse = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 5, d * 0.45), concreteMat);
      penthouse.position.y = h + 3.2;
      group.add(penthouse);
    } else if (style === 'artdeco') {
      const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), artDecoMat);
      main.position.y = h * 0.5;
      main.castShadow = true;
      main.receiveShadow = true;
      group.add(main);

      const parapet = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 3.6, d * 0.72), artDecoMat);
      parapet.position.y = h + 1.8;
      group.add(parapet);

      const neonTrim = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, 0.65, d * 1.02), nMat);
      neonTrim.position.y = h * 0.82;
      group.add(neonTrim);

      const canopy = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.5, 4.2), nMat);
      canopy.position.set(0, 4.5, d * 0.5 + 1.8);
      group.add(canopy);
    } else if (style === 'mansion') {
      const villaMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });
      const roofMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 });
      disposables.push(villaMat, roofMat);

      const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), villaMat);
      base.position.y = h * 0.5;
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 4.5, 4), roofMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = h + 2.25;
      group.add(roof);

      const pool = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.65, 0.25, 8),
        new THREE.MeshPhysicalMaterial({
          color: 0x06b6d4,
          roughness: 0.08,
          clearcoat: 1.0,
          emissive: 0x0891b2,
          emissiveIntensity: 0.35,
        }),
      );
      pool.position.set(0, 0.14, d * 0.5 + 6);
      group.add(pool);
    } else {
      const wh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), concreteMat);
      wh.position.y = h * 0.5;
      wh.castShadow = true;
      wh.receiveShadow = true;
      group.add(wh);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(w * 1.01, 0.8, d * 1.01), nMat);
      trim.position.y = h - 1.2;
      group.add(trim);
    }

    scene.add(group);
    colliders.push({
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5,
      height: h,
    });
  };

  // Populate Core Vice City Blocks
  const mainlandXBlocks = [-640, -460, -260, -60];
  const mainlandZBlocks = [-560, -350, -150, 40, 240, 430];

  let bSeed = 17;
  const rand = () => {
    bSeed = (bSeed * 16807) % 2147483647;
    return (bSeed - 1) / 2147483646;
  };

  for (const bx of mainlandXBlocks) {
    for (const bz of mainlandZBlocks) {
      if (Math.abs(bx + 325) < 40 && Math.abs(bz + 200) < 40) continue;
      if (bx <= -450 && bz <= -340) continue;
      if (bx === -260 && bz === -560) continue;

      const isPort = bz >= 200;
      const isWynwood = bx <= -450 && !isPort;
      const isDowntown = bx > -450 && bx < 100 && bz > -300 && bz < 180;

      if (isPort) {
        const contColors = [0xe11d48, 0x0284c7, 0xf59e0b, 0x059669, 0x64748b];
        for (let s = -1; s <= 1; s += 2) {
          const stackH = 1 + Math.floor(rand() * 3);
          const cw = 16;
          const cd = 32;
          const ox = bx + s * 22;
          const oz = bz + (rand() - 0.5) * 28;
          for (let layer = 0; layer < stackH; layer++) {
            const cMat = new THREE.MeshStandardMaterial({
              map: textures.containerMap,
              color: contColors[Math.floor(rand() * contColors.length)],
              roughness: 0.62,
              metalness: 0.35,
            });
            const cMesh = new THREE.Mesh(new THREE.BoxGeometry(cw, 6.2, cd), cMat);
            cMesh.position.set(ox, 3.1 + layer * 6.2, oz);
            cMesh.castShadow = true;
            cMesh.receiveShadow = true;
            scene.add(cMesh);
            disposables.push(cMat);
          }
          colliders.push({
            minX: ox - cw * 0.5,
            maxX: ox + cw * 0.5,
            minZ: oz - cd * 0.5,
            maxZ: oz + cd * 0.5,
            height: stackH * 6.2,
          });
        }
      } else if (isDowntown) {
        const w = 44 + rand() * 24;
        const d = 44 + rand() * 24;
        const h = 48 + rand() * 78;
        addCompositeBuilding(bx, bz, w, d, h, 'skyscraper', Math.floor(rand() * 10));
      } else if (isWynwood) {
        const w = 42 + rand() * 18;
        const d = 38 + rand() * 22;
        const h = 14 + rand() * 18;
        addCompositeBuilding(bx, bz, w, d, h, 'warehouse', Math.floor(rand() * 10));
      } else {
        addCompositeBuilding(bx, bz, 36, 30, 12 + rand() * 6, 'mansion', Math.floor(rand() * 10));
      }
    }
  }

  // Starfish & Venetian North Island Estates
  for (const sz of [-115, 165, -460, -840]) {
    addCompositeBuilding(270, sz, 44, 32, 14, 'mansion', 2);
  }

  // Ocean Beach Art Deco Strip + North Coral Keys + Cape Vice (x = 500)
  for (const obz of [-1640, -1320, -950, -730, -540, -350, -150, 40, 240, 430, 630, 860]) {
    addCompositeBuilding(
      500,
      obz,
      46,
      54,
      18 + rand() * 26,
      'artdeco',
      Math.floor(rand() * neonMats.length),
    );
  }

  // Emerald Key Barrier Island Luxury Resorts & Mansions (x = 990)
  for (const ekz of [-350, -145, 40, 240, 430]) {
    if (Math.abs(ekz + 220) < 40) continue;
    addCompositeBuilding(
      990,
      ekz,
      48,
      52,
      ekz < 0 ? 44 + rand() * 28 : 16 + rand() * 12,
      ekz < 0 ? 'skyscraper' : 'mansion',
      Math.floor(rand() * neonMats.length),
    );
  }

  // Port Gellhorn Gulf City District (Motel, Pawn & Gun Strip, Police HQ, Gulf Warehouses)
  for (const gx of [-1860, -1610, -1320]) {
    for (const gz of [-1650, -1240, -1040]) {
      if (Math.abs(gx + 1340) < 55 && Math.abs(gz + 1580) < 85) continue;
      const style = gz < -1500 ? 'artdeco' : gz > -1150 ? 'warehouse' : 'mansion';
      addCompositeBuilding(gx, gz, 46, 38, 14 + rand() * 14, style, Math.floor(rand() * 8));
    }
  }

  // Ambrosia Allied Crystal Sugar Refinery (Lake Leonida East Shore x = -60..-100, z = -1640..-1280)
  addCompositeBuilding(-75, -1620, 56, 48, 26, 'warehouse', 2);
  addCompositeBuilding(-75, -1320, 54, 44, 22, 'warehouse', 1);
  for (const sz of [-1520, -1440, -1380]) {
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 34, 16), concreteMat);
    silo.position.set(-95, 17, sz);
    silo.castShadow = true;
    scene.add(silo);
    colliders.push({ minX: -106, maxX: -84, minZ: sz - 11, maxZ: sz + 11, height: 34 });
  }

  // Mount Kalaga Ranger Station (x = -560, z = -1870)
  addCompositeBuilding(-615, -1865, 28, 22, 11, 'mansion', 3);

  // Grassrivers Outposts
  addCompositeBuilding(-1060, -340, 34, 28, 12, 'warehouse', 3);
  addCompositeBuilding(-1340, -580, 32, 28, 11, 'warehouse', 2);
  addCompositeBuilding(-1620, -240, 34, 28, 12, 'warehouse', 1);
  addCompositeBuilding(-1060, 240, 30, 26, 10, 'mansion', 4);

  // Leonida Keys Tropical Villas (Key Largo, Marathon Key, Key West)
  addCompositeBuilding(-240, 1435, 38, 28, 12, 'mansion', 4);
  addCompositeBuilding(-40, 1435, 42, 30, 14, 'artdeco', 0);
  addCompositeBuilding(-760, 1640, 38, 28, 12, 'mansion', 1);
  addCompositeBuilding(-1640, 1800, 40, 30, 13, 'artdeco', 2);
  addCompositeBuilding(-1460, 1800, 38, 28, 12, 'mansion', 3);

  // 5. Stunt Ramps
  const rampMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.4,
    metalness: 0.45,
  });
  const rampStripeMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.3,
  });
  disposables.push(rampMat, rampStripeMat);

  for (const r of STUNT_RAMPS) {
    const rShape = new THREE.Shape();
    rShape.moveTo(0, 0);
    rShape.lineTo(r.length, 0);
    rShape.lineTo(r.length, r.height);
    rShape.closePath();

    const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: r.width, bevelEnabled: false });
    rGeo.translate(-r.length * 0.5, 0, -r.width * 0.5);
    rGeo.rotateY(-Math.PI / 2);

    const rampMesh = new THREE.Mesh(rGeo, rampMat);
    rampMesh.position.set(r.x, 0, r.z);
    rampMesh.rotation.y = r.rotY;
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    scene.add(rampMesh);

    const lip = new THREE.Mesh(new THREE.BoxGeometry(r.width, 0.3, 0.5), rampStripeMat);
    lip.position.set(0, r.height, r.length * 0.5 - 0.25);
    rampMesh.add(lip);
    disposables.push(rGeo);
  }

  // 6. InstancedMesh Palm, Pine & Cypress Trees across State of Leonida
  const palmPositions: Array<[number, number]> = [];
  // Ocean Beach & Coral Keys Strip
  for (let z = -1750; z <= 1120; z += 56) {
    palmPositions.push([582, z], [418, z]);
  }
  // Emerald Key
  for (let z = -500; z <= 500; z += 56) {
    palmPositions.push([1120, z], [875, z]);
  }
  // Starfish & Venetian Islands
  for (let x = 210; x <= 330; x += 44) {
    palmPositions.push([x, -74], [x, 126], [x, -495], [x, -875]);
  }
  // Downtown Boulevards
  for (let z = -1020; z <= 640; z += 85) {
    palmPositions.push([-376, z], [24, z]);
  }
  // Grassrivers Dense Cypress Wetlands (skipping bayous & roads)
  for (let ex = -1850; ex <= -800; ex += 95) {
    for (let ez = -820; ez <= 620; ez += 105) {
      if (ROAD_X.some((rx) => Math.abs(ex - rx) < 28)) continue;
      if (ROAD_Z.some((rz) => Math.abs(ez - rz) < 28)) continue;
      if (isWaterCoordinate(ex, ez)) continue;
      palmPositions.push([ex + ((ez * 7) % 16), ez + ((ex * 5) % 16)]);
    }
  }
  // Mount Kalaga Pine Forest & Lake Leonida Rim
  for (let kx = -1100; kx <= 80; kx += 78) {
    for (let kz = -2020; kz <= -1750; kz += 78) {
      if (Math.abs(kz + 1820) < 24 || Math.abs(kx + 560) < 35) continue;
      palmPositions.push([kx, kz]);
    }
  }
  // Leonida Keys Tropical Palms
  for (const isl of LEONIDA_KEYS_ISLANDS) {
    for (let px = isl.minX + 35; px <= isl.maxX - 35; px += 52) {
      palmPositions.push([px, isl.maxZ - 26]);
    }
  }

  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.38, 8.5, 7);
  trunkGeo.translate(0, 4.25, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5c3e, roughness: 0.9 });

  const crownGeo = new THREE.ConeGeometry(3.4, 2.2, 7);
  crownGeo.translate(0, 8.8, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, palmPositions.length);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, palmPositions.length);
  trunkInst.castShadow = true;
  crownInst.castShadow = true;

  const dummy = new THREE.Object3D();
  const cVar = new THREE.Color();
  palmPositions.forEach(([px, pz], idx) => {
    const baseY = Math.max(0, getSurfaceHeightAt(px, pz));
    const scale = 0.85 + (idx % 5) * 0.08;
    dummy.position.set(px, baseY, pz);
    dummy.rotation.set(((idx % 3) - 1) * 0.04, idx * 1.1, (((idx + 1) % 3) - 1) * 0.04);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    crownInst.setMatrixAt(idx, dummy.matrix);

    cVar.setHSL(0.35 + (idx % 4) * 0.015, 0.58, 0.34 + (idx % 3) * 0.04);
    crownInst.setColorAt(idx, cVar);
  });
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  scene.add(trunkInst, crownInst);
  disposables.push(trunkGeo, trunkMat, crownGeo, crownMat);

  // 7. InstancedMesh Streetlamps with Emissive Bulbs
  const lampPositions: Array<[number, number]> = [];
  for (let z = -1700; z <= 1000; z += 110) {
    lampPositions.push([454, z], [-174, z], [26, z]);
  }
  for (let z = -480; z <= 480; z += 110) {
    lampPositions.push([914, z], [-946, z]);
  }
  for (let z = -1760; z <= -960; z += 120) {
    lampPositions.push([-1446, z], [-1746, z]);
  }
  for (let x = -340; x <= 200; x += 105) {
    lampPositions.push([x, 1466]);
  }
  for (let x = -1760; x <= -1260; x += 105) {
    lampPositions.push([x, 1846]);
  }

  const poleGeo = new THREE.CylinderGeometry(0.1, 0.14, 6.2, 6);
  poleGeo.translate(0, 3.1, 0);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.35 });

  const bulbGeo = new THREE.BoxGeometry(0.9, 0.25, 0.45);
  bulbGeo.translate(0, 6.2, 0);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 2.0,
  });

  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
  const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, lampPositions.length);
  lampPositions.forEach(([lx, lz], idx) => {
    dummy.position.set(lx, 0, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);
    bulbInst.setMatrixAt(idx, dummy.matrix);
  });
  poleInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();
  scene.add(poleInst, bulbInst);
  disposables.push(poleGeo, poleMat, bulbGeo, bulbMat);

  // 8. Destructible Street Props (Hydrants, Cones, Neon Barriers)
  const propGeo = new THREE.CylinderGeometry(0.32, 0.36, 1.15, 10);
  const propMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.35,
    roughness: 0.4,
  });
  disposables.push(propGeo, propMat);

  for (let i = 0; i < 42; i++) {
    const px = ROAD_X[i % ROAD_X.length] + (i % 2 === 0 ? 12.5 : -12.5);
    const pz = -420 + (i * 27) % 840;
    if (isWaterCoordinate(px, pz)) continue;
    const mesh = new THREE.Mesh(propGeo, propMat);
    mesh.position.set(px, 0.58, pz);
    mesh.castShadow = true;
    scene.add(mesh);
    destructibles.push({
      id: `prop_${i}`,
      mesh,
      x: px,
      z: pz,
      radius: 0.55,
      broken: false,
      vx: 0,
      vy: 0,
      vz: 0,
    });
  }

  // 9. Airfields, Army Base, Lighthouses, Southernmost Monument & Helipads
  const militaryWallMat = new THREE.MeshStandardMaterial({
    color: 0x3f4d36,
    roughness: 0.85,
    metalness: 0.15,
  });
  const bunkerConcreteMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.82,
    metalness: 0.12,
  });
  const runwayAsphaltMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.72,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const stripeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.5,
  });
  const padYellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 0.9,
    roughness: 0.35,
  });
  const alertRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 2.2,
  });
  disposables.push(
    militaryWallMat,
    bunkerConcreteMat,
    runwayAsphaltMat,
    stripeWhiteMat,
    padYellowMat,
    alertRedMat,
  );

  // 9A. North Bay Executive Airfield Runway
  const execRunway = new THREE.Mesh(new THREE.PlaneGeometry(34, 160), runwayAsphaltMat);
  execRunway.rotation.x = -Math.PI / 2;
  execRunway.position.set(-260, 0.05, -560);
  execRunway.receiveShadow = true;
  scene.add(execRunway);
  for (let sz = -620; sz <= -500; sz += 18) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 8), stripeWhiteMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(-260, 0.06, sz);
    scene.add(dash);
  }
  addCompositeBuilding(-302, -555, 28, 34, 12, 'warehouse', 1);

  // 9B. Fort Leonida Army Base Runway, Hangars, Bunker, Radar & Perimeter
  const armyRunway = new THREE.Mesh(new THREE.PlaneGeometry(290, 32), runwayAsphaltMat);
  armyRunway.rotation.x = -Math.PI / 2;
  armyRunway.position.set(-555, 0.05, -560);
  armyRunway.receiveShadow = true;
  scene.add(armyRunway);
  for (let sx = -685; sx <= -425; sx += 22) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.2), stripeWhiteMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(sx, 0.06, -560);
    scene.add(dash);
  }

  for (const hx of [-660, -595]) {
    const hWidth = 36;
    const hDepth = 30;
    const hHeight = 13;
    const hangar = new THREE.Mesh(new THREE.BoxGeometry(hWidth, hHeight, hDepth), militaryWallMat);
    hangar.position.set(hx, hHeight * 0.5, -395);
    hangar.castShadow = true;
    hangar.receiveShadow = true;
    scene.add(hangar);
    const roof = new THREE.Mesh(
      new THREE.CylinderGeometry(hWidth * 0.5, hWidth * 0.5, hDepth, 12, 1, false, 0, Math.PI),
      bunkerConcreteMat,
    );
    roof.rotation.z = Math.PI / 2;
    roof.rotation.y = Math.PI / 2;
    roof.position.set(hx, hHeight, -395);
    scene.add(roof);
    colliders.push({
      minX: hx - hWidth * 0.5,
      maxX: hx + hWidth * 0.5,
      minZ: -395 - hDepth * 0.5,
      maxZ: -395 + hDepth * 0.5,
      height: hHeight,
    });
  }

  const bunker = new THREE.Mesh(new THREE.BoxGeometry(44, 10, 26), bunkerConcreteMat);
  bunker.position.set(-645, 5, -495);
  bunker.castShadow = true;
  bunker.receiveShadow = true;
  scene.add(bunker);
  colliders.push({ minX: -667, maxX: -623, minZ: -508, maxZ: -482, height: 10 });

  const atcBase = new THREE.Mesh(new THREE.BoxGeometry(12, 24, 12), bunkerConcreteMat);
  atcBase.position.set(-485, 12, -390);
  atcBase.castShadow = true;
  scene.add(atcBase);
  const atcCab = new THREE.Mesh(new THREE.BoxGeometry(16, 5, 16), skyscraperMat);
  atcCab.position.set(-485, 26.5, -390);
  scene.add(atcCab);
  const radarPivot = new THREE.Group();
  radarPivot.position.set(-485, 31, -390);
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(9, 1.4, 0.7), padYellowMat);
  radarPivot.add(radarBar);
  scene.add(radarPivot);
  radarDishes.push(radarPivot);
  colliders.push({ minX: -492, maxX: -478, minZ: -397, maxZ: -383, height: 29 });

  const addFenceWall = (x1: number, z1: number, x2: number, z2: number) => {
    const cx = (x1 + x2) * 0.5;
    const cz = (z1 + z2) * 0.5;
    const wx = Math.max(2, Math.abs(x2 - x1));
    const wz = Math.max(2, Math.abs(z2 - z1));
    const wall = new THREE.Mesh(new THREE.BoxGeometry(wx, 4.2, wz), bunkerConcreteMat);
    wall.position.set(cx, 2.1, cz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    scene.add(wall);
    colliders.push({
      minX: cx - wx * 0.5,
      maxX: cx + wx * 0.5,
      minZ: cz - wz * 0.5,
      maxZ: cz + wz * 0.5,
      height: 4.2,
    });
  };

  addFenceWall(ARMY_BASE_BOUNDS.minX, ARMY_BASE_BOUNDS.minZ, ARMY_BASE_BOUNDS.maxX, ARMY_BASE_BOUNDS.minZ);
  addFenceWall(ARMY_BASE_BOUNDS.minX, ARMY_BASE_BOUNDS.minZ, ARMY_BASE_BOUNDS.minX, ARMY_BASE_BOUNDS.maxZ);
  addFenceWall(ARMY_BASE_BOUNDS.maxX, ARMY_BASE_BOUNDS.minZ, ARMY_BASE_BOUNDS.maxX, -478);
  addFenceWall(ARMY_BASE_BOUNDS.maxX, -442, ARMY_BASE_BOUNDS.maxX, ARMY_BASE_BOUNDS.maxZ);
  addFenceWall(ARMY_BASE_BOUNDS.minX, ARMY_BASE_BOUNDS.maxZ, -578, ARMY_BASE_BOUNDS.maxZ);
  addFenceWall(-542, ARMY_BASE_BOUNDS.maxZ, ARMY_BASE_BOUNDS.maxX, ARMY_BASE_BOUNDS.maxZ);

  const watchSpots: Array<[number, number]> = [
    [ARMY_BASE_BOUNDS.minX + 6, ARMY_BASE_BOUNDS.minZ + 6],
    [ARMY_BASE_BOUNDS.maxX - 6, ARMY_BASE_BOUNDS.minZ + 6],
    [ARMY_BASE_BOUNDS.minX + 6, ARMY_BASE_BOUNDS.maxZ - 6],
    [ARMY_BASE_BOUNDS.maxX - 6, ARMY_BASE_BOUNDS.maxZ - 6],
  ];
  for (const [wx, wz] of watchSpots) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(5, 14, 5), militaryWallMat);
    tower.position.set(wx, 7, wz);
    tower.castShadow = true;
    scene.add(tower);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), alertRedMat);
    beacon.position.set(wx, 14.6, wz);
    scene.add(beacon);
    colliders.push({ minX: wx - 2.5, maxX: wx + 2.5, minZ: wz - 2.5, maxZ: wz + 2.5, height: 14 });
  }

  for (const [gx, gz] of [
    [ARMY_BASE_BOUNDS.maxX, -478],
    [ARMY_BASE_BOUNDS.maxX, -442],
    [-578, ARMY_BASE_BOUNDS.maxZ],
    [-542, ARMY_BASE_BOUNDS.maxZ],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.5, 1.4), alertRedMat);
    post.position.set(gx, 2.75, gz);
    scene.add(post);
  }

  // 9C. Vice International Airport (Dual Runways, Concourse, Tower)
  for (const rz of [920, 1120]) {
    const intlRunway = new THREE.Mesh(new THREE.PlaneGeometry(720, 42), runwayAsphaltMat);
    intlRunway.rotation.x = -Math.PI / 2;
    intlRunway.position.set(-280, 0.05, rz);
    intlRunway.receiveShadow = true;
    scene.add(intlRunway);
    for (let sx = -610; sx <= 50; sx += 28) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.4), stripeWhiteMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(sx, 0.06, rz);
      scene.add(dash);
    }
  }
  const terminalMain = new THREE.Mesh(new THREE.BoxGeometry(200, 16, 44), skyscraperMat);
  terminalMain.position.set(-280, 8, 790);
  terminalMain.castShadow = true;
  terminalMain.receiveShadow = true;
  scene.add(terminalMain);
  const terminalTrim = new THREE.Mesh(new THREE.BoxGeometry(204, 1.2, 46), neonMats[1]);
  terminalTrim.position.set(-280, 15.8, 790);
  scene.add(terminalTrim);
  colliders.push({ minX: -380, maxX: -180, minZ: 768, maxZ: 812, height: 16 });

  const intlTower = new THREE.Mesh(new THREE.BoxGeometry(14, 38, 14), bunkerConcreteMat);
  intlTower.position.set(-415, 19, 795);
  intlTower.castShadow = true;
  scene.add(intlTower);
  const intlCab = new THREE.Mesh(new THREE.BoxGeometry(20, 6, 20), skyscraperMat);
  intlCab.position.set(-415, 41, 795);
  scene.add(intlCab);
  colliders.push({ minX: -425, maxX: -405, minZ: 785, maxZ: 805, height: 44 });

  // 9D. Port Gellhorn Airstrip & Key West Island Airstrip
  const gellhornRunway = new THREE.Mesh(new THREE.PlaneGeometry(290, 32), runwayAsphaltMat);
  gellhornRunway.rotation.x = -Math.PI / 2;
  gellhornRunway.position.set(-1620, 0.05, -1340);
  gellhornRunway.receiveShadow = true;
  scene.add(gellhornRunway);
  for (let sx = -1745; sx <= -1495; sx += 24) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.2), stripeWhiteMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(sx, 0.06, -1340);
    scene.add(dash);
  }

  const keyWestRunway = new THREE.Mesh(new THREE.PlaneGeometry(360, 32), runwayAsphaltMat);
  keyWestRunway.rotation.x = -Math.PI / 2;
  keyWestRunway.position.set(-1580, 0.05, 1925);
  keyWestRunway.receiveShadow = true;
  scene.add(keyWestRunway);
  for (let sx = -1735; sx <= -1425; sx += 24) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.2), stripeWhiteMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(sx, 0.06, 1925);
    scene.add(dash);
  }

  // 9E. Cape Vice Lighthouse & Key West Southernmost Striped Buoy Monument
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(5, 7, 28, 14), stripeWhiteMat);
  lhBase.position.set(560, 14, 1110);
  lhBase.castShadow = true;
  scene.add(lhBase);
  const lhBeacon = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 12), alertRedMat);
  lhBeacon.position.set(560, 30, 1110);
  scene.add(lhBeacon);
  colliders.push({ minX: 553, maxX: 567, minZ: 1103, maxZ: 1117, height: 32 });

  const buoyBase = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.2, 11, 14), alertRedMat);
  buoyBase.position.set(-1540, 5.5, 1968);
  buoyBase.castShadow = true;
  const buoyCap = new THREE.Mesh(new THREE.SphereGeometry(3.8, 14, 10), padYellowMat);
  buoyCap.position.set(-1540, 11, 1968);
  scene.add(buoyBase, buoyCap);
  colliders.push({ minX: -1546, maxX: -1534, minZ: 1962, maxZ: 1974, height: 15 });

  // 9F. All 11 Helipads
  const padBaseGeo = new THREE.CylinderGeometry(11.5, 12.2, 0.22, 24);
  const padRingGeo = new THREE.RingGeometry(9.2, 10.4, 24);
  padRingGeo.rotateX(-Math.PI / 2);
  const hSideGeo = new THREE.PlaneGeometry(1.5, 9.2);
  hSideGeo.rotateX(-Math.PI / 2);
  const hCrossGeo = new THREE.PlaneGeometry(5.6, 1.5);
  hCrossGeo.rotateX(-Math.PI / 2);
  disposables.push(padBaseGeo, padRingGeo, hSideGeo, hCrossGeo);

  for (const pad of HELIPADS) {
    const grp = new THREE.Group();
    grp.position.set(pad.x, 0.08, pad.z);

    const base = new THREE.Mesh(padBaseGeo, bunkerConcreteMat);
    base.receiveShadow = true;
    grp.add(base);

    const ring = new THREE.Mesh(padRingGeo, padYellowMat);
    ring.position.y = 0.13;
    grp.add(ring);

    const hLeft = new THREE.Mesh(hSideGeo, padYellowMat);
    hLeft.position.set(-2.6, 0.14, 0);
    const hRight = new THREE.Mesh(hSideGeo, padYellowMat);
    hRight.position.set(2.6, 0.14, 0);
    const hCross = new THREE.Mesh(hCrossGeo, padYellowMat);
    hCross.position.set(0, 0.14, 0);
    grp.add(hLeft, hRight, hCross);

    scene.add(grp);
  }

  // 10. Enterable Building Exterior Portals, Transit Station Shelters & 3D Interior Rooms
  const exitGlowMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 2.0,
    roughness: 0.25,
  });
  const furnitureDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.2 });
  const furnitureWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 });
  const furnitureSteelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.75 });
  const ceilingWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe2e8f0,
    emissiveIntensity: 1.4,
  });
  const stationSignMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 1.6,
  });
  const portalRingGeo = new THREE.RingGeometry(1.05, 1.45, 24);
  portalRingGeo.rotateX(-Math.PI / 2);
  const pickupDiamondGeo = new THREE.OctahedronGeometry(0.45, 0);
  disposables.push(
    exitGlowMat,
    furnitureDarkMat,
    furnitureWoodMat,
    furnitureSteelMat,
    ceilingWhiteMat,
    stationSignMat,
    portalRingGeo,
    pickupDiamondGeo,
  );

  // 10A. Ground Bus & Taxi Transit Station Signs / Shelters
  for (const st of TRANSIT_STATIONS) {
    if (!st.kinds.includes('bus') && !st.kinds.includes('taxi')) continue;
    const stGroup = new THREE.Group();
    stGroup.position.set(st.x + 12.2, 0, st.z);

    const shelterRoofGeo = new THREE.BoxGeometry(2.2, 0.16, 4.8);
    const shelterRoof = new THREE.Mesh(shelterRoofGeo, furnitureSteelMat);
    shelterRoof.position.y = 2.65;
    stGroup.add(shelterRoof);

    const beaconGeo = new THREE.BoxGeometry(0.45, 0.75, 0.45);
    const beacon = new THREE.Mesh(beaconGeo, stationSignMat);
    beacon.position.set(0, 3.1, 2.1);
    stGroup.add(beacon);

    const poleGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.7, 8);
    for (const pz of [-2.1, 2.1]) {
      const pole = new THREE.Mesh(poleGeo, furnitureSteelMat);
      pole.position.set(-0.7, 1.35, pz);
      stGroup.add(pole);
    }
    scene.add(stGroup);
    disposables.push(shelterRoofGeo, beaconGeo, poleGeo);
  }

  // 10B. Enterable Building Exterior Portals + Complete Furnished 3D Interiors
  for (const b of ENTERABLE_BUILDINGS) {
    const accentMat = new THREE.MeshStandardMaterial({
      color: b.accentColor,
      emissive: b.accentColor,
      emissiveIntensity: 1.8,
      roughness: 0.25,
    });
    const wallMat = new THREE.MeshStandardMaterial({ color: b.wallColor, roughness: 0.75, metalness: 0.08 });
    const floorMat = new THREE.MeshStandardMaterial({ color: b.floorColor, roughness: 0.55, metalness: 0.12 });
    disposables.push(accentMat, wallMat, floorMat);

    // Exterior Glowing Doorway Vestibule
    const doorGroup = new THREE.Group();
    doorGroup.position.set(b.doorX, 0, b.doorZ);
    doorGroup.rotation.y = b.doorYaw;

    const framePostGeo = new THREE.BoxGeometry(0.28, 3.2, 0.35);
    const leftPost = new THREE.Mesh(framePostGeo, accentMat);
    leftPost.position.set(-1.35, 1.6, 0);
    const rightPost = new THREE.Mesh(framePostGeo, accentMat);
    rightPost.position.set(1.35, 1.6, 0);
    const lintelGeo = new THREE.BoxGeometry(3.0, 0.36, 0.42);
    const lintel = new THREE.Mesh(lintelGeo, accentMat);
    lintel.position.set(0, 3.3, 0);
    const extRing = new THREE.Mesh(portalRingGeo, exitGlowMat);
    extRing.position.set(0, 0.08, 1.0);
    doorGroup.add(leftPost, rightPost, lintel, extRing);
    scene.add(doorGroup);
    disposables.push(framePostGeo, lintelGeo);

    // 3D Interior Room Shell at (b.interiorX, 0, b.interiorZ)
    const ix = b.interiorX;
    const iz = b.interiorZ;
    const hw = b.width * 0.5;
    const hd = b.depth * 0.5;
    const ih = b.height;
    const roomColliders: StaticCollider[] = [];

    const floorGeo = new THREE.BoxGeometry(b.width, 0.4, b.depth);
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.set(ix, -0.2, iz);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const ceilGeo = new THREE.BoxGeometry(b.width, 0.35, b.depth);
    const ceilMesh = new THREE.Mesh(ceilGeo, wallMat);
    ceilMesh.position.set(ix, ih + 0.18, iz);
    scene.add(ceilMesh);

    const lightBarGeo = new THREE.BoxGeometry(b.width * 0.55, 0.12, 1.1);
    const lightBar1 = new THREE.Mesh(lightBarGeo, ceilingWhiteMat);
    lightBar1.position.set(ix, ih - 0.08, iz - hd * 0.3);
    const lightBar2 = new THREE.Mesh(lightBarGeo, ceilingWhiteMat);
    lightBar2.position.set(ix, ih - 0.08, iz + hd * 0.3);
    scene.add(lightBar1, lightBar2);

    const wallBackGeo = new THREE.BoxGeometry(b.width, ih, 0.45);
    const wallSideGeo = new THREE.BoxGeometry(0.45, ih, b.depth);
    const northWall = new THREE.Mesh(wallBackGeo, wallMat);
    northWall.position.set(ix, ih * 0.5, iz - hd);
    const southWall = new THREE.Mesh(wallBackGeo, wallMat);
    southWall.position.set(ix, ih * 0.5, iz + hd);
    const westWall = new THREE.Mesh(wallSideGeo, wallMat);
    westWall.position.set(ix - hw, ih * 0.5, iz);
    const eastWall = new THREE.Mesh(wallSideGeo, wallMat);
    eastWall.position.set(ix + hw, ih * 0.5, iz);
    scene.add(northWall, southWall, westWall, eastWall);

    // Trim neon band around perimeter
    const trimBandGeo = new THREE.BoxGeometry(b.width - 0.6, 0.14, 0.14);
    const trimN = new THREE.Mesh(trimBandGeo, accentMat);
    trimN.position.set(ix, ih - 0.55, iz - hd + 0.3);
    scene.add(trimN);
    disposables.push(floorGeo, ceilGeo, lightBarGeo, wallBackGeo, wallSideGeo, trimBandGeo);

    // Helper to add furnished room prop + collider
    const addRoomProp = (
      px: number,
      pz: number,
      pw: number,
      ph: number,
      pd: number,
      mat: THREE.Material,
      withCollider = true,
    ) => {
      const geo = new THREE.BoxGeometry(pw, ph, pd);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(ix + px, ph * 0.5, iz + pz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      disposables.push(geo);
      if (withCollider) {
        roomColliders.push({
          minX: ix + px - pw * 0.5,
          maxX: ix + px + pw * 0.5,
          minZ: iz + pz - pd * 0.5,
          maxZ: iz + pz + pd * 0.5,
          height: ph,
        });
      }
    };

    // Style-specific interior furnishing
    if (b.style === 'penthouse') {
      addRoomProp(-4.5, -2.5, 6.2, 0.85, 2.2, furnitureDarkMat); // Sofa
      addRoomProp(-4.5, 0.8, 3.2, 0.5, 1.6, furnitureSteelMat); // Coffee table
      addRoomProp(5.2, -3.5, 5.5, 1.05, 1.8, furnitureWoodMat); // Bar island
      addRoomProp(-4.5, -hd + 0.7, 5.8, 2.6, 0.25, accentMat, false); // TV / neon art wall
    } else if (b.style === 'loft') {
      addRoomProp(0, -1.5, 4.8, 0.95, 2.4, furnitureSteelMat); // Tactical map table
      addRoomProp(-6.5, -5.5, 3.2, 2.4, 1.2, furnitureDarkMat); // Armory locker
      addRoomProp(6.2, 1.5, 4.2, 0.85, 2.0, furnitureDarkMat); // Lounge sofa
    } else if (b.style === 'club') {
      addRoomProp(0, -hd + 3.2, 7.0, 1.25, 2.2, furnitureDarkMat); // DJ Booth
      addRoomProp(-9.5, -2.0, 2.4, 1.15, 7.5, furnitureWoodMat); // VIP Bar
      addRoomProp(9.5, -2.0, 2.2, 0.9, 6.5, furnitureDarkMat); // VIP Booth seating
      addRoomProp(0, 1.2, 8.2, 0.08, 6.4, accentMat, false); // Glowing dance floor
    } else if (b.style === 'police') {
      addRoomProp(0, -2.2, 9.5, 1.15, 1.6, furnitureSteelMat); // Precinct front desk
      addRoomProp(-7.8, -5.8, 4.5, 2.8, 2.8, furnitureDarkMat); // Evidence vault
      addRoomProp(7.8, -5.8, 4.5, 2.8, 2.8, furnitureSteelMat); // Armory cages
    } else if (b.style === 'airport') {
      addRoomProp(-7.0, -5.2, 9.0, 1.1, 2.0, furnitureSteelMat); // Check-in counter
      addRoomProp(6.8, -1.2, 7.4, 0.85, 3.2, furnitureDarkMat); // Baggage claim belt
      addRoomProp(-4.0, 2.2, 5.5, 0.65, 1.4, furnitureSteelMat); // Waiting bench
    } else if (b.style === 'pawn') {
      addRoomProp(0, -2.2, 8.2, 1.1, 1.4, furnitureWoodMat); // Pawn counter
      addRoomProp(-6.2, 1.5, 2.6, 1.0, 4.4, furnitureSteelMat); // Display case
      addRoomProp(6.4, -4.8, 2.8, 2.4, 2.2, furnitureDarkMat); // Steel safe
    } else {
      // bunker
      addRoomProp(0, -1.5, 5.4, 1.0, 3.2, accentMat); // Holo war table
      addRoomProp(-8.5, -4.5, 2.4, 2.6, 6.0, furnitureDarkMat); // Server racks
      addRoomProp(8.2, -4.5, 2.8, 1.6, 3.2, furnitureSteelMat); // Ammo crates
    }

    // Glowing Green EXIT Mat + Arch at south end of room
    const exitX = ix;
    const exitZ = iz + hd - 1.3;
    const exitPad = new THREE.Mesh(portalRingGeo, exitGlowMat);
    exitPad.position.set(exitX, 0.06, exitZ);
    const exitArchGeo = new THREE.BoxGeometry(2.8, 0.35, 0.35);
    const exitArch = new THREE.Mesh(exitArchGeo, exitGlowMat);
    exitArch.position.set(exitX, 3.1, iz + hd - 0.3);
    scene.add(exitPad, exitArch);
    disposables.push(exitArchGeo);

    // Floating Pickup Crystal inside room
    const pickupX = ix;
    const pickupZ = iz - hd * 0.42;
    const pickupRing = new THREE.Mesh(portalRingGeo, accentMat);
    pickupRing.position.set(pickupX, 0.06, pickupZ);
    const pickupMesh = new THREE.Mesh(pickupDiamondGeo, accentMat);
    pickupMesh.position.set(pickupX, 1.35, pickupZ);
    scene.add(pickupRing, pickupMesh);

    interiorZones.push({
      buildingId: b.id,
      minX: ix - hw + 0.85,
      maxX: ix + hw - 0.85,
      minZ: iz - hd + 0.85,
      maxZ: iz + hd - 0.85,
      height: ih,
      exitX,
      exitZ,
      pickupX,
      pickupZ,
      pickupMesh,
      colliders: roomColliders,
    });
  }

  return {
    colliders,
    interiorZones,
    destructibles,
    oceanUniforms,
    neonMats,
    radarDishes,
    skyscraperMat,
    roadMat,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
