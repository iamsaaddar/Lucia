import * as THREE from 'three';
import type { LightingMood } from '@/lib/wardrobe';
import { LIGHTING_MOODS } from '@/lib/wardrobe';
import { createTerrazzoTexture, createTravertineTexture } from './textures';

export const PEDESTAL_TOP_Y = 0.08;

export interface PenthouseEnvironment {
  group: THREE.Group;
  applyMood: (moodId: LightingMood) => void;
  dispose: () => void;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(18, 12, 10, 0.52)');
  grad.addColorStop(0.55, 'rgba(18, 12, 10, 0.22)');
  grad.addColorStop(1, 'rgba(18, 12, 10, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function buildPenthouseEnvironment(
  scene: THREE.Scene,
  anisotropy = 4
): PenthouseEnvironment {
  const group = new THREE.Group();
  group.name = 'vice-penthouse-environment';
  scene.add(group);

  // ── Sunset Sky Dome (custom GLSL gradient + low horizon sun disk) ──
  const initialMood = LIGHTING_MOODS[0];
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(initialMood.skyTop) },
    uMidColor: { value: new THREE.Color(initialMood.skyMid) },
    uHorizonColor: { value: new THREE.Color(initialMood.skyHorizon) },
    uSunColor: { value: new THREE.Color(initialMood.sunColor) },
    uSunDir: { value: new THREE.Vector3(-0.22, 0.14, -1.0).normalize() },
  };

  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;

      void main() {
        float h = clamp(vWorldDir.y, -0.2, 1.0);
        float t1 = smoothstep(-0.08, 0.24, h);
        float t2 = smoothstep(0.18, 0.72, h);
        vec3 col = mix(uHorizonColor, uMidColor, t1);
        col = mix(col, uTopColor, t2);

        float sunDot = max(dot(normalize(vWorldDir), uSunDir), 0.0);
        float sunGlow = pow(sunDot, 16.0) * 0.42;
        float sunDisk = smoothstep(0.994, 0.998, sunDot) * 0.95;
        col += uSunColor * (sunGlow + sunDisk);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(28, 36, 24), skyMat);
  group.add(skyDome);

  // ── Terrazzo Floor ──
  const terrazzoTex = createTerrazzoTexture(anisotropy);
  const floorMat = new THREE.MeshStandardMaterial({
    map: terrazzoTex,
    roughness: 0.34,
    metalness: 0.08,
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.receiveShadow = true;
  group.add(floor);

  // ── Two-Tier Honed Travertine Pedestal with Brushed Brass Rim ──
  const travertineTex = createTravertineTexture(anisotropy);
  const pedestalMat = new THREE.MeshStandardMaterial({
    map: travertineTex,
    roughness: 0.62,
    metalness: 0.04,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: '#C9A15C',
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.3,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: '#2A2224',
    metalness: 0.68,
    roughness: 0.36,
  });

  const baseStep = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.24, 0.04, 64), pedestalMat);
  baseStep.position.y = 0.02;
  baseStep.receiveShadow = true;
  group.add(baseStep);

  const mainStep = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.95, 0.04, 64), pedestalMat);
  mainStep.position.y = 0.06;
  mainStep.receiveShadow = true;
  group.add(mainStep);

  const brassRimLower = new THREE.Mesh(new THREE.TorusGeometry(1.185, 0.008, 10, 80), brassMat);
  brassRimLower.rotation.x = Math.PI * 0.5;
  brassRimLower.position.y = 0.04;
  group.add(brassRimLower);

  const brassRimUpper = new THREE.Mesh(new THREE.TorusGeometry(0.925, 0.009, 10, 80), brassMat);
  brassRimUpper.rotation.x = Math.PI * 0.5;
  brassRimUpper.position.y = 0.079;
  group.add(brassRimUpper);

  // Soft contact shadow directly under shoes on pedestal
  const contactTex = createContactShadowTexture();
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.88),
    new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  contactShadow.rotation.x = -Math.PI * 0.5;
  contactShadow.position.y = PEDESTAL_TOP_Y + 0.002;
  group.add(contactShadow);

  // ── Architectural Penthouse Curved Back Mullions & Low Balustrade ──
  const plasterMat = new THREE.MeshStandardMaterial({
    color: '#3A2E31',
    roughness: 0.88,
    metalness: 0.0,
  });

  // Low terrace sill curving behind character
  const sill = new THREE.Mesh(
    new THREE.CylinderGeometry(4.9, 4.9, 0.36, 48, 1, true, Math.PI * 0.58, Math.PI * 0.84),
    plasterMat
  );
  sill.material.side = THREE.DoubleSide;
  sill.position.y = 0.18;
  group.add(sill);

  // Slim floor-to-ceiling vertical bronze mullions framing the sunset skyline
  const mullionAngles = [-0.95, -0.58, -0.22, 0.18, 0.54, 0.92];
  for (const ang of mullionAngles) {
    const x = Math.sin(ang) * 4.88;
    const z = -Math.cos(ang) * 4.88;
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.065, 5.2, 0.095), bronzeMat);
    col.position.set(x, 2.6, z);
    col.rotation.y = -ang;
    group.add(col);
  }

  // Subtle horizontal upper transom beam
  const transom = new THREE.Mesh(
    new THREE.TorusGeometry(4.88, 0.055, 8, 48, Math.PI * 0.86),
    bronzeMat
  );
  transom.rotation.x = Math.PI * 0.5;
  transom.rotation.z = Math.PI * 1.07;
  transom.position.y = 3.9;
  group.add(transom);

  // Soft plaster wing walls at left & right flanks framing the room
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.2, 0.25), plasterMat);
    wing.position.set(side * 4.5, 2.6, -1.65);
    wing.rotation.y = side * -0.58;
    wing.receiveShadow = true;
    group.add(wing);
  }

  // ── Distant Vice City Skyline Silhouettes ──
  const skylineMat = new THREE.MeshStandardMaterial({
    color: '#1F1722',
    roughness: 0.72,
    metalness: 0.3,
  });

  const buildings: { x: number; z: number; w: number; h: number; d: number }[] = [
    { x: -6.8, z: -12.0, w: 1.5, h: 4.8, d: 1.3 },
    { x: -5.1, z: -13.2, w: 1.2, h: 6.2, d: 1.1 },
    { x: -3.5, z: -12.5, w: 1.0, h: 3.9, d: 1.0 },
    { x: -1.9, z: -14.0, w: 1.4, h: 5.5, d: 1.2 },
    { x: 0.4, z: -15.0, w: 1.1, h: 3.1, d: 1.0 },
    { x: 2.2, z: -13.8, w: 1.5, h: 6.8, d: 1.3 },
    { x: 4.0, z: -12.6, w: 1.2, h: 4.6, d: 1.1 },
    { x: 5.6, z: -12.2, w: 1.6, h: 5.9, d: 1.3 },
    { x: 7.4, z: -11.5, w: 1.4, h: 4.2, d: 1.2 },
  ];

  const winPositions: THREE.Vector3[] = [];
  for (const b of buildings) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), skylineMat);
    tower.position.set(b.x, b.h * 0.5 - 0.8, b.z);
    group.add(tower);

    // Subtle Art Deco crown tier
    const crown = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.62, 0.35, b.d * 0.62), skylineMat);
    crown.position.set(b.x, b.h - 0.65, b.z);
    group.add(crown);

    // Tiny warm window speckles facing the room
    const rows = Math.floor(b.h / 0.48);
    const cols = Math.max(2, Math.floor(b.w / 0.36));
    for (let r = 1; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if ((r * 7 + c * 13 + Math.round(b.x * 10)) % 3 === 0) {
          winPositions.push(
            new THREE.Vector3(
              b.x - b.w * 0.36 + c * 0.32,
              r * 0.44 - 0.4,
              b.z + b.d * 0.51
            )
          );
        }
      }
    }
  }

  const winGeo = new THREE.PlaneGeometry(0.11, 0.06);
  const winMat = new THREE.MeshBasicMaterial({ color: '#FFC98B', transparent: true, opacity: 0.72 });
  const winInst = new THREE.InstancedMesh(winGeo, winMat, winPositions.length);
  const dummy = new THREE.Object3D();
  winPositions.forEach((p, idx) => {
    dummy.position.copy(p);
    dummy.updateMatrix();
    winInst.setMatrixAt(idx, dummy.matrix);
  });
  winInst.instanceMatrix.needsUpdate = true;
  winInst.computeBoundingSphere();
  group.add(winInst);

  // ── Silhouette Palm Trees Outside Terrace ──
  const palmMat = new THREE.MeshStandardMaterial({
    color: '#191316',
    roughness: 0.85,
    side: THREE.DoubleSide,
  });

  const addPalm = (x: number, z: number, height: number, lean: number) => {
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, -0.5, z),
      new THREE.Vector3(x + lean * 0.45, height * 0.45, z + 0.15),
      new THREE.Vector3(x + lean, height, z),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 14, 0.11, 8, false), palmMat));

    const crownPos = new THREE.Vector3(x + lean, height, z);
    for (let f = 0; f < 7; f++) {
      const ang = (f / 7) * Math.PI * 2;
      const frondCurve = new THREE.CatmullRomCurve3([
        crownPos,
        new THREE.Vector3(
          crownPos.x + Math.cos(ang) * 0.9,
          crownPos.y + 0.35,
          crownPos.z + Math.sin(ang) * 0.9
        ),
        new THREE.Vector3(
          crownPos.x + Math.cos(ang) * 1.75,
          crownPos.y - 0.38,
          crownPos.z + Math.sin(ang) * 1.75
        ),
      ]);
      const frond = new THREE.Mesh(new THREE.TubeGeometry(frondCurve, 10, 0.055, 5, false), palmMat);
      frond.scale.set(1, 0.38, 1);
      group.add(frond);
    }
  };
  addPalm(-4.2, -7.2, 3.6, 0.55);
  addPalm(4.6, -7.6, 3.9, -0.6);

  // ── Left Flank Accent: Arched Brass Vanity Mirror & Ceramic Planter ──
  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(-2.35, 0, -1.7);
  mirrorGroup.rotation.y = 0.52;

  const mirrorShape = new THREE.Shape();
  mirrorShape.moveTo(-0.46, 0);
  mirrorShape.lineTo(-0.46, 1.55);
  mirrorShape.absarc(0, 1.55, 0.46, Math.PI, 0, true);
  mirrorShape.lineTo(0.46, 0);
  mirrorShape.closePath();

  const mirrorFrame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(mirrorShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 2,
    }),
    brassMat
  );
  mirrorFrame.position.z = -0.025;
  mirrorGroup.add(mirrorFrame);

  const mirrorGlass = new THREE.Mesh(
    new THREE.ShapeGeometry(mirrorShape, 24),
    new THREE.MeshPhysicalMaterial({
      color: '#DEC9B8',
      metalness: 0.88,
      roughness: 0.08,
      clearcoat: 1.0,
    })
  );
  mirrorGlass.scale.set(0.92, 0.96, 1);
  mirrorGlass.position.set(0, 0.04, 0.036);
  mirrorGroup.add(mirrorGlass);
  group.add(mirrorGroup);

  // Indoor architectural planter
  const potMat = new THREE.MeshStandardMaterial({ color: '#9E6E58', roughness: 0.82 });
  const pot = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.24, 0.24),
    new THREE.Vector2(0.20, 0.46),
    new THREE.Vector2(0.17, 0.46),
  ], 24), potMat);
  pot.position.set(-1.72, 0, -1.95);
  pot.castShadow = true;
  pot.receiveShadow = true;
  group.add(pot);

  const indoorLeafMat = new THREE.MeshStandardMaterial({
    color: '#2F4C3A',
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const stem = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.72, 0.42, -1.95),
      new THREE.Vector3(-1.72 + Math.cos(a) * 0.14, 0.84 + (i % 2) * 0.16, -1.95 + Math.sin(a) * 0.14),
      new THREE.Vector3(-1.72 + Math.cos(a) * 0.34, 0.98 + (i % 3) * 0.1, -1.95 + Math.sin(a) * 0.34),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(stem, 8, 0.008, 6, false), indoorLeafMat));

    const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.16, 14), indoorLeafMat);
    leaf.scale.set(0.75, 1.35, 1);
    leaf.position.set(
      -1.72 + Math.cos(a) * 0.36,
      0.96 + (i % 3) * 0.1,
      -1.95 + Math.sin(a) * 0.36
    );
    leaf.rotation.set(-0.55, -a, 0.25);
    group.add(leaf);
  }

  // ── Right Flank Accent: Minimalist Brass Wardrobe Rack ──
  const rackGroup = new THREE.Group();
  rackGroup.position.set(2.2, 0, -1.65);
  rackGroup.rotation.y = -0.48;

  for (const side of [-0.58, 0.58]) {
    const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.72, 12), brassMat);
    upright.position.set(side, 0.86, 0);
    rackGroup.add(upright);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.42), bronzeMat);
    foot.position.set(side, 0.0125, 0);
    rackGroup.add(foot);
  }
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.2, 12), brassMat);
  rail.rotation.z = Math.PI * 0.5;
  rail.position.y = 1.72;
  rackGroup.add(rail);

  const garmentPalette = ['#E85D75', '#ECE4DA', '#3F5D78', '#231F23'];
  garmentPalette.forEach((col, i) => {
    const gx = -0.34 + i * 0.22;
    const hMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 });
    const drape = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.68 + (i % 2) * 0.14, 0.34), hMat);
    drape.position.set(gx, 1.32 - (i % 2) * 0.06, 0);
    drape.rotation.y = 0.08 * (i % 2 === 0 ? 1 : -1);
    rackGroup.add(drape);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.004, 6, 12, Math.PI), brassMat);
    hook.position.set(gx, 1.72, 0);
    rackGroup.add(hook);
  });
  group.add(rackGroup);

  // ── 3-Point Studio Lighting Rig + Hemisphere Fill ──
  const hemiLight = new THREE.HemisphereLight(
    initialMood.hemiSky,
    initialMood.hemiGround,
    initialMood.hemiIntensity
  );
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(initialMood.keyColor, initialMood.keyIntensity);
  keyLight.position.set(3.2, 4.4, 3.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 2048;
  keyLight.shadow.mapSize.height = 2048;
  keyLight.shadow.camera.left = -3.2;
  keyLight.shadow.camera.right = 3.2;
  keyLight.shadow.camera.top = 3.2;
  keyLight.shadow.camera.bottom = -1.2;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 14;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(initialMood.rimColor, initialMood.rimIntensity);
  rimLight.position.set(-2.6, 2.8, -3.4);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight('#D2DEEE', 0.52);
  fillLight.position.set(-3.0, 1.8, 2.5);
  scene.add(fillLight);

  scene.fog = new THREE.FogExp2(initialMood.fogColor, 0.032);
  scene.background = new THREE.Color(initialMood.fogColor);

  const applyMood = (moodId: LightingMood) => {
    const mood = LIGHTING_MOODS.find((m) => m.id === moodId) ?? LIGHTING_MOODS[0];
    skyUniforms.uTopColor.value.set(mood.skyTop);
    skyUniforms.uMidColor.value.set(mood.skyMid);
    skyUniforms.uHorizonColor.value.set(mood.skyHorizon);
    skyUniforms.uSunColor.value.set(mood.sunColor);

    keyLight.color.set(mood.keyColor);
    keyLight.intensity = mood.keyIntensity;
    rimLight.color.set(mood.rimColor);
    rimLight.intensity = mood.rimIntensity;
    hemiLight.color.set(mood.hemiSky);
    hemiLight.groundColor.set(mood.hemiGround);
    hemiLight.intensity = mood.hemiIntensity;

    scene.fog = new THREE.FogExp2(mood.fogColor, 0.032);
    scene.background = new THREE.Color(mood.fogColor);
    winMat.opacity = moodId === 'ocean-night' ? 0.95 : moodId === 'studio-clean' ? 0.15 : 0.72;
  };

  const dispose = () => {
    scene.remove(group);
    scene.remove(hemiLight);
    scene.remove(keyLight);
    scene.remove(rimLight);
    scene.remove(fillLight);
    terrazzoTex.dispose();
    travertineTex.dispose();
    contactTex.dispose();
    skyMat.dispose();
    floorMat.dispose();
    pedestalMat.dispose();
    brassMat.dispose();
    bronzeMat.dispose();
    plasterMat.dispose();
    skylineMat.dispose();
    winGeo.dispose();
    winMat.dispose();
    palmMat.dispose();
    potMat.dispose();
    indoorLeafMat.dispose();
  };

  return { group, applyMood, dispose };
}
