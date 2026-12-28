import React, { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, RoundedBox, useCursor, Text } from '@react-three/drei';
import * as THREE from 'three';
import { LucideIcon } from 'lucide-react';

interface ThreeDStatCardProps {
  label: string;
  value: string;
  color: string;
  icon: LucideIcon;
}

const CardContent: React.FC<ThreeDStatCardProps> = ({ label, value, color, icon: Icon }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = THREE.MathUtils.lerp(
        meshRef.current.rotation.y,
        hovered ? 0.1 : 0,
        0.1
      );
      meshRef.current.rotation.x = THREE.MathUtils.lerp(
        meshRef.current.rotation.x,
        hovered ? -0.1 : 0,
        0.1
      );
    }
  });

  return (
    <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5}>
      <RoundedBox
        ref={meshRef}
        args={[4, 2.5, 0.1]}
        radius={0.1}
        smoothness={4}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <meshStandardMaterial
          color={hovered ? '#18181b' : '#09090b'}
          metalness={0.8}
          roughness={0.2}
          emissive={color}
          emissiveIntensity={hovered ? 0.8 : 0.2}
        />
        <Text
          position={[0, 0.4, 0.06]}
          fontSize={0.2}
          color="#71717a"
          anchorX="center"
          anchorY="middle"
        >
          {label}
        </Text>
        <Text
          position={[0, -0.2, 0.06]}
          fontSize={0.4}
          color="white"
          fontWeight="bold"
          anchorX="center"
          anchorY="middle"
        >
          {value}
        </Text>
      </RoundedBox>
    </Float>
  );
};

export const ThreeDStatCard: React.FC<ThreeDStatCardProps> = (props) => {
  return (
    <div className="h-[200px] w-full">
      <Canvas camera={{ position: [0, 0, 5], fov: 40 }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} />
        <CardContent {...props} />
      </Canvas>
    </div>
  );
};
