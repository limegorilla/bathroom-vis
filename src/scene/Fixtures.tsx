import { useMemo } from "react";
import * as THREE from "three";
import {
	BATH,
	MIRROR,
	NOTCH,
	ROOM,
	SHOWER,
	TOWEL_RAIL,
	VANITY,
	WC,
} from "./config";
import { FittedFurniture } from "./FittedFurniture";

const W = ROOM.width;
const D = ROOM.depth;

/** Convert plan coordinates + size into a world position at a given height. */
function place(
	x: number,
	y: number,
	w: number,
	d: number,
	height: number,
): [number, number, number] {
	return [x + w / 2 - W / 2, height, y + d / 2 - D / 2];
}

const PORCELAIN = "#f7f7f5";
const CHROME = "#b8bec4";
const FURNITURE = "#9aa3a8";
const GLASS_TINT = "#cfe3e8";

// ---------------------------------------------------------------------------

export function Bath() {
	const { x, y, width, length, rim, innerDepth, innerInset } = BATH;
	const panel = 20;
	const innerW = width - innerInset * 2;
	const innerL = length - innerInset * 2;

	return (
		<group>
			{/* Outer body / fitted panel */}
			<mesh
				position={place(x, y, width, length, rim / 2)}
				castShadow
				receiveShadow
			>
				<boxGeometry args={[width, rim, length]} />
				<meshStandardMaterial color="#eceae6" roughness={0.5} metalness={0} />
			</mesh>

			{/* Tub cavity — a dark recess sunk below the rim */}
			<mesh
				position={place(
					x + innerInset,
					y + innerInset,
					innerW,
					innerL,
					rim - innerDepth / 2,
				)}
			>
				<boxGeometry args={[innerW, innerDepth, innerL]} />
				<meshStandardMaterial color="#e4e2de" roughness={0.35} metalness={0} />
			</mesh>

			{/* Fitted front panel, slightly proud, on the room-facing side */}
			<mesh
				position={place(x - panel, y, panel, length, rim / 2 - 10)}
				castShadow
			>
				<boxGeometry args={[panel, rim - 20, length]} />
				<meshStandardMaterial color={FURNITURE} roughness={0.6} metalness={0} />
			</mesh>

			{/* Bath filler: a single mixer body on the far rim */}
			<mesh
				position={[
					place(x, y, width, length, 0)[0],
					rim + 90,
					-D / 2 + y + 140,
				]}
			>
				<cylinderGeometry args={[22, 28, 180, 16]} />
				<meshStandardMaterial color={CHROME} roughness={0.25} metalness={1} />
			</mesh>
		</group>
	);
}

export function Toilet() {
	const { x, y, width, depth, seatHeight, cisternTop } = WC;
	const cisternDepth = 200;

	return (
		<group>
			{/* Pan */}
			<mesh
				position={place(
					x,
					y + cisternDepth,
					width,
					depth - cisternDepth,
					seatHeight / 2,
				)}
			>
				<boxGeometry args={[width, seatHeight, depth - cisternDepth]} />
				<meshStandardMaterial color={PORCELAIN} roughness={0.2} metalness={0} />
			</mesh>

			{/* Seat */}
			<mesh
				position={place(
					x + 40,
					y + cisternDepth,
					width - 80,
					depth - cisternDepth - 20,
					seatHeight + 12,
				)}
			>
				<boxGeometry args={[width - 80, 24, depth - cisternDepth - 20]} />
				<meshStandardMaterial color="#fbfbfa" roughness={0.3} />
			</mesh>

			{/* Cistern */}
			<mesh position={place(x, y, width, cisternDepth, cisternTop / 2)}>
				<boxGeometry args={[width, cisternTop, cisternDepth]} />
				<meshStandardMaterial color={PORCELAIN} roughness={0.2} metalness={0} />
			</mesh>
		</group>
	);
}

export function Vanity() {
	const { x, y, depth, width, height } = VANITY;

	return (
		<group>
			{/* Cabinet */}
			<mesh
				position={place(x, y, depth, width, height / 2)}
				castShadow
				receiveShadow
			>
				<boxGeometry args={[depth, height, width]} />
				<meshStandardMaterial
					color={FURNITURE}
					roughness={0.55}
					metalness={0}
				/>
			</mesh>

			{/* Worktop */}
			<mesh
				position={place(x, y, depth + 10, width + 10, height + 15)}
				receiveShadow
			>
				<boxGeometry args={[depth + 10, 30, width + 10]} />
				<meshStandardMaterial color="#f2f0ec" roughness={0.3} />
			</mesh>

			{/* Basin bowl, inset into the worktop */}
			<mesh
				position={place(
					x + 60,
					y + width / 2 - 180,
					depth - 100,
					360,
					height + 40,
				)}
			>
				<cylinderGeometry args={[170, 140, 60, 32]} />
				<meshStandardMaterial color={PORCELAIN} roughness={0.2} />
			</mesh>

			{/* Tap */}
			<mesh
				position={[
					place(x, y, depth, width, 0)[0] + 60,
					height + 170,
					y + width / 2 - D / 2,
				]}
			>
				<cylinderGeometry args={[14, 14, 260, 12]} />
				<meshStandardMaterial color={CHROME} roughness={0.2} metalness={1} />
			</mesh>

			{/* Mirror cabinet above */}
			<mesh
				position={[
					place(x, 0, 30, MIRROR.width, 0)[0],
					MIRROR.sill + MIRROR.height / 2,
					y + width / 2 - D / 2,
				]}
			>
				<boxGeometry args={[130, MIRROR.height, MIRROR.width]} />
				<meshStandardMaterial
					color="#cfd8dd"
					roughness={0.08}
					metalness={0.9}
				/>
			</mesh>
		</group>
	);
}

/** A vertical glass panel spanning two plan points. */
function GlassPanel({
	from,
	to,
	bottom,
	height,
	thickness = 10,
}: {
	from: [number, number];
	to: [number, number];
	bottom: number;
	height: number;
	thickness?: number;
}) {
	const dx = to[0] - from[0];
	const dy = to[1] - from[1];
	const length = Math.hypot(dx, dy);
	const angle = Math.atan2(dy, dx);

	return (
		<mesh
			position={[
				(from[0] + to[0]) / 2 - W / 2,
				bottom + height / 2,
				(from[1] + to[1]) / 2 - D / 2,
			]}
			rotation={[0, -angle, 0]}
		>
			<boxGeometry args={[length, height, thickness]} />
			<meshPhysicalMaterial
				color={GLASS_TINT}
				transparent
				opacity={0.16}
				roughness={0.04}
				metalness={0}
				side={THREE.DoubleSide}
			/>
		</mesh>
	);
}

/** A square section post, standing on the tray. */
function Post({
	at,
	bottom,
	height,
}: {
	at: [number, number];
	bottom: number;
	height: number;
}) {
	return (
		<mesh
			position={[at[0] - W / 2, bottom + height / 2, at[1] - D / 2]}
			castShadow
		>
			<boxGeometry args={[30, height, 30]} />
			<meshStandardMaterial color="#5d6a70" roughness={0.35} metalness={0.7} />
		</mesh>
	);
}

/**
 * 900 x 1300 corner shower with the free-standing corner chamfered.
 *
 * The free corner is the one at (x + width, y) — the only corner not tucked
 * into a wall, and the one that sits on the straight line from the door to the
 * basin. Cutting it back is what makes the basin reachable without squeezing.
 *
 * Exposed faces, in the order they appear walking the perimeter:
 *   A (left wall) -> B  top face, facing the basin
 *   B -> C              the chamfer
 *   C -> D (door wall)  front face, facing into the room; this is the door
 */
export function Shower() {
	const { x, y, width, length, chamfer, trayHeight, screenHeight } = SHOWER;

	// Perimeter of the tray, in plan coordinates.
	const A: [number, number] = [x, y];
	const B: [number, number] = [x + width - chamfer, y];
	const C: [number, number] = [x + width, y + chamfer];
	const Dr: [number, number] = [x + width, y + length];

	const trayGeometry = useMemo(() => {
		const shape = new THREE.Shape();
		shape.moveTo(0, 0);
		shape.lineTo(width - chamfer, 0);
		shape.lineTo(width, chamfer);
		shape.lineTo(width, length);
		shape.lineTo(0, length);
		shape.closePath();

		const geo = new THREE.ExtrudeGeometry(shape, {
			depth: trayHeight,
			bevelEnabled: false,
		});
		// Shape is (planX, planY); rotate so planY becomes world Z and the
		// extrusion becomes height, then sit it on the floor.
		geo.rotateX(Math.PI / 2);
		geo.translate(x - W / 2, trayHeight, y - D / 2);
		return geo;
	}, []);

	const glassBottom = trayHeight;

	return (
		<group>
			<mesh geometry={trayGeometry} receiveShadow>
				<meshStandardMaterial color="#fbfbfa" roughness={0.25} />
			</mesh>

			{/* Waste, set towards the middle of the tray */}
			<mesh
				position={[
					x + width / 2 - W / 2,
					trayHeight + 2,
					y + length / 2 - D / 2,
				]}
			>
				<cylinderGeometry args={[55, 55, 4, 24]} />
				<meshStandardMaterial color="#cfd4d8" roughness={0.3} metalness={0.8} />
			</mesh>

			{/* Fixed panel facing the basin */}
			<GlassPanel from={A} to={B} bottom={glassBottom} height={screenHeight} />

			{/* Fixed panel across the chamfer */}
			<GlassPanel from={B} to={C} bottom={glassBottom} height={screenHeight} />

			{/* The door, on the room-facing side */}
			<GlassPanel from={C} to={Dr} bottom={glassBottom} height={screenHeight} />

			<Post at={B} bottom={glassBottom} height={screenHeight} />
			<Post at={C} bottom={glassBottom} height={screenHeight} />
			<Post at={Dr} bottom={glassBottom} height={screenHeight} />

			{/* Door handle, near the hinge-free end, on the room side */}
			<mesh
				position={[
					x + width - 55 - W / 2,
					1000 + trayHeight,
					y + length - 140 - D / 2,
				]}
				castShadow
			>
				<boxGeometry args={[70, 22, 22]} />
				<meshStandardMaterial color={CHROME} roughness={0.25} metalness={0.9} />
			</mesh>

			{/* Riser rail + head, on the left wall */}
			<mesh
				position={[x + 45 - W / 2, trayHeight + 1050, y + length / 2 - D / 2]}
			>
				<boxGeometry args={[40, 1000, 40]} />
				<meshStandardMaterial color={CHROME} roughness={0.2} metalness={1} />
			</mesh>
			<mesh
				position={[x + 145 - W / 2, trayHeight + 2000, y + length / 2 - D / 2]}
			>
				<cylinderGeometry args={[140, 140, 20, 32]} />
				<meshStandardMaterial color={CHROME} roughness={0.2} metalness={1} />
			</mesh>
		</group>
	);
}

export function TowelRail() {
	const { width, height, sill, depth } = TOWEL_RAIL;
	const bars = 9;
	const gap = height / bars;
	// Precomputed so the bar height is the React key, not the array index.
	const barHeights: number[] = Array.from(
		{ length: bars },
		(_, i) => sill + gap * (i + 0.5),
	);

	// Mounted on the notch return wall, which faces -x
	const wallX = NOTCH.x;

	return (
		<group>
			{barHeights.map((barY) => (
				<mesh
					key={barY}
					position={[wallX - depth / 2 - W / 2, barY, NOTCH.y + 260 - D / 2]}
					castShadow
				>
					<boxGeometry args={[depth, 26, width]} />
					<meshStandardMaterial
						color="#6d787e"
						roughness={0.4}
						metalness={0.8}
					/>
				</mesh>
			))}
		</group>
	);
}

export type FurnitureSet = "provisional" | "fitted";

/**
 * Everything placed inside the room.
 *
 * Two furniture arrangements coexist so they can be swapped without losing
 * either: the original standalone WC and vanity, and the Winsford fitted run.
 * The bath, shower and towel rail are shared by both.
 */
export function Fixtures({ furnitureSet }: { furnitureSet: FurnitureSet }) {
	return (
		<group>
			<Bath />
			<Shower />
			<TowelRail />
			{furnitureSet === "fitted" ? (
				<FittedFurniture />
			) : (
				<group>
					<Toilet />
					<Vanity />
				</group>
			)}
		</group>
	);
}
