import { MIRROR, ROOM } from "./config";
import {
	FURNITURE,
	PAN_RECT,
	type PlacedUnit,
	RUNS,
	VANITY_RECT,
} from "./furniture";

const W = ROOM.width;
const D = ROOM.depth;

/** Plan point -> world position at a given height. */
const at = (x: number, y: number, height: number): [number, number, number] => [
	x - W / 2,
	height,
	y - D / 2,
];

const REED_GREEN = "#7d8b72";
const REED_GREEN_DARK = "#6d7a63";
const WORKTOP = "#f0eee8";
const PORCELAIN = "#f8f8f6";
const CHROME = "#b8bec4";

/**
 * One Winsford cabinet.
 *
 * Modelled as the carcass plus a door face, with a plinth shadow gap at the
 * bottom. Doors face into the room, which depends on the orientation.
 */
function Cabinet({ unit }: { unit: PlacedUnit }) {
	const { product, orientation, x, y, length, depth } = unit;
	const { height, carcassHeight } = product;
	const plinth = height - carcassHeight;

	// Depth and length swap axes depending on which wall the unit is on.
	const w = orientation === "left" ? depth : length;
	const d = orientation === "left" ? length : depth;
	const cx = orientation === "left" ? x + w / 2 : x + length / 2;
	const cy = orientation === "left" ? y + length / 2 : y + depth / 2;

	// Door face is on the room side: +x for a left-wall run, +y for a far run.
	const doorThickness = 18;
	const door =
		orientation === "left"
			? {
					pos: at(x + depth - doorThickness / 2, y + length / 2, height / 2),
					args: [doorThickness, height - plinth - 6, length - 4] as const,
				}
			: {
					pos: at(x + length / 2, y + depth - doorThickness / 2, height / 2),
					args: [length - 4, height - plinth - 6, doorThickness] as const,
				};

	return (
		<group>
			{/* Carcass */}
			<mesh
				position={at(cx, cy, plinth + carcassHeight / 2)}
				castShadow
				receiveShadow
			>
				<boxGeometry args={[w, carcassHeight, d]} />
				<meshStandardMaterial
					color={REED_GREEN}
					roughness={0.62}
					metalness={0}
				/>
			</mesh>

			{/* Plinth */}
			<mesh position={at(cx, cy, plinth / 2)} receiveShadow>
				<boxGeometry args={[w - 24, plinth, d - 24]} />
				<meshStandardMaterial
					color={REED_GREEN_DARK}
					roughness={0.8}
					metalness={0}
				/>
			</mesh>

			{/* Door front */}
			<mesh position={door.pos} castShadow>
				<boxGeometry args={[...door.args]} />
				<meshStandardMaterial
					color={REED_GREEN}
					roughness={0.55}
					metalness={0}
				/>
			</mesh>

			{/* Bar handle, centred on the door */}
			<mesh
				position={[
					door.pos[0] + (orientation === "left" ? 24 : 0),
					700,
					door.pos[2] + (orientation === "left" ? 0 : 24),
				]}
			>
				<boxGeometry
					args={orientation === "left" ? [18, 140, 18] : [140, 18, 18]}
				/>
				<meshStandardMaterial color={CHROME} roughness={0.3} metalness={0.9} />
			</mesh>
		</group>
	);
}

/** Wall-hung pan, hung off the WC unit. No cistern, no pedestal. */
function WallHungWC() {
	const { seatHeight, underBowl } = FURNITURE.pan;
	const { x, y, w, h } = PAN_RECT;
	const cx = x + w / 2;
	const bowlHeight = seatHeight - underBowl;

	return (
		<group>
			{/* Bowl */}
			<mesh
				position={at(cx, y + h / 2, underBowl + bowlHeight / 2)}
				castShadow
				receiveShadow
			>
				<boxGeometry args={[w, bowlHeight, h]} />
				<meshStandardMaterial
					color={PORCELAIN}
					roughness={0.18}
					metalness={0}
				/>
			</mesh>

			{/* Seat */}
			<mesh position={at(cx, y + h / 2, seatHeight + 12)} castShadow>
				<boxGeometry args={[w - 20, 24, h - 40]} />
				<meshStandardMaterial color="#fcfcfb" roughness={0.3} metalness={0} />
			</mesh>

			{/* Flush plate, back on the unit face */}
			<mesh position={at(cx, y - 2, 1000)}>
				<boxGeometry args={[240, 150, 14]} />
				<meshStandardMaterial color={CHROME} roughness={0.25} metalness={0.9} />
			</mesh>
		</group>
	);
}

/**
 * Basins and mirror sit on top of the vanity unit rather than living in their
 * own component, because the whole point of the fitted range is that they are
 * integral to it.
 */
function BasinAndMirror() {
	const { x, y, w, h } = VANITY_RECT;
	const height = 820;
	// Inset bowl, sized to stay within the 307mm carcass depth.
	const bowlDepth = Math.min(w - 40, 250);
	const bowlWidth = Math.min(h - 120, 420);
	const cx = x + w / 2;
	const cy = y + h / 2;

	return (
		<group>
			{/* Worktop */}
			<mesh position={at(cx, cy, height + 15)} receiveShadow castShadow>
				<boxGeometry args={[w + 10, 30, h + 10]} />
				<meshStandardMaterial color={WORKTOP} roughness={0.3} metalness={0} />
			</mesh>

			{/* Inset bowl */}
			<mesh position={at(cx, cy, height + 6)}>
				<cylinderGeometry args={[bowlWidth / 2, bowlDepth / 2, 40, 32]} />
				<meshStandardMaterial
					color={PORCELAIN}
					roughness={0.18}
					metalness={0}
				/>
			</mesh>

			{/* Basin mixer, at the back of the worktop */}
			<mesh position={at(x + 40, cy, height + 150)} castShadow>
				<cylinderGeometry args={[14, 14, 220, 12]} />
				<meshStandardMaterial color={CHROME} roughness={0.2} metalness={1} />
			</mesh>
			<mesh
				position={at(x + 90, cy, height + 250)}
				rotation={[0, 0, Math.PI / 2]}
			>
				<cylinderGeometry args={[12, 12, 110, 12]} />
				<meshStandardMaterial color={CHROME} roughness={0.2} metalness={1} />
			</mesh>

			{/* Mirror cabinet above the basin */}
			<mesh
				position={at(x + 65, cy, MIRROR.sill + MIRROR.height / 2)}
				castShadow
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

/**
 * The fitted furniture set: every Winsford unit in the planned arrangement,
 * plus the wall-hung pan and the basin.
 *
 * This lives alongside the provisional fixtures rather than replacing them, so
 * the two arrangements can be swapped without losing either.
 */
export function FittedFurniture() {
	return (
		<group>
			{RUNS.map((unit) => (
				<Cabinet key={unit.key} unit={unit} />
			))}
			<WallHungWC />
			<BasinAndMirror />
		</group>
	);
}
