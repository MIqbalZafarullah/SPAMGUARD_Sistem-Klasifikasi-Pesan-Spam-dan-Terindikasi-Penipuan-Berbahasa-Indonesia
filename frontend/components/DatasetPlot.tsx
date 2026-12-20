"use client";

import { OrbitControls } from "@react-three/drei/core/OrbitControls.js";
import { Canvas } from "@react-three/fiber";
import { useMemo } from "react";
import { Color, type Vector3Tuple } from "three";
import { smsColors, type DatasetPoint } from "@/lib/dataset-space";
import { AxisLabel } from "./plot/AxisLabel";

const WIDTH = 5.4;
const HEIGHT = 2.8;
const DEPTH = 3;
const TARGET: Vector3Tuple = [WIDTH / 2, HEIGHT / 2, DEPTH / 2];

const GRID_VERTICES = new Float32Array([
  ...Array.from({ length: 5 }, (_, i) => [0, 0, (i * DEPTH) / 4, WIDTH, 0, (i * DEPTH) / 4]).flat(),
  ...Array.from({ length: 5 }, (_, i) => [(i * WIDTH) / 4, 0, 0, (i * WIDTH) / 4, 0, DEPTH]).flat(),
  ...Array.from({ length: 4 }, (_, i) => [0, ((i + 1) * HEIGHT) / 4, 0, WIDTH, ((i + 1) * HEIGHT) / 4, 0]).flat(),
]);

const AXES_VERTICES = new Float32Array([
  0, 0, 0, WIDTH, 0, 0,
  0, 0, 0, 0, HEIGHT, 0,
  0, 0, 0, 0, 0, DEPTH,
]);

type PlotProps = {
  points: DatasetPoint[];
  ranges: { characters: number; digits: number };
  onSelect: (point: DatasetPoint) => void;
  view: "space" | "front";
};

export default function DatasetPlot({ points, ranges, onSelect, view }: PlotProps) {
  const camera: Vector3Tuple = view === "front" ? [TARGET[0], TARGET[1], 11.8] : [8, 5.8, 9.8];

  const { positions, colors } = useMemo(() => {
    const palette = smsColors.map((value) => new Color(value));
    return {
      positions: new Float32Array(
        points.flatMap((point) => [
          (point.characters / ranges.characters) * WIDTH,
          (point.digitPercent / ranges.digits) * HEIGHT,
          (point.signals / 4) * DEPTH,
        ]),
      ),
      colors: new Float32Array(points.flatMap((point) => palette[point.label].toArray())),
    };
  }, [points, ranges]);

  return (
    <Canvas
      key={view}
      dpr={[1, 1.5]}
      frameloop="demand"
      gl={{ antialias: true, alpha: true }}
      camera={{ position: camera, fov: 34 }}
      onCreated={({ camera: createdCamera }) => createdCamera.lookAt(...TARGET)}
    >
      <OrbitControls
        target={TARGET}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={5}
        maxDistance={18}
        maxPolarAngle={Math.PI * 0.51}
      />
      <lineSegments>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[GRID_VERTICES, 3]} /></bufferGeometry>
        <lineBasicMaterial color="#d2cfc4" transparent opacity={0.55} />
      </lineSegments>
      <lineSegments>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[AXES_VERTICES, 3]} /></bufferGeometry>
        <lineBasicMaterial color="#5c6b64" />
      </lineSegments>
      <points
        key={points.length}
        onClick={(event) => {
          if (event.index !== undefined && points[event.index]) onSelect(points[event.index]);
        }}
      >
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial vertexColors size={5} sizeAttenuation={false} transparent opacity={0.76} />
      </points>
      <AxisLabel text="0" position={[-0.18, -0.18, 0]} />
      <AxisLabel text={`${ranges.characters} karakter`} position={[WIDTH - 0.1, -0.36, 0]} />
      <AxisLabel text={`${ranges.digits}% digit`} position={[0.1, HEIGHT + 0.24, 0]} />
      {view === "space" && <AxisLabel text="4 jenis pola" position={[0.25, -0.26, DEPTH + 0.15]} />}
    </Canvas>
  );
}
