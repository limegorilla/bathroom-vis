import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import {
	CUTAWAY,
	DOLLHOUSE_OMIT,
	ROOM,
	VIEWS,
	type ViewPreset,
	type WallMode,
} from "./config";
import { Door } from "./Door";
import { Fixtures, type FurnitureSet } from "./Fixtures";
import { RoomShell } from "./RoomShell";

/**
 * Presets are authored in plan coordinates (x from the left wall, z from the far
 * wall), matching src/scene/config.ts. The scene itself is built centred on the
 * origin, so every preset has to be shifted by half the room.
 */
function toWorld([x, y, z]: [number, number, number]): [
	number,
	number,
	number,
] {
	return [x - ROOM.width / 2, y, z - ROOM.depth / 2];
}

/** Pans the camera to the selected preset and re-aims the orbit target. */
function CameraRig({ preset }: { preset: ViewPreset }) {
	const { camera } = useThree();
	// biome-ignore lint/suspicious/noExplicitAny: drei's ref type is awkward here
	const controls = useRef<any>(null);

	useEffect(() => {
		// Aspect is owned by R3F's resize handler — do not touch it here.
		if (camera instanceof THREE.PerspectiveCamera && preset.fov) {
			camera.fov = preset.fov;
			camera.updateProjectionMatrix();
		}
		camera.position.set(...toWorld(preset.position));
		if (controls.current) {
			controls.current.target.set(...toWorld(preset.target));
			controls.current.update();
		}
	}, [preset, camera]);

	return (
		<OrbitControls
			ref={controls}
			makeDefault
			enableDamping
			dampingFactor={0.08}
			target={toWorld(preset.target)}
			minDistance={500}
			maxDistance={16000}
			maxPolarAngle={Math.PI / 2 + 0.35}
		/>
	);
}

/** Exposes live camera state for screenshot-based verification. */
function SceneDebug() {
	const camera = useThree((s) => s.camera);
	const size = useThree((s) => s.size);
	useFrame(() => {
		const cam = camera as THREE.PerspectiveCamera;
		(window as unknown as Record<string, unknown>).__cam = {
			pos: cam.position.toArray(),
			fov: cam.fov,
			aspect: cam.aspect,
			canvas: [size.width, size.height],
		};
	});
	return null;
}

/**
 * A procedural environment. Without one, metalness=1 reads as black — this is
 * what makes the chrome, the towel rail and the shower frames look like metal.
 * Deliberately built from lightformers rather than an HDRI so nothing is fetched
 * over the network.
 */
function StudioEnvironment() {
	return (
		<Environment resolution={128}>
			<color attach="background" args={["#c9d2da"]} />
			{/* Overhead key */}
			<Lightformer
				intensity={1.6}
				rotation-x={Math.PI / 2}
				position={[0, 2000, 0]}
				scale={[6000, 6000, 1]}
			/>
			{/* Window bounce, low and to one side */}
			<Lightformer
				intensity={1.1}
				rotation-y={Math.PI / 2}
				position={[-2000, 900, 0]}
				scale={[3000, 2000, 1]}
			/>
			<Lightformer
				intensity={0.8}
				rotation-y={-Math.PI / 2}
				position={[2000, 900, 0]}
				scale={[3000, 2000, 1]}
			/>
			{/* Floor bounce */}
			<Lightformer
				intensity={0.5}
				rotation-x={-Math.PI / 2}
				position={[0, -400, 0]}
				scale={[6000, 6000, 1]}
			/>
		</Environment>
	);
}

function Lighting() {
	const half = Math.max(ROOM.width, ROOM.depth) * 1.4;
	return (
		<>
			<ambientLight intensity={0.3} />
			<hemisphereLight args={["#f2f6ff", "#6b5a44", 0.35]} />
			<directionalLight
				position={[ROOM.width * 1.2, ROOM.ceiling * 3.2, ROOM.depth * 1.6]}
				intensity={1.5}
				castShadow
				shadow-mapSize={[4096, 4096]}
				shadow-camera-left={-half}
				shadow-camera-right={half}
				shadow-camera-top={half}
				shadow-camera-bottom={-half}
				shadow-camera-near={100}
				shadow-camera-far={20000}
				shadow-bias={-0.0004}
				shadow-normalBias={12}
			/>
			{/* Fill from the doorway, mimicking light spilling in from the landing */}
			<pointLight
				position={[ROOM.width * 0.1, ROOM.ceiling * 0.75, ROOM.depth * 0.95]}
				intensity={0.9}
				distance={5000}
				decay={1.4}
			/>
		</>
	);
}

export function Scene({
	preset,
	wallMode,
	doorOpen,
	onToggleDoor,
	furnitureSet,
}: {
	preset: ViewPreset;
	wallMode: WallMode;
	doorOpen: boolean;
	onToggleDoor: () => void;
	furnitureSet: FurnitureSet;
}) {
	return (
		<>
			<color attach="background" args={["#eef1f4"]} />
			<StudioEnvironment />
			<Lighting />
			<CameraRig preset={preset} />
			<SceneDebug />
			<group>
				<RoomShell
					showWalls={wallMode !== "hidden"}
					omit={wallMode === "dollhouse" ? DOLLHOUSE_OMIT : []}
					cutaway={wallMode === "cutaway" ? CUTAWAY : undefined}
				/>
				<Fixtures furnitureSet={furnitureSet} />
				<Door
					open={doorOpen}
					onToggle={onToggleDoor}
					maxHeight={
						wallMode === "cutaway" ? CUTAWAY : Number.POSITIVE_INFINITY
					}
				/>
			</group>
		</>
	);
}

/**
 * R3F's Canvas does not survive SSR, so the viewer is only mounted on the client.
 */
export function Viewer({
	preset,
	wallMode,
	doorOpen,
	onToggleDoor,
	furnitureSet,
}: {
	preset: ViewPreset;
	wallMode: WallMode;
	doorOpen: boolean;
	onToggleDoor: () => void;
	furnitureSet: FurnitureSet;
}) {
	return (
		<Canvas
			shadows
			dpr={[1, 2]}
			gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
			camera={{
				position: [
					VIEWS[0].position[0] - ROOM.width / 2,
					VIEWS[0].position[1],
					VIEWS[0].position[2] - ROOM.depth / 2,
				],
				fov: VIEWS[0].fov,
				near: 10,
				far: 60000,
			}}
			style={{ width: "100%", height: "100%" }}
		>
			<Scene
				preset={preset}
				wallMode={wallMode}
				doorOpen={doorOpen}
				onToggleDoor={onToggleDoor}
				furnitureSet={furnitureSet}
			/>
		</Canvas>
	);
}
