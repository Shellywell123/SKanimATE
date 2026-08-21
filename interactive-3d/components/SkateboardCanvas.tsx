
import React, { useRef, Suspense, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF, Environment } from '@react-three/drei';
import * as THREE from 'three';
import type { AnimationType } from '../types';

// ─── Constants matching transformations.ts ─────────────────────────────────
const MAX_OLLIE_HEIGHT = 35;
// In the canvas renderer 1 model-unit ≈ zoom*pixel, zoom default = 10.
// Three.js world units are arbitrary; we scale the GLB so the board looks
// similar in screen size.  Tweak SCALE if needed.
const MODEL_SCALE = 0.028;
const HEIGHT_SCALE = MAX_OLLIE_HEIGHT * MODEL_SCALE * 10.0; // balanced pop height amplitude

// ─── Props (identical interface to the old canvas component) ───────────────
interface SkateboardCanvasProps {
  parts?: unknown;          // kept for interface compat; unused
  bolts?: unknown;          // kept for interface compat; unused
  viewRotationX: number;    // radians
  viewRotationY: number;    // radians
  viewRotationZ: number;    // radians
  zoom: number;
  translationZ: number;
  animationType: AnimationType;
  dThetaX: number;          // radians
  dThetaY: number;          // radians
  dThetaZ: number;          // radians
  thetaH: number;           // radians
  thetaR: number;           // radians
  nVal: number;
  autoCenterBoard?: boolean;
}

// ─── Node names from the GLB  (user confirmed: bolts, trucks, wheels, board)
// useGLTF returns nodes keyed by name; we access them individually.
const GLB_URL = '/skateboard_free_model.glb';

// Pre-warm the loader so the file is cached on first render
useGLTF.preload(GLB_URL);

// ─── Camera controller – driven by view-rotation props ────────────────────
interface CameraRigProps {
  viewRotationX: number;
  viewRotationY: number;
  viewRotationZ: number;
  zoom: number;
  translationZ: number;
}

function CameraRig({ viewRotationX, viewRotationY, viewRotationZ, zoom, translationZ }: CameraRigProps) {
  const { camera } = useThree();

  useFrame(() => {
    // Base distance derived from zoom (larger zoom = closer camera, default zoom 4 = distance 38)
    const dist = THREE.MathUtils.lerp(50, 6, (zoom - 1) / 19);
    // Spherical placement using view rotation angles
    const phi   = Math.PI / 2 + viewRotationX;  // polar
    const theta = viewRotationY;                  // azimuthal

    camera.position.set(
      dist * Math.sin(phi) * Math.sin(theta),
      dist * Math.cos(phi) + translationZ * MODEL_SCALE,
      dist * Math.sin(phi) * Math.cos(theta),
    );

    // Apply Z-roll to camera's up vector
    camera.up.set(Math.sin(viewRotationZ), Math.cos(viewRotationZ), 0);
    camera.lookAt(0, 0, 0);
  });

  return null;
}

// ─── Scrolling ground grid ─────────────────────────────────────────────────
function GroundGrid({ nVal }: { nVal: number }) {
  const groupRef = useRef<THREE.Group>(null!);
  const GRID_SIZE = 80;
  const GRID_DIVISIONS = 40;

  useFrame(() => {
    if (!groupRef.current) return;
    // Scroll the grid forward opposite to cruise direction
    const raw = -(nVal * 0.5 * MODEL_SCALE);
    const cellSize = GRID_SIZE / GRID_DIVISIONS;
    // Wrap the offset within one cell so the grid tiles seamlessly
    groupRef.current.position.z = ((raw % cellSize) + cellSize) % cellSize;
  });

  return (
    <group ref={groupRef} rotation={[0, 0, 0]} position={[0, -0.25, 0]}>
      <gridHelper
        args={[GRID_SIZE, GRID_DIVISIONS, '#111827', '#374151']}
        rotation={[0, 0, 0]}
      />
    </group>
  );
}

// ─── The skateboard model itself ──────────────────────────────────────────
interface SkateboardModelProps {
  animationType: AnimationType;
  dThetaX: number;
  dThetaY: number;
  dThetaZ: number;
  thetaH: number;
  thetaR: number;
  nVal: number;
}

function SkateboardModel({
  animationType,
  dThetaX, dThetaY, dThetaZ,
  thetaH, thetaR,
  nVal,
}: SkateboardModelProps) {
  const { scene, nodes } = useGLTF(GLB_URL) as ReturnType<typeof useGLTF> & {
    nodes: Record<string, THREE.Object3D>;
  };

  // Clone the scene once so multiple mounts don't share state
  const clonedScene = useMemo(() => scene.clone(true), [scene]);

  const rootRef   = useRef<THREE.Group>(null!);
  const wheelAccRef = useRef<number>(0);

  // Resolve wheel objects by name (case-insensitive search)
  const wheelObjects = useMemo<THREE.Object3D[]>(() => {
    const wheels: THREE.Object3D[] = [];
    clonedScene.traverse((obj) => {
      if (obj.name.toLowerCase().includes('wheel')) {
        wheels.push(obj);
      }
    });
    // Fall back to any nodes the user named
    if (wheels.length === 0 && nodes['wheels']) wheels.push(nodes['wheels']);
    return wheels;
  }, [clonedScene, nodes]);

  useFrame((_, delta) => {
    if (!rootRef.current) return;

    // ── Trick rotations (dTheta) ──────────────────────────────────────────
    // The original canvas uses Z-up coords where Y = board long axis, Z = vertical.
    // Three.js is Y-up where Z = board long axis, Y = vertical.
    // Mapping:
    //   dThetaY (kickflip  – rotation around board's long axis) → rotation.z
    //   dThetaZ (pop-shuvit – rotation around vertical)          → rotation.y
    //   dThetaX (ollie pitch – tilt front/back)                  → rotation.x
    // Euler order 'YXZ': Y (pop-shuvit yaw) is applied first so the board's local long axis turns,
    // causing Z (-dThetaY flip roll) to rotate natively around the board's moving long axis.
    rootRef.current.rotation.order = 'YXZ';
    rootRef.current.rotation.y = dThetaZ;  // 1. pop-shuvit / varial yaw (turns board)
    rootRef.current.rotation.x = dThetaX;  // 2. ollie lean/pitch
    rootRef.current.rotation.z = -dThetaY; // 3. kickflip / heelflip roll (along local long axis)

    // ── Ollie / Nollie height & pitch ─────────────────────────────────────
    // Z-up height (p.z += ...) maps to Three.js Y-up position.y
    const heightWorld = HEIGHT_SCALE * Math.sin(thetaH);
    rootRef.current.position.y = heightWorld;

    if (animationType === 'ollie') {
      rootRef.current.rotation.x += thetaR;   // nose dips on the way up
    } else if (animationType === 'nollie') {
      rootRef.current.rotation.x -= thetaR;   // tail dips on the way up
    }

    // ── Wheel spin (proportional to cruise speed nVal) ────────────────────
    wheelAccRef.current += delta * nVal * 3.0;
    for (const wheel of wheelObjects) {
      wheel.rotation.x = wheelAccRef.current;
    }
  });

  return (
    <group ref={rootRef} scale={MODEL_SCALE}>
      <primitive object={clonedScene} />
    </group>
  );
}

// ─── Fallback shown while GLB loads ───────────────────────────────────────
function LoadingFallback() {
  return (
    <mesh>
      <boxGeometry args={[1.8, 0.08, 0.5]} />
      <meshStandardMaterial color="#3b82f6" transparent opacity={0.5} />
    </mesh>
  );
}

// ─── Root component (public API – same props as the old canvas) ─────────────
const SkateboardCanvas: React.FC<SkateboardCanvasProps> = ({
  viewRotationX,
  viewRotationY,
  viewRotationZ,
  zoom,
  translationZ,
  animationType,
  dThetaX,
  dThetaY,
  dThetaZ,
  thetaH,
  thetaR,
  nVal,
}) => {
  return (
    <Canvas
      camera={{ fov: 45, near: 0.01, far: 500, position: [0, 5, 10] }}
      style={{ width: '100%', height: '100%' }}
      gl={{ antialias: true }}
      aria-label="3D Skateboard Model View"
      role="img"
    >
      {/* Background colour matching original #0071f38c */}
      <color attach="background" args={['#0071f3']} />
      <fog attach="fog" args={['#0071f3', 20, 80]} />

      {/* Lighting */}
      <ambientLight intensity={0.6} />
      <directionalLight
        position={[5, 10, 8]}
        intensity={1.4}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-5, 4, -4]} intensity={0.4} color="#aad4ff" />
      <pointLight position={[0, 6, 0]} intensity={0.3} color="#ffffff" />

      {/* Environment for reflections on shiny materials */}
      <Environment preset="city" />

      {/* Camera driven by view-rotation sliders */}
      <CameraRig
        viewRotationX={viewRotationX}
        viewRotationY={viewRotationY}
        viewRotationZ={viewRotationZ}
        zoom={zoom}
        translationZ={translationZ}
      />

      {/* Scrolling ground grid */}
      <GroundGrid nVal={nVal} />

      {/* GLB Skateboard */}
      <Suspense fallback={<LoadingFallback />}>
        <SkateboardModel
          animationType={animationType}
          dThetaX={dThetaX}
          dThetaY={dThetaY}
          dThetaZ={dThetaZ}
          thetaH={thetaH}
          thetaR={thetaR}
          nVal={nVal}
        />
      </Suspense>
    </Canvas>
  );
};

export default SkateboardCanvas;
