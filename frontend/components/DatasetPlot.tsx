"use client";

import { Html } from "@react-three/drei/web/Html.js";
import { OrbitControls } from "@react-three/drei/core/OrbitControls.js";
import { Canvas } from "@react-three/fiber";
import { useMemo } from "react";
import { Color, type Vector3Tuple } from "three";
import { smsColors, type DatasetPoint } from "@/lib/dataset-space";

const width = 5.4;
const height = 2.8;
const depth = 3;
const target: Vector3Tuple = [width / 2, height / 2, depth / 2];
const grid = new Float32Array([
  ...Array.from({ length: 5 }, (_, i) => [0, 0, i * depth / 4, width, 0, i * depth / 4]).flat(),
  ...Array.from({ length: 5 }, (_, i) => [i * width / 4, 0, 0, i * width / 4, 0, depth]).flat(),
  ...Array.from({ length: 4 }, (_, i) => [0, (i + 1) * height / 4, 0, width, (i + 1) * height / 4, 0]).flat(),
]);
const axes = new Float32Array([0, 0, 0, width, 0, 0, 0, 0, 0, 0, height, 0, 0, 0, 0, 0, 0, depth]);

type PlotProps = {
  points: DatasetPoint[];
  ranges: { characters: number; digits: number };
  onSelect: (point: DatasetPoint) => void;
  view: "space" | "front";
};

export default function DatasetPlot({ points, ranges, onSelect, view }: PlotProps) {
  const camera: Vector3Tuple = view === "front" ? [target[0], target[1], 11.8] : [8, 5.8, 9.8];
  const { positions, colors } = useMemo(() => {
    const palette = smsColors.map((value) => new Color(value));
    return {
      positions: new Float32Array(points.flatMap((point) => [
        point.characters / ranges.characters * width,
        point.digitPercent / ranges.digits * height,
        point.signals / 4 * depth,
      ])),
      colors: new Float32Array(points.flatMap((point) => palette[point.label].toArray())),
    };
  }, [points, ranges]);

  return <Canvas key={view} dpr={[1, 1.5]} frameloop="demand"
    camera={{ position: camera, fov: 34 }} onCreated={({ camera }) => camera.lookAt(...target)}>
    <OrbitControls target={target} enablePan={false} enableDamping={false}
      minDistance={5} maxDistance={18} maxPolarAngle={Math.PI * 0.51} />
    <lineSegments>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[grid, 3]} /></bufferGeometry>
      <lineBasicMaterial color="#d8dfd9" />
    </lineSegments>
    <lineSegments>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[axes, 3]} /></bufferGeometry>
      <lineBasicMaterial color="#53716d" />
    </lineSegments>
    <points key={points.length} onClick={(event) => {
      if (event.index !== undefined && points[event.index]) onSelect(points[event.index]);
    }}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial vertexColors size={5} sizeAttenuation={false} transparent opacity={0.76} />
    </points>
    <Html position={[0, 0, 0]} center><span className="plot-axis">0</span></Html>
    <Html position={[width, 0, 0]} center><span className="plot-axis">{ranges.characters} karakter</span></Html>
    <Html position={[0, height, 0]} center><span className="plot-axis">{ranges.digits}% digit</span></Html>
    {view === "space" && <Html position={[0, 0, depth]} center><span className="plot-axis">4 jenis pola</span></Html>}
  </Canvas>;
}
