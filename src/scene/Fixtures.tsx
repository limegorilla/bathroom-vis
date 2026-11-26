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

const ARC_STEPS = 64;

/** Quarter-ellipse point at parameter t (0 = door-wall end, pi/2 = left wall end). */
function curvePoint(t: number, a: number, b: number): [number, number] {
	const { x, y, length } = SHOWER;
	return [x + a * Math.cos(t), y + length - b * Math.sin(t)];
}

/** Sampled quarter ellipse for the tray front. */
function trayCurve(): Array<[number, number]> {
	const pts: Array<[number, number]> = [];
	for (let i = 0; i <= ARC_STEPS; i++) {
		pts.push(
			curvePoint((i / ARC_STEPS) * (Math.PI / 2), SHOWER.width, SHOWER.length),
		);
	}
	return pts;
}

/** Sampled quarter ellipse for the enclosure, inset on the tray. */
function enclosureCurve(): Array<[number, number]> {
	const pts: Array<[number, number]> = [];
	for (let i = 0; i <= ARC_STEPS; i++) {
		pts.push(
			curvePoint(
				(i / ARC_STEPS) * (Math.PI / 2),
				SHOWER.enclosure.width,
				SHOWER.enclosure.length,
			),
		);
	}
	return pts;
}

/** Inward normals for a plan polyline, used to build glass ribbons. */
function inwardOffsets(pts: Array<[number, number]>, distance: number) {
	return pts.map((p, i) => {
		const prev = pts[Math.max(0, i - 1)];
		const next = pts[Math.min(pts.length - 1, i + 1)];
		const dx = next[0] - prev[0];
		const dy = next[1] - prev[1];
		const len = Math.hypot(dx, dy) || 1;
		// Rotate the tangent by +90 degrees so it points into the tray
		return [p[0] + (-dy / len) * distance, p[1] + (dx / len) * distance] as [
			number,
			number,
		];
	});
}

function ribbonGeometry(
	outer: Array<[number, number]>,
	thickness: number,
	height: number,
) {
	const inner = inwardOffsets(outer, thickness);

	const shape = new THREE.Shape();
	shape.moveTo(outer[0][0], outer[0][1]);
	for (const [px, py] of outer.slice(1)) shape.lineTo(px, py);
	for (const [px, py] of inner.slice().reverse()) shape.lineTo(px, py);
	shape.closePath();

	const geo = new THREE.ExtrudeGeometry(shape, {
		depth: height,
		bevelEnabled: false,
	});
	geo.rotateX(Math.PI / 2);
	geo.translate(-W / 2, height, -D / 2);
	return geo;
}

/** Cumulative arc length along a sampled polyline. */
function cumulativeLength(pts: Array<[number, number]>) {
	const out = [0];
	for (let i = 1; i < pts.length; i++) {
		out.push(
			out[i - 1] +
				Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]),
		);
	}
	return out;
}

/**
 * Quadrant shower: 1200 x 900 tray, 1175 x 875 enclosure standing on it, with a
 * curved sliding door.
 *
 * The door is left part-open: the glazing runs around the curve except for the
 * 490mm clear opening you walk through, centred on the widest point of the
 * curve. That is the number the manufacturer gives, so it is what the model
 * shows rather than a closed door.
 */
export function Shower() {
	const { x, y, length, trayHeight, screenHeight, opening, glassThickness } =
		SHOWER;

	const tray = useMemo(() => trayCurve(), []);
	const enclosure = useMemo(() => enclosureCurve(), []);

	const trayGeometry = useMemo(() => {
		const shape = new THREE.Shape();
		shape.moveTo(x, y + length);
		for (const [px, py] of tray) shape.lineTo(px, py);
		shape.lineTo(x, y + length);
		shape.closePath();

		const geo = new THREE.ExtrudeGeometry(shape, {
			depth: trayHeight,
			bevelEnabled: false,
		});
		geo.rotateX(Math.PI / 2);
		geo.translate(-W / 2, trayHeight, -D / 2);
		return geo;
	}, [tray]);

	/** Glazing around the curve, stopping either side of the door opening. */
	const glazedRun = useMemo(() => {
		const cum = cumulativeLength(enclosure);
		const total = cum[cum.length - 1];
		const mid = total / 2;
		const gapStart = mid - opening / 2;
		const gapEnd = mid + opening / 2;

		const keep: Array<[number, number]> = [];
		for (let i = 0; i < enclosure.length; i++) {
			const at = cum[i];
			if (at < gapStart || at > gapEnd) keep.push(enclosure[i]);
		}
		// Split into two arcs so the opening stays empty
		const first = keep.filter((_, i) => i < keep.length && cum[i] < gapStart);
		const last = keep.filter((_, i) => cum[i] > gapEnd);
		return { first, last, total };
	}, [enclosure]);

	const glassA = useMemo(
		() =>
			glazedRun.first.length > 1
				? ribbonGeometry(glazedRun.first, glassThickness, screenHeight)
				: null,
		[glazedRun],
	);
	const glassB = useMemo(
		() =>
			glazedRun.last.length > 1
				? ribbonGeometry(glazedRun.last, glassThickness, screenHeight)
				: null,
		[glazedRun],
	);

	return (
		<group>
			<mesh geometry={trayGeometry} receiveShadow>
				<meshStandardMaterial color="#fbfbfa" roughness={0.25} />
			</mesh>

			{/* Waste, in the corner of the tray */}
			<mesh position={atPoint(x + 150, y + length - 150, trayHeight + 2)}>
				<cylinderGeometry args={[55, 55, 4, 24]} />
				<meshStandardMaterial color="#cfd4d8" roughness={0.3} metalness={0.8} />
			</mesh>

			{glassA && (
				<mesh geometry={glassA} position={[0, trayHeight, 0]}>
					<meshPhysicalMaterial
						color={GLASS_TINT}
						transparent
						opacity={0.16}
						roughness={0.04}
						metalness={0}
						side={THREE.DoubleSide}
					/>
				</mesh>
			)}
			{glassB && (
				<mesh geometry={glassB} position={[0, trayHeight, 0]}>
					<meshPhysicalMaterial
						color={GLASS_TINT}
						transparent
						opacity={0.16}
						roughness={0.04}
						metalness={0}
						side={THREE.DoubleSide}
					/>
				</mesh>
			)}

			{/* Gunmetal top rail, continuous around the curve */}
			{enclosure.slice(0, -1).map((point, i) => {
				const next = enclosure[i + 1];
				const midX = (point[0] + next[0]) / 2;
				const midY = (point[1] + next[1]) / 2;
				const dx = next[0] - point[0];
				const dy = next[1] - point[1];
				const len = Math.hypot(dx, dy);
				return (
					<mesh
						key={`rail-${midX.toFixed(1)}-${midY.toFixed(1)}`}
						position={atPoint(midX, midY, trayHeight + screenHeight - 12)}
						rotation={[0, -Math.atan2(dy, dx), 0]}
					>
						<boxGeometry args={[len + 2, 32, 28]} />
						<meshStandardMaterial
							color="#4a5054"
							roughness={0.3}
							metalness={0.85}
						/>
					</mesh>
				);
			})}

			{/* End posts, where the enclosure meets the walls */}
			<Post at={[x, y]} bottom={trayHeight} height={screenHeight} />
			<Post
				at={[x + SHOWER.enclosure.width, y + length]}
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

/** A square section post, standing on the tray. */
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
