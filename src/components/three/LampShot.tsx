"use client";
import { useMemo } from "react";
import * as THREE from "three";
import Stage from "./Stage";
/* Photographed by scripts/lamp.mjs. Never loaded by visitors. */
const turned = (points: number[][], n = 90) => new THREE.LatheGeometry(new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n), 160);
const Brass = ({ rough = 0.24 }: { rough?: number }) => <meshStandardMaterial color="#c8923a" metalness={1} roughness={rough} />;
function Lamp({ on }: { on: boolean }) {
  const [out, inn, cap] = useMemo(() => {
    const o = [[0.27, 1.16], [0.33, 1.1], [0.42, 1.02], [0.72, 0.9], [1.05, 0.68], [1.32, 0.36], [1.5, 0], [1.6, -0.3], [1.66, -0.36]];
    return [turned(o), turned(o.map(([x, y]) => [x - 0.035, y - 0.045]).reverse()), turned([[0.045, 1.72], [0.1, 1.71], [0.13, 1.62], [0.13, 1.52], [0.24, 1.48], [0.28, 1.4], [0.28, 1.24], [0.34, 1.2], [0.35, 1.12], [0.3, 1.08]])];
  }, []);
  return <group position-y={-0.6}>
    <mesh geometry={out} castShadow><meshPhysicalMaterial color="#a80b20" roughness={0.2} clearcoat={1} clearcoatRoughness={0.05} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={inn}><meshPhysicalMaterial color="#fff6e8" roughness={0.35} clearcoat={0.6} side={THREE.DoubleSide} emissive="#ffb45a" emissiveIntensity={on ? 0.55 : 0} /></mesh>
    <mesh position-y={-0.375} rotation-x={Math.PI / 2}><torusGeometry args={[1.655, 0.032, 14, 200]} /><meshPhysicalMaterial color="#2a0710" roughness={0.3} clearcoat={0.8} /></mesh>
    <mesh geometry={cap} castShadow><Brass /></mesh>{[1.28, 1.34].map((y) => <mesh key={y} position-y={y} rotation-x={Math.PI / 2}><torusGeometry args={[0.283, 0.014, 10, 90]} /><Brass rough={0.35} /></mesh>)}
    <mesh position-y={2.6}><cylinderGeometry args={[0.04, 0.04, 1.9, 20]} /><meshStandardMaterial color="#2a0914" roughness={0.9} /></mesh>
    <mesh position-y={0.42}><cylinderGeometry args={[0.17, 0.2, 0.5, 40]} /><Brass rough={0.35} /></mesh>
    <mesh position-y={-0.2} scale={[1, 1.08, 1]}><sphereGeometry args={[0.4, 48, 48]} />{on ? <meshBasicMaterial color={[1.9, 1.7, 1.25]} toneMapped={false} /> : <meshPhysicalMaterial color="#e9d8d6" roughness={0.12} clearcoat={1} transparent opacity={0.75} />}</mesh>
    {on ? <pointLight position={[0, -0.25, 0]} color="#ffcf8a" intensity={9} distance={5} /> : <><pointLight position={[0.3, -3.2, 1.6]} color="#ff9440" intensity={34} distance={9} /><directionalLight position={[-3, 3, 5]} color="#ff9fc4" intensity={0.5} /></>}
  </group>;
}
function Pull() {
  const [wood, ferrule] = useMemo(() => [turned([[0.16, 0.62], [0.24, 0.56], [0.27, 0.42], [0.33, 0.2], [0.47, -0.12], [0.55, -0.45], [0.5, -0.78], [0.33, -1.0], [0.12, -1.08], [0, -1.09]]), turned([[0.03, 1.02], [0.09, 1], [0.12, 0.92], [0.2, 0.86], [0.23, 0.76], [0.22, 0.6], [0.26, 0.56]])], []);
  return <group><mesh geometry={wood} castShadow><meshPhysicalMaterial color="#d99a2b" roughness={0.28} clearcoat={1} clearcoatRoughness={0.06} /></mesh><mesh geometry={ferrule}><Brass /></mesh>{[-0.3, -0.38].map((y) => <mesh key={y} position-y={y} rotation-x={Math.PI / 2}><torusGeometry args={[y === -0.3 ? 0.508 : 0.527, 0.012, 8, 90]} /><meshStandardMaterial color="#7d4b0c" roughness={0.6} /></mesh>)}</group>;
}
export default function LampShot({ kind }: { kind: string }) {
  return <Stage studio="photo" lightsOff={kind === "off"} label="" camera={kind === "pull" ? [0, 0.6, 9] : [0, -1.7, 9]} fov={kind === "pull" ? 16 : 26} className="size-full">{kind === "pull" ? <Pull /> : <Lamp on={kind === "on"} />}</Stage>;
}
