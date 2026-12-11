import * as THREE from 'three';
import { ProtagonistProfile, VehicleClass } from '../types/game';

export interface CharacterRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  weaponMesh: THREE.Group;
  muzzleFlash: THREE.Mesh;
}

export interface VehicleRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  wheels: THREE.Group[];
  frontSteerPivots: THREE.Group[];
  rotors?: THREE.Object3D[];
  turretPivot?: THREE.Group;
  afterburners?: THREE.Mesh[];
  seatOffset: { x: number; y: number; z: number };
  paintMat: THREE.MeshPhysicalMaterial;
  brakeLightMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  sirenRedMat?: THREE.MeshStandardMaterial;
  sirenBlueMat?: THREE.MeshStandardMaterial;
  length: number;
  width: number;
}

// Composite 8+ part articulated protagonist / NPC rig grounded at y = 0
export function createCharacterRig(
  profile: Pick<
    ProtagonistProfile,
    'jacketColor' | 'shirtColor' | 'pantsColor' | 'skinColor' | 'hairColor' | 'id'
  >,
  contactShadowMap: THREE.Texture,
  role: 'civilian' | 'police' | 'soldier' = 'civilian',
): CharacterRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const jacketMat = new THREE.MeshStandardMaterial({
    color: profile.jacketColor,
    roughness: 0.42,
    metalness: 0.08,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: profile.shirtColor,
    roughness: 0.72,
    metalness: 0.02,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: profile.pantsColor,
    roughness: 0.85,
    metalness: 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: profile.skinColor,
    roughness: 0.55,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: profile.hairColor,
    roughness: 0.78,
    metalness: 0.1,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.35,
    metalness: 0.2,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x050811,
    roughness: 0.1,
    metalness: 0.8,
    clearcoat: 1.0,
  });

  // Contact shadow disc
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  group.add(shadowPlane);

  // Pelvis & Torso (Primary silhouette)
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.26), pantsMat);
  pelvis.position.y = 0.88;
  pelvis.castShadow = true;
  bodyGroup.add(pelvis);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 0.28), jacketMat);
  torso.position.y = 1.24;
  torso.castShadow = true;
  bodyGroup.add(torso);

  const innerShirt = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.295), shirtMat);
  innerShirt.position.y = 1.24;
  bodyGroup.add(innerShirt);

  // Gold chain / tactical collar accent
  const collarAccent = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.018, 8, 16),
    new THREE.MeshStandardMaterial({
      color: profile.id === 'lucia' ? 0xfbbf24 : 0x94a3b8,
      metalness: 0.92,
      roughness: 0.18,
    }),
  );
  collarAccent.rotation.x = Math.PI / 2.2;
  collarAccent.position.set(0, 1.48, 0.05);
  bodyGroup.add(collarAccent);

  // Head + Hair + Vice Sunglasses
  const head = new THREE.Group();
  head.position.set(0, 1.65, 0);
  bodyGroup.add(head);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.28), skinMat);
  skull.castShadow = true;
  head.add(skull);

  const hair = new THREE.Mesh(
    new THREE.BoxGeometry(0.31, profile.id === 'lucia' ? 0.22 : 0.12, 0.32),
    hairMat,
  );
  hair.position.set(0, profile.id === 'lucia' ? 0.12 : 0.14, -0.02);
  head.add(hair);

  if (profile.id === 'lucia') {
    const ponytail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.28, 8), hairMat);
    ponytail.position.set(0, 0.02, -0.18);
    ponytail.rotation.x = 0.35;
    head.add(ponytail);
  }

  const shades = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.065, 0.06), glassMat);
  shades.position.set(0, 0.03, 0.14);
  head.add(shades);

  // Police peaked cap or Army tactical helmet + chest armor vest
  if (role === 'police') {
    const capCrown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.15, 0.1, 10),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 }),
    );
    capCrown.position.set(0, 0.2, 0);
    head.add(capCrown);
    const capVisor = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.03, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.3 }),
    );
    capVisor.position.set(0, 0.15, 0.14);
    head.add(capVisor);
    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.09, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 }),
    );
    badge.position.set(0.12, 1.32, 0.15);
    bodyGroup.add(badge);
  } else if (role === 'soldier') {
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
      new THREE.MeshStandardMaterial({ color: 0x3f4d36, roughness: 0.72 }),
    );
    helmet.position.set(0, 0.11, 0);
    head.add(helmet);
    const vest = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.44, 0.33),
      new THREE.MeshStandardMaterial({ color: 0x36412d, roughness: 0.8 }),
    );
    vest.position.set(0, 1.24, 0);
    bodyGroup.add(vest);
  }

  // Articulated Arms
  const makeArm = (side: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.33, 1.46, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.15), jacketMat);
    sleeve.position.y = -0.15;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.13), skinMat);
    forearm.position.y = -0.43;
    forearm.castShadow = true;
    armPivot.add(forearm);
    bodyGroup.add(armPivot);
    return armPivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Tactical weapon attached to right hand
  const weaponMesh = new THREE.Group();
  weaponMesh.position.set(0, -0.56, 0.12);
  const gunBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.1, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 }),
  );
  gunBody.position.z = 0.08;
  weaponMesh.add(gunBody);

  const gunBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8),
    new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.92, roughness: 0.2 }),
  );
  gunBarrel.rotation.x = Math.PI / 2;
  gunBarrel.position.set(0, 0.02, 0.26);
  weaponMesh.add(gunBarrel);

  const muzzleFlash = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 }),
  );
  muzzleFlash.position.set(0, 0.02, 0.42);
  muzzleFlash.visible = false;
  weaponMesh.add(muzzleFlash);
  weaponMesh.visible = false;
  rightArm.add(weaponMesh);

  // Articulated Legs
  const makeLeg = (side: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.13, 0.82, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.72, 0.19), pantsMat);
    thigh.position.y = -0.36;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.27), shoeMat);
    shoe.position.set(0, -0.76, 0.04);
    shoe.castShadow = true;
    legPivot.add(shoe);
    bodyGroup.add(legPivot);
    return legPivot;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  return {
    group,
    bodyGroup,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    weaponMesh,
    muzzleFlash,
  };
}

// Composite 10-part procedural vehicle builder with suspension bodyPivot, steerable wheels, and contact shadow
export function createVehicleRig(
  vehicleClass: VehicleClass,
  paintColor: number,
  contactShadowMap: THREE.Texture,
): VehicleRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const isSpeedboat = vehicleClass === 'speedboat';
  const isYacht = vehicleClass === 'yacht';
  const isFerry = vehicleClass === 'ferry_ship';
  const isCargoShip = vehicleClass === 'cargo_ship';
  const isShip = isYacht || isFerry || isCargoShip;
  const isSuv = vehicleClass === 'suv';
  const isPolice = vehicleClass === 'police';
  const isTaxi = vehicleClass === 'taxi';
  const isBus = vehicleClass === 'bus';
  const isSupercar = vehicleClass === 'supercar';
  const isHelicopter = vehicleClass === 'helicopter' || vehicleClass === 'army_heli';
  const isArmyHeli = vehicleClass === 'army_heli';
  const isFighterJet = vehicleClass === 'fighter_jet';
  const isJet = vehicleClass === 'jet' || isFighterJet;
  const isPlane = vehicleClass === 'plane';
  const isMilitary = vehicleClass === 'military';
  const isTank = vehicleClass === 'tank';

  const length = isCargoShip
    ? 25.0
    : isFerry
      ? 20.5
      : isYacht
        ? 14.2
        : isJet
          ? 11.4
          : isBus
            ? 10.6
            : isHelicopter
              ? 9.4
              : isPlane
                ? 8.4
                : isTank
                  ? 6.4
                  : isSpeedboat
                    ? 6.2
                    : isMilitary || isSuv
                      ? 4.9
                      : isSupercar
                        ? 4.65
                        : 4.75;
  const width = isCargoShip
    ? 6.6
    : isFerry
      ? 5.8
      : isYacht
        ? 4.1
        : isJet
          ? 9.8
          : isPlane
            ? 9.4
            : isTank
              ? 3.35
              : isArmyHeli
                ? 3.4
                : isBus
                  ? 2.55
                  : isHelicopter
                    ? 2.4
                    : isSpeedboat
                      ? 2.25
                      : isMilitary || isSuv
                        ? 2.25
                        : 2.08;

  // Radial contact shadow beneath chassis
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 1.45, length * 1.28),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: isShip ? 0.42 : 0.65,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  // Materials with realistic PBR contrast
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paintColor,
    metalness: isTank || isArmyHeli || isFighterJet ? 0.35 : isSupercar ? 0.82 : 0.55,
    roughness: isTank || isArmyHeli || isFighterJet ? 0.62 : isSupercar ? 0.14 : 0.22,
    clearcoat: isTank || isArmyHeli ? 0.1 : 1.0,
    clearcoatRoughness: 0.08,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.72,
    metalness: 0.25,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.94,
    roughness: 0.16,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    roughness: 0.06,
    metalness: 0.18,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef3c7,
    emissiveIntensity: 1.8,
    roughness: 0.1,
  });

  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });

  const wheels: THREE.Group[] = [];
  const frontSteerPivots: THREE.Group[] = [];
  const rotors: THREE.Object3D[] = [];
  const afterburners: THREE.Mesh[] = [];

  if (isTank) {
    // Rhino Main Battle Tank: Sloped Hull + Armored Track Pods + 360° Turret & Cannon
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.05, 5.6), paintMat);
    hull.position.set(0, 1.02, 0);
    hull.castShadow = true;
    hull.receiveShadow = true;
    bodyPivot.add(hull);

    const glacis = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 1.4), paintMat);
    glacis.position.set(0, 0.92, 2.95);
    glacis.rotation.x = 0.45;
    glacis.castShadow = true;
    bodyPivot.add(glacis);

    // Armored Left & Right Caterpillar Track Pods + Road Wheels
    const trackPodGeo = new THREE.BoxGeometry(0.68, 0.95, 6.2);
    const roadWheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.72, 12);
    roadWheelGeo.rotateZ(Math.PI / 2);
    for (const sx of [-1.42, 1.42]) {
      const pod = new THREE.Mesh(trackPodGeo, trimMat);
      pod.position.set(sx, 0.56, 0);
      pod.castShadow = true;
      bodyPivot.add(pod);

      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 6.1), paintMat);
      skirt.position.set(sx + Math.sign(sx) * 0.32, 0.85, 0);
      bodyPivot.add(skirt);

      for (let wz = -2.2; wz <= 2.2; wz += 1.1) {
        const wGroup = new THREE.Group();
        wGroup.position.set(sx, 0.38, wz);
        const wMesh = new THREE.Mesh(roadWheelGeo, paintMat);
        wGroup.add(wMesh);
        group.add(wGroup);
        wheels.push(wGroup);
      }
    }

    // 360° Rotating Turret + Long 120mm Cannon
    const turretPivot = new THREE.Group();
    turretPivot.position.set(0, 1.56, -0.1);
    const turretBody = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.86, 2.85), paintMat);
    turretBody.position.set(0, 0.42, -0.2);
    turretBody.castShadow = true;
    turretPivot.add(turretBody);

    const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.28, 10), trimMat);
    cupola.position.set(-0.45, 0.96, -0.45);
    turretPivot.add(cupola);

    const gunMantlet = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.54, 0.65), trimMat);
    gunMantlet.position.set(0, 0.45, 1.35);
    turretPivot.add(gunMantlet);

    const cannonBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 4.3, 12), trimMat);
    cannonBarrel.rotation.x = Math.PI / 2;
    cannonBarrel.position.set(0, 0.46, 3.45);
    cannonBarrel.castShadow = true;
    turretPivot.add(cannonBarrel);

    const muzzleBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.36, 10), trimMat);
    muzzleBrake.rotation.x = Math.PI / 2;
    muzzleBrake.position.set(0, 0.46, 5.55);
    turretPivot.add(muzzleBrake);

    bodyPivot.add(turretPivot);

    const hlLeft = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.1), headlightMat);
    hlLeft.position.set(-0.85, 1.18, 2.95);
    const hlRight = hlLeft.clone();
    hlRight.position.x = 0.85;
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.1), brakeLightMat);
    tailBar.position.set(0, 1.2, -2.85);
    bodyPivot.add(hlLeft, hlRight, tailBar);

    return {
      group,
      bodyPivot,
      wheels,
      frontSteerPivots,
      turretPivot,
      seatOffset: { x: 0, y: 0.72, z: 0.2 },
      paintMat,
      brakeLightMat,
      headlightMat,
      length,
      width,
    };
  }

  if (isHelicopter) {
    // Helicopter Cabin (Civilian Executive OR FH-1 Hunter Army Attack Gunship)
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(isArmyHeli ? 1.45 : 1.9, 1.5, isArmyHeli ? 4.8 : 4.1),
      paintMat,
    );
    cabin.position.set(0, 1.5, 0.4);
    cabin.castShadow = true;
    bodyPivot.add(cabin);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(isArmyHeli ? 1.25 : 1.75, 1.05, isArmyHeli ? 2.4 : 1.7),
      glassMat,
    );
    canopy.position.set(0, 1.75, isArmyHeli ? 1.65 : 1.85);
    canopy.rotation.x = 0.28;
    bodyPivot.add(canopy);

    const enginePod = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.72, 2.6), trimMat);
    enginePod.position.set(0, 2.55, 0.05);
    enginePod.castShadow = true;
    bodyPivot.add(enginePod);

    const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 4.9), paintMat);
    tailBoom.position.set(0, 1.72, -3.55);
    tailBoom.castShadow = true;
    bodyPivot.add(tailBoom);

    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.9), paintMat);
    tailFin.position.set(0, 2.3, -5.75);
    tailFin.rotation.x = -0.25;
    bodyPivot.add(tailFin);

    if (isArmyHeli) {
      // Attack Gunship Stub Wings + Quad Rocket Pods + Chin Autocannon
      const stubWings = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 0.95), paintMat);
      stubWings.position.set(0, 1.62, 0.55);
      stubWings.castShadow = true;
      bodyPivot.add(stubWings);

      const podMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.4 });
      for (const sx of [-1.75, 1.75]) {
        const rocketPod = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.55, 10), podMat);
        rocketPod.rotation.x = Math.PI / 2;
        rocketPod.position.set(sx, 1.32, 0.72);
        rocketPod.castShadow = true;
        bodyPivot.add(rocketPod);

        const noseTip = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 10), brakeLightMat);
        noseTip.rotation.x = Math.PI / 2;
        noseTip.position.set(sx, 1.32, 1.5);
        bodyPivot.add(noseTip);
      }

      const chinTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.35, 10), trimMat);
      chinTurret.position.set(0, 0.65, 2.65);
      const chinGun = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 8), trimMat);
      chinGun.rotation.x = Math.PI / 2;
      chinGun.position.set(0, 0.58, 3.15);
      bodyPivot.add(chinTurret, chinGun);
    }

    // Landing skids
    for (const sx of [-0.95, 0.95]) {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.2, 8), trimMat);
      skid.rotation.x = Math.PI / 2;
      skid.position.set(sx, 0.14, 0.4);
      bodyPivot.add(skid);
      for (const sz of [-0.8, 1.3]) {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 6), trimMat);
        strut.position.set(sx * 0.85, 0.48, sz);
        strut.rotation.z = sx > 0 ? 0.25 : -0.25;
        bodyPivot.add(strut);
      }
    }

    // Main Rotor Assembly
    const mainRotorPivot = new THREE.Group();
    mainRotorPivot.name = 'mainRotor';
    mainRotorPivot.position.set(0, 3.12, 0.25);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.5, 8), chromeMat);
    mast.position.y = -0.15;
    mainRotorPivot.add(mast);

    const bladeGeo = new THREE.BoxGeometry(isArmyHeli ? 9.4 : 8.6, 0.05, 0.28);
    const blade1 = new THREE.Mesh(bladeGeo, trimMat);
    const blade2 = new THREE.Mesh(bladeGeo, trimMat);
    blade2.rotation.y = Math.PI / 2;
    mainRotorPivot.add(blade1, blade2);
    bodyPivot.add(mainRotorPivot);
    rotors.push(mainRotorPivot);

    // Tail Rotor Assembly
    const tailRotorPivot = new THREE.Group();
    tailRotorPivot.name = 'tailRotor';
    tailRotorPivot.position.set(0.22, 2.35, -5.8);
    const tailBlade1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.4, 0.15), trimMat);
    const tailBlade2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, 1.4), trimMat);
    tailRotorPivot.add(tailBlade1, tailBlade2);
    bodyPivot.add(tailRotorPivot);
    rotors.push(tailRotorPivot);

    const navLight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.14), headlightMat);
    navLight.position.set(0, 1.0, 2.55);
    bodyPivot.add(navLight);

    return {
      group,
      bodyPivot,
      wheels,
      frontSteerPivots,
      rotors,
      seatOffset: { x: 0, y: 0.7, z: 1.2 },
      paintMat,
      brakeLightMat,
      headlightMat,
      length,
      width,
    };
  }

  if (isJet || isPlane) {
    // Sleek Private / Fire Strike Fighter Jet OR Twin-Wing Prop Cruiser
    const fuselageLen = isJet ? 10.8 : 7.8;
    const fuselageRadius = isFighterJet ? 0.78 : isJet ? 0.85 : 0.72;
    const fuselage = new THREE.Mesh(
      new THREE.CylinderGeometry(fuselageRadius * 0.65, fuselageRadius, fuselageLen, 14),
      paintMat,
    );
    fuselage.rotation.x = Math.PI / 2;
    fuselage.position.set(0, 1.45, 0);
    fuselage.castShadow = true;
    bodyPivot.add(fuselage);

    const noseCone = new THREE.Mesh(
      new THREE.ConeGeometry(fuselageRadius * 0.65, isJet ? 2.6 : 1.3, 14),
      paintMat,
    );
    noseCone.rotation.x = Math.PI / 2;
    noseCone.position.set(0, 1.45, fuselageLen * 0.5 + (isJet ? 1.25 : 0.6));
    noseCone.castShadow = true;
    bodyPivot.add(noseCone);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(isFighterJet ? 0.85 : isJet ? 0.92 : 1.1, 0.72, isJet ? 2.6 : 1.7),
      glassMat,
    );
    canopy.position.set(0, 2.02, fuselageLen * 0.22);
    bodyPivot.add(canopy);

    // Swept Delta Wings or Straight Prop Wings
    const wingSpan = isFighterJet ? 9.8 : isJet ? 9.4 : 9.2;
    const wingMesh = new THREE.Mesh(
      new THREE.BoxGeometry(wingSpan, 0.16, isFighterJet ? 3.2 : isJet ? 2.4 : 1.65),
      paintMat,
    );
    wingMesh.position.set(0, isJet ? 1.35 : 1.95, isFighterJet ? -0.75 : isJet ? -0.4 : 0.4);
    wingMesh.castShadow = true;
    bodyPivot.add(wingMesh);

    if (isFighterJet) {
      // Twin Cantilevered Vertical Tail Stabilizers + Wingtip Missiles + Side Intakes
      for (const sx of [-0.95, 0.95]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.75, 1.55), paintMat);
        fin.position.set(sx, 2.35, -fuselageLen * 0.42);
        fin.rotation.z = sx > 0 ? -0.28 : 0.28;
        fin.rotation.x = -0.32;
        bodyPivot.add(fin);

        const intake = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.58, 3.2), trimMat);
        intake.position.set(sx * 0.85, 1.38, 0.6);
        bodyPivot.add(intake);
      }
      for (const mx of [-4.75, 4.75]) {
        const missile = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.1, 8), chromeMat);
        missile.rotation.x = Math.PI / 2;
        missile.position.set(mx, 1.25, -0.5);
        bodyPivot.add(missile);
      }
    } else {
      const tailPlane = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 1.05), paintMat);
      tailPlane.position.set(0, 1.65, -fuselageLen * 0.44);
      bodyPivot.add(tailPlane);

      const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.85, 1.35), paintMat);
      tailFin.position.set(0, 2.45, -fuselageLen * 0.43);
      tailFin.rotation.x = -0.3;
      bodyPivot.add(tailFin);
    }

    if (isJet) {
      // Twin Rear Turbine Pods + Blazing Fire Afterburner Cones
      const fireMat = new THREE.MeshBasicMaterial({
        color: isFighterJet ? 0xf97316 : 0xfbbf24,
        transparent: true,
        opacity: 0.9,
      });
      const burnerOffsets = isFighterJet ? [-0.48, 0.48] : [-1.25, 1.25];
      const burnerZ = isFighterJet ? -fuselageLen * 0.5 - 0.6 : -3.72;
      const burnerY = isFighterJet ? 1.45 : 1.55;

      for (const sx of burnerOffsets) {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.2, 10), chromeMat);
        pod.rotation.x = Math.PI / 2;
        pod.position.set(sx, burnerY, burnerZ + 1.1);
        bodyPivot.add(pod);

        const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.2, 10), brakeLightMat);
        glow.rotation.x = Math.PI / 2;
        glow.position.set(sx, burnerY, burnerZ);
        bodyPivot.add(glow);

        const flame = new THREE.Mesh(
          new THREE.ConeGeometry(0.28, isFighterJet ? 2.4 : 1.4, 10),
          fireMat,
        );
        flame.rotation.x = -Math.PI / 2;
        flame.position.set(sx, burnerY, burnerZ - (isFighterJet ? 1.2 : 0.7));
        flame.visible = false;
        bodyPivot.add(flame);
        afterburners.push(flame);
      }
    } else {
      // Spinning Nose Propeller for Prop Plane
      const propPivot = new THREE.Group();
      propPivot.name = 'noseProp';
      propPivot.position.set(0, 1.45, fuselageLen * 0.5 + 1.25);
      const prop1 = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.14, 0.06), trimMat);
      const prop2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.35, 0.06), trimMat);
      propPivot.add(prop1, prop2);
      bodyPivot.add(propPivot);
      rotors.push(propPivot);
    }

    // Tricycle Landing Gear
    const gearTireGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.2, 10);
    gearTireGeo.rotateZ(Math.PI / 2);
    const gearMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
    for (const [gx, gz] of [
      [0, fuselageLen * 0.34],
      [-1.35, -0.6],
      [1.35, -0.6],
    ]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), chromeMat);
      strut.position.set(gx, 0.72, gz);
      bodyPivot.add(strut);
      const gearWheel = new THREE.Mesh(gearTireGeo, gearMat);
      gearWheel.position.set(gx, 0.28, gz);
      bodyPivot.add(gearWheel);
    }

    const landingLight = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.12), headlightMat);
    landingLight.position.set(0, 1.0, fuselageLen * 0.4);
    bodyPivot.add(landingLight);

    return {
      group,
      bodyPivot,
      wheels,
      frontSteerPivots,
      rotors,
      afterburners,
      seatOffset: { x: 0, y: 1.0, z: fuselageLen * 0.2 },
      paintMat,
      brakeLightMat,
      headlightMat,
      length,
      width,
    };
  }

  if (isSpeedboat) {
    // Sculpted V-hull speedboat via ExtrudeGeometry
    const hullShape = new THREE.Shape();
    hullShape.moveTo(0, length * 0.52);
    hullShape.lineTo(width * 0.48, length * 0.1);
    hullShape.lineTo(width * 0.45, -length * 0.48);
    hullShape.lineTo(-width * 0.45, -length * 0.48);
    hullShape.lineTo(-width * 0.48, length * 0.1);
    hullShape.closePath();

    const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.65,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.08,
      bevelSegments: 2,
    });
    hullGeo.rotateX(Math.PI / 2);
    const hull = new THREE.Mesh(hullGeo, paintMat);
    hull.position.y = 0.72;
    hull.castShadow = true;
    bodyPivot.add(hull);

    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.72, 0.18, length * 0.65),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.1 }),
    );
    deck.position.set(0, 0.78, -0.3);
    bodyPivot.add(deck);

    const windscreen = new THREE.Mesh(new THREE.BoxGeometry(width * 0.68, 0.42, 0.55), glassMat);
    windscreen.position.set(0, 1.02, 0.55);
    windscreen.rotation.x = -0.5;
    bodyPivot.add(windscreen);

    const outboard = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 0.5), trimMat);
    outboard.position.set(0, 0.75, -length * 0.52);
    bodyPivot.add(outboard);

    const navLight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.12), headlightMat);
    navLight.position.set(0, 0.85, length * 0.44);
    bodyPivot.add(navLight);

    return {
      group,
      bodyPivot,
      wheels,
      frontSteerPivots,
      seatOffset: { x: 0, y: 0.45, z: -0.25 },
      paintMat,
      brakeLightMat,
      headlightMat,
      length,
      width,
    };
  }

  if (isShip) {
    // Ocean-going Cargo Freighter, Cruise Ferry, or Superyacht
    const hullShape = new THREE.Shape();
    hullShape.moveTo(0, length * 0.52);
    hullShape.lineTo(width * 0.48, length * 0.22);
    hullShape.lineTo(width * 0.5, -length * 0.46);
    hullShape.lineTo(-width * 0.5, -length * 0.46);
    hullShape.lineTo(-width * 0.48, length * 0.22);
    hullShape.closePath();

    const hullDepth = isCargoShip ? 2.4 : isFerry ? 2.1 : 1.5;
    const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
      depth: hullDepth,
      bevelEnabled: true,
      bevelThickness: 0.22,
      bevelSize: 0.16,
      bevelSegments: 2,
    });
    hullGeo.rotateX(Math.PI / 2);
    const hullMesh = new THREE.Mesh(hullGeo, paintMat);
    hullMesh.position.y = hullDepth + 0.1;
    hullMesh.castShadow = true;
    hullMesh.receiveShadow = true;
    bodyPivot.add(hullMesh);

    const keelMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 });
    const keelBand = new THREE.Mesh(new THREE.BoxGeometry(width * 0.94, 0.55, length * 0.82), keelMat);
    keelBand.position.set(0, 0.45, -0.4);
    bodyPivot.add(keelBand);

    const deckMat = new THREE.MeshStandardMaterial({
      color: isCargoShip ? 0x334155 : isYacht ? 0xb48454 : 0xe2e8f0,
      roughness: 0.62,
    });
    const mainDeck = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.88, 0.22, length * 0.84),
      deckMat,
    );
    mainDeck.position.set(0, hullDepth + 0.18, -0.35);
    mainDeck.receiveShadow = true;
    bodyPivot.add(mainDeck);

    const whiteDeckMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.22, clearcoat: 0.8 });

    if (isCargoShip) {
      // Stacked Multi-Color Steel Shipping Containers
      const containerColors = [0x0284c7, 0xe11d48, 0xfacc15, 0x16a34a, 0xf97316, 0x6366f1];
      let cIdx = 0;
      for (const cz of [-1.0, 4.2, 8.8]) {
        for (const cx of [-1.45, 1.45]) {
          for (const cy of [hullDepth + 1.0, hullDepth + 2.3]) {
            const cMesh = new THREE.Mesh(
              new THREE.BoxGeometry(2.35, 1.22, 4.1),
              new THREE.MeshStandardMaterial({
                color: containerColors[cIdx % containerColors.length],
                roughness: 0.55,
                metalness: 0.25,
              }),
            );
            cMesh.position.set(cx, cy, cz);
            cMesh.castShadow = true;
            bodyPivot.add(cMesh);
            cIdx++;
          }
        }
      }
      // Aft Bridge Superstructure Tower & Open Bridge Wings
      const bridgeTower = new THREE.Mesh(new THREE.BoxGeometry(width * 0.78, 3.8, 4.4), whiteDeckMat);
      bridgeTower.position.set(0, hullDepth + 2.0, -length * 0.3);
      bridgeTower.castShadow = true;
      bodyPivot.add(bridgeTower);

      const wheelhouse = new THREE.Mesh(new THREE.BoxGeometry(width * 0.84, 1.25, 2.5), glassMat);
      wheelhouse.position.set(0, hullDepth + 4.4, -length * 0.27);
      bodyPivot.add(wheelhouse);

      const bridgeRoof = new THREE.Mesh(new THREE.BoxGeometry(width * 0.9, 0.25, 2.8), whiteDeckMat);
      bridgeRoof.position.set(0, hullDepth + 5.15, -length * 0.27);
      bodyPivot.add(bridgeRoof);

      const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.82, 2.6, 12), trimMat);
      funnel.position.set(0, hullDepth + 4.6, -length * 0.4);
      bodyPivot.add(funnel);
    } else if (isFerry) {
      // Dual Passenger Decks + Panoramic Salon Windows + Top Helm Deck
      const deck1 = new THREE.Mesh(new THREE.BoxGeometry(width * 0.84, 1.5, length * 0.66), whiteDeckMat);
      deck1.position.set(0, hullDepth + 0.95, -0.8);
      deck1.castShadow = true;
      bodyPivot.add(deck1);

      const salonGlass = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, 0.85, length * 0.62), glassMat);
      salonGlass.position.set(0, hullDepth + 1.15, -0.8);
      bodyPivot.add(salonGlass);

      const deck2 = new THREE.Mesh(new THREE.BoxGeometry(width * 0.74, 1.35, length * 0.52), whiteDeckMat);
      deck2.position.set(0, hullDepth + 2.35, -1.2);
      deck2.castShadow = true;
      bodyPivot.add(deck2);

      const bridge = new THREE.Mesh(new THREE.BoxGeometry(width * 0.65, 1.1, 2.8), glassMat);
      bridge.position.set(0, hullDepth + 3.45, 2.4);
      bodyPivot.add(bridge);

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 3.0, 8), chromeMat);
      mast.position.set(0, hullDepth + 4.6, 0.5);
      bodyPivot.add(mast);
    } else {
      // Luxury Superyacht with Flybridge
      const salon = new THREE.Mesh(new THREE.BoxGeometry(width * 0.74, 1.25, length * 0.48), whiteDeckMat);
      salon.position.set(0, hullDepth + 0.75, -0.9);
      salon.castShadow = true;
      bodyPivot.add(salon);

      const wrapGlass = new THREE.Mesh(new THREE.BoxGeometry(width * 0.77, 0.78, length * 0.42), glassMat);
      wrapGlass.position.set(0, hullDepth + 0.92, -0.7);
      bodyPivot.add(wrapGlass);

      const flybridge = new THREE.Mesh(new THREE.BoxGeometry(width * 0.62, 0.22, length * 0.34), whiteDeckMat);
      flybridge.position.set(0, hullDepth + 1.48, -1.0);
      bodyPivot.add(flybridge);

      const arch = new THREE.Mesh(new THREE.BoxGeometry(width * 0.66, 1.25, 0.4), whiteDeckMat);
      arch.position.set(0, hullDepth + 2.15, -2.4);
      bodyPivot.add(arch);

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(width * 0.52, 0.45, 0.14), glassMat);
      windshield.position.set(0, hullDepth + 1.8, 0.6);
      windshield.rotation.x = -0.35;
      bodyPivot.add(windshield);
    }

    const navPort = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    );
    navPort.position.set(-width * 0.42, hullDepth + 0.85, length * 0.25);
    const navStbd = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x22c55e }),
    );
    navStbd.position.set(width * 0.42, hullDepth + 0.85, length * 0.25);
    const bowLight = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.25, 0.2), headlightMat);
    bowLight.position.set(0, hullDepth + 0.7, length * 0.46);
    bodyPivot.add(navPort, navStbd, bowLight);

    const helmY = isCargoShip ? hullDepth + 3.95 : isFerry ? hullDepth + 3.05 : hullDepth + 1.6;
    const helmZ = isCargoShip ? -length * 0.24 : isFerry ? 2.4 : -0.4;

    return {
      group,
      bodyPivot,
      wheels,
      frontSteerPivots,
      seatOffset: { x: 0, y: helmY, z: helmZ },
      paintMat,
      brakeLightMat,
      headlightMat,
      length,
      width,
    };
  }

  if (isBus) {
    // Leonida Metro City Transit Bus
    const lowerCoach = new THREE.Mesh(new THREE.BoxGeometry(width, 1.45, length), paintMat);
    lowerCoach.position.set(0, 1.25, 0);
    lowerCoach.castShadow = true;
    lowerCoach.receiveShadow = true;
    bodyPivot.add(lowerCoach);

    const whiteBand = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.03, 0.32, length * 0.96),
      chromeMat,
    );
    whiteBand.position.set(0, 1.68, 0);
    bodyPivot.add(whiteBand);

    const upperWindows = new THREE.Mesh(new THREE.BoxGeometry(width - 0.06, 1.15, length * 0.94), glassMat);
    upperWindows.position.set(0, 2.52, 0);
    bodyPivot.add(upperWindows);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(width * 0.96, 0.24, length * 0.98), chromeMat);
    roof.position.set(0, 3.16, 0);
    roof.castShadow = true;
    bodyPivot.add(roof);

    for (const az of [-2.4, 1.8]) {
      const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.28, 1.9), trimMat);
      acPod.position.set(0, 3.42, az);
      bodyPivot.add(acPod);
    }

    const destSign = new THREE.Mesh(
      new THREE.BoxGeometry(1.65, 0.24, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 2.0 }),
    );
    destSign.position.set(0, 2.95, length * 0.49);
    bodyPivot.add(destSign);

    const hlLeft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.1), headlightMat);
    hlLeft.position.set(-0.85, 0.95, length * 0.5);
    const hlRight = hlLeft.clone();
    hlRight.position.x = 0.85;
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, 0.18, 0.08), brakeLightMat);
    tailBar.position.set(0, 1.15, -length * 0.5);
    bodyPivot.add(hlLeft, hlRight, tailBar);

    const busWheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.32, 16);
    busWheelGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x11141a, roughness: 0.9 });
    const rimGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.34, 10);
    rimGeo.rotateZ(Math.PI / 2);

    const busWheelSpots: Array<[number, number, number, boolean]> = [
      [-width * 0.48, 0.48, length * 0.33, true],
      [width * 0.48, 0.48, length * 0.33, true],
      [-width * 0.48, 0.48, -length * 0.24, false],
      [width * 0.48, 0.48, -length * 0.24, false],
      [-width * 0.48, 0.48, -length * 0.38, false],
      [width * 0.48, 0.48, -length * 0.38, false],
    ];
    for (const [wx, wy, wz, isFront] of busWheelSpots) {
      const steerPivot = new THREE.Group();
      steerPivot.position.set(wx, wy, wz);
      group.add(steerPivot);
      if (isFront) frontSteerPivots.push(steerPivot);
      const wheelSpin = new THREE.Group();
      wheelSpin.add(new THREE.Mesh(busWheelGeo, tireMat), new THREE.Mesh(rimGeo, chromeMat));
      steerPivot.add(wheelSpin);
      wheels.push(wheelSpin);
    }

    return {
      group,
      bodyPivot,
      wheels,
      frontSteerPivots,
      seatOffset: { x: -0.65, y: 1.05, z: length * 0.38 },
      paintMat,
      brakeLightMat,
      headlightMat,
      length,
      width,
    };
  }

  // Automotive lower splitter / chassis pan (Cars, Taxis, Police, SUVs, Military Trucks)
  const rideHeight = isMilitary ? 0.68 : isSuv ? 0.58 : 0.38;
  const bodyHeight = isMilitary ? 0.84 : isSuv ? 0.76 : isSupercar ? 0.48 : 0.56;

  const lowerChassis = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.96, 0.22, length * 0.98),
    trimMat,
  );
  lowerChassis.position.y = rideHeight;
  lowerChassis.castShadow = true;
  bodyPivot.add(lowerChassis);

  // Main painted body shell
  const mainBody = new THREE.Mesh(
    new THREE.BoxGeometry(width, bodyHeight, length * 0.95),
    paintMat,
  );
  mainBody.position.y = rideHeight + bodyHeight * 0.5 + 0.06;
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  bodyPivot.add(mainBody);

  // Police white doors contrast panel OR Taxi checkerboard side stripe
  if (isPolice) {
    const policeDoor = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.02, bodyHeight * 0.92, length * 0.42),
      new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.2, clearcoat: 1.0 }),
    );
    policeDoor.position.set(0, mainBody.position.y, 0.05);
    bodyPivot.add(policeDoor);
  } else if (isTaxi) {
    const checkerMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
    for (let cx = -1.1; cx <= 1.1; cx += 0.44) {
      const sq = new THREE.Mesh(new THREE.BoxGeometry(width + 0.03, 0.14, 0.2), checkerMat);
      sq.position.set(0, mainBody.position.y + 0.12, cx);
      bodyPivot.add(sq);
    }
  }

  // Sculpted Hood Slope
  const hood = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.88, 0.14, length * 0.34),
    paintMat,
  );
  hood.position.set(0, rideHeight + bodyHeight + 0.06, length * 0.26);
  hood.rotation.x = 0.07;
  bodyPivot.add(hood);

  // Cabin Greenhouse
  const cabinLength = isMilitary || isSuv ? length * 0.56 : length * 0.42;
  const cabinHeight = isMilitary ? 0.65 : isSuv ? 0.62 : isSupercar ? 0.42 : 0.48;
  const cabinZ = isMilitary || isSuv ? -0.25 : isSupercar ? -0.18 : -0.22;

  const cabinGlass = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.82, cabinHeight, cabinLength),
    glassMat,
  );
  cabinGlass.position.set(0, rideHeight + bodyHeight + cabinHeight * 0.45, cabinZ);
  cabinGlass.castShadow = true;
  bodyPivot.add(cabinGlass);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.8, 0.08, cabinLength * 0.82),
    isSupercar || vehicleClass === 'muscle' ? glassMat : paintMat,
  );
  roof.position.set(0, rideHeight + bodyHeight + cabinHeight * 0.9, cabinZ - 0.05);
  bodyPivot.add(roof);

  if (isMilitary) {
    // Armored roof turret hatch & roll cage bar
    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.22, 12), trimMat);
    hatch.position.set(0, roof.position.y + 0.14, cabinZ - 0.05);
    bodyPivot.add(hatch);
    const bullbar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, 0.38, 0.22), trimMat);
    bullbar.position.set(0, rideHeight + 0.35, length * 0.5);
    bodyPivot.add(bullbar);
  }

  // Rear Wing / Spoiler for Supercars & Muscle Cars
  if (isSupercar || vehicleClass === 'muscle') {
    const spoilerStrutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.18), trimMat);
    spoilerStrutL.position.set(-0.62, rideHeight + bodyHeight + 0.15, -length * 0.42);
    bodyPivot.add(spoilerStrutL);

    const spoilerStrutR = spoilerStrutL.clone();
    spoilerStrutR.position.x = 0.62;
    bodyPivot.add(spoilerStrutR);

    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.94, 0.06, 0.34),
      isSupercar ? trimMat : paintMat,
    );
    wing.position.set(0, rideHeight + bodyHeight + 0.27, -length * 0.44);
    wing.rotation.x = 0.1;
    bodyPivot.add(wing);
  }

  // Headlights & Taillight Bar
  const hlLeft = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.08), headlightMat);
  hlLeft.position.set(-width * 0.32, rideHeight + bodyHeight * 0.58, length * 0.475);
  bodyPivot.add(hlLeft);
  const hlRight = hlLeft.clone();
  hlRight.position.x = width * 0.32;
  bodyPivot.add(hlRight);

  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.84, 0.1, 0.07), brakeLightMat);
  tailBar.position.set(0, rideHeight + bodyHeight * 0.62, -length * 0.475);
  bodyPivot.add(tailBar);

  // Dual Chrome Exhausts
  const exL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 10), chromeMat);
  exL.rotation.x = Math.PI / 2;
  exL.position.set(-0.55, rideHeight + 0.05, -length * 0.49);
  bodyPivot.add(exL);
  const exR = exL.clone();
  exR.position.x = 0.55;
  bodyPivot.add(exR);

  // Police Lightbar
  let sirenRedMat: THREE.MeshStandardMaterial | undefined;
  let sirenBlueMat: THREE.MeshStandardMaterial | undefined;
  if (isPolice) {
    sirenRedMat = new THREE.MeshStandardMaterial({
      color: 0xff1e42,
      emissive: 0xff1e42,
      emissiveIntensity: 2.2,
    });
    sirenBlueMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 2.2,
    });
    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.26), trimMat);
    barBase.position.set(0, roof.position.y + 0.08, cabinZ);
    bodyPivot.add(barBase);

    const redPod = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.24), sirenRedMat);
    redPod.position.set(-0.32, roof.position.y + 0.12, cabinZ);
    bodyPivot.add(redPod);

    const bluePod = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.24), sirenBlueMat);
    bluePod.position.set(0.32, roof.position.y + 0.12, cabinZ);
    bodyPivot.add(bluePod);
  } else if (isTaxi) {
    const taxiSignMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 2.1,
    });
    const signBase = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.07, 0.28), trimMat);
    signBase.position.set(0, roof.position.y + 0.07, cabinZ);
    const signGlow = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.22), taxiSignMat);
    signGlow.position.set(0, roof.position.y + 0.18, cabinZ);
    bodyPivot.add(signBase, signGlow);
  }

  // 4 Articulated Wheels (Tire + Alloy Rim)
  const wheelRadius = isMilitary ? 0.5 : isSuv ? 0.44 : 0.37;
  const tireGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.28, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x11141a, roughness: 0.88, metalness: 0.05 });

  const rimGeo = new THREE.CylinderGeometry(wheelRadius * 0.62, wheelRadius * 0.62, 0.3, 12);
  rimGeo.rotateZ(Math.PI / 2);

  const wheelPositions: Array<[number, number, number, boolean]> = [
    [-width * 0.49, wheelRadius, length * 0.31, true],
    [width * 0.49, wheelRadius, length * 0.31, true],
    [-width * 0.49, wheelRadius, -length * 0.31, false],
    [width * 0.49, wheelRadius, -length * 0.31, false],
  ];

  for (const [wx, wy, wz, isFront] of wheelPositions) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, wy, wz);
    group.add(steerPivot);
    if (isFront) {
      frontSteerPivots.push(steerPivot);
    }

    const wheelSpinGroup = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    wheelSpinGroup.add(tire);

    const rim = new THREE.Mesh(rimGeo, chromeMat);
    wheelSpinGroup.add(rim);

    // Caliper/spoke visual so rotation is clearly visible at speed
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, wheelRadius * 1.1, 0.08),
      trimMat,
    );
    wheelSpinGroup.add(spoke);

    steerPivot.add(wheelSpinGroup);
    wheels.push(wheelSpinGroup);
  }

  return {
    group,
    bodyPivot,
    wheels,
    frontSteerPivots,
    seatOffset: { x: -0.42, y: rideHeight + 0.22, z: cabinZ + 0.08 },
    paintMat,
    brakeLightMat,
    headlightMat,
    sirenRedMat,
    sirenBlueMat,
    length,
    width,
  };
}
