"use client";
// Three.js objects are changed in place on every frame, outside React rendering.
/* eslint-disable react-hooks/immutability */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Zone, ZoneStatus, ZoneStatuses } from "@/lib/zones";

type Block = { size: [number, number, number]; at: [number, number, number]; kind?: "wall" | "glass" | "slab" };

const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const FLOORS = 13;

// Built from boxes in code, so there is no model file to download.
const blocks: Record<Exclude<Zone, "site">, Block[]> = {
  apartments: range(FLOORS).flatMap((i): Block[] => {
    const y = 1.75 + i * 0.46;
    const inset = i > 9 ? 0.5 : 0;
    return [
      { size: [3.1 - inset, 0.07, 2.5 - inset], at: [0, y, 0], kind: "slab" },
      ...range(6)
        .map((k): Block => ({ size: [(2.6 - inset) / 6 - 0.05, 0.36, 2.1 - inset], at: [((k - 2.5) * (2.6 - inset)) / 6, y + 0.22, 0], kind: "glass" })),
    ];
  }).concat([{ size: [2.7, 0.08, 2.1], at: [0, 1.75 + FLOORS * 0.46, 0], kind: "slab" }]),
  facade: [
    { size: [4.4, 0.16, 3.5], at: [0, 1.6, 0.2], kind: "wall" },
    { size: [3.7, 1.45, 2.7], at: [0, 0.78, 0], kind: "glass" },
    ...range(12).map((k): Block => ({ size: [0.13, 1.5, 0.42], at: [(k - 5.5) * 0.37, 0.77, 1.68], kind: "wall" })),
    { size: [0.16, 1.5, 3.1], at: [-2.1, 0.77, 0.1], kind: "wall" },
    { size: [0.16, 1.5, 3.1], at: [2.1, 0.77, 0.1], kind: "wall" },
  ],
  clubhouse: [
    { size: [2.9, 0.1, 2.3], at: [4.3, 1.02, 0.5], kind: "slab" },
    { size: [2.3, 0.9, 1.7], at: [4.3, 0.5, 0.4], kind: "glass" },
    ...range(5).map((k): Block => ({ size: [0.07, 0.95, 0.07], at: [3.05 + k * 0.625, 0.5, 1.5], kind: "wall" })),
    { size: [2.5, 0.04, 0.9], at: [4.3, 0.04, 2.4], kind: "glass" },
  ],
  gallery: [
    { size: [2.1, 0.09, 1.7], at: [-4, 1.3, 1.2], kind: "slab" },
    { size: [1.8, 1.2, 1.4], at: [-4, 0.66, 1.2], kind: "glass" },
    { size: [0.1, 1.9, 1.7], at: [-5.05, 0.95, 1.2], kind: "wall" },
  ],
};

const views: Record<Zone | "all", { from: [number, number, number]; to: [number, number, number] }> = {
  all: { from: [11.5, 5.2, 18.5], to: [0, 3.5, 0] },
  facade: { from: [5.2, 2.7, 11.5], to: [0, 1.9, 0.6] },
  clubhouse: { from: [9.6, 3.6, 9], to: [3.7, 1.1, 0.5] },
  gallery: { from: [-7.6, 3.2, 10], to: [-3.2, 1.3, 0.8] },
  apartments: { from: [9, 7, 14], to: [0, 4.6, 0] },
  site: { from: [12, 11, 17], to: [0, 1, 0] },
};

const lineColor = (status: ZoneStatus) => (status === "drawing" ? "#d6cfc5" : "#ff4a5f");
const isSolid = (status: ZoneStatus) => status === "built" || status === "approved";

// One part of the building. `solid` moves from 0 (a drawing) to 1 (built).
function Part({ zone, status, wall, still }: { zone: Exclude<Zone, "site">; status: ZoneStatus; wall: string; still: boolean }) {
  const invalidate = useThree((state) => state.invalidate);
  const solid = useRef(isSolid(status) ? 1 : 0);
  const lit = useRef(status === "approved" ? 1 : 0);
  const light = useRef<THREE.PointLight>(null);
  const group = useRef<THREE.Group>(null);

  const parts = useMemo(
    () =>
      blocks[zone].map((block, i) => {
        const box = new THREE.BoxGeometry(...block.size);
        const fill = new THREE.MeshStandardMaterial({ transparent: true, emissive: "#f2b45c" });
        if (block.kind === "glass") fill.setValues({ color: "#2b3338", roughness: 0.18, metalness: 0.7 });
        else fill.setValues({ color: block.kind === "wall" ? "#b9b1a3" : "#8f8a80", roughness: 0.85 });
        const line = new THREE.LineDashedMaterial({ transparent: true, dashSize: 0.12, gapSize: 0 });
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), line);
        edges.computeLineDistances();
        // A few dark windows make the lit ones look lived in.
        const glow = block.kind === "glass" ? (zone === "apartments" && (i * 7) % 5 < 2 ? 0.06 : 1) : 0;
        return { block, box, fill, line, edges, glow };
      }),
    [zone],
  );

  useEffect(
    () => () => parts.forEach((part) => [part.box, part.edges.geometry, part.fill, part.line].forEach((item) => item.dispose())),
    [parts],
  );
  useEffect(() => invalidate(), [status, wall, invalidate]);

  useFrame((_, delta) => {
    const step = still ? 1 : 1 - Math.exp(-Math.min(delta, 0.05) * 2.6);
    // A drawing casts no shadow.
    group.current?.traverse((item) => {
      if (item instanceof THREE.Mesh) item.castShadow = solid.current > 0.5;
    });
    const goalSolid = isSolid(status) ? 1 : 0;
    const goalLit = status === "approved" ? 1 : 0;
    solid.current += (goalSolid - solid.current) * step;
    lit.current += (goalLit - lit.current) * step;

    const wallColor = new THREE.Color(wall);
    let settled = Math.abs(goalSolid - solid.current) + Math.abs(goalLit - lit.current) < 0.004;
    for (const { block, fill, line, glow } of parts) {
      fill.opacity = 0.05 + solid.current * 0.95;
      fill.depthWrite = solid.current > 0.5;
      fill.emissiveIntensity = glow * (solid.current * (glow < 1 ? 0 : 0.035) + lit.current * 0.8);
      if (block.kind === "wall" && zone === "facade") {
        fill.color.lerp(wallColor, step);
        if (Math.abs(fill.color.r - wallColor.r) > 0.004) settled = false;
      }
      line.color.set(lineColor(status));
      line.gapSize = status === "unsupported" ? 0.12 : 0;
      line.opacity = (1 - solid.current) * (zone === "apartments" ? 0.4 : 0.95);
    }
    if (light.current) light.current.intensity = lit.current * 5;
    if (!settled) invalidate();
  });

  const centre = views[zone].to;
  return (
    <group ref={group}>
      {parts.map((part, i) => (
        <group key={i} position={part.block.at}>
          <mesh geometry={part.box} material={part.fill} receiveShadow />
          <primitive object={part.edges} />
        </group>
      ))}
      <pointLight ref={light} position={[centre[0], centre[1] + 0.2, centre[2] + 2.4]} color="#ffb765" distance={7} intensity={0} />
    </group>
  );
}

// Moves the camera to the chosen part, and lets the visitor turn the building by dragging.
function Rig({ focus, still, shift }: { focus: Zone | "all"; still: boolean; shift: number }) {
  const { camera, gl, invalidate, size } = useThree();
  const target = useRef(new THREE.Vector3(...views.all.to));
  const turn = useRef({ now: 0, goal: 0 });

  useEffect(() => {
    turn.current.goal = 0;
    invalidate();
  }, [focus, size, invalidate]);

  useEffect(() => {
    const canvas = gl.domElement;
    let from: number | null = null;
    const down = (event: PointerEvent) => {
      from = event.clientX;
    };
    const move = (event: PointerEvent) => {
      if (from === null) return;
      turn.current.goal -= (event.clientX - from) * 0.006;
      from = event.clientX;
      invalidate();
    };
    const up = () => {
      from = null;
    };
    canvas.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [gl, invalidate]);

  useFrame((state, delta) => {
    const step = still ? 1 : 1 - Math.exp(-Math.min(delta, 0.05) * 3);
    const wide = size.width > 900;
    const goalTarget = new THREE.Vector3(...views[focus].to);
    const goal = new THREE.Vector3(...views[focus].from);
    if (!wide) goal.sub(goalTarget).multiplyScalar(1.35).add(goalTarget);
    turn.current.now += (turn.current.goal - turn.current.now) * step;
    goal.sub(goalTarget).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn.current.now).add(goalTarget);

    camera.position.lerp(goal, step);
    target.current.lerp(goalTarget, step);
    camera.lookAt(target.current);
    // Leave room for the panel that floats over the right side.
    const lens = camera as THREE.PerspectiveCamera;
    lens.setViewOffset(size.width, size.height, wide ? size.width * shift : 0, 0, size.width, size.height);
    if (camera.position.distanceTo(goal) + Math.abs(turn.current.goal - turn.current.now) > 0.01) state.invalidate();
  });
  return null;
}

export type SceneProps = { statuses: ZoneStatuses; wall: string; focus?: Zone | "all"; shift?: number };

export default function BuildingScene({ statuses, wall, focus = "all", shift = 0 }: SceneProps) {
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [supported] = useState(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  });
  // Without WebGL the page still has every fact and button in plain HTML.
  if (!supported) return null;

  return (
    <Canvas
      frameloop="demand" // draws only when something changes, to save battery
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [11, 6, 16], fov: 32 }}
      style={{ touchAction: "pan-y" }}
      aria-hidden
    >
      <color attach="background" args={["#151513"]} />
      <fog attach="fog" args={["#151513", 22, 46]} />
      <hemisphereLight args={["#9fb0c4", "#3a3129", 1.5]} />
      <directionalLight
        position={[-7, 8, 7]}
        intensity={1.9}
        color="#ffd3a1"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
      />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[40, 48]} />
        <meshStandardMaterial color="#1d1c19" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.012}>
        <ringGeometry args={[7.4, 7.44, 96]} />
        <meshBasicMaterial color={isSolid(statuses.site) ? (statuses.site === "approved" ? "#f2c27b" : "#4a463e") : lineColor(statuses.site)} />
      </mesh>
      {(Object.keys(blocks) as Exclude<Zone, "site">[]).map((zone) => (
        <Part key={zone} zone={zone} status={statuses[zone]} wall={wall} still={still} />
      ))}
      <Rig focus={focus} still={still} shift={shift} />
    </Canvas>
  );
}
