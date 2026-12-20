"use client";

import { OrbitControls } from "@react-three/drei/core/OrbitControls.js";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, Color, LinearFilter, SRGBColorSpace, type Sprite, type Vector3Tuple } from "three";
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

function AxisLabel({ text, position }: { text: string; position: Vector3Tuple }) {
  const spriteRef = useRef<Sprite>(null);
  const { texture, aspect } = useMemo(() => {
    const dpr = 3;
    const fontSize = 12.5 * dpr;
    const padX = 10 * dpr;
    const padY = 6 * dpr;
    const font = `600 ${fontSize}px ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace`;

    const canvas = document.createElement("canvas");
    const measureCtx = canvas.getContext("2d");
    let textWidth = text.length * fontSize * 0.62;
    if (measureCtx) {
      measureCtx.font = font;
      textWidth = measureCtx.measureText(text).width;
    }

    canvas.width = Math.ceil(textWidth + padX * 2);
    canvas.height = Math.ceil(fontSize + padY * 2);

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.font = font;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#46534d";
      ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    }

    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    tex.minFilter = LinearFilter;
    tex.magFilter = LinearFilter;
    tex.needsUpdate = true;
    return { texture: tex, aspect: canvas.width / canvas.height };
  }, [text]);

  useEffect(() => () => texture.dispose(), [texture]);

  useFrame(({ camera }) => {
    const sprite = spriteRef.current;
    if (!sprite) return;
    const distance = camera.position.distanceTo(sprite.position);
    const scaleY = distance * 0.03;
    sprite.scale.set(scaleY * aspect, scaleY, 1);
  });

  const initialHeight = 0.3;
  return <sprite ref={spriteRef} position={position} scale={[initialHeight * aspect, initialHeight, 1]}>
    <spriteMaterial map={texture} transparent depthTest={false} />
  </sprite>;
}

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

  return <Canvas key={view} dpr={[1, 1.5]} frameloop="demand" gl={{ antialias: true, alpha: true }}
    camera={{ position: camera, fov: 34 }} onCreated={({ camera }) => camera.lookAt(...target)}>
    <OrbitControls target={target} enablePan={false} enableDamping dampingFactor={0.08}
      minDistance={5} maxDistance={18} maxPolarAngle={Math.PI * 0.51} />
    <lineSegments>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[grid, 3]} /></bufferGeometry>
      <lineBasicMaterial color="#d2cfc4" transparent opacity={0.55} />
    </lineSegments>
    <lineSegments>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[axes, 3]} /></bufferGeometry>
      <lineBasicMaterial color="#5c6b64" />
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
    <AxisLabel text="0" position={[-0.18, -0.18, 0]} />
    <AxisLabel text={`${ranges.characters} karakter`} position={[width - 0.1, -0.26, 0]} />
    <AxisLabel text={`${ranges.digits}% digit`} position={[0.1, height + 0.24, 0]} />
    {view === "space" && <AxisLabel text="4 jenis pola" position={[0.25, -0.26, depth + 0.15]} />}
  </Canvas>;
}
