import { useCursor } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import * as THREE from "three";
import { DOOR, DOOR_LINING, ROOM } from "./config";

const D = ROOM.depth;
const W = ROOM.width;

/** How far the door swings. 90° puts it flat against the wall it opens toward. */
const SWING = Math.PI / 2;

const LINING_COLOR = "#f4f2ec";
const LEAF_COLOR = "#efede7";

/**
 * The doorway: lining, architrave-free reveals, and a leaf you can click.
 *
 * The leaf is hinged on one jamb and swings inward. The swept quadrant is drawn
 * on the floor, because the whole reason this door matters is what it does to
 * the space either side of it.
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
	const { x, openingWidth, openingHeight, leaf, hinge, gap, floorGap } = DOOR;

	const hingeRight = hinge === "right";
	// Direction the leaf extends from the hinge, in plan space.
	const dir = hingeRight ? -1 : 1;

	// Hinge sits on the inner face of the jamb lining.
	const hingePlanX = hingeRight
		? x + openingWidth - DOOR_LINING - gap
		: x + DOOR_LINING + gap;

	// World position of the hinge. The door wall sits at plan y = ROOM.depth.
	const hx = hingePlanX - W / 2;
	const hz = D - D / 2;

	const leafHeight = Math.min(leaf.height, maxHeight - floorGap);

	const pivot = useRef<THREE.Group>(null);
	const angle = useRef(0);
	const [hovered, setHovered] = useState(false);
	useCursor(hovered);

	useFrame((_, delta) => {
		const target = open ? SWING : 0;
		// Frame-rate independent damping, capped so a tab regaining focus does
		// not snap the door shut.
		const k = 1 - Math.exp(-9 * Math.min(delta, 0.1));
		angle.current += (target - angle.current) * k;
		if (pivot.current) pivot.current.rotation.y = dir * angle.current;
	});

	const arcStart = hingeRight ? Math.PI / 2 : 0;
	const freeEdge = dir * (leaf.width - 70);

	const grab = {
		onPointerDown: (e: { stopPropagation: () => void }) => {
			e.stopPropagation();
			onToggle();
		},
		onPointerOver: (e: { stopPropagation: () => void }) => {
			e.stopPropagation();
			setHovered(true);
		},
		onPointerOut: () => setHovered(false),
	};

	return (
		<group>
			{/* Lining: two jambs and a head, in the wall opening */}
			<group position={[0, 0, 0]}>
				{[
					{ k: "jambL", px: x + DOOR_LINING / 2 },
					{ k: "jambR", px: x + openingWidth - DOOR_LINING / 2 },
				].map((j) => (
					<mesh
						key={j.k}
						position={[j.px - W / 2, openingHeight / 2, hz]}
						castShadow
					>
						<boxGeometry
							args={[DOOR_LINING, openingHeight, ROOM.wallThickness * 0.9]}
						/>
						<meshStandardMaterial color={LINING_COLOR} roughness={0.6} />
					</mesh>
				))}
				<mesh
					position={[
						x + openingWidth / 2 - W / 2,
						openingHeight - DOOR_LINING / 2,
						hz,
					]}
					castShadow
				>
					<boxGeometry
						args={[openingWidth, DOOR_LINING, ROOM.wallThickness * 0.9]}
					/>
					<meshStandardMaterial color={LINING_COLOR} roughness={0.6} />
				</mesh>
			</group>

			<group position={[hx, 0, hz]}>
				{/* Swing arc — static, shows the full quadrant the leaf travels */}
				<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 3, 0]}>
					<ringGeometry
						args={[leaf.width - 8, leaf.width, 64, 1, arcStart, SWING]}
					/>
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
					 * Floor-projected leaf line. A 35mm leaf seen from directly above
					 * is almost invisible against a pale floor, so this draws it the
					 * way an architectural plan would.
					 */}
					<mesh
						rotation={[-Math.PI / 2, 0, 0]}
						position={[dir * (leaf.width / 2), 4, 0]}
					>
						<planeGeometry args={[leaf.width, 16]} />
						<meshBasicMaterial
							color="#334155"
							transparent
							opacity={0.75}
							depthWrite={false}
						/>
					</mesh>

					<mesh
						position={[dir * (leaf.width / 2), floorGap + leafHeight / 2, 0]}
						castShadow
						receiveShadow
						{...grab}
					>
						<boxGeometry args={[leaf.width, leafHeight, leaf.thickness]} />
						<meshStandardMaterial
							color={hovered ? "#f8f6f1" : LEAF_COLOR}
							roughness={0.5}
							metalness={0}
						/>
					</mesh>

					{/* Lever handle, free edge, room side */}
					<mesh
						position={[freeEdge, 1000, leaf.thickness / 2 + 25]}
						castShadow
						{...grab}
					>
						<boxGeometry args={[110, 18, 18]} />
						<meshStandardMaterial
							color="#9aa3a8"
							roughness={0.3}
							metalness={0.9}
						/>
					</mesh>
					<mesh position={[freeEdge - dir * 45, 1000, leaf.thickness / 2 + 12]}>
						<cylinderGeometry args={[16, 16, 10, 16]} />
						<meshStandardMaterial
							color="#9aa3a8"
							roughness={0.3}
							metalness={0.9}
						/>
					</mesh>
				</group>
			</group>
		</group>
	);
}
