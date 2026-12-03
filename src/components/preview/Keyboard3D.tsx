"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { RotateCcw, RotateCw, Scan } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Group, PerspectiveCamera } from "three";
import type { KeyboardLayout, Swatch } from "@/lib/types";
import { LAYOUT_ROWS, placeKeys } from "./layouts";
import { shade } from "./color";

const GAP = 0.1; // space between keycaps, in key units
const START = { yaw: -0.35, pitch: 0.55 };

interface Props {
  layout: KeyboardLayout;
  keycap: Swatch;
  housing: Swatch;
  lowProfile: boolean;
  label: string;
}

/**
 * Real-time 3D keyboard built from the same key rows as the 2D drawing.
 * Loaded only when someone asks for it (see ProductConfigurator) and rendered
 * on demand, so it costs nothing until it's used and idles when nothing moves.
 */
export default function Keyboard3D({ layout, keycap, housing, lowProfile, label }: Props) {
  const [view, setView] = useState(START);
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);

  const turn = (dyaw: number) => setView((v) => ({ ...v, yaw: v.yaw + dyaw }));

  return (
    <div className="relative h-full w-full">
      <div
        role="img"
        aria-label={`${label} (3D, 끌어서 돌려 보기)`}
        className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, ...view };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const yaw = d.yaw + (e.clientX - d.x) * 0.01;
          const pitch = Math.min(1.2, Math.max(0.1, d.pitch + (e.clientY - d.y) * 0.006));
          setView({ yaw, pitch });
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <Canvas
          frameloop="demand"
          dpr={[1, 2]}
          camera={{ position: [0, 9, 14], fov: 32 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={1.5} />
          <directionalLight position={[6, 12, 8]} intensity={1.6} />
          <directionalLight position={[-8, 6, -4]} intensity={0.4} />
          <Board layout={layout} keycap={keycap} housing={housing} lowProfile={lowProfile} view={view} />
        </Canvas>
      </div>

      {/* rotation without a mouse: for keyboards, switches and touch screens alike */}
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1 rounded-full bg-surface/90 p-1 shadow-card">
        <button
          type="button"
          onClick={() => turn(-0.4)}
          className="grid h-9 w-9 place-items-center rounded-full hover:bg-surface-2"
          aria-label="왼쪽으로 돌리기"
        >
          <RotateCcw size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setView(START)}
          className="grid h-9 w-9 place-items-center rounded-full hover:bg-surface-2"
          aria-label="처음 각도로"
        >
          <Scan size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => turn(0.4)}
          className="grid h-9 w-9 place-items-center rounded-full hover:bg-surface-2"
          aria-label="오른쪽으로 돌리기"
        >
          <RotateCw size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function Board({
  layout,
  keycap,
  housing,
  lowProfile,
  view,
}: Omit<Props, "label"> & { view: { yaw: number; pitch: number } }) {
  const group = useRef<Group>(null);
  const { invalidate, camera, size } = useThree();
  const { keys, width, height } = useMemo(() => placeKeys(LAYOUT_ROWS[layout]), [layout]);

  // fit the whole board in the frame: distance from the horizontal field of view
  useEffect(() => {
    const cam = camera as PerspectiveCamera;
    const halfV = (cam.fov * Math.PI) / 360;
    const halfH = Math.atan(Math.tan(halfV) * (size.width / size.height));
    const span = width + 1.6; // board plus its case
    const dist = (span / 2 / Math.tan(halfH)) * 1.12;
    cam.position.set(0, Math.sin(view.pitch) * dist, Math.cos(view.pitch) * dist);
    cam.lookAt(0, 0, 0);
    if (group.current) group.current.rotation.y = view.yaw;
    invalidate();
  }, [camera, invalidate, view, width, size.width, size.height]);

  // a frame is drawn only when something changes
  useEffect(() => invalidate(), [invalidate, keycap, housing, lowProfile, layout]);

  const keyHeight = lowProfile ? 0.28 : 0.55;
  const colors = { a: keycap.base, m: keycap.mod ?? keycap.base, x: keycap.accent ?? keycap.base };
  const pad = 0.55;

  return (
    <group ref={group}>
      {/* case */}
      <mesh position={[0, -0.35, 0]}>
        <boxGeometry args={[width + pad * 2, 0.7, height + pad * 2]} />
        <meshStandardMaterial color={housing.base} metalness={0.35} roughness={0.45} />
      </mesh>
      {/* plate seen between the keys */}
      <mesh position={[0, 0.01, 0]}>
        <boxGeometry args={[width + 0.1, 0.02, height + 0.1]} />
        <meshStandardMaterial color={housing.legend ?? shade(housing.base, -0.3)} roughness={0.8} />
      </mesh>
      {keys.map((k, i) => (
        <mesh key={`${layout}-${i}`} position={[k.x, 0.02 + keyHeight / 2, k.y]}>
          <boxGeometry args={[k.width - GAP, keyHeight, 1 - GAP]} />
          <meshStandardMaterial color={colors[k.kind]} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}
