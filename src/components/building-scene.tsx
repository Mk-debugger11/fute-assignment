"use client";
// Three.js objects are changed in place on every frame, outside React rendering.
/* eslint-disable react-hooks/immutability */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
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
  all: { from: [12.5, 6.2, 20.5], to: [0, 3.2, 0] },
  facade: { from: [6.4, 3.4, 15], to: [0, 2.4, 0.6] },
  clubhouse: { from: [10.5, 4, 11], to: [3.4, 1.5, 0.5] },
  gallery: { from: [-7.6, 3.6, 12.5], to: [-3, 1.6, 0.8] },
  apartments: { from: [9, 7, 14], to: [0, 4.6, 0] },
  site: { from: [12, 11, 17], to: [0, 1, 0] },
};

const lineColor = (status: ZoneStatus) => (status === "drawing" ? "#d6cfc5" : status === "approved" ? "#ffd08a" : "#ff6b5e");
const isSolid = (status: ZoneStatus) => status === "built" || status === "approved";

// One window: warm light from below, two frames. Drawn once, used on all glass.
function windowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext("2d")!;
  const glow = pen.createLinearGradient(0, 0, 0, 128);
  glow.addColorStop(0, "#fff0d0");
  glow.addColorStop(0.5, "#c98a45");
  glow.addColorStop(1, "#4a2a12");
  pen.fillStyle = glow;
  pen.fillRect(0, 0, 128, 128);
  pen.fillStyle = "#0a0806";
  for (const x of [0, 40, 84, 124]) pen.fillRect(x, 0, 5, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// How visible a part is as a solid: a drawing is empty, a pending part is see-through.
const solidity = (status: ZoneStatus) => (isSolid(status) ? 1 : status === "drawing" ? 0 : 0.42);
const lineStrength = { drawing: 0.8, pending: 1, unsupported: 1, built: 0, approved: 0.5 };

const trees: [number, number, number, number][] = [
  [-5.6, 0, 3, 1], [-4.6, 0, 3.5, 0.8], [-3.3, 0, 3.4, 0.9], [-6.2, 0, 1.2, 1.1], [-5.9, 0, -0.8, 1],
  [6.3, 0, 1.6, 1.1], [6.2, 0, -0.6, 1.2], [3.6, 0, -1.8, 1.2], [5, 0, -2, 1],
  [-1.7, 1.68, 1.4, 0.55], [-1, 1.68, 1.6, 0.45], [1.6, 1.68, 1.5, 0.55],
];

function Garden() {
  const leaves = useRef<THREE.InstancedMesh>(null);
  const trunks = useRef<THREE.InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);
  const perTree = 90;
  useEffect(() => {
    const item = new THREE.Object3D();
    trees.forEach(([x, y, z, size], t) => {
      item.rotation.set(0, 0, 0);
      item.position.set(x, y + 0.35 * size, z);
      item.scale.setScalar(size);
      item.updateMatrix();
      trunks.current?.setMatrixAt(t, item.matrix);
      range(perTree).forEach((k) => {
        const turn = k * 2.4 + t;
        const height = k / perTree;
        const reach = Math.sin(Math.PI * (0.15 + height * 0.8)) * 0.42 * size;
        item.position.set(x + Math.cos(turn) * reach, y + (0.62 + height * 0.85) * size, z + Math.sin(turn) * reach);
        item.rotation.set(turn, k, 0);
        item.scale.setScalar((0.06 + ((k * 7) % 5) * 0.011) * size);
        item.updateMatrix();
        leaves.current?.setMatrixAt(t * perTree + k, item.matrix);
      });
    });
    for (const mesh of [leaves.current, trunks.current]) if (mesh) mesh.instanceMatrix.needsUpdate = true;
    invalidate();
  }, [invalidate]);

  return (
    <>
      <instancedMesh ref={leaves} args={[undefined, undefined, trees.length * perTree]} castShadow frustumCulled={false}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#4d5a2a" emissive="#8a6a1c" emissiveIntensity={0.16} roughness={0.9} flatShading />
      </instancedMesh>
      <instancedMesh ref={trunks} args={[undefined, undefined, trees.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.03, 0.05, 0.8, 6]} />
        <meshStandardMaterial color="#4a3826" />
      </instancedMesh>
      {([[-4.9, 3.2, 3.8, 1], [-6.1, 0.3, 0.9, 2.8], [6.3, 0.5, 0.8, 3]] as const).map(([x, z, w, d]) => (
        <mesh key={x} position={[x, 0.07, z]} receiveShadow>
          <boxGeometry args={[w, 0.14, d]} />
          <meshStandardMaterial color="#39401f" roughness={1} />
        </mesh>
      ))}
      <pointLight position={[-4.8, 0.5, 3.6]} color="#ffb765" intensity={5} distance={4} />
      <pointLight position={[6, 0.5, 2.4]} color="#ffb765" intensity={5} distance={4} />
    </>
  );
}

// Soft reflections, so glass and stone do not look flat.
function Reflections() {
  const { gl, scene, invalidate } = useThree();
  useEffect(() => {
    const maker = new THREE.PMREMGenerator(gl);
    const map = maker.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = map.texture;
    scene.environmentIntensity = 0.22;
    invalidate();
    return () => {
      scene.environment = null;
      map.dispose();
      maker.dispose();
    };
  }, [gl, scene, invalidate]);
  return null;
}

// Keeps an HTML label next to a part of the building while it turns.
function LabelAnchor({ zone, label }: { zone: Zone; label: RefObject<HTMLDivElement | null> }) {
  useFrame(({ camera, size }) => {
    if (!label.current) return;
    const spot = new THREE.Vector3(...anchors[zone]).project(camera);
    const x = Math.max(8, ((spot.x + 1) / 2) * size.width);
    label.current.style.transform = `translate(${x}px, ${((1 - spot.y) / 2) * size.height}px) translate(-50%, -100%)`;
    label.current.style.opacity = "1";
  });
  return null;
}
const anchors: Record<Zone, [number, number, number]> = {
  facade: [0, 1.9, 2], clubhouse: [4.3, 1.4, 1.4], gallery: [-4, 2.1, 1.4], apartments: [0, 5, 1.3], site: [0, 0.5, 5],
};

// One part of the building. `solid` moves from 0 (a drawing) to 1 (built).
function Part({ zone, status, wall, still }: { zone: Exclude<Zone, "site">; status: ZoneStatus; wall: string; still: boolean }) {
  const invalidate = useThree((state) => state.invalidate);
  const solid = useRef(solidity(status));
  const lit = useRef(status === "approved" ? 1 : 0);
  const light = useRef<THREE.PointLight>(null);
  const group = useRef<THREE.Group>(null);

  const parts = useMemo(
    () => {
      const texture = windowTexture();
      return blocks[zone].map((block, i) => {
        const box = new THREE.BoxGeometry(...block.size);
        const fill = new THREE.MeshStandardMaterial({ transparent: true, emissive: "#ffc47a", emissiveMap: block.kind === "glass" ? texture : null });
        if (block.kind === "glass") fill.setValues({ color: "#2b3338", roughness: 0.18, metalness: 0.7 });
        else fill.setValues({ color: block.kind === "wall" ? "#b9b1a3" : "#a59d90", roughness: 0.7 });
        const line = new THREE.LineDashedMaterial({ transparent: true, dashSize: 0.12, gapSize: 0 });
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), line);
        edges.computeLineDistances();
        // A few dark windows make the lit ones look lived in.
        const glow = block.kind === "glass" ? (zone === "apartments" ? [0.15, 0.9, 0.4, 0.08, 0.65, 0.25, 1][(i * 11) % 7] : 1) : 0;
        return { block, box, fill, line, edges, glow };
      });
    },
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
    const goalSolid = solidity(status);
    const goalLit = status === "approved" ? 1 : 0;
    solid.current += (goalSolid - solid.current) * step;
    lit.current += (goalLit - lit.current) * step;

    const wallColor = new THREE.Color(wall);
    let settled = Math.abs(goalSolid - solid.current) + Math.abs(goalLit - lit.current) < 0.004;
    for (const { block, fill, line, glow } of parts) {
      fill.opacity = 0.05 + solid.current * 0.95;
      fill.depthWrite = solid.current > 0.5;
      fill.emissiveIntensity = glow * (solid.current * 0.75 + lit.current * 0.7);
      if (block.kind === "wall" && zone === "facade") {
        fill.color.lerp(wallColor, step);
        if (Math.abs(fill.color.r - wallColor.r) > 0.004) settled = false;
      }
      line.color.set(lineColor(status));
      line.gapSize = status === "unsupported" ? 0.12 : 0;
      line.opacity = lineStrength[status];
    }
    if (light.current) light.current.intensity = lit.current * 6;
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

export type SceneProps = { statuses: ZoneStatuses; wall: string; focus?: Zone | "all"; shift?: number; label?: { zone: Zone; name: string; text: string } };

export default function BuildingScene({ statuses, wall, focus = "all", shift = 0, label }: SceneProps) {
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [supported] = useState(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  });
  const labelBox = useRef<HTMLDivElement>(null);
  // Without WebGL the page still has every fact and button in plain HTML.
  if (!supported) return null;

  return (
    <>
    <Canvas
      frameloop="demand" // draws only when something changes, to save battery
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [11, 6, 16], fov: 32 }}
      style={{ touchAction: "pan-y" }}
      aria-hidden
    >
      <color attach="background" args={["#0c0c0d"]} />
      <fog attach="fog" args={["#0c0c0d", 21, 34]} />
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
        <meshStandardMaterial color="#0d0d0e" roughness={0.8} envMapIntensity={0} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.012}>
        <ringGeometry args={[7.6, 7.66, 128]} />
        <meshBasicMaterial color={isSolid(statuses.site) ? (statuses.site === "approved" ? "#f2c27b" : "#c99a58") : lineColor(statuses.site)} />
      </mesh>
      {(Object.keys(blocks) as Exclude<Zone, "site">[]).map((zone) => (
        <Part key={zone} zone={zone} status={statuses[zone]} wall={wall} still={still} />
      ))}
      <Garden />
      <Reflections />
      <Rig focus={focus} still={still} shift={shift} />
      {label && <LabelAnchor zone={label.zone} label={labelBox} />}
    </Canvas>
    {label && (
      <div ref={labelBox} className="glass pointer-events-none absolute top-0 left-0 px-4 py-2.5 text-sm whitespace-nowrap opacity-0">
        <p className="font-medium">{label.name}</p>
        <p className="text-stone">{label.text}</p>
      </div>
    )}
    </>
  );
}
