import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, Float, RoundedBox, useCursor } from '@react-three/drei';
import * as THREE from 'three';

interface ThreeDCardProps {
  position: [number, number, number];
  title: string;
  color: string;
  onClick: () => void;
}

export const ThreeDCard: React.FC<ThreeDCardProps> = ({ position, title, color, onClick }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = THREE.MathUtils.lerp(
        meshRef.current.rotation.y,
        hovered ? 0.2 : 0,
        0.1
      );
      meshRef.current.position.y = THREE.MathUtils.lerp(
        meshRef.current.position.y,
        hovered ? 0.5 : 0,
        0.1
      );
    }
  });

  return (
    <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
      <group position={position}>
        <RoundedBox
          ref={meshRef}
          args={[3, 4, 0.2]}
          radius={0.1}
          smoothness={4}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            setHovered(false);
          }}
          onClick={(e) => {
            e.stopPropagation();
            onClick();
          }}
        >
          <meshStandardMaterial
            color={hovered ? color : '#18181b'}
            metalness={0.8}
            roughness={0.2}
            emissive={hovered ? color : '#000000'}
            emissiveIntensity={hovered ? 0.5 : 0}
          />
          <Text
            position={[0, 0, 0.11]}
            fontSize={0.3}
            color="white"
            anchorX="center"
            anchorY="middle"
            maxWidth={2.5}
            textAlign="center"
            font="https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hjp-Ek-_EeA.woff"
          >
            {title}
          </Text>
        </RoundedBox>
      </group>
    </Float>
  );
};
