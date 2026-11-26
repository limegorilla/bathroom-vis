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

/** Plan point + height -> world position. */
const atPoint = (
	x: number,
	y: number,
	height: number,
): [number, number, number] => [x - W / 2, height, y - D / 2];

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

const GLASS_SEGMENTS = 48;

/**
 * Points along the tray's curved front, in plan coords.
 *
 * The corner the tray sits in is at (x, y + length); the curve sweeps from the
 * end of the short side (across the door wall) round to the end of the long
 * side (up the left wall), as a quarter ellipse of semi-axes 900 and 1200.
 *
 * `inset` pulls the curve in towards the corner, which is how the glass ribbon
 * and the inner leaf of the sliding door are built.
 */
function frontCurve(inset = 0): Array<[number, number]> {
	const { x, y, width, length } = SHOWER;
	const a = width - inset;
	const b = length - inset;
	const cornerX = x;
	const cornerY = y + length;
	const points: Array<[number, number]> = [];
	for (let i = 0; i <= GLASS_SEGMENTS; i++) {
		const t = (i / GLASS_SEGMENTS) * (Math.PI / 2);
		points.push([cornerX + a * Math.cos(t), cornerY - b * Math.sin(t)]);
	}
	return points;
}

/** Extruded ribbon following the curved front, used for the glass. */
function curvedRibbonGeometry(
	outerInset: number,
	thickness: number,
	height: number,
) {
	const outer = frontCurve(outerInset);
	const inner = frontCurve(outerInset + thickness)
		.slice()
		.reverse();

	const shape = new THREE.Shape();
	shape.moveTo(outer[0][0], outer[0][1]);
	for (const [px, py] of outer.slice(1)) shape.lineTo(px, py);
	for (const [px, py] of inner) shape.lineTo(px, py);
	shape.closePath();

	const geo = new THREE.ExtrudeGeometry(shape, {
		depth: height,
		bevelEnabled: false,
	});
	// Shape is (planX, planY); rotate so planY becomes world Z and the
	// extrusion becomes vertical height.
	geo.rotateX(Math.PI / 2);
	geo.translate(-W / 2, height, -D / 2);
	return geo;
}

/**
 * Quadrant shower: 1200 x 900 tray in the bottom-left corner with a curved
 * front, a gunmetal frame following that curve, and a sliding door.
 *
 * The sliding door is represented as two glass leaves at slightly different
 * radii, which is what a quadrant slider actually is — one panel running
 * outside the other.
 */
export function Shower() {
	const { x, y, width, length, trayHeight, screenHeight, glassThickness } =
		SHOWER;

	const trayGeometry = useMemo(() => {
		const shape = new THREE.Shape();
		shape.moveTo(x, y + length);
		// Short side, along the door wall
		shape.lineTo(x + width, y + length);
		// Curved front, from the door-wall end back round to the left-wall end
		for (const [px, py] of frontCurve(0)) shape.lineTo(px, py);
		shape.closePath();

		const geo = new THREE.ExtrudeGeometry(shape, {
			depth: trayHeight,
			bevelEnabled: false,
		});
		geo.rotateX(Math.PI / 2);
		geo.translate(-W / 2, trayHeight, -D / 2);
		return geo;
	}, []);

	const glassGeometry = useMemo(
		() => curvedRibbonGeometry(0, glassThickness, screenHeight),
		[],
	);
	const leafGeometry = useMemo(
		() => curvedRibbonGeometry(26, glassThickness, screenHeight - 60),
		[],
	);

	const curve = frontCurve(0);

	return (
		<group>
			<mesh geometry={trayGeometry} receiveShadow>
				<meshStandardMaterial color="#fbfbfa" roughness={0.25} />
			</mesh>

			{/* Waste, set into the corner of the tray */}
			<mesh position={atPoint(x + 170, y + length - 170, trayHeight + 2)}>
				<cylinderGeometry args={[55, 55, 4, 24]} />
				<meshStandardMaterial color="#cfd4d8" roughness={0.3} metalness={0.8} />
			</mesh>

			{/* Fixed glass following the tray edge */}
			<mesh geometry={glassGeometry} position={[0, trayHeight, 0]}>
				<meshPhysicalMaterial
					color={GLASS_TINT}
					transparent
					opacity={0.16}
					roughness={0.04}
					metalness={0}
					side={THREE.DoubleSide}
				/>
			</mesh>

			{/* Sliding leaf, running outside the fixed panel */}
			<mesh geometry={leafGeometry} position={[0, trayHeight + 20, 0]}>
				<meshPhysicalMaterial
					color={GLASS_TINT}
					transparent
					opacity={0.12}
					roughness={0.04}
					metalness={0}
					side={THREE.DoubleSide}
				/>
			</mesh>

			{/* Gunmetal top rail tracing the curve */}
			{curve.slice(0, -1).map((point, i) => {
				const next = curve[i + 1];
				const midX = (point[0] + next[0]) / 2;
				const midY = (point[1] + next[1]) / 2;
				const dx = next[0] - point[0];
				const dy = next[1] - point[1];
				const len = Math.hypot(dx, dy);
				return (
					<mesh
						key={`rail-${midX.toFixed(0)}-${midY.toFixed(0)}`}
						position={atPoint(midX, midY, trayHeight + screenHeight - 12)}
						rotation={[0, -Math.atan2(dy, dx), 0]}
					>
						<boxGeometry args={[len + 2, 34, 30]} />
						<meshStandardMaterial
							color="#4a5054"
							roughness={0.3}
							metalness={0.85}
						/>
					</mesh>
				);
			})}

			{/* End posts, where the curve meets the walls */}
			<Post at={[x, y]} bottom={trayHeight} height={screenHeight} />
			<Post
				at={[x + width, y + length]}
				bottom={trayHeight}
				height={screenHeight}
			/>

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
