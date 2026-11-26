import { useCursor } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import * as THREE from "three";
import { DOOR, ROOM } from "./config";

const D = ROOM.depth;
const W = ROOM.width;

/** How far the door swings. 90° puts it flat against the wall it opens toward. */
const SWING = Math.PI / 2;

/**
 * An openable door.
 *
 * Hinged on one jamb and swinging inward. Click the leaf to toggle it; the
 * swept arc is drawn on the floor so the swing can be judged against whatever
 * is near it — which, in this room, is the shower and the notch.
 */
export function Door({
	open,
	onToggle,
	maxHeight = Number.POSITIVE_INFINITY,
}: {
	open: boolean;
	onToggle: () => void;
	/** Clamped in cut-away views so the door does not tower over the walls. */
	maxHeight?: number;
}) {
	const { x, width, hinge, leafThickness } = DOOR;
	const height = Math.min(DOOR.height, maxHeight);

	// Direction the leaf extends from the hinge, in plan space.
	const dir = hinge === "right" ? -1 : 1;
	const hingeX = hinge === "right" ? x + width : x;

	// World position of the hinge. The door wall sits at plan y = ROOM.depth.
	const hx = hingeX - W / 2;
	const hz = D - D / 2;

	const pivot = useRef<THREE.Group>(null);
	const angle = useRef(0);
	const [hovered, setHovered] = useState(false);
	useCursor(hovered);

	useFrame((_, delta) => {
		const target = open ? SWING : 0;
		// Frame-rate independent damping, capped so a tab regaining focus
		// does not snap the door.
		const k = 1 - Math.exp(-9 * Math.min(delta, 0.1));
		angle.current += (target - angle.current) * k;
		if (pivot.current) pivot.current.rotation.y = dir * angle.current;
	});

	// The swept quadrant. Built from a ring sector so it is exact rather than
	// approximated with a curve of samples.
	const arcStart = hinge === "right" ? Math.PI / 2 : 0;

	// Handle sits on the free edge, on the room side of the leaf.
	const freeEdge = dir * (width - 70);

	return (
		<group position={[hx, 0, hz]}>
			{/* Swing arc, static: shows the full quadrant the leaf travels through */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 3, 0]}>
				<ringGeometry args={[width - 8, width, 64, 1, arcStart, SWING]} />
				<meshBasicMaterial
					color="#334155"
					transparent
					opacity={0.5}
					side={THREE.DoubleSide}
					depthWrite={false}
				/>
			</mesh>

			<group ref={pivot}>
				{/*
				 * Floor-projected leaf line. A 40mm leaf seen from directly above is
				 * almost invisible against a pale floor, so this draws it the way an
				 * architectural plan would.
				 */}
				<mesh
					rotation={[-Math.PI / 2, 0, 0]}
					position={[dir * (width / 2), 4, 0]}
				>
					<planeGeometry args={[width, 16]} />
					<meshBasicMaterial
						color="#334155"
						transparent
						opacity={0.75}
						depthWrite={false}
					/>
				</mesh>

				<mesh
					position={[dir * (width / 2), height / 2, 0]}
					castShadow
					receiveShadow
					onPointerDown={(e) => {
						e.stopPropagation();
						onToggle();
					}}
					onPointerOver={(e) => {
						e.stopPropagation();
						setHovered(true);
					}}
					onPointerOut={() => setHovered(false)}
				>
					<boxGeometry args={[width, height, leafThickness]} />
					<meshStandardMaterial
						color={hovered ? "#f6f4ef" : "#efede7"}
						roughness={0.5}
						metalness={0}
					/>
				</mesh>

				{/* Lever handle, free edge, room side */}
				<mesh
					position={[freeEdge, 1000, leafThickness / 2 + 25]}
					castShadow
					onPointerDown={(e) => {
						e.stopPropagation();
						onToggle();
					}}
					onPointerOver={(e) => {
						e.stopPropagation();
						setHovered(true);
					}}
					onPointerOut={() => setHovered(false)}
				>
					<boxGeometry args={[110, 18, 18]} />
					<meshStandardMaterial
						color="#9aa3a8"
						roughness={0.3}
						metalness={0.9}
					/>
				</mesh>
				<mesh position={[freeEdge - dir * 45, 1000, leafThickness / 2 + 12]}>
					<cylinderGeometry args={[16, 16, 10, 16]} />
					<meshStandardMaterial
						color="#9aa3a8"
						roughness={0.3}
						metalness={0.9}
					/>
				</mesh>
			</group>
		</group>
	);
}
