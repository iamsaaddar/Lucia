'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CAMERA_PRESETS,
  LIGHTING_MOODS,
  type CameraPresetId,
  type LightingMood,
  type OutfitConfig,
} from '@/lib/wardrobe';
import { createLuciaCharacter, type CharacterController } from '@/lib/three/characterBuilder';
import {
  buildPenthouseEnvironment,
  PEDESTAL_TOP_Y,
  type PenthouseEnvironment,
} from '@/lib/three/penthouseScene';

export interface ViewportHandle {
  captureSnapshot: () => string | null;
}

interface Viewport3DProps {
  outfit: OutfitConfig;
  mood: LightingMood;
  cameraPreset: CameraPresetId;
  cameraNonce: number;
  idleMotion: boolean;
  onReady?: (handle: ViewportHandle) => void;
}

// Reusable math helpers outside render loop (zero GC)
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export default function Viewport3D({
  outfit,
  mood,
  cameraPreset,
  cameraNonce,
  idleMotion,
  onReady,
}: Viewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const outfitRef = useRef<OutfitConfig>(outfit);
  const moodRef = useRef<LightingMood>(mood);
  const idleRef = useRef<boolean>(idleMotion);
  const onReadyRef = useRef(onReady);

  const charRef = useRef<CharacterController | null>(null);
  const envRef = useRef<PenthouseEnvironment | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const transitionActiveRef = useRef(false);
  const requestRenderRef = useRef<() => void>(() => {});

  useEffect(() => {
    outfitRef.current = outfit;
    moodRef.current = mood;
    idleRef.current = idleMotion;
    onReadyRef.current = onReady;
  }, [outfit, mood, idleMotion, onReady]);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = LIGHTING_MOODS[0].exposure;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), isSoftwareGl ? 2 : 8);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    const startPreset = CAMERA_PRESETS[0];
    camera.position.set(...startPreset.position);

    // Zero-dependency procedural studio environment map on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...startPreset.target);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.92;
    controls.maxDistance = 5.4;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.update();

    // Build Penthouse Environment & Lucia Character
    const env = buildPenthouseEnvironment(scene, maxAnisotropy);
    env.applyMood(moodRef.current);
    envRef.current = env;

    const character = createLuciaCharacter(maxAnisotropy);
    character.root.position.y = PEDESTAL_TOP_Y;
    character.applyOutfit(outfitRef.current);
    scene.add(character.root);
    charRef.current = character;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleRestored);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    let renderBusy = false;
    let renderDirty = false;

    const stepFrame = () => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (idleRef.current) {
        elapsed += dt;
        character.updateIdle(elapsed, true);
      } else {
        character.updateIdle(0, false);
      }

      if (transitionActiveRef.current) {
        const lambda = 7.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, lambda, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLookAt.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLookAt.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLookAt.z, lambda, dt);

        if (
          camera.position.distanceToSquared(_targetCamPos) < 0.0004 &&
          controls.target.distanceToSquared(_targetLookAt) < 0.0004
        ) {
          camera.position.copy(_targetCamPos);
          controls.target.copy(_targetLookAt);
          transitionActiveRef.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        stepFrame();
        const done = () => {
          renderBusy = false;
          if (disposed) return;
          if (renderDirty || transitionActiveRef.current || (!isSoftwareGl && idleRef.current)) {
            requestRender();
          }
        };
        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    };

    requestRenderRef.current = requestRender;

    // Cancel camera preset transitions immediately when user drags
    controls.addEventListener('start', () => {
      transitionActiveRef.current = false;
    });
    controls.addEventListener('change', () => {
      requestRender();
    });

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    // Expose synchronous snapshot capture
    onReadyRef.current?.({
      captureSnapshot: () => {
        try {
          renderer.render(scene, camera);
          return renderer.domElement.toDataURL('image/png');
        } catch {
          return null;
        }
      },
    });

    // Trigger initial render
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleRestored);
      controls.dispose();
      character.dispose();
      env.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rendererRef.current = null;
      charRef.current = null;
      envRef.current = null;
    };
  }, []);

  // Sync outfit updates without tearing down WebGL context
  useEffect(() => {
    if (charRef.current) {
      charRef.current.applyOutfit(outfit);
      requestRenderRef.current();
    }
  }, [outfit]);

  // Sync lighting mood
  useEffect(() => {
    if (envRef.current && rendererRef.current) {
      envRef.current.applyMood(mood);
      const found = LIGHTING_MOODS.find((m) => m.id === mood) ?? LIGHTING_MOODS[0];
      rendererRef.current.toneMappingExposure = found.exposure;
      requestRenderRef.current();
    }
  }, [mood]);

  // Trigger smooth damped camera transition on preset click
  useEffect(() => {
    const preset = CAMERA_PRESETS.find((p) => p.id === cameraPreset) ?? CAMERA_PRESETS[0];
    _targetCamPos.set(...preset.position);
    _targetLookAt.set(...preset.target);
    transitionActiveRef.current = true;
    requestRenderRef.current();
  }, [cameraPreset, cameraNonce]);

  // Resume/pause idle loop when toggled
  useEffect(() => {
    requestRenderRef.current();
  }, [idleMotion]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#181215]">
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D character viewport"
      />
      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#181215]/92 p-6 text-center">
          <div className="max-w-sm border border-[#FFE0C6]/20 bg-[#221A1D] p-6">
            <h2 className="font-display text-lg font-semibold text-[#FAF4F0]">
              3D view paused
            </h2>
            <p className="mt-2 text-sm text-[#CFC3BD]">
              Your browser temporarily paused WebGL rendering. It will resume automatically when graphics resources recover.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
