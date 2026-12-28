import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, Sphere, MeshDistortMaterial, GradientTexture, Stars, Float as FloatDrei, Text } from '@react-three/drei';
import * as THREE from 'three';

const FloatingIcon = ({ text, position, color }: { text: string, position: [number, number, number], color: string }) => {
  return (
    <Float speed={2} rotationIntensity={1} floatIntensity={1}>
      <Text
        position={position}
        fontSize={0.5}
        color={color}
        anchorX="center"
        anchorY="middle"
      >
        {text}
      </Text>
    </Float>
  );
};

const AnimatedSphere = ({ position, color, speed, distort }: { position: [number, number, number], color: string, speed: number, distort: number }) => {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.getElapsedTime() * 0.2 * speed;
      meshRef.current.rotation.y = state.clock.getElapsedTime() * 0.3 * speed;
    }
  });

  return (
    <Float speed={speed} rotationIntensity={1} floatIntensity={2}>
      <Sphere ref={meshRef} args={[1, 100, 100]} scale={1.5} position={position}>
        <MeshDistortMaterial
          color={color}
          speed={speed * 2}
          distort={distort}
          radius={1}
        >
          <GradientTexture
            stops={[0, 1]}
            colors={[color, '#ffffff']}
          />
        </MeshDistortMaterial>
      </Sphere>
    </Float>
  );
};

const FloatingCubes = () => {
  const count = 20;
  const cubes = useMemo(() => {
    const temp = [];
    for (let i = 0; i < count; i++) {
      temp.push({
        position: [(Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20] as [number, number, number],
        rotation: [Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI] as [number, number, number],
        scale: Math.random() * 0.5 + 0.1,
        speed: Math.random() * 0.5 + 0.1
      });
    }
    return temp;
  }, []);

  return (
    <>
      {cubes.map((cube, i) => (
        <FloatDrei key={i} speed={cube.speed * 5} rotationIntensity={2} floatIntensity={2}>
          <mesh position={cube.position} rotation={cube.rotation} scale={cube.scale}>
            <boxGeometry />
            <meshStandardMaterial color="#10b981" wireframe transparent opacity={0.2} />
          </mesh>
        </FloatDrei>
      ))}
    </>
  );
};

const MouseFollower = () => {
  const { mouse, viewport } = useThree();
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(() => {
    if (lightRef.current) {
      lightRef.current.position.x = (mouse.x * viewport.width) / 2;
      lightRef.current.position.y = (mouse.y * viewport.height) / 2;
    }
  });

  return <pointLight ref={lightRef} intensity={2} color="#10b981" />;
};

export const ThreeDBackground: React.FC = () => {
  return (
    <div className="fixed inset-0 pointer-events-none z-0">
      <Canvas camera={{ position: [0, 0, 10], fov: 75 }}>
        <color attach="background" args={['#09090b']} />
        <ambientLight intensity={0.2} />
        <pointLight position={[10, 10, 10]} intensity={1} />
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        
        <FloatingIcon text="< />" position={[-5, 3, -2]} color="#10b981" />
        <FloatingIcon text="{ }" position={[5, -3, -2]} color="#3b82f6" />
        <FloatingIcon text="JS" position={[-4, -4, -3]} color="#f59e0b" />
        <FloatingIcon text="TS" position={[6, 4, -3]} color="#0ea5e9" />
        <FloatingIcon text="React" position={[0, 5, -4]} color="#06b6d4" />
        <FloatingIcon text="PrepAI" position={[-8, 0, -5]} color="#ec4899" />
        
        <AnimatedSphere position={[-6, 3, -5]} color="#10b981" speed={1} distort={0.4} />
        <AnimatedSphere position={[6, -4, -2]} color="#3b82f6" speed={1.5} distort={0.6} />
        <AnimatedSphere position={[-2, -6, -4]} color="#f59e0b" speed={1.2} distort={0.5} />
        <AnimatedSphere position={[4, 5, -6]} color="#ec4899" speed={0.9} distort={0.4} />
        <AnimatedSphere position={[0, 0, -10]} color="#8b5cf6" speed={0.7} distort={0.3} />
        
        <FloatingCubes />
        <MouseFollower />
      </Canvas>
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-zinc-950/50 to-zinc-950 pointer-events-none" />
    </div>
  );
};
