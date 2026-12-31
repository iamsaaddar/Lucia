import * as THREE from 'three';
import type {
  AccessoriesSpec,
  BottomSpec,
  HairSpec,
  OutfitConfig,
  ShoeSpec,
  TopSpec,
} from '@/lib/wardrobe';
import {
  createFabricTextures,
  createHairTexture,
  createIrisTexture,
  createSkinTexture,
} from './textures';

interface ContourSlice {
  y: number;
  rx: number;
  rzFront: number;
  rzBack: number;
  cx?: number;
  cz?: number;
  /** Optional subtle bust shaping factor on front face */
  bust?: number;
  /** Optional glute split/roundness factor on back face */
  glute?: number;
  /** Optional waist/hem wave or fray */
  hemWave?: number;
}

/**
 * Generates an organic lofted BufferGeometry with independent front/back radii
 * and UVs centered at u = 0.5 on the +Z front face so prints align on the chest.
 */
function createContouredLoft(
  slices: ContourSlice[],
  radialSegments = 40,
  capTop = false,
  capBottom = false
): THREE.BufferGeometry {
  const rows = slices.length;
  const cols = radialSegments + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rows; r++) {
    const s = slices[r];
    const v = rows > 1 ? 1 - r / (rows - 1) : 0; // v=1 at bottom, 0 at top -> flips CanvasTexture nicely? Actually Three CanvasTexture has flipY=true so v=1 is top!
    const tv = rows > 1 ? r / (rows - 1) : 0;
    const cx = s.cx ?? 0;
    const cz = s.cz ?? 0;

    for (let c = 0; c < cols; c++) {
      const u = c / radialSegments;
      // theta goes backwards so u increases left-to-right across the +Z front face
      // and triangle winding (a, b, d) produces outward-facing normals.
      const theta = (1 - u) * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const isFront = cosT < 0; // -cosT is +Z when theta = PI
      const zSign = -cosT; // +1 at front (theta=PI), -1 at back (theta=0)

      let rx = s.rx;
      let rz = zSign >= 0 ? s.rzFront : s.rzBack;

      if (s.bust && s.bust > 0 && zSign > 0) {
        const chestLobe = Math.pow(Math.abs(Math.sin(theta * 2)), 0.7) * Math.pow(zSign, 1.4);
        // twin soft bust lobes around +/- 28 deg from front
        const frontAngle = Math.abs(Math.atan2(sinT, zSign));
        const lobe = Math.exp(-Math.pow((frontAngle - 0.48) / 0.34, 2));
        rz += s.bust * (0.45 * lobe + 0.14 * Math.pow(zSign, 2) + 0.03 * chestLobe);
      }

      if (s.glute && s.glute > 0 && zSign < 0) {
        const backZ = -zSign;
        const backAngle = Math.abs(Math.atan2(sinT, backZ));
        const cheek = Math.exp(-Math.pow((backAngle - 0.5) / 0.42, 2));
        const cleft = Math.exp(-Math.pow(backAngle / 0.14, 2));
        rz += s.glute * (0.55 * cheek - 0.2 * cleft * backZ);
        rx += s.glute * 0.05 * backZ;
      }

      let y = s.y;
      if (s.hemWave) {
        y += Math.sin(theta * 14) * s.hemWave + Math.cos(theta * 7) * s.hemWave * 0.5;
      }

      const x = cx + sinT * rx;
      const z = cz + zSign * rz;

      positions.push(x, y, z);
      uvs.push(u, tv);
      void v;
      void isFront;
    }
  }

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < radialSegments; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, b, d);
      indices.push(b, e, d);
    }
  }

  if (capBottom && rows > 0) {
    const s = slices[0];
    const centerIdx = positions.length / 3;
    positions.push(s.cx ?? 0, s.y, s.cz ?? 0);
    uvs.push(0.5, 0);
    for (let c = 0; c < radialSegments; c++) {
      indices.push(centerIdx, c + 1, c);
    }
  }

  if (capTop && rows > 0) {
    const s = slices[rows - 1];
    const centerIdx = positions.length / 3;
    const base = (rows - 1) * cols;
    positions.push(s.cx ?? 0, s.y, s.cz ?? 0);
    uvs.push(0.5, 1);
    for (let c = 0; c < radialSegments; c++) {
      indices.push(centerIdx, base + c, base + c + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function disposeGroupResources(group: THREE.Group) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      geometries.add(mesh.geometry);
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        materials.add(m);
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) textures.add(std.map);
        if (std.bumpMap) textures.add(std.bumpMap);
        if (std.roughnessMap) textures.add(std.roughnessMap);
        if (std.normalMap) textures.add(std.normalMap);
        if (std.metalnessMap) textures.add(std.metalnessMap);
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  textures.forEach((t) => t.dispose());
  materials.forEach((m) => m.dispose());
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
}

function enableShadows(group: THREE.Object3D) {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
}

function offsetSlices(
  slices: ContourSlice[],
  pad: number,
  extraBust = 0,
  extraGlute = 0
): ContourSlice[] {
  return slices.map((s) => ({
    ...s,
    rx: s.rx + pad,
    rzFront: s.rzFront + pad,
    rzBack: s.rzBack + pad,
    bust: s.bust ? s.bust + extraBust : extraBust > 0 ? extraBust : undefined,
    glute: s.glute ? s.glute + extraGlute : extraGlute > 0 ? extraGlute : undefined,
  }));
}

// Base anatomical contours (in meters, feet planted at y = 0)
const TORSO_SLICES: ContourSlice[] = [
  { y: 0.80, rx: 0.145, rzFront: 0.088, rzBack: 0.115, cz: -0.012, glute: 0.032 },
  { y: 0.87, rx: 0.172, rzFront: 0.102, rzBack: 0.128, cz: -0.014, glute: 0.044 },
  { y: 0.94, rx: 0.168, rzFront: 0.098, rzBack: 0.112, cz: -0.008, glute: 0.025 },
  { y: 1.01, rx: 0.136, rzFront: 0.084, rzBack: 0.088, cz: 0.0 },
  { y: 1.07, rx: 0.118, rzFront: 0.078, rzBack: 0.080, cz: 0.004 },
  { y: 1.14, rx: 0.128, rzFront: 0.085, rzBack: 0.084, cz: 0.005 },
  { y: 1.21, rx: 0.142, rzFront: 0.096, rzBack: 0.090, cz: 0.005, bust: 0.018 },
  { y: 1.28, rx: 0.148, rzFront: 0.102, rzBack: 0.094, cz: 0.002, bust: 0.045 },
  { y: 1.35, rx: 0.156, rzFront: 0.092, rzBack: 0.094, cz: -0.002, bust: 0.022 },
  { y: 1.42, rx: 0.176, rzFront: 0.078, rzBack: 0.084, cz: -0.004 },
  { y: 1.46, rx: 0.092, rzFront: 0.056, rzBack: 0.058, cz: 0.0 },
];

const LEFT_LEG_X = 0.092;
const RIGHT_LEG_X = -0.092;

function createLegSlices(sideSign: 1 | -1): ContourSlice[] {
  const hipX = sideSign * LEFT_LEG_X;
  return [
    { y: 0.06, rx: 0.036, rzFront: 0.038, rzBack: 0.039, cx: hipX * 1.06, cz: -0.008 },
    { y: 0.14, rx: 0.038, rzFront: 0.040, rzBack: 0.042, cx: hipX * 1.05, cz: -0.01 },
    { y: 0.28, rx: 0.054, rzFront: 0.051, rzBack: 0.062, cx: hipX * 1.03, cz: -0.014 },
    { y: 0.40, rx: 0.050, rzFront: 0.050, rzBack: 0.054, cx: hipX * 1.01, cz: -0.005 },
    { y: 0.49, rx: 0.053, rzFront: 0.056, rzBack: 0.052, cx: hipX, cz: 0.004 },
    { y: 0.62, rx: 0.069, rzFront: 0.069, rzBack: 0.072, cx: hipX * 0.99, cz: 0.003 },
    { y: 0.76, rx: 0.084, rzFront: 0.083, rzBack: 0.092, cx: hipX * 0.94, cz: -0.005 },
    { y: 0.88, rx: 0.092, rzFront: 0.088, rzBack: 0.104, cx: hipX * 0.84, cz: -0.01 },
  ];
}

function createGarmentMaterial(
  spec: TopSpec | BottomSpec,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.MeshPhysicalMaterial {
  const texSet = createFabricTextures(spec, anisotropy, repeatX, repeatY);
  return new THREE.MeshPhysicalMaterial({
    map: texSet.map,
    bumpMap: texSet.bumpMap,
    bumpScale: spec.fabric === 'metallic' ? 0.008 : spec.fabric === 'leather' ? 0.006 : 0.004,
    roughnessMap: texSet.roughnessMap,
    roughness: spec.roughness,
    metalness: spec.metalness,
    sheen: spec.sheen,
    sheenRoughness: spec.fabric === 'silk' ? 0.35 : 0.65,
    sheenColor: new THREE.Color(spec.secondaryColor).lerp(new THREE.Color('#FFFFFF'), 0.45),
    clearcoat: spec.fabric === 'leather' ? 0.35 : spec.fabric === 'metallic' ? 0.55 : 0.0,
    clearcoatRoughness: spec.fabric === 'leather' ? 0.35 : 0.25,
    side: THREE.DoubleSide,
  });
}

function sampleTorsoAt(yTarget: number): ContourSlice {
  for (let i = 0; i < TORSO_SLICES.length - 1; i++) {
    const a = TORSO_SLICES[i];
    const b = TORSO_SLICES[i + 1];
    if (yTarget >= a.y && yTarget <= b.y) {
      const t = (yTarget - a.y) / (b.y - a.y);
      return {
        y: yTarget,
        rx: THREE.MathUtils.lerp(a.rx, b.rx, t),
        rzFront: THREE.MathUtils.lerp(a.rzFront, b.rzFront, t),
        rzBack: THREE.MathUtils.lerp(a.rzBack, b.rzBack, t),
        cx: THREE.MathUtils.lerp(a.cx ?? 0, b.cx ?? 0, t),
        cz: THREE.MathUtils.lerp(a.cz ?? 0, b.cz ?? 0, t),
        bust: THREE.MathUtils.lerp(a.bust ?? 0, b.bust ?? 0, t),
        glute: THREE.MathUtils.lerp(a.glute ?? 0, b.glute ?? 0, t),
      };
    }
  }
  return TORSO_SLICES[0];
}

function sliceRange(yMin: number, yMax: number, steps = 10): ContourSlice[] {
  const out: ContourSlice[] = [];
  for (let i = 0; i <= steps; i++) {
    const y = THREE.MathUtils.lerp(yMin, yMax, i / steps);
    out.push(sampleTorsoAt(y));
  }
  return out;
}

function sampleLegAt(slices: ContourSlice[], yTarget: number): ContourSlice {
  for (let i = 0; i < slices.length - 1; i++) {
    const a = slices[i];
    const b = slices[i + 1];
    if (yTarget >= a.y && yTarget <= b.y) {
      const t = (yTarget - a.y) / (b.y - a.y);
      return {
        y: yTarget,
        rx: THREE.MathUtils.lerp(a.rx, b.rx, t),
        rzFront: THREE.MathUtils.lerp(a.rzFront, b.rzFront, t),
        rzBack: THREE.MathUtils.lerp(a.rzBack, b.rzBack, t),
        cx: THREE.MathUtils.lerp(a.cx ?? 0, b.cx ?? 0, t),
        cz: THREE.MathUtils.lerp(a.cz ?? 0, b.cz ?? 0, t),
      };
    }
  }
  return slices[0];
}

function legSliceRange(sideSign: 1 | -1, yMin: number, yMax: number, steps = 8): ContourSlice[] {
  const base = createLegSlices(sideSign);
  const out: ContourSlice[] = [];
  for (let i = 0; i <= steps; i++) {
    out.push(sampleLegAt(base, THREE.MathUtils.lerp(yMin, yMax, i / steps)));
  }
  return out;
}

export interface CharacterController {
  root: THREE.Group;
  applyOutfit: (outfit: OutfitConfig) => void;
  updateIdle: (timeSeconds: number, enabled: boolean) => void;
  dispose: () => void;
}

export function createLuciaCharacter(anisotropy = 4): CharacterController {
  const root = new THREE.Group();
  root.name = 'lucia-character';

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.48, 0.005);
  bodyRig.add(headPivot);

  // Shared body materials
  const skinTex = createSkinTexture(anisotropy);
  const skinMat = new THREE.MeshPhysicalMaterial({
    map: skinTex,
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.25,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#FFD2B8'),
  });

  const lipMat = new THREE.MeshPhysicalMaterial({
    color: '#A65B51',
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.32,
    clearcoatRoughness: 0.28,
  });

  const lashMat = new THREE.MeshStandardMaterial({
    color: '#19100C',
    roughness: 0.72,
    metalness: 0.0,
  });

  const irisTex = createIrisTexture(anisotropy);
  const eyeMat = new THREE.MeshPhysicalMaterial({
    map: irisTex,
    roughness: 0.08,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  // ── Torso & Pelvis ──
  const torsoMesh = new THREE.Mesh(createContouredLoft(TORSO_SLICES, 44, true, true), skinMat);
  bodyRig.add(torsoMesh);

  // ── Neck & Subtle Clavicle ──
  const neckSlices: ContourSlice[] = [
    { y: 1.43, rx: 0.056, rzFront: 0.052, rzBack: 0.054, cz: 0.002 },
    { y: 1.48, rx: 0.048, rzFront: 0.046, rzBack: 0.048, cz: 0.005 },
    { y: 1.54, rx: 0.046, rzFront: 0.046, rzBack: 0.046, cz: 0.008 },
  ];
  bodyRig.add(new THREE.Mesh(createContouredLoft(neckSlices, 28, false, true), skinMat));

  // Shoulders & sculpted arms
  const addArm = (sideSign: 1 | -1) => {
    const armGroup = new THREE.Group();
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.056, 22, 18), skinMat);
    shoulder.position.set(sideSign * 0.175, 1.405, -0.002);
    shoulder.scale.set(0.95, 1.05, 0.92);
    armGroup.add(shoulder);

    const upperCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sideSign * 0.18, 1.40, -0.002),
      new THREE.Vector3(sideSign * 0.215, 1.26, -0.008),
      new THREE.Vector3(sideSign * 0.228, 1.13, -0.014),
    ]);
    const upperArm = new THREE.Mesh(new THREE.TubeGeometry(upperCurve, 18, 0.039, 16, false), skinMat);
    armGroup.add(upperArm);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.037, 16, 14), skinMat);
    elbow.position.set(sideSign * 0.228, 1.13, -0.014);
    armGroup.add(elbow);

    const forearmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sideSign * 0.228, 1.13, -0.014),
      new THREE.Vector3(sideSign * 0.236, 1.01, 0.018),
      new THREE.Vector3(sideSign * 0.226, 0.895, 0.052),
    ]);
    const forearm = new THREE.Mesh(new THREE.TubeGeometry(forearmCurve, 18, 0.031, 16, false), skinMat);
    armGroup.add(forearm);

    // Sculpted palm & tapered fingers
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 12), skinMat);
    hand.position.set(sideSign * 0.224, 0.862, 0.058);
    hand.scale.set(0.65, 1.45, 0.95);
    hand.rotation.z = sideSign * -0.18;
    hand.rotation.x = 0.12;
    armGroup.add(hand);

    return armGroup;
  };
  bodyRig.add(addArm(1));
  bodyRig.add(addArm(-1));

  // Legs & bare feet base (feet sit nicely at y = 0.015 so shoes wrap neatly down to y = 0)
  const addLeg = (sideSign: 1 | -1) => {
    const legGroup = new THREE.Group();
    const legMesh = new THREE.Mesh(createContouredLoft(createLegSlices(sideSign), 32, true, true), skinMat);
    legGroup.add(legMesh);

    const footX = sideSign * LEFT_LEG_X * 1.06;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), skinMat);
    foot.position.set(footX, 0.036, 0.045);
    foot.scale.set(0.88, 0.62, 2.05);
    legGroup.add(foot);
    return legGroup;
  };
  bodyRig.add(addLeg(1));
  bodyRig.add(addLeg(-1));

  // ── Head & Sculpted Face (mounted to headPivot at y=1.48) ──
  const headSlices: ContourSlice[] = [
    { y: 0.03, rx: 0.032, rzFront: 0.068, rzBack: 0.040, cz: 0.025 }, // chin
    { y: 0.065, rx: 0.060, rzFront: 0.088, rzBack: 0.068, cz: 0.012 }, // jawline
    { y: 0.105, rx: 0.078, rzFront: 0.095, rzBack: 0.088, cz: 0.005 }, // cheeks
    { y: 0.145, rx: 0.082, rzFront: 0.092, rzBack: 0.095, cz: 0.0 }, // eyes/temples
    { y: 0.185, rx: 0.078, rzFront: 0.086, rzBack: 0.094, cz: -0.004 }, // forehead
    { y: 0.225, rx: 0.062, rzFront: 0.066, rzBack: 0.078, cz: -0.008 }, // crown
    { y: 0.248, rx: 0.034, rzFront: 0.034, rzBack: 0.040, cz: -0.01 },
  ];
  const headMesh = new THREE.Mesh(createContouredLoft(headSlices, 36, true, true), skinMat);
  headPivot.add(headMesh);

  // Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), skinMat);
    ear.position.set(side * 0.082, 0.132, -0.005);
    ear.scale.set(0.38, 1.15, 0.72);
    headPivot.add(ear);
  }

  // Sculpted nose bridge & tip
  const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.012, 0.048, 12), skinMat);
  noseBridge.position.set(0, 0.125, 0.095);
  noseBridge.rotation.x = -0.22;
  headPivot.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 14, 12), skinMat);
  noseTip.position.set(0, 0.102, 0.106);
  noseTip.scale.set(1.15, 0.85, 0.9);
  headPivot.add(noseTip);

  // Lips (confident warm fuller lips)
  const upperLip = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0062, 10, 20, Math.PI), lipMat);
  upperLip.position.set(0, 0.068, 0.088);
  upperLip.rotation.z = Math.PI * 0.04;
  upperLip.rotation.x = 0.22;
  upperLip.scale.set(1.15, 0.65, 1.0);
  headPivot.add(upperLip);

  const lowerLip = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 12), lipMat);
  lowerLip.position.set(0, 0.066, 0.090);
  lowerLip.scale.set(1.38, 0.42, 0.68);
  headPivot.add(lowerLip);

  // Eyes + upper lash lines + expressive dark arched brows
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 18, 16), eyeMat);
    eye.position.set(side * 0.032, 0.144, 0.082);
    eye.rotation.y = -Math.PI * 0.5; // center canvas iris toward +Z
    eye.scale.set(0.92, 0.88, 1.0);
    headPivot.add(eye);

    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.017, 0.149, 0.091),
      new THREE.Vector3(side * 0.032, 0.155, 0.094),
      new THREE.Vector3(side * 0.049, 0.147, 0.086),
    ]);
    headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(lashCurve, 12, 0.0028, 6, false), lashMat));

    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.014, 0.168, 0.091),
      new THREE.Vector3(side * 0.034, 0.176, 0.090),
      new THREE.Vector3(side * 0.056, 0.166, 0.079),
    ]);
    headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(browCurve, 12, 0.0038, 6, false), lashMat));
  }

  // Swappable slot groups
  const topGroup = new THREE.Group();
  topGroup.name = 'garment-top';
  bodyRig.add(topGroup);

  const bottomGroup = new THREE.Group();
  bottomGroup.name = 'garment-bottom';
  bodyRig.add(bottomGroup);

  const shoesGroup = new THREE.Group();
  shoesGroup.name = 'garment-shoes';
  bodyRig.add(shoesGroup);

  const hairGroup = new THREE.Group();
  hairGroup.name = 'garment-hair';
  headPivot.add(hairGroup);

  const accessoriesGroup = new THREE.Group();
  accessoriesGroup.name = 'garment-accessories';
  bodyRig.add(accessoriesGroup);

  const headAccessoriesGroup = new THREE.Group();
  headAccessoriesGroup.name = 'garment-head-accessories';
  headPivot.add(headAccessoriesGroup);

  enableShadows(bodyRig);

  // Track last applied signatures so only changed slots rebuild!
  let lastTopKey = '';
  let lastBottomKey = '';
  let lastShoesKey = '';
  let lastHairKey = '';
  let lastAccKey = '';

  // ── Builders ──

  const buildTop = (spec: TopSpec) => {
    disposeGroupResources(topGroup);
    const mat = createGarmentMaterial(spec, anisotropy, 1, 1);
    const trimMat = new THREE.MeshStandardMaterial({
      color: spec.secondaryColor,
      roughness: Math.min(0.95, spec.roughness + 0.05),
      metalness: spec.metalness * 0.5,
      side: THREE.DoubleSide,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: spec.accentColor,
      roughness: 0.35,
      metalness: spec.fabric === 'metallic' ? 0.85 : 0.25,
    });

    const addShortSleeves = (radius = 0.049, lengthT = 0.45, material = mat) => {
      for (const side of [-1, 1]) {
        const sc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.165, 1.40, -0.002),
          new THREE.Vector3(side * THREE.MathUtils.lerp(0.165, 0.215, lengthT), THREE.MathUtils.lerp(1.40, 1.26, lengthT), -0.005),
        ]);
        const sleeve = new THREE.Mesh(new THREE.TubeGeometry(sc, 10, radius, 16, false), material);
        topGroup.add(sleeve);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.98, 16, 14), material);
        cap.position.set(side * 0.172, 1.402, -0.002);
        cap.scale.set(0.95, 1.05, 0.92);
        topGroup.add(cap);
      }
    };

    if (spec.style === 'crop-sunset') {
      const slices = offsetSlices(sliceRange(1.135, 1.415, 12), 0.011, 0.007, 0);
      topGroup.add(new THREE.Mesh(createContouredLoft(slices, 44, false, false), mat));
      addShortSleeves(0.051, 0.52, mat);
      // Contrast collar & hem ribs
      const hem = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.0085, 8, 36), trimMat);
      hem.rotation.x = Math.PI * 0.5;
      hem.scale.set(1.06, 0.78, 1);
      hem.position.set(0, 1.135, 0.005);
      topGroup.add(hem);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.008, 8, 32), trimMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.scale.set(1.1, 0.85, 1);
      collar.position.set(0, 1.425, 0.002);
      topGroup.add(collar);
    } else if (spec.style === 'tank') {
      const slices = offsetSlices(sliceRange(1.09, 1.375, 12), 0.009, 0.006, 0);
      topGroup.add(new THREE.Mesh(createContouredLoft(slices, 44, false, false), mat));
      // Twin tank straps over shoulders
      for (const side of [-1, 1]) {
        const strapCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.088, 1.355, 0.082),
          new THREE.Vector3(side * 0.105, 1.448, 0.004),
          new THREE.Vector3(side * 0.072, 1.36, -0.088),
        ]);
        topGroup.add(new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 16, 0.015, 8, false), mat));
      }
    } else if (spec.style === 'silk-halter') {
      const slices = offsetSlices(sliceRange(1.12, 1.345, 12), 0.010, 0.009, 0);
      topGroup.add(new THREE.Mesh(createContouredLoft(slices, 44, false, false), mat));
      // Draped halter ties wrapping around neck
      for (const side of [-1, 1]) {
        const tie = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.085, 1.33, 0.095),
          new THREE.Vector3(side * 0.055, 1.44, 0.055),
          new THREE.Vector3(0, 1.48, -0.055),
        ]);
        topGroup.add(new THREE.Mesh(new THREE.TubeGeometry(tie, 16, 0.011, 8, false), mat));
      }
      // Accent ring clasp at chest
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0038, 10, 20), accentMat);
      ring.position.set(0, 1.34, 0.118);
      topGroup.add(ring);
    } else if (spec.style === 'corset') {
      const slices = offsetSlices(sliceRange(1.075, 1.335, 12), 0.010, 0.010, 0);
      topGroup.add(new THREE.Mesh(createContouredLoft(slices, 44, false, false), mat));
      // Structured boning ribs along front
      for (const xOff of [-0.085, -0.04, 0.04, 0.085]) {
        const bCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(xOff * 0.85, 1.08, 0.088),
          new THREE.Vector3(xOff, 1.21, 0.112),
          new THREE.Vector3(xOff * 1.05, 1.33, 0.106),
        ]);
        topGroup.add(new THREE.Mesh(new THREE.TubeGeometry(bCurve, 12, 0.0035, 6, false), accentMat));
      }
      // Sweetheart trim
      const sweet = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.0055, 8, 28, Math.PI), accentMat);
      sweet.position.set(0, 1.33, 0.095);
      sweet.rotation.x = Math.PI * 0.5;
      sweet.scale.set(1.2, 0.35, 1);
      topGroup.add(sweet);
    } else if (spec.style === 'bomber-crop') {
      // Inner contrast crop band
      const innerSlices = offsetSlices(sliceRange(1.14, 1.34, 8), 0.008, 0.005, 0);
      topGroup.add(new THREE.Mesh(createContouredLoft(innerSlices, 36, false, false), trimMat));
      // Outer structured cropped jacket
      const outerSlices = offsetSlices(sliceRange(1.11, 1.425, 12), 0.024, 0.008, 0);
      topGroup.add(new THREE.Mesh(createContouredLoft(outerSlices, 44, false, false), mat));
      // Long cuffed sleeves
      for (const side of [-1, 1]) {
        const sc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.18, 1.40, -0.002),
          new THREE.Vector3(side * 0.222, 1.25, -0.008),
          new THREE.Vector3(side * 0.236, 1.12, -0.012),
          new THREE.Vector3(side * 0.238, 0.99, 0.024),
        ]);
        topGroup.add(new THREE.Mesh(new THREE.TubeGeometry(sc, 20, 0.052, 16, false), mat));
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.010, 8, 18), trimMat);
        cuff.position.set(side * 0.238, 0.99, 0.024);
        cuff.rotation.x = Math.PI * 0.42;
        topGroup.add(cuff);
      }
      // Front metallic zipper strip
      const zip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.29, 0.008), accentMat);
      zip.position.set(0, 1.26, 0.145);
      topGroup.add(zip);
      // Stand collar
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.016, 10, 32), trimMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.scale.set(1.06, 0.88, 1);
      collar.position.set(0, 1.435, 0.002);
      topGroup.add(collar);
    } else if (spec.style === 'hoodie-crop') {
      const slices = offsetSlices(sliceRange(1.10, 1.425, 12), 0.026, 0.008, 0);
      topGroup.add(new THREE.Mesh(createContouredLoft(slices, 44, false, false), mat));
      // Relaxed sleeves
      for (const side of [-1, 1]) {
        const sc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.18, 1.40, -0.002),
          new THREE.Vector3(side * 0.226, 1.25, -0.008),
          new THREE.Vector3(side * 0.238, 1.11, -0.012),
          new THREE.Vector3(side * 0.236, 0.98, 0.028),
        ]);
        topGroup.add(new THREE.Mesh(new THREE.TubeGeometry(sc, 20, 0.055, 16, false), mat));
      }
      // Resting hood draped behind neck
      const hood = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.038, 12, 24, Math.PI * 1.15), mat);
      hood.position.set(0, 1.43, -0.045);
      hood.rotation.x = Math.PI * 0.36;
      hood.rotation.z = Math.PI * -0.08;
      topGroup.add(hood);
      // Drawstrings
      for (const side of [-1, 1]) {
        const cord = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.028, 1.42, 0.075),
          new THREE.Vector3(side * 0.034, 1.32, 0.145),
          new THREE.Vector3(side * 0.028, 1.24, 0.145),
        ]);
        topGroup.add(new THREE.Mesh(new THREE.TubeGeometry(cord, 10, 0.0038, 6, false), trimMat));
      }
    } else if (spec.style === 'jumpsuit-top') {
      // Full-length utility shirt tucked into waist with white undershirt peek
      const slices = offsetSlices(sliceRange(1.03, 1.42, 12), 0.018, 0.006, 0);
      topGroup.add(new THREE.Mesh(createContouredLoft(slices, 44, false, false), mat));
      addShortSleeves(0.054, 0.65, mat);
      // Undershirt V neckline
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.11, 16), trimMat);
      inner.position.set(0, 1.385, 0.068);
      inner.rotation.x = Math.PI;
      inner.scale.set(1.1, 1, 0.32);
      topGroup.add(inner);
      // Folded collar
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 10, 28), mat);
      collar.position.set(0, 1.432, 0.0);
      collar.rotation.x = Math.PI * 0.5;
      collar.scale.set(1.05, 0.85, 1);
      topGroup.add(collar);
      // Two chest flap pockets
      for (const side of [-1, 1]) {
        const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.062, 0.014), accentMat);
        pocket.position.set(side * 0.072, 1.285, 0.125);
        pocket.rotation.y = side * 0.25;
        topGroup.add(pocket);
      }
      // Button placket
      const placket = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.30, 0.010), accentMat);
      placket.position.set(0, 1.20, 0.126);
      topGroup.add(placket);
    }

    enableShadows(topGroup);
  };

  const buildBottom = (spec: BottomSpec) => {
    disposeGroupResources(bottomGroup);
    const mat = createGarmentMaterial(spec, anisotropy, 1, 1);
    const accentMat = new THREE.MeshStandardMaterial({
      color: spec.accentColor,
      roughness: 0.45,
      metalness: 0.35,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: spec.secondaryColor,
      roughness: Math.min(0.95, spec.roughness + 0.04),
      side: THREE.DoubleSide,
    });

    if (spec.style === 'denim-shorts' || spec.style === 'biker-shorts') {
      const isDenim = spec.style === 'denim-shorts';
      const yTop = isDenim ? 1.05 : 1.06;
      const yHipBot = isDenim ? 0.82 : 0.80;
      const pad = isDenim ? 0.012 : 0.008;
      const pelvis = offsetSlices(sliceRange(yHipBot, yTop, 10), pad, 0, isDenim ? 0.01 : 0.006);
      bottomGroup.add(new THREE.Mesh(createContouredLoft(pelvis, 44, false, false), mat));

      // Leg cuffs with slight frayed wave for denim cutoffs
      const legYMin = isDenim ? 0.72 : 0.61;
      for (const side of [-1, 1] as const) {
        const ls = offsetSlices(legSliceRange(side, legYMin, 0.89, 8), pad + 0.002, 0, 0);
        if (isDenim) {
          ls[0] = { ...ls[0], hemWave: 0.006 };
        }
        bottomGroup.add(new THREE.Mesh(createContouredLoft(ls, 32, false, false), mat));
        if (isDenim) {
          // Subtle frayed cotton hem rim
          const bottomS = ls[0];
          const fray = new THREE.Mesh(
            new THREE.TorusGeometry(bottomS.rx * 0.99, 0.0045, 6, 28),
            trimMat
          );
          fray.position.set(bottomS.cx ?? 0, legYMin, bottomS.cz ?? 0);
          fray.rotation.x = Math.PI * 0.5;
          bottomGroup.add(fray);
        }
      }

      if (isDenim) {
        // Waistband seam & metallic front button
        const button = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.008, 16), accentMat);
        button.position.set(0, yTop - 0.025, 0.095);
        button.rotation.x = Math.PI * 0.5;
        bottomGroup.add(button);
        // Back pockets
        for (const side of [-1, 1]) {
          const bp = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.078, 0.012), mat);
          bp.position.set(side * 0.068, 0.90, -0.146);
          bp.rotation.y = side * -0.24;
          bottomGroup.add(bp);
        }
      }
    } else if (
      spec.style === 'cargo-pants' ||
      spec.style === 'jumpsuit-pants' ||
      spec.style === 'wide-trousers'
    ) {
      const isCargo = spec.style === 'cargo-pants';
      const isWide = spec.style === 'wide-trousers';
      const pad = isWide ? 0.024 : isCargo ? 0.02 : 0.014;
      const pelvis = offsetSlices(sliceRange(0.80, 1.05, 10), pad * 0.72, 0, 0.008);
      bottomGroup.add(new THREE.Mesh(createContouredLoft(pelvis, 44, false, false), mat));

      for (const side of [-1, 1] as const) {
        const ls = legSliceRange(side, 0.07, 0.89, 14).map((s, idx) => {
          const flare = isWide ? (1 - idx / 14) * 0.055 : 0;
          const relax = isCargo ? 0.02 + Math.sin((idx / 14) * Math.PI) * 0.012 : 0.014;
          return {
            ...s,
            rx: s.rx + relax + flare,
            rzFront: s.rzFront + relax + flare,
            rzBack: s.rzBack + relax + flare,
          };
        });
        bottomGroup.add(new THREE.Mesh(createContouredLoft(ls, 32, false, false), mat));

        if (isCargo) {
          // Side cargo flap pockets on thighs
          const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.13, 0.095), trimMat);
          pocket.position.set(side * 0.172, 0.62, 0.0);
          bottomGroup.add(pocket);
          // Ankle cuff elastic
          const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.009, 8, 22), accentMat);
          cuff.position.set(side * LEFT_LEG_X * 1.06, 0.075, -0.008);
          cuff.rotation.x = Math.PI * 0.5;
          bottomGroup.add(cuff);
        }
      }
    } else if (spec.style === 'mini-skirt' || spec.style === 'evening-skirt') {
      const isLong = spec.style === 'evening-skirt';
      const yBot = isLong ? 0.14 : 0.64;
      const skirtSlices: ContourSlice[] = [];
      const steps = isLong ? 18 : 10;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const y = THREE.MathUtils.lerp(yBot, 1.06, t);
        if (y >= 0.80) {
          const s = sampleTorsoAt(y);
          skirtSlices.push({
            ...s,
            rx: s.rx + 0.014,
            rzFront: s.rzFront + 0.014,
            rzBack: s.rzBack + 0.014,
            glute: (s.glute ?? 0) + 0.008,
          });
        } else {
          // Graceful A-line flare downward
          const hipBase = sampleTorsoAt(0.80);
          const f = (0.80 - y) / 0.66;
          skirtSlices.push({
            y,
            rx: hipBase.rx + 0.014 + f * (isLong ? 0.058 : 0.032),
            rzFront: hipBase.rzFront + 0.02 + f * (isLong ? 0.042 : 0.018),
            rzBack: hipBase.rzBack + 0.028 + f * (isLong ? 0.055 : 0.018),
            cz: -0.01,
          });
        }
      }
      bottomGroup.add(new THREE.Mesh(createContouredLoft(skirtSlices, 48, false, false), mat));
      // Sleek hem trim
      const bS = skirtSlices[0];
      const trim = new THREE.Mesh(new THREE.TorusGeometry(bS.rx * 0.99, 0.004, 6, 40), accentMat);
      trim.position.set(0, yBot, bS.cz ?? 0);
      trim.rotation.x = Math.PI * 0.5;
      trim.scale.set(1, bS.rzFront / bS.rx, 1);
      bottomGroup.add(trim);
    }

    enableShadows(bottomGroup);
  };

  const buildShoes = (spec: ShoeSpec) => {
    disposeGroupResources(shoesGroup);
    const upperMat = new THREE.MeshStandardMaterial({
      color: spec.primaryColor,
      roughness: spec.style === 'heels' ? 0.25 : 0.55,
      metalness: spec.style === 'heels' ? 0.7 : 0.06,
    });
    const secMat = new THREE.MeshStandardMaterial({
      color: spec.secondaryColor,
      roughness: 0.45,
      metalness: 0.15,
    });
    const soleMat = new THREE.MeshStandardMaterial({
      color: spec.soleColor,
      roughness: 0.78,
      metalness: 0.02,
    });

    for (const side of [-1, 1]) {
      const footX = side * LEFT_LEG_X * 1.06;
      const shoe = new THREE.Group();
      shoe.position.set(footX, 0, 0);

      if (spec.style === 'sneakers' || spec.style === 'high-tops') {
        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.028, 0.215), soleMat);
        sole.position.set(0, 0.014, 0.048);
        shoe.add(sole);

        const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.028, 16), soleMat);
        toe.position.set(0, 0.014, 0.152);
        shoe.add(toe);

        const bodyH = spec.style === 'high-tops' ? 0.088 : 0.052;
        const upper = new THREE.Mesh(new THREE.BoxGeometry(0.080, bodyH, 0.185), upperMat);
        upper.position.set(0, 0.028 + bodyH * 0.5, 0.045);
        shoe.add(upper);

        const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), upperMat);
        toeCap.position.set(0, 0.042, 0.132);
        toeCap.scale.set(0.95, 0.68, 1.1);
        shoe.add(toeCap);

        // Accent side stripe & heel tab
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.014, 0.09), secMat);
        stripe.position.set(0, 0.052, 0.03);
        shoe.add(stripe);

        if (spec.style === 'high-tops') {
          const collar = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.012, 8, 18), secMat);
          collar.rotation.x = Math.PI * 0.5;
          collar.position.set(0, 0.118, -0.008);
          shoe.add(collar);
        }
      } else if (spec.style === 'combat-boots') {
        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.036, 0.22), soleMat);
        sole.position.set(0, 0.018, 0.045);
        shoe.add(sole);

        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.045, 0.175, 18), upperMat);
        shaft.position.set(0, 0.115, -0.008);
        shoe.add(shaft);

        const vamp = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 12), upperMat);
        vamp.position.set(0, 0.052, 0.11);
        vamp.scale.set(1.02, 0.72, 1.45);
        shoe.add(vamp);

        // Laces ridges
        for (let l = 0; l < 4; l++) {
          const lace = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.006, 0.012), secMat);
          lace.position.set(0, 0.09 + l * 0.025, 0.042);
          shoe.add(lace);
        }
      } else if (spec.style === 'heels') {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.012, 0.19), soleMat);
        base.position.set(0, 0.008, 0.052);
        base.rotation.x = -0.18;
        shoe.add(base);

        const stiletto = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.005, 0.088, 12), secMat);
        stiletto.position.set(0, 0.044, -0.028);
        shoe.add(stiletto);

        const strapFront = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.0055, 8, 20, Math.PI), upperMat);
        strapFront.position.set(0, 0.028, 0.10);
        shoe.add(strapFront);

        const ankleStrap = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.005, 8, 20), upperMat);
        ankleStrap.rotation.x = Math.PI * 0.5;
        ankleStrap.position.set(0, 0.095, -0.008);
        shoe.add(ankleStrap);
      } else if (spec.style === 'slides') {
        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.090, 0.026, 0.215), soleMat);
        sole.position.set(0, 0.013, 0.046);
        shoe.add(sole);

        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.048, 0.048, 0.075, 18, 1, false, 0, Math.PI),
          upperMat
        );
        band.rotation.z = Math.PI * 0.5;
        band.rotation.y = Math.PI * 0.5;
        band.position.set(0, 0.028, 0.075);
        shoe.add(band);
      }

      shoesGroup.add(shoe);
    }
    enableShadows(shoesGroup);
  };

  const buildHair = (spec: HairSpec) => {
    disposeGroupResources(hairGroup);
    const hairTex = createHairTexture(spec.color, spec.highlightColor, anisotropy);
    const mat = new THREE.MeshPhysicalMaterial({
      map: hairTex,
      roughness: 0.44,
      metalness: 0.08,
      sheen: 0.72,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color(spec.highlightColor),
    });

    // Sculpted base hair cap hugs the cranium cleanly
    const capGeo = new THREE.SphereGeometry(0.094, 30, 24, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const cap = new THREE.Mesh(capGeo, mat);
    cap.position.set(0, 0.158, -0.012);
    cap.scale.set(0.95, 1.04, 1.08);
    cap.rotation.x = -0.22;
    hairGroup.add(cap);

    // Side-parted forehead framing sweep
    for (const side of [-1, 1]) {
      const bangCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.01, 0.232, 0.055),
        new THREE.Vector3(side * 0.055, 0.205, 0.068),
        new THREE.Vector3(side * 0.085, 0.142, 0.032),
        new THREE.Vector3(side * 0.086, 0.085, 0.008),
      ]);
      hairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(bangCurve, 16, 0.018, 10, false), mat));
    }

    if (spec.style === 'wavy-down') {
      // Voluminous wavy locks cascading over shoulders and back (Trailer 2 inspired)
      for (let i = -4; i <= 4; i++) {
        const spreadX = i * 0.022;
        const sideFactor = Math.abs(i) / 4;
        const wave = new THREE.CatmullRomCurve3([
          new THREE.Vector3(spreadX * 0.8, 0.215 - sideFactor * 0.03, -0.04 - (1 - sideFactor) * 0.03),
          new THREE.Vector3(spreadX * 1.15, 0.11, -0.085 + sideFactor * 0.05),
          new THREE.Vector3(spreadX * 1.32 + Math.sin(i) * 0.015, 0.0, -0.075 + sideFactor * 0.09),
          new THREE.Vector3(spreadX * 1.48 - Math.sin(i) * 0.012, -0.11, -0.045 + sideFactor * 0.11),
          new THREE.Vector3(spreadX * 1.42, -0.21 - (1 - sideFactor) * 0.04, -0.06 + sideFactor * 0.09),
        ]);
        const strandR = 0.024 + (1 - sideFactor) * 0.008;
        hairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(wave, 22, strandR, 10, false), mat));
      }
    } else if (spec.style === 'messy-bun') {
      // Low messy bun pulled back (Trailer 1 inspired)
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.054, 20, 18), mat);
      bun.position.set(0, 0.105, -0.118);
      bun.scale.set(1.12, 0.94, 0.88);
      hairGroup.add(bun);

      const twist = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.016, 10, 22), mat);
      twist.position.set(0, 0.105, -0.116);
      twist.rotation.y = 0.35;
      hairGroup.add(twist);

      // Loose face-framing wisps
      for (const side of [-1, 1]) {
        const wisp = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.072, 0.15, 0.03),
          new THREE.Vector3(side * 0.082, 0.095, 0.04),
          new THREE.Vector3(side * 0.074, 0.045, 0.028),
        ]);
        hairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(wisp, 12, 0.007, 8, false), mat));
      }
    } else if (spec.style === 'high-ponytail') {
      const tie = new THREE.Mesh(
        new THREE.TorusGeometry(0.026, 0.008, 8, 18),
        new THREE.MeshStandardMaterial({ color: '#1F1B20', roughness: 0.7 })
      );
      tie.position.set(0, 0.21, -0.095);
      tie.rotation.x = Math.PI * 0.35;
      hairGroup.add(tie);

      for (let i = -2; i <= 2; i++) {
        const px = i * 0.014;
        const tail = new THREE.CatmullRomCurve3([
          new THREE.Vector3(px * 0.5, 0.21, -0.098),
          new THREE.Vector3(px * 1.1, 0.23, -0.145),
          new THREE.Vector3(px * 1.4, 0.12, -0.175),
          new THREE.Vector3(px * 1.3, -0.04, -0.165),
          new THREE.Vector3(px * 1.1, -0.16, -0.145),
        ]);
        hairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(tail, 20, 0.022, 10, false), mat));
      }
    } else if (spec.style === 'shoulder-bob') {
      for (let i = -4; i <= 4; i++) {
        const spreadX = i * 0.021;
        const sideFactor = Math.abs(i) / 4;
        const bob = new THREE.CatmullRomCurve3([
          new THREE.Vector3(spreadX * 0.75, 0.215 - sideFactor * 0.025, -0.035),
          new THREE.Vector3(spreadX * 1.18, 0.12, -0.08 + sideFactor * 0.08),
          new THREE.Vector3(spreadX * 1.25, 0.035 - sideFactor * 0.015, -0.07 + sideFactor * 0.10),
        ]);
        hairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(bob, 14, 0.025, 10, false), mat));
      }
    }

    enableShadows(hairGroup);
  };

  const buildAccessories = (spec: AccessoriesSpec) => {
    disposeGroupResources(accessoriesGroup);
    disposeGroupResources(headAccessoriesGroup);

    const metalMat = new THREE.MeshPhysicalMaterial({
      color: spec.metalColor,
      metalness: 0.94,
      roughness: 0.16,
      clearcoat: 0.4,
    });

    if (spec.hoops) {
      for (const side of [-1, 1]) {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0034, 10, 24), metalMat);
        hoop.position.set(side * 0.085, 0.098, -0.002);
        hoop.rotation.y = Math.PI * 0.5;
        headAccessoriesGroup.add(hoop);
      }
    }

    if (spec.sunglasses !== 'none') {
      const lensMat = new THREE.MeshPhysicalMaterial({
        color: '#18141A',
        metalness: 0.35,
        roughness: 0.08,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.88,
      });
      const glasses = new THREE.Group();
      glasses.position.set(0, 0.144, 0.098);

      if (spec.sunglasses === 'visor') {
        const shield = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.038, 0.022), lensMat);
        glasses.add(shield);
        const browBar = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.006, 0.024), metalMat);
        browBar.position.y = 0.02;
        glasses.add(browBar);
      } else {
        for (const side of [-1, 1]) {
          const lens = new THREE.Mesh(
            new THREE.CylinderGeometry(0.024, 0.021, 0.008, 18),
            lensMat
          );
          lens.rotation.x = Math.PI * 0.5;
          lens.scale.set(spec.sunglasses === 'cateye' ? 1.18 : 1.08, 1, spec.sunglasses === 'cateye' ? 0.8 : 0.92);
          lens.position.set(side * 0.034, spec.sunglasses === 'cateye' ? 0.003 : -0.002, 0);
          if (spec.sunglasses === 'cateye') lens.rotation.z = side * 0.18;
          glasses.add(lens);

          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0028, 8, 22), metalMat);
          rim.scale.set(spec.sunglasses === 'cateye' ? 1.18 : 1.08, spec.sunglasses === 'cateye' ? 0.8 : 0.92, 1);
          rim.position.copy(lens.position);
          if (spec.sunglasses === 'cateye') rim.rotation.z = side * 0.18;
          glasses.add(rim);
        }
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.004, 0.006), metalMat);
        bridge.position.set(0, 0.006, 0);
        glasses.add(bridge);
      }

      // Temples reaching back to ears
      for (const side of [-1, 1]) {
        const temple = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.105), metalMat);
        temple.position.set(side * 0.068, 0.005, -0.052);
        glasses.add(temple);
      }

      headAccessoriesGroup.add(glasses);
    }

    if (spec.necklace) {
      const chainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.052, 1.46, 0.015),
        new THREE.Vector3(-0.042, 1.40, 0.068),
        new THREE.Vector3(0, 1.372, 0.088),
        new THREE.Vector3(0.042, 1.40, 0.068),
        new THREE.Vector3(0.052, 1.46, 0.015),
      ]);
      accessoriesGroup.add(new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 26, 0.0042, 8, false), metalMat));
      const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.011, 0), metalMat);
      pendant.position.set(0, 1.362, 0.092);
      pendant.scale.set(0.85, 1.25, 0.45);
      accessoriesGroup.add(pendant);
    }

    if (spec.belt) {
      const leatherMat = new THREE.MeshStandardMaterial({
        color: '#231C1B',
        roughness: 0.46,
        metalness: 0.08,
      });
      const waist = sampleTorsoAt(1.03);
      const beltBand = new THREE.Mesh(
        new THREE.TorusGeometry(waist.rx + 0.014, 0.013, 10, 40),
        leatherMat
      );
      beltBand.rotation.x = Math.PI * 0.5;
      beltBand.scale.set(1.02, (waist.rzFront + 0.014) / (waist.rx + 0.014), 1);
      beltBand.position.set(0, 1.025, 0.004);
      accessoriesGroup.add(beltBand);

      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.032, 0.012), metalMat);
      buckle.position.set(0, 1.025, waist.rzFront + 0.025);
      accessoriesGroup.add(buckle);
    }

    if (spec.anklet) {
      const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.0032, 8, 22), metalMat);
      anklet.rotation.x = Math.PI * 0.5;
      anklet.position.set(LEFT_LEG_X * 1.06, 0.115, -0.008);
      accessoriesGroup.add(anklet);
    }

    enableShadows(accessoriesGroup);
    enableShadows(headAccessoriesGroup);
  };

  const applyOutfit = (outfit: OutfitConfig) => {
    const topKey = JSON.stringify(outfit.top);
    const bottomKey = JSON.stringify(outfit.bottom);
    const shoesKey = JSON.stringify(outfit.shoes);
    const hairKey = JSON.stringify(outfit.hair);
    const accKey = JSON.stringify(outfit.accessories);

    if (topKey !== lastTopKey) {
      buildTop(outfit.top);
      lastTopKey = topKey;
    }
    if (bottomKey !== lastBottomKey) {
      buildBottom(outfit.bottom);
      lastBottomKey = bottomKey;
    }
    if (shoesKey !== lastShoesKey) {
      buildShoes(outfit.shoes);
      lastShoesKey = shoesKey;
    }
    if (hairKey !== lastHairKey) {
      buildHair(outfit.hair);
      lastHairKey = hairKey;
    }
    if (accKey !== lastAccKey) {
      buildAccessories(outfit.accessories);
      lastAccKey = accKey;
    }
  };

  const updateIdle = (timeSeconds: number, enabled: boolean) => {
    if (!enabled) {
      bodyRig.position.y = 0;
      bodyRig.rotation.z = 0;
      headPivot.rotation.y = 0;
      headPivot.rotation.x = 0;
      return;
    }
    // Gentle organic breathing and subtle confident stance sway
    bodyRig.position.y = Math.sin(timeSeconds * 1.65) * 0.004;
    bodyRig.rotation.z = Math.sin(timeSeconds * 0.85) * 0.008;
    headPivot.rotation.y = Math.sin(timeSeconds * 0.55) * 0.045;
    headPivot.rotation.x = Math.sin(timeSeconds * 1.1) * 0.015;
  };

  const dispose = () => {
    disposeGroupResources(root);
    skinTex.dispose();
    irisTex.dispose();
  };

  return { root, applyOutfit, updateIdle, dispose };
}
