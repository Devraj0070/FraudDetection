'use client';

import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Instances, Instance, Lightformer, MeshReflectorMaterial, Sparkles } from '@react-three/drei';
import type { MotionValue } from 'framer-motion';
import * as THREE from 'three';

type SafeHouse3DProps = {
  scrollProgress?: MotionValue<number>;
  presentation?: 'journey' | 'authentication';
  className?: string;
};

type BoundaryProps = { children: ReactNode; fallback: ReactNode };
type BoundaryState = { failed: boolean };

class SceneErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false };

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('SafeHouse3D could not render.', error, info.componentStack);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function ArchitecturalFallback() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_76%_48%,rgba(139,92,246,0.18),transparent_25%),linear-gradient(115deg,#12291D,#1F3D2B_58%,#12291D)]" aria-hidden="true">
      <div className="absolute bottom-[7%] left-[97%] h-[56%] w-[46%] border-x border-t border-[#E8DCC4]/45 sm:border-x-2 sm:border-t-2">
        <div className="absolute -left-5 top-0 h-full w-5 bg-gradient-to-r from-[#1F3D2B] to-[#E8DCC4]/35 sm:-left-8 sm:w-8" />
        <div className="absolute -right-5 top-0 h-full w-5 bg-gradient-to-l from-[#1F3D2B] to-[#E8DCC4]/35 sm:-right-8 sm:w-8" />
        <div className="absolute -bottom-8 -left-[14%] h-8 w-[128%] border-t border-[#E8DCC4]/30 bg-[#1F3D2B]/70" />
      </div>
      <div className="absolute bottom-[10%] left-[96%] h-px w-[20%] bg-gradient-to-r from-transparent via-[#8B5CF6]/80 to-transparent" />
    </div>
  );
}

const portalDepths = [5, -7, -19, -31, -43, -55, -67];
const columnPoints = portalDepths.flatMap((z) => [[-8.6, -0.18, z], [8.6, -0.18, z]] as [number, number, number][]);

function PortalRib({ z, index }: { z: number; index: number }) {
  const geometry = useMemo(() => new THREE.TorusGeometry(8.55, index === 0 ? 0.34 : 0.25, 18, 96, Math.PI), [index]);
  const color = index % 2 === 0 ? '#D8C8A8' : '#667D68';

  return (
    <group position={[0, 0.12, z]}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshPhysicalMaterial color={color} metalness={0.38} roughness={0.29} clearcoat={0.82} clearcoatRoughness={0.18} />
      </mesh>
      <mesh position={[0, 8.6, 0]} castShadow>
        <boxGeometry args={[17.3, 0.2, 0.44]} />
        <meshStandardMaterial color="#1F3D2B" metalness={0.55} roughness={0.28} />
      </mesh>
      <mesh position={[0, 8.78, 0]}>
        <boxGeometry args={[12.2, 0.035, 0.08]} />
        <meshBasicMaterial color={index === 0 ? '#8B5CF6' : '#E8DCC4'} toneMapped={false} />
      </mesh>
      <mesh position={[-8.57, 0.9, 0]}>
        <boxGeometry args={[0.075, 1.8, 0.12]} />
        <meshBasicMaterial color="#8B5CF6" toneMapped={false} />
      </mesh>
      <mesh position={[8.57, 0.9, 0]}>
        <boxGeometry args={[0.075, 1.8, 0.12]} />
        <meshBasicMaterial color="#8B5CF6" toneMapped={false} />
      </mesh>
    </group>
  );
}

function ArchitecturalColonnade() {
  const shaftGeometry = useMemo(() => new THREE.LatheGeometry([
    new THREE.Vector2(0.58, 0), new THREE.Vector2(0.78, 0.08), new THREE.Vector2(0.82, 0.24),
    new THREE.Vector2(0.65, 0.42), new THREE.Vector2(0.58, 0.64), new THREE.Vector2(0.56, 6.55),
    new THREE.Vector2(0.63, 6.72), new THREE.Vector2(0.82, 6.92), new THREE.Vector2(0.86, 7.16),
    new THREE.Vector2(0.63, 7.3), new THREE.Vector2(0, 7.3),
  ], 32), []);
  const baseGeometry = useMemo(() => new THREE.CylinderGeometry(0.88, 1.05, 0.28, 8), []);
  const capitalGeometry = useMemo(() => new THREE.CylinderGeometry(1.02, 0.76, 0.34, 8), []);

  return (
    <>
      <Instances geometry={shaftGeometry} limit={columnPoints.length} castShadow receiveShadow>
        <meshPhysicalMaterial color="#1F3D2B" metalness={0.28} roughness={0.3} clearcoat={0.8} clearcoatRoughness={0.21} />
        {columnPoints.map((position, index) => <Instance key={`shaft-${index}`} position={position} />)}
      </Instances>
      <Instances geometry={baseGeometry} limit={columnPoints.length} castShadow receiveShadow>
        <meshStandardMaterial color="#BBAA89" metalness={0.72} roughness={0.27} />
        {columnPoints.map(([, , z], index) => <Instance key={`base-${index}`} position={[index % 2 === 0 ? -8.6 : 8.6, -0.12, z]} />)}
      </Instances>
      <Instances geometry={capitalGeometry} limit={columnPoints.length} castShadow>
        <meshStandardMaterial color="#D8C8A8" metalness={0.66} roughness={0.25} />
        {columnPoints.map(([, , z], index) => <Instance key={`capital-${index}`} position={[index % 2 === 0 ? -8.6 : 8.6, 7.25, z]} />)}
      </Instances>
      {portalDepths.map((z, index) => <PortalRib key={z} z={z} index={index} />)}
    </>
  );
}

function RoofAndLightwork() {
  return (
    <group>
      {portalDepths.slice(0, -1).map((z, index) => (
        <group key={`roof-${z}`} position={[0, 0, z - 5.9]}>
          <mesh position={[0, 8.2, 0]} castShadow>
            <boxGeometry args={[13.8, 0.16, 0.08]} />
            <meshStandardMaterial color="#927F5E" metalness={0.86} roughness={0.24} />
          </mesh>
          {[-4.7, 0, 4.7].map((x) => (
            <mesh key={x} position={[x, 8.02, 0]} rotation={[0, 0, x * 0.012]}>
              <boxGeometry args={[4.2, 0.045, 7.2]} />
              <meshPhysicalMaterial color="#E8DCC4" emissive="#CBB995" emissiveIntensity={index % 2 === 0 ? 0.18 : 0.1} transparent opacity={0.26} metalness={0.24} roughness={0.16} transmission={0.22} thickness={0.2} />
            </mesh>
          ))}
          {[-6.4, -3.2, 0, 3.2, 6.4].map((x) => (
            <mesh key={`rib-${x}`} position={[x, 7.65, 0]} rotation={[0, 0, x * 0.025]}>
              <boxGeometry args={[0.11, 0.8, 7.1]} />
              <meshStandardMaterial color="#384B3D" metalness={0.7} roughness={0.3} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 7.9, -31]}>
        <boxGeometry args={[0.035, 0.025, 76]} />
        <meshBasicMaterial color="#8B5CF6" toneMapped={false} />
      </mesh>
      {[-6.6, 6.6].map((x) => (
        <mesh key={x} position={[x, 7.9, -31]}>
          <boxGeometry args={[0.035, 0.025, 76]} />
          <meshBasicMaterial color="#D8C8A8" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function PaymentConcourse() {
  return (
    <group position={[0, 0, -25]}>
      <mesh position={[0, -0.22, 0]} receiveShadow>
        <cylinderGeometry args={[6.6, 7.1, 0.28, 96]} />
        <meshPhysicalMaterial color="#243D2C" metalness={0.58} roughness={0.24} clearcoat={0.9} />
      </mesh>
      <mesh position={[0, -0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[5.95, 0.045, 12, 120]} />
        <meshStandardMaterial color="#BBAA89" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 3.3, -1.2]}>
        <torusGeometry args={[4.25, 0.09, 16, 96, Math.PI]} />
        <meshStandardMaterial color="#8B5CF6" emissive="#8B5CF6" emissiveIntensity={1.2} metalness={0.62} roughness={0.22} />
      </mesh>
      <mesh position={[0, 3.3, -1.25]}>
        <torusGeometry args={[3.96, 0.07, 16, 96, Math.PI]} />
        <meshPhysicalMaterial color="#E8DCC4" emissive="#D8C8A8" emissiveIntensity={0.22} metalness={0.38} roughness={0.2} transmission={0.18} thickness={0.4} />
      </mesh>
      {[-5.25, 5.25].map((x) => (
        <mesh key={x} position={[x, 3.55, -1.2]} castShadow>
          <boxGeometry args={[0.55, 7.2, 0.55]} />
          <meshPhysicalMaterial color="#D8C8A8" metalness={0.5} roughness={0.27} clearcoat={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 1.15, -2.2]}>
        <boxGeometry args={[0.045, 0.045, 7.6]} />
        <meshBasicMaterial color="#8B5CF6" toneMapped={false} />
      </mesh>
    </group>
  );
}

function SecurityThreshold() {
  return (
    <group position={[0, 0, -49]}>
      {[4.5, 3.6, 2.7].map((radius, index) => (
        <mesh key={radius} position={[0, 3.8, -index * 0.42]} rotation={[0, 0, 0]}>
          <torusGeometry args={[radius, index === 0 ? 0.16 : 0.065, 16, 96]} />
          <meshStandardMaterial color={index === 1 ? '#8B5CF6' : '#D8C8A8'} emissive={index === 1 ? '#8B5CF6' : '#000000'} emissiveIntensity={index === 1 ? 0.8 : 0} metalness={0.8} roughness={0.22} />
        </mesh>
      ))}
      {[-5.5, 5.5].map((x) => (
        <mesh key={x} position={[x, 3.4, 0]} castShadow>
          <boxGeometry args={[0.44, 6.8, 0.55]} />
          <meshStandardMaterial color="#314638" metalness={0.72} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0, 0.02, 1.9]}>
        <boxGeometry args={[13.4, 0.035, 0.08]} />
        <meshBasicMaterial color="#8B5CF6" toneMapped={false} />
      </mesh>
    </group>
  );
}

const cameraPoints = [
  new THREE.Vector3(5.2, 6.4, 21),
  new THREE.Vector3(7.5, 4.6, 5),
  new THREE.Vector3(11, 4.2, -20),
  new THREE.Vector3(14, 5.8, -43),
  new THREE.Vector3(17, 8.2, -61),
];
const lookPoints = [
  new THREE.Vector3(2.8, 3.4, -7),
  new THREE.Vector3(5.5, 2.8, -20),
  new THREE.Vector3(9.5, 3.2, -37),
  new THREE.Vector3(13, 3.8, -56),
  new THREE.Vector3(16.5, 4.2, -76),
];
const cameraPath = new THREE.CatmullRomCurve3(cameraPoints);
const lookPath = new THREE.CatmullRomCurve3(lookPoints);

function SafeHouseScene({ scrollProgress }: { scrollProgress?: MotionValue<number> }) {
  const { camera, size } = useThree();
  const progress = useRef(0);
  const intro = useRef(0);
  const desiredCamera = useMemo(() => new THREE.Vector3(), []);
  const desiredLook = useMemo(() => new THREE.Vector3(), []);
  const cameraLook = useMemo(() => new THREE.Vector3(2.8, 3.4, -7), []);
  const introPosition = useMemo(() => new THREE.Vector3(5.2, 13.2, 37), []);
  const introLook = useMemo(() => new THREE.Vector3(2.8, 2.8, -12), []);
  const compact = size.width < 768;

  useFrame((_, delta) => {
    const frameDelta = Math.min(delta, 0.05);
    const targetProgress = THREE.MathUtils.clamp(scrollProgress?.get() ?? 0, 0, 1);
    progress.current = THREE.MathUtils.damp(progress.current, targetProgress, 4.2, frameDelta);
    const canAnimate = !compact;
    intro.current = canAnimate ? THREE.MathUtils.damp(intro.current, 1, 1.35, frameDelta) : 1;

    cameraPath.getPoint(progress.current, desiredCamera);
    lookPath.getPoint(progress.current, desiredLook);
    const reveal = THREE.MathUtils.smoothstep(intro.current, 0, 1);
    camera.position.set(
      THREE.MathUtils.lerp(introPosition.x, desiredCamera.x, reveal),
      THREE.MathUtils.lerp(introPosition.y, desiredCamera.y, reveal),
      THREE.MathUtils.lerp(introPosition.z, desiredCamera.z, reveal),
    );
    cameraLook.lerpVectors(introLook, desiredLook, reveal);
    camera.lookAt(cameraLook);
    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = THREE.MathUtils.lerp(48, compact ? 46 : 38, reveal);
      const targetAspect = size.width / Math.max(size.height, 1);
      const projectionChanged = Math.abs(camera.aspect - targetAspect) > 0.001 || Math.abs(camera.fov - targetFov) > 0.02;
      camera.aspect = targetAspect;
      if (Math.abs(camera.fov - targetFov) > 0.02) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 4, frameDelta);
      }
      if (projectionChanged) camera.updateProjectionMatrix();
    }
  });

  return (
    <>
      <color attach="background" args={['#12291D']} />
      <fog attach="fog" args={['#12291D', 24, 94]} />
      <ambientLight intensity={0.78} color="#E8DCC4" />
      <directionalLight position={[7, 15, 9]} intensity={2.1} color="#FFF4DF" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-top={22} shadow-camera-bottom={-22} shadow-bias={-0.00015} />
      <spotLight position={[0, 14, -15]} target-position={[0, 0, -20]} angle={0.7} penumbra={0.8} intensity={2.4} distance={64} color="#E8DCC4" />
      <pointLight position={[0, 5.2, -26]} color="#8B5CF6" intensity={1.8} distance={22} decay={2} />
      <directionalLight position={[-11, 5, -4]} intensity={0.75} color="#8B5CF6" />
      <Environment resolution={128} background={false}>
        <Lightformer form="rect" intensity={2.1} color="#E8DCC4" position={[0, 9, -10]} scale={[13, 4, 1]} />
        <Lightformer form="rect" intensity={1.1} color="#8B5CF6" position={[-11, 3, -26]} scale={[3, 9, 1]} />
        <Lightformer form="ring" intensity={1.1} color="#F5F0E6" position={[9, 5, -43]} scale={5} />
      </Environment>

      <group position={[16.5, 0, 0]}>
        <mesh position={[0, -0.55, -31]} receiveShadow>
          <planeGeometry args={[40, 92]} />
          <MeshReflectorMaterial color="#142B1E" roughness={0.32} metalness={0.42} blur={[240, 48]} mixStrength={0.22} resolution={256} mirror={0.12} minDepthThreshold={0.2} maxDepthThreshold={1.2} />
        </mesh>
        <mesh position={[0, -0.7, -31]} receiveShadow>
          <boxGeometry args={[41, 0.38, 94]} />
          <meshStandardMaterial color="#172F22" roughness={0.78} metalness={0.2} />
        </mesh>
        <ArchitecturalColonnade />
        <RoofAndLightwork />
        <PaymentConcourse />
        <SecurityThreshold />

        <mesh position={[0, -0.3, -31]}>
          <boxGeometry args={[0.045, 0.04, 88]} />
          <meshBasicMaterial color="#8B5CF6" toneMapped={false} />
        </mesh>
        {[-5.1, 5.1].map((x) => (
          <mesh key={x} position={[x, -0.3, -31]}>
            <boxGeometry args={[0.055, 0.025, 88]} />
            <meshBasicMaterial color="#BBAA89" toneMapped={false} />
          </mesh>
        ))}
        <Sparkles count={42} scale={[17, 10, 80]} size={1.1} speed={0.1} opacity={0.26} color="#E8DCC4" position={[0, 4.5, -30]} />
      </group>
    </>
  );
}

function AuthenticationPortalScene() {
  const { camera, setFrameloop } = useThree();
  const portal = useRef<THREE.Group>(null);
  const reveal = useRef(0);
  const settled = useRef(false);

  useFrame((state, delta) => {
    if (settled.current) return;
    const elapsed = state.clock.elapsedTime;
    reveal.current = THREE.MathUtils.damp(reveal.current, 1, 1.6, Math.min(delta, 0.05));
    camera.position.set(0, THREE.MathUtils.lerp(10.5, 4.4, reveal.current), THREE.MathUtils.lerp(24, 15.5, reveal.current));
    camera.lookAt(0, 3.3, -3.4);
    if (portal.current) portal.current.rotation.y = Math.sin(elapsed * 0.18) * 0.025;
    if (elapsed > 3.5) {
      settled.current = true;
      setFrameloop('demand');
    }
  });

  return (
    <>
      <color attach="background" args={['#1F3D2B']} />
      <ambientLight intensity={0.9} color="#F5F0E6" />
      <directionalLight position={[5, 12, 8]} intensity={2} color="#E8DCC4" castShadow />
      <pointLight position={[-6, 4, 1]} intensity={1.4} distance={18} color="#8B5CF6" />
      <Environment resolution={64} background={false}>
        <Lightformer form="rect" intensity={2} color="#E8DCC4" position={[0, 8, -7]} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={1} color="#8B5CF6" position={[-8, 3, -4]} scale={[2, 7, 1]} />
      </Environment>
      <group ref={portal} position={[0, 0, -2]} scale={0.68}>
        <PortalRib z={0} index={0} />
        <PortalRib z={-2.4} index={2} />
        <mesh position={[0, -0.34, 2]} receiveShadow>
          <boxGeometry args={[23, 0.42, 18]} />
          <meshPhysicalMaterial color="#142B1E" metalness={0.36} roughness={0.26} clearcoat={0.85} />
        </mesh>
        {[-1, 0, 1].map((step) => (
          <mesh key={step} position={[0, -0.08 - step * 0.2, 4.8 + step * 1.2]} receiveShadow>
            <boxGeometry args={[17 + Math.abs(step) * 2.4, 0.32, 1.4]} />
            <meshStandardMaterial color={step === 0 ? '#294A35' : '#172F22'} roughness={0.62} metalness={0.28} />
          </mesh>
        ))}
        <mesh position={[0, 0.08, 5.3]}>
          <boxGeometry args={[12, 0.035, 0.08]} />
          <meshBasicMaterial color="#8B5CF6" toneMapped={false} />
        </mesh>
      </group>
    </>
  );
}

export function SafeHouse3D({ className = '', scrollProgress, presentation = 'journey' }: SafeHouse3DProps) {
  const [useStaticFallback, setUseStaticFallback] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const compact = window.matchMedia('(max-width: 767px)');
    const update = () => setUseStaticFallback(reducedMotion.matches || compact.matches);
    update();
    reducedMotion.addEventListener('change', update);
    compact.addEventListener('change', update);
    return () => {
      reducedMotion.removeEventListener('change', update);
      compact.removeEventListener('change', update);
    };
  }, []);

  const fallback = <ArchitecturalFallback />;

  return (
    <div className={`relative h-full min-h-[560px] w-full overflow-hidden ${className}`} aria-hidden="true">
      {useStaticFallback ? fallback : (
        <SceneErrorBoundary fallback={fallback}>
          <Canvas
            shadows
            dpr={presentation === 'authentication' ? [1, 1] : [1, 1.2]}
            camera={presentation === 'authentication' ? { position: [0, 10.5, 24], fov: 45, near: 0.1, far: 100 } : { position: [5.2, 13.2, 37], fov: 48, near: 0.1, far: 150 }}
            gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
            fallback={fallback}
          >
            {presentation === 'authentication' ? <AuthenticationPortalScene /> : <SafeHouseScene scrollProgress={scrollProgress} />}
          </Canvas>
        </SceneErrorBoundary>
      )}
    </div>
  );
}

export default SafeHouse3D;
