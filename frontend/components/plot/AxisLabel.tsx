"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, LinearFilter, SRGBColorSpace, type Sprite, type Vector3Tuple } from "three";

type AxisLabelProps = {
  text: string;
  position: Vector3Tuple;
};

export function AxisLabel({ text, position }: AxisLabelProps) {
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
  return (
    <sprite ref={spriteRef} position={position} scale={[initialHeight * aspect, initialHeight, 1]}>
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  );
}
