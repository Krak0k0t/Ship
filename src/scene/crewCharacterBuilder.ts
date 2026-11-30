import * as THREE from 'three';
import type { ActId, EnemyArchetype } from '../game/campaign';
import { SHIP_CREST_SPECS, type ShipCrestId } from '../game/contracts';
import type { ShipClassId } from '../game/shipClasses';

export type CharacterRole =
  | 'heroCaptain'
  | 'heroCrew'
  | 'enemyCaptain'
  | 'enemyCrew'
  | 'fireshipCaptain'
  | 'mortarCaptain'
  | 'healerCaptain'
  | 'wraithCaptain'
  | 'bossAdmiral1'
  | 'bossAdmiral2'
  | 'bossAdmiral3'
  | 'merchantCaptain'
  | 'merchantCrew';

export interface BuiltShipCrew {
  deckCharactersGroup: THREE.Group;
  rigLookoutGroup: THREE.Group;
  setCrestStyle: (crestId: ShipCrestId) => void;
  setShipClass: (shipClass: ShipClassId) => void;
  setBossEnraged: (enraged: boolean) => void;
  setDamageState: (damageRatio: number) => void;
  triggerBroadsideOrder: (side: 'port' | 'starboard' | 'both') => void;
  update: (
    time: number,
    dt: number,
    wheelAngle: number,
    speed: number,
    combatIntensity: number,
    camDist: number,
  ) => void;
}

interface SharedCrewTextures {
  clothBump: THREE.CanvasTexture;
  leatherBump: THREE.CanvasTexture;
  metalBump: THREE.CanvasTexture;
}

let cachedCrewTextures: SharedCrewTextures | null = null;

function getCrewTextures(): SharedCrewTextures {
  if (cachedCrewTextures) return cachedCrewTextures;

  const makeNoiseBump = (size: number, drawFn: (ctx: CanvasRenderingContext2D, s: number) => void) => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.needsUpdate = true;
    return tex;
  };

  const clothBump = makeNoiseBump(64, (ctx, s) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      for (let x = 0; x < s; x += 2) {
        const diag = ((x + y) % 8 === 0) ? 168 : ((x - y + s) % 8 === 0) ? 105 : 128;
        ctx.fillStyle = `rgb(${diag},${diag},${diag})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
  });

  const leatherBump = makeNoiseBump(64, (ctx, s) => {
    ctx.fillStyle = '#7e7e7e';
    ctx.fillRect(0, 0, s, s);
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 420; i += 1) {
      const v = Math.floor(96 + rand() * 68);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rand() * s, rand() * s, 2 + rand() * 3, 1 + rand() * 2);
    }
  });

  const metalBump = makeNoiseBump(64, (ctx, s) => {
    ctx.fillStyle = '#868686';
    ctx.fillRect(0, 0, s, s);
    let seed = 9187;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 180; i += 1) {
      const v = Math.floor(110 + rand() * 45);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      ctx.arc(rand() * s, rand() * s, 1 + rand() * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  cachedCrewTextures = { clothBump, leatherBump, metalBump };
  return cachedCrewTextures;
}

interface SharedCrewGeos {
  bootFoot: THREE.BoxGeometry;
  bootHeel: THREE.BoxGeometry;
  bootShaft: THREE.CylinderGeometry;
  bootCuff: THREE.CylinderGeometry;
  bootBuckle: THREE.BoxGeometry;
  thigh: THREE.CylinderGeometry;
  knee: THREE.SphereGeometry;
  shin: THREE.CylinderGeometry;
  pelvis: THREE.CylinderGeometry;
  sash: THREE.CylinderGeometry;
  sashTail: THREE.ConeGeometry;
  beltBuckle: THREE.BoxGeometry;
  torso: THREE.CylinderGeometry;
  waistcoat: THREE.CylinderGeometry;
  coatSkirtBack: THREE.CylinderGeometry;
  coatLapel: THREE.BoxGeometry;
  cravat: THREE.ConeGeometry;
  ruffle: THREE.TorusGeometry;
  baldric: THREE.CylinderGeometry;
  pistolGrip: THREE.BoxGeometry;
  pistolBarrel: THREE.CylinderGeometry;
  scabbard: THREE.CylinderGeometry;
  button: THREE.SphereGeometry;
  cape: THREE.PlaneGeometry;
  capeCollar: THREE.TorusGeometry;
  pauldron: THREE.SphereGeometry;
  epauletteFringe: THREE.CylinderGeometry;
  pauldronSpike: THREE.ConeGeometry;
  upperArm: THREE.CylinderGeometry;
  forearm: THREE.CylinderGeometry;
  cuff: THREE.CylinderGeometry;
  hand: THREE.SphereGeometry;
  thumb: THREE.CapsuleGeometry;
  neck: THREE.CylinderGeometry;
  head: THREE.SphereGeometry;
  jaw: THREE.BoxGeometry;
  cheek: THREE.SphereGeometry;
  ear: THREE.SphereGeometry;
  nose: THREE.ConeGeometry;
  brow: THREE.BoxGeometry;
  eyeSclera: THREE.SphereGeometry;
  eyeIris: THREE.SphereGeometry;
  beard: THREE.ConeGeometry;
  beardBraid: THREE.CylinderGeometry;
  mustache: THREE.BoxGeometry;
  hairLock: THREE.CylinderGeometry;
  hatCrown: THREE.CylinderGeometry;
  hatBand: THREE.CylinderGeometry;
  hatBrim: THREE.CylinderGeometry;
  hatWing: THREE.BoxGeometry;
  hatTrimPiping: THREE.BoxGeometry;
  hatCockade: THREE.OctahedronGeometry;
  plumeBase: THREE.ConeGeometry;
  plumeTip: THREE.ConeGeometry;
  crownSpike: THREE.ConeGeometry;
  bandanaTail: THREE.ConeGeometry;
  curvedBlade: THREE.ExtrudeGeometry;
  hilt: THREE.CylinderGeometry;
  knuckleBow: THREE.TorusGeometry;
  pommel: THREE.SphereGeometry;
  spyglassOuter: THREE.CylinderGeometry;
  spyglassMid: THREE.CylinderGeometry;
  spyglassTip: THREE.CylinderGeometry;
  rammerStaff: THREE.CylinderGeometry;
  rammerHead: THREE.CylinderGeometry;
  lanternCage: THREE.CylinderGeometry;
  lanternOrb: THREE.OctahedronGeometry;
}

let cachedGeos: SharedCrewGeos | null = null;

function createCurvedCutlassBladeGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.018, 0.28, -0.025, 0.56);
  shape.lineTo(-0.068, 0.62);
  shape.quadraticCurveTo(-0.015, 0.28, -0.022, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0.01, 0, -0.006);
  // Orient blade flat edge vertical (Y-Z plane) with curve sweeping forward (-Z)
  geo.rotateY(Math.PI * 0.5);
  return geo;
}

function createBillowingCapeGeo(): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(0.58, 0.88, 6, 8);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i); // +0.44 top to -0.44 bottom
    const tDown = (0.44 - y) / 0.88; // 0 at shoulders, 1 at hem
    // Taper narrow at shoulders, flare gracefully at hem + add vertical folds
    const widthScale = 0.58 + tDown * 0.62;
    const pleat = Math.cos(x * 16) * 0.032 * tDown;
    const sweepBack = Math.pow(tDown, 1.45) * 0.14;
    pos.setX(i, x * widthScale);
    pos.setZ(i, pleat + sweepBack);
  }
  geo.computeVertexNormals();
  return geo;
}

function getCrewGeos(): SharedCrewGeos {
  if (cachedGeos) return cachedGeos;
  cachedGeos = {
    bootFoot: new THREE.BoxGeometry(0.095, 0.068, 0.21),
    bootHeel: new THREE.BoxGeometry(0.088, 0.045, 0.075),
    bootShaft: new THREE.CylinderGeometry(0.062, 0.048, 0.34, 10),
    bootCuff: new THREE.CylinderGeometry(0.078, 0.064, 0.085, 10),
    bootBuckle: new THREE.BoxGeometry(0.055, 0.038, 0.025),
    thigh: new THREE.CylinderGeometry(0.072, 0.058, 0.34, 10),
    knee: new THREE.SphereGeometry(0.056, 8, 7),
    shin: new THREE.CylinderGeometry(0.054, 0.044, 0.24, 9),
    pelvis: new THREE.CylinderGeometry(0.132, 0.142, 0.15, 10),
    sash: new THREE.CylinderGeometry(0.148, 0.138, 0.115, 12),
    sashTail: new THREE.ConeGeometry(0.042, 0.34, 7),
    beltBuckle: new THREE.BoxGeometry(0.078, 0.065, 0.032),
    torso: new THREE.CylinderGeometry(0.188, 0.134, 0.44, 12),
    waistcoat: new THREE.CylinderGeometry(0.175, 0.132, 0.38, 11),
    coatSkirtBack: new THREE.CylinderGeometry(0.152, 0.265, 0.48, 12, 1, false, Math.PI * 0.22, Math.PI * 1.56),
    coatLapel: new THREE.BoxGeometry(0.068, 0.31, 0.032),
    cravat: new THREE.ConeGeometry(0.072, 0.16, 7),
    ruffle: new THREE.TorusGeometry(0.062, 0.018, 6, 10),
    baldric: new THREE.CylinderGeometry(0.162, 0.162, 0.058, 12, 1, true),
    pistolGrip: new THREE.BoxGeometry(0.028, 0.075, 0.032),
    pistolBarrel: new THREE.CylinderGeometry(0.014, 0.017, 0.19, 7),
    scabbard: new THREE.CylinderGeometry(0.022, 0.014, 0.62, 7),
    button: new THREE.SphereGeometry(0.016, 7, 5),
    cape: createBillowingCapeGeo(),
    capeCollar: new THREE.TorusGeometry(0.148, 0.034, 7, 14, Math.PI * 1.28),
    pauldron: new THREE.SphereGeometry(0.095, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
    epauletteFringe: new THREE.CylinderGeometry(0.088, 0.098, 0.065, 10, 1, true, 0, Math.PI * 1.3),
    pauldronSpike: new THREE.ConeGeometry(0.028, 0.13, 6),
    upperArm: new THREE.CylinderGeometry(0.056, 0.048, 0.27, 9),
    forearm: new THREE.CylinderGeometry(0.052, 0.042, 0.24, 9),
    cuff: new THREE.CylinderGeometry(0.066, 0.054, 0.085, 10),
    hand: new THREE.SphereGeometry(0.044, 9, 8),
    thumb: new THREE.CapsuleGeometry(0.013, 0.024, 4, 6),
    neck: new THREE.CylinderGeometry(0.052, 0.064, 0.095, 9),
    head: new THREE.SphereGeometry(0.105, 14, 12),
    jaw: new THREE.BoxGeometry(0.125, 0.085, 0.125),
    cheek: new THREE.SphereGeometry(0.034, 8, 6),
    ear: new THREE.SphereGeometry(0.024, 7, 6),
    nose: new THREE.ConeGeometry(0.022, 0.056, 6),
    brow: new THREE.BoxGeometry(0.142, 0.026, 0.048),
    eyeSclera: new THREE.SphereGeometry(0.018, 8, 6),
    eyeIris: new THREE.SphereGeometry(0.012, 7, 6),
    beard: new THREE.ConeGeometry(0.078, 0.185, 8),
    beardBraid: new THREE.CylinderGeometry(0.022, 0.014, 0.16, 6),
    mustache: new THREE.BoxGeometry(0.118, 0.02, 0.028),
    hairLock: new THREE.CylinderGeometry(0.026, 0.014, 0.22, 6),
    hatCrown: new THREE.CylinderGeometry(0.108, 0.118, 0.128, 12),
    hatBand: new THREE.CylinderGeometry(0.121, 0.122, 0.032, 12),
    hatBrim: new THREE.CylinderGeometry(0.248, 0.262, 0.028, 14),
    hatWing: new THREE.BoxGeometry(0.24, 0.095, 0.028),
    hatTrimPiping: new THREE.BoxGeometry(0.252, 0.022, 0.034),
    hatCockade: new THREE.OctahedronGeometry(0.038, 0),
    plumeBase: new THREE.ConeGeometry(0.038, 0.24, 7),
    plumeTip: new THREE.ConeGeometry(0.026, 0.19, 6),
    crownSpike: new THREE.ConeGeometry(0.028, 0.16, 6),
    bandanaTail: new THREE.ConeGeometry(0.038, 0.18, 6),
    curvedBlade: createCurvedCutlassBladeGeo(),
    hilt: new THREE.CylinderGeometry(0.018, 0.02, 0.145, 8),
    knuckleBow: new THREE.TorusGeometry(0.068, 0.011, 6, 12, Math.PI * 1.1),
    pommel: new THREE.SphereGeometry(0.026, 8, 6),
    spyglassOuter: new THREE.CylinderGeometry(0.028, 0.034, 0.21, 9),
    spyglassMid: new THREE.CylinderGeometry(0.022, 0.026, 0.16, 9),
    spyglassTip: new THREE.CylinderGeometry(0.017, 0.02, 0.13, 9),
    rammerStaff: new THREE.CylinderGeometry(0.02, 0.02, 1.32, 7),
    rammerHead: new THREE.CylinderGeometry(0.055, 0.052, 0.16, 9),
    lanternCage: new THREE.CylinderGeometry(0.075, 0.062, 0.16, 6, 1, true),
    lanternOrb: new THREE.OctahedronGeometry(0.064, 0),
  };
  return cachedGeos;
}

interface CharacterPalette {
  skin: number;
  coat: number;
  coatSheen: number;
  shirt: number;
  sash: number;
  trousers: number;
  leather: number;
  metal: number;
  hair: number;
  hat: number;
  plume: number;
  eyeGlow: number;
  eyeEmissive: number;
  sclera: number;
  transparent?: boolean;
  opacity?: number;
  coatEmissive?: number;
  coatEmissiveIntensity?: number;
}

function getRolePalette(role: CharacterRole): CharacterPalette {
  switch (role) {
    case 'heroCaptain':
      return {
        skin: 0xd99f7a,
        coat: 0x1a263b,
        coatSheen: 0x8fb2eb,
        shirt: 0xf4ead5,
        sash: 0xa6262a,
        trousers: 0x262530,
        leather: 0x2b1810,
        metal: 0xf2c35e,
        hair: 0x241712,
        hat: 0x141824,
        plume: 0xf7d288,
        eyeGlow: 0x2a4f6e,
        eyeEmissive: 0.15,
        sclera: 0xf5eee4,
      };
    case 'bossAdmiral1':
      return {
        skin: 0xc28a6c,
        coat: 0x6f1419,
        coatSheen: 0xff5a4a,
        shirt: 0x2c1b1b,
        sash: 0xd49b38,
        trousers: 0x1b1419,
        leather: 0x1e110d,
        metal: 0xf2ba52,
        hair: 0x161112,
        hat: 0x26090b,
        plume: 0xff3b2e,
        eyeGlow: 0xff5838,
        eyeEmissive: 1.5,
        sclera: 0x3b1210,
      };
    case 'bossAdmiral2':
      return {
        skin: 0x8f6b5a,
        coat: 0x291a19,
        coatSheen: 0xff7b2e,
        shirt: 0x3b2217,
        sash: 0xff6e28,
        trousers: 0x181316,
        leather: 0x191210,
        metal: 0xc47b3b,
        hair: 0x241714,
        hat: 0x191112,
        plume: 0xff8c2b,
        eyeGlow: 0xff8a24,
        eyeEmissive: 1.7,
        sclera: 0x3a1808,
        coatEmissive: 0x331006,
        coatEmissiveIntensity: 0.45,
      };
    case 'bossAdmiral3':
      return {
        skin: 0xaab4c8,
        coat: 0x0f162b,
        coatSheen: 0x6ce8ff,
        shirt: 0xd0dce8,
        sash: 0x3aa6ff,
        trousers: 0x101424,
        leather: 0x10131e,
        metal: 0xf4cc6e,
        hair: 0x141824,
        hat: 0x090d1a,
        plume: 0x7be0ff,
        eyeGlow: 0x62f2ff,
        eyeEmissive: 1.85,
        sclera: 0x0e2a42,
        coatEmissive: 0x0d2b4f,
        coatEmissiveIntensity: 0.35,
      };
    case 'wraithCaptain':
      return {
        skin: 0x62d9f2,
        coat: 0x174864,
        coatSheen: 0x88f4ff,
        shirt: 0x4ccce6,
        sash: 0x8ef7ff,
        trousers: 0x12344a,
        leather: 0x132b3d,
        metal: 0x74d8e8,
        hair: 0x80ecff,
        hat: 0x11364c,
        plume: 0x9cf7ff,
        eyeGlow: 0xaffcff,
        eyeEmissive: 2.1,
        sclera: 0x38d8ff,
        transparent: true,
        opacity: 0.84,
        coatEmissive: 0x186b86,
        coatEmissiveIntensity: 0.65,
      };
    case 'fireshipCaptain':
      return {
        skin: 0x9e6f56,
        coat: 0x4a2116,
        coatSheen: 0xff8c42,
        shirt: 0x663626,
        sash: 0xff6228,
        trousers: 0x261a18,
        leather: 0x1e1310,
        metal: 0x8a5434,
        hair: 0x1c1412,
        hat: 0x2e1712,
        plume: 0xff7b2e,
        eyeGlow: 0xff9b38,
        eyeEmissive: 1.15,
        sclera: 0x421c10,
      };
    case 'mortarCaptain':
      return {
        skin: 0xb5866d,
        coat: 0x2f214a,
        coatSheen: 0xb77dff,
        shirt: 0xd4c6e6,
        sash: 0x9f54ff,
        trousers: 0x1b1728,
        leather: 0x1e1824,
        metal: 0xd9a84e,
        hair: 0x241d29,
        hat: 0x1d1630,
        plume: 0xc77dff,
        eyeGlow: 0xd8a6ff,
        eyeEmissive: 1.0,
        sclera: 0x2e1e48,
      };
    case 'healerCaptain':
      return {
        skin: 0xc49574,
        coat: 0x19473a,
        coatSheen: 0x54f2a8,
        shirt: 0xe6efe8,
        sash: 0x3ed894,
        trousers: 0x1c2c28,
        leather: 0x2a2018,
        metal: 0xe0b55a,
        hair: 0x2c221b,
        hat: 0x14332a,
        plume: 0x62f2b6,
        eyeGlow: 0x78ffd0,
        eyeEmissive: 0.75,
        sclera: 0xebf6ef,
      };
    case 'merchantCaptain':
      return {
        skin: 0xcf9b78,
        coat: 0x5c3c22,
        coatSheen: 0xe6be7e,
        shirt: 0xf4e8d2,
        sash: 0x2c8a66,
        trousers: 0x342821,
        leather: 0x3a2417,
        metal: 0xe8bc5c,
        hair: 0x45352b,
        hat: 0x2a1c14,
        plume: 0x54f2a8,
        eyeGlow: 0x385240,
        eyeEmissive: 0.1,
        sclera: 0xf5efe6,
      };
    case 'enemyCaptain':
      return {
        skin: 0xbe8769,
        coat: 0x4f1e1b,
        coatSheen: 0xb85242,
        shirt: 0xcdbba6,
        sash: 0xb5342b,
        trousers: 0x221b1e,
        leather: 0x241612,
        metal: 0xc79b4a,
        hair: 0x1d1412,
        hat: 0x1d1314,
        plume: 0xd93a2f,
        eyeGlow: 0xff6e4a,
        eyeEmissive: 0.75,
        sclera: 0x3f1b18,
      };
    case 'merchantCrew':
      return {
        skin: 0xc89270,
        coat: 0x6a5138,
        coatSheen: 0x997c5e,
        shirt: 0xe8dcc4,
        sash: 0x2d7d62,
        trousers: 0x38322c,
        leather: 0x332216,
        metal: 0xc99c4a,
        hair: 0x2b1e16,
        hat: 0x3a6452,
        plume: 0x54f2a8,
        eyeGlow: 0x3c2e22,
        eyeEmissive: 0.05,
        sclera: 0xf5eee2,
      };
    case 'enemyCrew':
      return {
        skin: 0xb98264,
        coat: 0x3b2624,
        coatSheen: 0x733e38,
        shirt: 0x9b8c7d,
        sash: 0x8f2924,
        trousers: 0x221d20,
        leather: 0x201512,
        metal: 0x9c7b42,
        hair: 0x1a1312,
        hat: 0x6b201c,
        plume: 0xd93a2f,
        eyeGlow: 0xff9b78,
        eyeEmissive: 0.3,
        sclera: 0x361e1a,
      };
    case 'heroCrew':
    default:
      return {
        skin: 0xcc9370,
        coat: 0x293b54,
        coatSheen: 0x6988b5,
        shirt: 0xeadcc6,
        sash: 0xa6322d,
        trousers: 0x2b3040,
        leather: 0x2c1b12,
        metal: 0xd9aa50,
        hair: 0x2c1c14,
        hat: 0x8c2420,
        plume: 0xf4c97a,
        eyeGlow: 0x284359,
        eyeEmissive: 0.1,
        sclera: 0xf4ede2,
      };
  }
}

interface CharacterMaterials {
  skin: THREE.MeshPhysicalMaterial;
  coat: THREE.MeshPhysicalMaterial;
  shirt: THREE.MeshStandardMaterial;
  sash: THREE.MeshPhysicalMaterial;
  trousers: THREE.MeshStandardMaterial;
  leather: THREE.MeshPhysicalMaterial;
  metal: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  hair: THREE.MeshStandardMaterial;
  hat: THREE.MeshPhysicalMaterial;
  plume: THREE.MeshPhysicalMaterial;
  sclera: THREE.MeshStandardMaterial;
  eye: THREE.MeshStandardMaterial;
}

function createCharacterMaterials(pal: CharacterPalette): CharacterMaterials {
  const tex = getCrewTextures();
  const transparent = Boolean(pal.transparent);
  const opacity = pal.opacity ?? 1;
  return {
    skin: new THREE.MeshPhysicalMaterial({
      color: pal.skin,
      roughness: 0.56,
      metalness: 0.02,
      sheen: 0.32,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0xff8060),
      transparent,
      opacity,
    }),
    coat: new THREE.MeshPhysicalMaterial({
      color: pal.coat,
      roughness: 0.62,
      metalness: 0.08,
      bumpMap: tex.clothBump,
      bumpScale: 0.012,
      sheen: 0.88,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color(pal.coatSheen),
      clearcoat: 0.08,
      side: THREE.DoubleSide,
      transparent,
      opacity,
      emissive: new THREE.Color(pal.coatEmissive ?? 0x000000),
      emissiveIntensity: pal.coatEmissiveIntensity ?? 0,
    }),
    shirt: new THREE.MeshStandardMaterial({
      color: pal.shirt,
      roughness: 0.8,
      metalness: 0.02,
      bumpMap: tex.clothBump,
      bumpScale: 0.008,
      transparent,
      opacity,
    }),
    sash: new THREE.MeshPhysicalMaterial({
      color: pal.sash,
      roughness: 0.46,
      metalness: 0.06,
      bumpMap: tex.clothBump,
      bumpScale: 0.009,
      sheen: 0.92,
      sheenColor: new THREE.Color(pal.sash),
      side: THREE.DoubleSide,
      transparent,
      opacity,
    }),
    trousers: new THREE.MeshStandardMaterial({
      color: pal.trousers,
      roughness: 0.78,
      metalness: 0.04,
      bumpMap: tex.clothBump,
      bumpScale: 0.008,
      transparent,
      opacity,
    }),
    leather: new THREE.MeshPhysicalMaterial({
      color: pal.leather,
      roughness: 0.4,
      metalness: 0.14,
      bumpMap: tex.leatherBump,
      bumpScale: 0.014,
      clearcoat: 0.24,
      clearcoatRoughness: 0.45,
      transparent,
      opacity,
    }),
    metal: new THREE.MeshStandardMaterial({
      color: pal.metal,
      roughness: 0.25,
      metalness: 0.88,
      bumpMap: tex.metalBump,
      bumpScale: 0.008,
      emissive: new THREE.Color(pal.metal),
      emissiveIntensity: 0.16,
      transparent,
      opacity,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0xdce4ee,
      roughness: 0.18,
      metalness: 0.94,
      emissive: new THREE.Color(0x9ab8d8),
      emissiveIntensity: 0.12,
      transparent,
      opacity,
    }),
    hair: new THREE.MeshStandardMaterial({
      color: pal.hair,
      roughness: 0.86,
      metalness: 0.04,
      bumpMap: tex.leatherBump,
      bumpScale: 0.01,
      transparent,
      opacity,
    }),
    hat: new THREE.MeshPhysicalMaterial({
      color: pal.hat,
      roughness: 0.64,
      metalness: 0.06,
      bumpMap: tex.clothBump,
      bumpScale: 0.011,
      sheen: 0.62,
      sheenColor: new THREE.Color(pal.coatSheen),
      transparent,
      opacity,
    }),
    plume: new THREE.MeshPhysicalMaterial({
      color: pal.plume,
      roughness: 0.44,
      sheen: 0.94,
      sheenColor: new THREE.Color(pal.plume),
      emissive: new THREE.Color(pal.plume),
      emissiveIntensity: pal.eyeEmissive > 1 ? 0.52 : 0.18,
      transparent,
      opacity,
    }),
    sclera: new THREE.MeshStandardMaterial({
      color: pal.sclera,
      roughness: 0.35,
      emissive: new THREE.Color(pal.eyeEmissive > 1 ? pal.eyeGlow : 0x000000),
      emissiveIntensity: pal.eyeEmissive > 1 ? 0.35 : 0,
    }),
    eye: new THREE.MeshStandardMaterial({
      color: pal.eyeGlow,
      emissive: new THREE.Color(pal.eyeGlow),
      emissiveIntensity: pal.eyeEmissive,
      roughness: 0.16,
    }),
  };
}

interface ArticulatedHumanoid {
  root: THREE.Group;
  hipsPivot: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  plumePivot: THREE.Group;
  capeMesh?: THREE.Mesh;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  mats: CharacterMaterials;
}

type PropHoldMode = 'helm' | 'cutlass' | 'spyglass' | 'rammer' | 'lantern' | 'none';

function buildHumanoidRig(
  role: CharacterRole,
  options: {
    scale?: number;
    leftProp?: PropHoldMode;
    rightProp?: PropHoldMode;
    crewHatStyle?: 'tricorn' | 'bandana' | 'crown';
    withBeard?: boolean;
    withCape?: boolean;
    withPauldrons?: boolean;
    withSpikes?: boolean;
  } = {},
): ArticulatedHumanoid {
  const g = getCrewGeos();
  const pal = getRolePalette(role);
  const mats = createCharacterMaterials(pal);
  const isOfficer =
    role === 'heroCaptain' ||
    role === 'enemyCaptain' ||
    role === 'bossAdmiral1' ||
    role === 'bossAdmiral2' ||
    role === 'bossAdmiral3' ||
    role === 'wraithCaptain' ||
    role === 'fireshipCaptain' ||
    role === 'mortarCaptain' ||
    role === 'healerCaptain' ||
    role === 'merchantCaptain';

  const root = new THREE.Group();
  root.scale.setScalar(options.scale ?? 1.0);

  // Heroic anatomical base (~1.54m at scale=1.0 -> 1.72m hero captain at scale=1.12):
  // Hips sit at y = 0.68 so boots rest flush on deck y = 0
  const hipsPivot = new THREE.Group();
  hipsPivot.position.set(0, 0.68, 0);
  root.add(hipsPivot);

  const pelvis = new THREE.Mesh(g.pelvis, mats.trousers);
  pelvis.castShadow = true;
  hipsPivot.add(pelvis);

  const sash = new THREE.Mesh(g.sash, mats.sash);
  sash.position.set(0, 0.072, 0);
  hipsPivot.add(sash);

  const buckle = new THREE.Mesh(g.beltBuckle, mats.metal);
  buckle.position.set(0, 0.072, -0.145);
  hipsPivot.add(buckle);

  // Draped sash tails + officer hip scabbard hanging cleanly along left hip (-X)
  if (isOfficer) {
    const tail1 = new THREE.Mesh(g.sashTail, mats.sash);
    tail1.rotation.x = Math.PI + 0.08;
    tail1.rotation.z = 0.22;
    tail1.position.set(-0.14, -0.09, -0.04);
    const tail2 = new THREE.Mesh(g.sashTail, mats.sash);
    tail2.scale.set(0.82, 0.78, 0.82);
    tail2.rotation.x = Math.PI + 0.14;
    tail2.rotation.z = 0.34;
    tail2.position.set(-0.16, -0.07, 0.02);
    const scabbard = new THREE.Mesh(g.scabbard, mats.leather);
    scabbard.rotation.x = -0.58;
    scabbard.rotation.z = 0.24;
    scabbard.position.set(-0.165, -0.16, 0.08);
    hipsPivot.add(tail1, tail2, scabbard);
  }

  // Articulated legs (boots anchored cleanly to y = 0 in root space)
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.092, -0.03, 0);

    const thigh = new THREE.Mesh(g.thigh, mats.trousers);
    thigh.position.set(0, -0.165, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Mesh(g.knee, mats.trousers);
    knee.position.set(0, -0.33, -0.008);
    hip.add(knee);

    const shin = new THREE.Mesh(g.shin, mats.trousers);
    shin.position.set(0, -0.44, 0);
    hip.add(shin);

    const bootShaft = new THREE.Mesh(g.bootShaft, mats.leather);
    bootShaft.position.set(0, -0.46, 0);
    bootShaft.castShadow = true;
    hip.add(bootShaft);

    if (isOfficer) {
      const cuff = new THREE.Mesh(g.bootCuff, mats.leather);
      cuff.position.set(0, -0.315, 0);
      const bootBuckle = new THREE.Mesh(g.bootBuckle, mats.metal);
      bootBuckle.position.set(0, -0.52, -0.06);
      hip.add(cuff, bootBuckle);
    }

    const bootHeel = new THREE.Mesh(g.bootHeel, mats.leather);
    bootHeel.position.set(0, -0.625, 0.025);
    const bootFoot = new THREE.Mesh(g.bootFoot, mats.leather);
    bootFoot.position.set(0, -0.616, -0.048);
    bootFoot.castShadow = true;
    hip.add(bootHeel, bootFoot);

    hipsPivot.add(hip);
    return hip;
  };

  const leftHip = buildLeg(-1);
  const rightHip = buildLeg(1);
  // Natural heroic sea-captain braced stance
  leftHip.rotation.set(0.08, 0, -0.05);
  rightHip.rotation.set(-0.09, 0, 0.05);

  // Upper torso & tailored double-breasted naval frock coat
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.085, 0);
  hipsPivot.add(torsoPivot);

  const chestMesh = new THREE.Mesh(g.torso, isOfficer ? mats.coat : mats.shirt);
  chestMesh.position.set(0, 0.22, 0);
  chestMesh.scale.set(1.08, 1.0, 0.78);
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torsoPivot.add(chestMesh);

  if (isOfficer) {
    // Layered waistcoat, ruffled linen shirt neckcloth, gold lapels & buttons, baldric + flintlock
    const waistcoat = new THREE.Mesh(g.waistcoat, mats.shirt);
    waistcoat.position.set(0, 0.19, -0.015);
    waistcoat.scale.set(0.84, 0.96, 0.76);
    torsoPivot.add(waistcoat);

    const cravat = new THREE.Mesh(g.cravat, mats.shirt);
    cravat.rotation.x = Math.PI;
    cravat.position.set(0, 0.36, -0.118);
    const ruffle = new THREE.Mesh(g.ruffle, mats.shirt);
    ruffle.position.set(0, 0.405, -0.08);
    ruffle.rotation.x = Math.PI * 0.42;
    torsoPivot.add(cravat, ruffle);

    for (const s of [-1, 1]) {
      const lapel = new THREE.Mesh(g.coatLapel, mats.metal);
      lapel.position.set(s * 0.082, 0.25, -0.132);
      lapel.rotation.z = s * -0.17;
      lapel.rotation.y = s * 0.22;
      torsoPivot.add(lapel);
    }
    for (let b = 0; b < 4; b += 1) {
      for (const s of [-1, 1]) {
        const btn = new THREE.Mesh(g.button, mats.metal);
        btn.position.set(s * 0.056, 0.09 + b * 0.072, -0.142);
        torsoPivot.add(btn);
      }
    }

    // Diagonal leather chest baldric + tucked flintlock pistol
    const baldric = new THREE.Mesh(g.baldric, mats.leather);
    baldric.position.set(0, 0.23, 0);
    baldric.rotation.z = 0.62;
    baldric.scale.set(1.12, 1.0, 0.84);
    torsoPivot.add(baldric);

    const pistolGroup = new THREE.Group();
    pistolGroup.position.set(0.068, 0.16, -0.148);
    pistolGroup.rotation.z = 0.62;
    const pGrip = new THREE.Mesh(g.pistolGrip, mats.leather);
    pGrip.position.set(0, 0.045, 0);
    pGrip.rotation.z = -0.35;
    const pBarrel = new THREE.Mesh(g.pistolBarrel, mats.metal);
    pBarrel.position.set(0, -0.045, -0.008);
    pistolGroup.add(pGrip, pBarrel);
    torsoPivot.add(pistolGroup);

    // Sweeping flared coattails (opening centered forward -Z around legs)
    const coatSkirt = new THREE.Mesh(g.coatSkirtBack, mats.coat);
    coatSkirt.position.set(0, -0.16, 0.025);
    coatSkirt.rotation.y = Math.PI;
    coatSkirt.castShadow = true;
    torsoPivot.add(coatSkirt);
  } else {
    // Sailor waistcoat vest over linen shirt
    const vest = new THREE.Mesh(g.torso, mats.coat);
    vest.position.set(0, 0.21, 0.006);
    vest.scale.set(1.1, 0.86, 0.81);
    torsoPivot.add(vest);
  }

  let capeMesh: THREE.Mesh | undefined;
  if (options.withCape) {
    const collar = new THREE.Mesh(g.capeCollar, mats.sash);
    collar.rotation.x = Math.PI * 0.45;
    collar.rotation.z = -Math.PI * 0.14;
    collar.position.set(0, 0.415, 0.01);
    torsoPivot.add(collar);

    capeMesh = new THREE.Mesh(g.cape, mats.sash);
    capeMesh.position.set(0, 0.04, 0.165);
    capeMesh.rotation.x = 0.18;
    capeMesh.castShadow = true;
    torsoPivot.add(capeMesh);
  }

  // Arms (facing forward -Z so character faces bow by default)
  const buildArm = (side: -1 | 1, prop: PropHoldMode): { shoulder: THREE.Group; elbow: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.218, 0.395, 0);

    if (options.withPauldrons) {
      const pauldron = new THREE.Mesh(g.pauldron, mats.metal);
      pauldron.position.set(side * 0.014, 0.025, 0);
      pauldron.scale.set(1.1, 0.72, 1.15);
      pauldron.castShadow = true;
      shoulder.add(pauldron);

      const fringe = new THREE.Mesh(g.epauletteFringe, mats.metal);
      fringe.position.set(side * 0.022, -0.028, 0);
      fringe.rotation.y = side > 0 ? -Math.PI * 0.15 : Math.PI * 0.85;
      shoulder.add(fringe);

      if (options.withSpikes) {
        const spike = new THREE.Mesh(g.pauldronSpike, mats.metal);
        spike.position.set(side * 0.042, 0.115, 0);
        spike.rotation.z = side * -0.45;
        shoulder.add(spike);
      }
    }

    const upper = new THREE.Mesh(g.upperArm, isOfficer ? mats.coat : mats.shirt);
    upper.position.set(0, -0.125, 0);
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.25, 0);
    shoulder.add(elbow);

    const lower = new THREE.Mesh(g.forearm, isOfficer ? mats.coat : mats.shirt);
    lower.position.set(0, -0.11, 0);
    lower.castShadow = true;
    elbow.add(lower);

    if (isOfficer) {
      const cuff = new THREE.Mesh(g.cuff, mats.metal);
      cuff.position.set(0, -0.195, 0);
      elbow.add(cuff);
    }

    const hand = new THREE.Mesh(g.hand, mats.skin);
    hand.position.set(0, -0.235, 0);
    const thumb = new THREE.Mesh(g.thumb, mats.skin);
    thumb.position.set(-side * 0.028, -0.228, -0.022);
    thumb.rotation.z = side * 0.5;
    elbow.add(hand, thumb);

    if (prop === 'cutlass') {
      const cutlassGroup = new THREE.Group();
      cutlassGroup.position.set(0, -0.24, -0.02);
      // Point sabre along -Z forward out of the gripped hand
      cutlassGroup.rotation.x = -Math.PI * 0.48;

      const hilt = new THREE.Mesh(g.hilt, mats.leather);
      const pommel = new THREE.Mesh(g.pommel, mats.metal);
      pommel.position.set(0, -0.082, 0);
      const bow = new THREE.Mesh(g.knuckleBow, mats.metal);
      bow.rotation.y = Math.PI * 0.5;
      bow.position.set(0, 0.01, -0.02);
      const blade = new THREE.Mesh(g.curvedBlade, mats.steel);
      blade.position.set(0, 0.07, 0);
      blade.castShadow = true;
      cutlassGroup.add(hilt, pommel, bow, blade);
      elbow.add(cutlassGroup);
    } else if (prop === 'spyglass') {
      // Pointed straight outward from the gripped hand so raised eye pose aligns along -Z horizon
      const scopeGroup = new THREE.Group();
      scopeGroup.position.set(0, -0.23, -0.05);
      scopeGroup.rotation.x = -Math.PI * 0.46;
      const sOuter = new THREE.Mesh(g.spyglassOuter, mats.leather);
      sOuter.position.set(0, 0.06, 0);
      const sMid = new THREE.Mesh(g.spyglassMid, mats.metal);
      sMid.position.set(0, 0.21, 0);
      const sTip = new THREE.Mesh(g.spyglassTip, mats.metal);
      sTip.position.set(0, 0.34, 0);
      scopeGroup.add(sOuter, sMid, sTip);
      elbow.add(scopeGroup);
    } else if (prop === 'rammer') {
      const staff = new THREE.Mesh(g.rammerStaff, mats.leather);
      staff.rotation.x = Math.PI * 0.42;
      staff.position.set(0, -0.22, -0.28);
      const head = new THREE.Mesh(g.rammerHead, mats.shirt);
      head.rotation.x = Math.PI * 0.42;
      head.position.set(0, -0.04, -0.84);
      elbow.add(staff, head);
    } else if (prop === 'lantern') {
      const staff = new THREE.Mesh(g.rammerStaff, mats.metal);
      staff.position.set(0, -0.02, -0.045);
      const cage = new THREE.Mesh(g.lanternCage, mats.metal);
      cage.position.set(0, 0.65, -0.045);
      const orb = new THREE.Mesh(g.lanternOrb, mats.eye);
      orb.position.set(0, 0.65, -0.045);
      elbow.add(staff, cage, orb);
    }

    torsoPivot.add(shoulder);
    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1, options.leftProp ?? 'none');
  const rightArm = buildArm(1, options.rightProp ?? 'none');

  // Sculpted Realistic Head, Sclera+Iris Eyes, Cheekbones, Ears, Hair & Tricorn/Crown
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.45, 0);
  torsoPivot.add(headPivot);

  const neck = new THREE.Mesh(g.neck, mats.skin);
  neck.position.set(0, 0.042, 0);
  headPivot.add(neck);

  const cranium = new THREE.Mesh(g.head, mats.skin);
  cranium.position.set(0, 0.145, 0);
  cranium.scale.set(0.92, 1.08, 0.96);
  cranium.castShadow = true;
  headPivot.add(cranium);

  const jaw = new THREE.Mesh(g.jaw, mats.skin);
  jaw.position.set(0, 0.088, -0.028);
  headPivot.add(jaw);

  for (const s of [-1, 1]) {
    const cheek = new THREE.Mesh(g.cheek, mats.skin);
    cheek.position.set(s * 0.056, 0.128, -0.068);
    const ear = new THREE.Mesh(g.ear, mats.skin);
    ear.scale.set(0.5, 1.2, 0.85);
    ear.position.set(s * 0.098, 0.138, 0.008);
    const hairLock = new THREE.Mesh(g.hairLock, mats.hair);
    hairLock.position.set(s * 0.086, 0.08, 0.042);
    hairLock.rotation.z = s * 0.14;
    headPivot.add(cheek, ear, hairLock);
  }

  const nose = new THREE.Mesh(g.nose, mats.skin);
  nose.rotation.x = -Math.PI * 0.42;
  nose.position.set(0, 0.138, -0.105);
  headPivot.add(nose);

  const brow = new THREE.Mesh(g.brow, mats.hair);
  brow.position.set(0, 0.172, -0.088);
  headPivot.add(brow);

  for (const s of [-1, 1]) {
    const sclera = new THREE.Mesh(g.eyeSclera, mats.sclera);
    sclera.scale.set(1.1, 0.85, 0.7);
    sclera.position.set(s * 0.038, 0.154, -0.088);
    const iris = new THREE.Mesh(g.eyeIris, mats.eye);
    iris.position.set(s * 0.038, 0.154, -0.097);
    headPivot.add(sclera, iris);
  }

  if (options.withBeard) {
    const mustache = new THREE.Mesh(g.mustache, mats.hair);
    mustache.position.set(0, 0.108, -0.098);
    const beard = new THREE.Mesh(g.beard, mats.hair);
    beard.rotation.x = Math.PI + 0.12;
    beard.position.set(0, 0.032, -0.066);
    headPivot.add(mustache, beard);
    if (isOfficer) {
      for (const s of [-1, 1]) {
        const braid = new THREE.Mesh(g.beardBraid, mats.hair);
        braid.position.set(s * 0.034, 0.015, -0.082);
        braid.rotation.z = s * -0.12;
        const ring = new THREE.Mesh(g.button, mats.metal);
        ring.scale.set(1.4, 0.8, 1.4);
        ring.position.set(s * 0.036, -0.025, -0.082);
        headPivot.add(braid, ring);
      }
    }
  }

  const plumePivot = new THREE.Group();
  plumePivot.position.set(-0.082, 0.285, 0.035);
  headPivot.add(plumePivot);

  const hatStyle = options.crewHatStyle ?? (isOfficer ? 'tricorn' : 'bandana');
  if (hatStyle === 'tricorn' || hatStyle === 'crown') {
    const crown = new THREE.Mesh(g.hatCrown, mats.hat);
    crown.position.set(0, 0.242, 0);
    crown.castShadow = true;
    headPivot.add(crown);

    const band = new THREE.Mesh(g.hatBand, mats.sash);
    band.position.set(0, 0.205, 0);
    headPivot.add(band);

    const brim = new THREE.Mesh(g.hatBrim, mats.hat);
    brim.position.set(0, 0.195, 0);
    brim.castShadow = true;
    headPivot.add(brim);

    // Three upturned pinched tricorn brim wings + stitched gold trim piping
    for (let f = 0; f < 3; f += 1) {
      const a = (f / 3) * Math.PI * 2 + Math.PI;
      const wing = new THREE.Mesh(g.hatWing, mats.hat);
      wing.position.set(Math.sin(a) * 0.158, 0.232, Math.cos(a) * 0.158);
      wing.rotation.y = a;
      wing.rotation.x = 0.44;
      wing.castShadow = true;

      const piping = new THREE.Mesh(g.hatTrimPiping, mats.metal);
      piping.position.set(Math.sin(a) * 0.165, 0.275, Math.cos(a) * 0.165);
      piping.rotation.y = a;
      piping.rotation.x = 0.44;
      headPivot.add(wing, piping);
    }

    const cockade = new THREE.Mesh(g.hatCockade, mats.metal);
    cockade.position.set(-0.098, 0.245, -0.088);
    headPivot.add(cockade);

    if (hatStyle === 'crown') {
      for (let sp = 0; sp < 5; sp += 1) {
        const a = (sp / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(g.crownSpike, mats.metal);
        spike.position.set(Math.sin(a) * 0.105, 0.345, Math.cos(a) * 0.105);
        spike.rotation.z = -Math.sin(a) * 0.18;
        spike.rotation.x = Math.cos(a) * 0.18;
        headPivot.add(spike);
      }
    }

    const plume1 = new THREE.Mesh(g.plumeBase, mats.plume);
    plume1.rotation.z = 0.48;
    plume1.rotation.x = -0.38;
    plume1.position.set(-0.036, 0.072, 0.058);
    const plume2 = new THREE.Mesh(g.plumeTip, mats.plume);
    plume2.rotation.z = 0.72;
    plume2.rotation.x = -0.58;
    plume2.position.set(-0.108, 0.145, 0.155);
    plumePivot.add(plume1, plume2);
  } else {
    // Sailor knit bandana wrap with fluttering tail
    const wrap = new THREE.Mesh(g.hatCrown, mats.hat);
    wrap.scale.set(1.02, 0.72, 1.02);
    wrap.position.set(0, 0.205, 0);
    const tail = new THREE.Mesh(g.bandanaTail, mats.hat);
    tail.rotation.x = 1.15;
    tail.position.set(0.035, 0.16, 0.145);
    headPivot.add(wrap, tail);
  }

  return {
    root,
    hipsPivot,
    torsoPivot,
    headPivot,
    plumePivot,
    capeMesh,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip,
    rightHip,
    mats,
  };
}

export function resolveAdmiralRole(isBoss: boolean, archetype: EnemyArchetype, actId?: ActId): CharacterRole {
  if (isBoss) {
    if (actId === 3) return 'bossAdmiral3';
    if (actId === 2) return 'bossAdmiral2';
    return 'bossAdmiral1';
  }
  switch (archetype) {
    case 'fireship':
      return 'fireshipCaptain';
    case 'mortar':
      return 'mortarCaptain';
    case 'healer':
      return 'healerCaptain';
    case 'wraith':
      return 'wraithCaptain';
    default:
      return 'enemyCaptain';
  }
}

export function buildShipCrew(options: {
  isEnemy: boolean;
  isBoss: boolean;
  archetype: EnemyArchetype;
  shipClass?: ShipClassId;
  actId?: ActId;
  isConvoyEscort?: boolean;
}): BuiltShipCrew {
  const deckCharactersGroup = new THREE.Group();
  const rigLookoutGroup = new THREE.Group();
  const fineCrewGroup = new THREE.Group();
  const midCrewGroup = new THREE.Group();
  deckCharactersGroup.add(midCrewGroup);
  deckCharactersGroup.add(fineCrewGroup);

  const captainRole: CharacterRole = !options.isEnemy
    ? options.isConvoyEscort
      ? 'healerCaptain'
      : 'heroCaptain'
    : resolveAdmiralRole(options.isBoss, options.archetype, options.actId);

  const isCrownAdmiral = captainRole === 'bossAdmiral2' || captainRole === 'bossAdmiral3';
  const captain = buildHumanoidRig(captainRole, {
    scale: options.isBoss ? 1.24 : 1.12,
    leftProp: 'none',
    rightProp: !options.isEnemy && !options.isConvoyEscort ? 'cutlass' : options.isBoss ? 'cutlass' : 'spyglass',
    crewHatStyle: isCrownAdmiral ? 'crown' : 'tricorn',
    withBeard: true,
    withCape: !options.isEnemy && !options.isConvoyEscort ? true : options.isBoss,
    withPauldrons: true,
    withSpikes: options.isBoss,
  });
  // Quarterdeck planks sit cleanly at y = 1.855, behind helmStand (z=1.68) & clear of skylight (z=2.19)
  captain.root.position.set(0, 1.855, 1.98);
  midCrewGroup.add(captain.root);

  // Quartermaster / Bosun standing watch on Forecastle deck (y = 1.62)
  const crewRole: CharacterRole = options.isEnemy ? 'enemyCrew' : 'heroCrew';
  const bosun = buildHumanoidRig(crewRole, {
    scale: 1.0,
    leftProp: 'none',
    rightProp: !options.isEnemy ? 'spyglass' : 'lantern',
    crewHatStyle: 'bandana',
    withBeard: false,
  });
  bosun.root.position.set(-0.36, 1.62, -3.18);
  bosun.root.rotation.y = 0.24;
  fineCrewGroup.add(bosun.root);

  // Port & Starboard Broadside Gunners bracing along main deck gangways (y = 1.24)
  const portGunner = buildHumanoidRig(crewRole, {
    scale: 0.98,
    leftProp: 'none',
    rightProp: 'rammer',
    crewHatStyle: 'bandana',
  });
  portGunner.root.position.set(-0.88, 1.24, 0.25);
  portGunner.root.rotation.y = Math.PI * 0.42;
  fineCrewGroup.add(portGunner.root);

  const stbdGunner = buildHumanoidRig(crewRole, {
    scale: 0.98,
    leftProp: 'none',
    rightProp: 'rammer',
    crewHatStyle: 'bandana',
  });
  stbdGunner.root.position.set(0.88, 1.24, -1.05);
  stbdGunner.root.rotation.y = -Math.PI * 0.42;
  fineCrewGroup.add(stbdGunner.root);

  // Extra fore-deck mate visible on larger hulls (Frigate / Man-o'-War / Act Boss)
  const extraDeckMate = buildHumanoidRig(crewRole, {
    scale: 1.0,
    leftProp: 'none',
    rightProp: 'cutlass',
    crewHatStyle: 'bandana',
  });
  extraDeckMate.root.position.set(0.68, 1.62, -3.22);
  extraDeckMate.root.rotation.y = -0.32;
  extraDeckMate.root.visible =
    options.isBoss || options.shipClass === 'frigate' || options.shipClass === 'manowar';
  fineCrewGroup.add(extraDeckMate.root);

  // Crow's Nest Lookout standing inside rigPivot at y = 5.76
  const lookout = buildHumanoidRig(crewRole, {
    scale: 0.92,
    leftProp: 'none',
    rightProp: 'spyglass',
    crewHatStyle: 'bandana',
  });
  lookout.root.position.set(0, 5.76, -0.35);
  rigLookoutGroup.add(lookout.root);

  let broadsideOrderTimer = 0;
  let broadsideSide: 'port' | 'starboard' | 'both' = 'both';
  let shipDamageRatio = 1;

  return {
    deckCharactersGroup,
    rigLookoutGroup,
    setCrestStyle(crestId: ShipCrestId) {
      if (options.isEnemy || options.isConvoyEscort) return;
      const spec = SHIP_CREST_SPECS[crestId] ?? SHIP_CREST_SPECS.corsair;
      captain.mats.sash.color.setHex(spec.pennantHex);
      captain.mats.sash.sheenColor.setHex(spec.pennantHex);
      captain.mats.plume.color.setHex(spec.trimHex);
      captain.mats.plume.emissive.setHex(spec.trimHex);
      captain.mats.metal.color.setHex(spec.trimHex);
      if (crestId === 'crimson') {
        captain.mats.coat.color.setHex(0x561418);
        captain.mats.coat.sheenColor.setHex(0xd94848);
      } else if (crestId === 'ashen') {
        captain.mats.coat.color.setHex(0x282c38);
        captain.mats.coat.sheenColor.setHex(0xffb44c);
      } else if (crestId === 'abyssal') {
        captain.mats.coat.color.setHex(0x132844);
        captain.mats.coat.sheenColor.setHex(0x5ce8d8);
      } else {
        captain.mats.coat.color.setHex(0x1a263b);
        captain.mats.coat.sheenColor.setHex(0x8fb2eb);
      }
    },
    setShipClass(shipClass: ShipClassId) {
      extraDeckMate.root.visible =
        options.isBoss || shipClass === 'frigate' || shipClass === 'manowar';
    },
    setBossEnraged(enraged: boolean) {
      if (!options.isBoss) return;
      if (enraged) {
        captain.mats.eye.emissiveIntensity = 2.6;
        captain.mats.plume.emissiveIntensity = 0.85;
      }
    },
    setDamageState(damageRatio: number) {
      shipDamageRatio = Math.max(0, Math.min(1, damageRatio));
    },
    triggerBroadsideOrder(side: 'port' | 'starboard' | 'both') {
      broadsideOrderTimer = 1.15;
      broadsideSide = side;
    },
    update(time, dt, wheelAngle, speed, combatIntensity, camDist) {
      const showMid = camDist < 105;
      const showFine = camDist < 54;
      deckCharactersGroup.visible = showMid;
      rigLookoutGroup.visible = showFine;
      fineCrewGroup.visible = showFine;
      if (!showMid) return;

      broadsideOrderTimer = Math.max(0, broadsideOrderTimer - dt);
      const orderAmt = broadsideOrderTimer > 0 ? Math.sin((broadsideOrderTimer / 1.15) * Math.PI) : 0;

      // Captain breathes, braces knees on waves, grips helm & raises cutlass during combat/orders
      const breathe = Math.sin(time * 2.4) * 0.015;
      const braceSway = Math.sin(time * 1.9) * (0.04 + Math.min(0.08, speed * 0.005));
      captain.hipsPivot.position.y = 0.68 + breathe * 0.5;
      captain.hipsPivot.rotation.z = braceSway;
      captain.torsoPivot.rotation.x = 0.06 + combatIntensity * 0.06;
      captain.torsoPivot.rotation.y =
        orderAmt > 0.02
          ? (broadsideSide === 'port' ? 0.45 : broadsideSide === 'starboard' ? -0.45 : 0) * orderAmt
          : Math.sin(time * 1.1) * 0.08;
      captain.headPivot.rotation.y =
        orderAmt > 0.02 ? captain.torsoPivot.rotation.y * 0.5 : Math.sin(time * 0.85) * 0.24;
      captain.plumePivot.rotation.z = Math.sin(time * 5.8) * 0.14;
      captain.plumePivot.rotation.x = -0.18 - Math.min(0.28, speed * 0.02) + Math.cos(time * 4.5) * 0.08;
      if (captain.capeMesh) {
        captain.capeMesh.rotation.x = 0.18 + Math.min(0.42, speed * 0.03) + Math.sin(time * 5.2) * 0.07;
      }

      // Left arm grips wheel rim dynamically matching helm rotation
      captain.leftShoulder.rotation.set(0.88 + Math.sin(wheelAngle) * 0.22, 0.14, -0.14);
      captain.leftElbow.rotation.set(0.48, 0, 0.12);

      // Right arm either braces at ready or raises curved cutlass dramatically on broadside orders
      if (!options.isEnemy && !options.isConvoyEscort) {
        const saluteLift = orderAmt * 1.05 + combatIntensity * 0.35;
        captain.rightShoulder.rotation.set(
          0.76 + saluteLift - Math.sin(wheelAngle) * 0.14,
          -0.18 - orderAmt * 0.25,
          0.22 + orderAmt * 0.28,
        );
        captain.rightElbow.rotation.set(0.65 - saluteLift * 0.28, 0, -0.1);
      } else {
        const commandLift = Math.sin(time * 2.2) * 0.16 + orderAmt * 0.9;
        captain.rightShoulder.rotation.set(0.82 + commandLift, -0.14, 0.18);
        captain.rightElbow.rotation.set(0.58, 0, 0);
      }

      if (!showFine) return;

      // Forecastle Bosun scans forward horizon with spyglass held at eye level
      bosun.torsoPivot.rotation.y = Math.sin(time * 0.95 + 1.2) * 0.32;
      bosun.headPivot.rotation.y = Math.sin(time * 1.15 + 0.6) * 0.26;
      if (!options.isEnemy) {
        bosun.rightShoulder.rotation.set(1.12, -0.22, 0.12);
        bosun.rightElbow.rotation.set(0.45, 0, 0);
      } else {
        bosun.rightShoulder.rotation.set(0.95 + Math.sin(time * 2.4) * 0.14, -0.15, 0.16);
        bosun.rightElbow.rotation.set(0.42, 0, 0);
      }
      bosun.leftShoulder.rotation.set(0.28, 0, -0.2);

      // Broadside Gunners swab & recoil when their side fires
      const portKick = orderAmt > 0 && (broadsideSide === 'port' || broadsideSide === 'both') ? orderAmt : 0;
      const stbdKick = orderAmt > 0 && (broadsideSide === 'starboard' || broadsideSide === 'both') ? orderAmt : 0;
      const swabWave = Math.sin(time * 3.4);

      portGunner.torsoPivot.rotation.x = 0.2 + swabWave * 0.12 - portKick * 0.28;
      portGunner.rightShoulder.rotation.set(0.95 + swabWave * 0.25 + portKick * 0.45, -0.15, 0.12);
      portGunner.rightElbow.rotation.set(0.48, 0, 0);
      portGunner.leftShoulder.rotation.set(0.75 - swabWave * 0.18, 0.22, -0.1);

      stbdGunner.torsoPivot.rotation.x = 0.2 - swabWave * 0.12 - stbdKick * 0.28;
      stbdGunner.rightShoulder.rotation.set(0.95 - swabWave * 0.25 + stbdKick * 0.45, -0.15, 0.12);
      stbdGunner.rightElbow.rotation.set(0.48, 0, 0);
      stbdGunner.leftShoulder.rotation.set(0.75 + swabWave * 0.18, 0.22, -0.1);

      if (extraDeckMate.root.visible) {
        extraDeckMate.torsoPivot.rotation.y = Math.cos(time * 1.4) * 0.26;
        extraDeckMate.rightShoulder.rotation.set(0.75 + combatIntensity * 0.6, -0.2, 0.18);
      }

      // Crow's Nest Lookout sweeps horizon continuously with brass telescope aimed forward
      lookout.torsoPivot.rotation.y = Math.sin(time * 0.65) * 0.72;
      lookout.headPivot.rotation.x = 0.08 + Math.sin(time * 1.3) * 0.06;
      lookout.rightShoulder.rotation.set(1.15, -0.2, 0.12);
      lookout.rightElbow.rotation.set(0.44, 0, 0);
      lookout.leftShoulder.rotation.set(0.62, 0.2, -0.18);

      // Subtle slump when hull critically damaged
      if (shipDamageRatio < 0.4) {
        captain.torsoPivot.rotation.x += (0.4 - shipDamageRatio) * 0.25;
      }
    },
  };
}

export interface BuiltMerchantCrew {
  group: THREE.Group;
  update: (time: number, inRange: boolean, camDist: number) => void;
}

export function buildMerchantCrew(): BuiltMerchantCrew {
  const group = new THREE.Group();

  const skipper = buildHumanoidRig('merchantCaptain', {
    scale: 1.08,
    leftProp: 'none',
    rightProp: 'lantern',
    crewHatStyle: 'tricorn',
    withBeard: true,
    withPauldrons: true,
  });
  skipper.root.position.set(0, 1.14, 1.98);
  group.add(skipper.root);

  const deckhand = buildHumanoidRig('merchantCrew', {
    scale: 0.98,
    leftProp: 'none',
    rightProp: 'spyglass',
    crewHatStyle: 'bandana',
  });
  deckhand.root.position.set(-0.42, 1.14, -1.62);
  deckhand.root.rotation.y = 0.25;
  group.add(deckhand.root);

  return {
    group,
    update(time: number, inRange: boolean, camDist: number) {
      group.visible = camDist < 96;
      if (!group.visible) return;
      const hail = inRange ? 0.55 + Math.sin(time * 4.8) * 0.22 : Math.sin(time * 1.8) * 0.08;
      skipper.torsoPivot.rotation.y = Math.sin(time * 0.9) * 0.18;
      skipper.rightShoulder.rotation.set(0.92 + hail, -0.15, 0.18);
      skipper.rightElbow.rotation.set(0.45, 0, 0);
      skipper.leftShoulder.rotation.set(0.42, 0.12, -0.15);
      skipper.plumePivot.rotation.z = Math.sin(time * 5.0) * 0.12;

      deckhand.torsoPivot.rotation.y = Math.sin(time * 1.1 + 1.4) * 0.35;
      deckhand.rightShoulder.rotation.set(1.12, -0.2, 0.12);
      deckhand.rightElbow.rotation.set(0.45, 0, 0);
    },
  };
}
