import { useMemo } from "react";
import * as THREE from "three";
import {
	DOOR,
	NOTCH,
	ROOM,
	STACK,
	type WallId,
	WINDOW_DETAIL,
	WINDOWS,
} from "./config";

const WALL_COLOR = "#e8e3d6";
const BOXING_COLOR = "#ddd6c8";
const FLOOR_COLOR = "#bf8a55";
const FRAME_COLOR = "#f2f1ed";

const W = ROOM.width;
const D = ROOM.depth;

/**
 * Floor slab, extruded from the L-shaped plan polygon.
 * One mesh rather than overlapping boxes, so no z-fighting at the notch.
 */
export function LShapedFloor() {
	const geometry = useMemo(() => {
		const shape = new THREE.Shape();
		shape.moveTo(0, 0);
		shape.lineTo(W, 0);
		shape.lineTo(W, NOTCH.y);
		shape.lineTo(NOTCH.x, NOTCH.y);
		shape.lineTo(NOTCH.x, D);
		shape.lineTo(0, D);
		shape.closePath();

		const geo = new THREE.ExtrudeGeometry(shape, {
			depth: 40,
			bevelEnabled: false,
		});
		// Shape lives in XY and extrudes along +Z. Rotate so plan-Y becomes world-Z.
		geo.rotateX(Math.PI / 2);
		// After rotation the slab occupies y in [-40, 0] — top surface sits on y = 0.
		geo.translate(-W / 2, 0, -D / 2);
		return geo;
	}, []);

	return (
		<mesh geometry={geometry} receiveShadow>
			<meshStandardMaterial
				color={FLOOR_COLOR}
				roughness={0.75}
				metalness={0}
			/>
		</mesh>
	);
}

type WallProps = {
	from: [number, number];
	to: [number, number];
	/** Unit vector pointing away from the room, so the wall sits outside the dimension line */
	outward: [number, number];
	thickness?: number;
	height?: number;
	bottom?: number;
};

function Wall({
	from,
	to,
	outward,
	thickness = ROOM.wallThickness,
	height = ROOM.ceiling,
	bottom = 0,
}: WallProps) {
	const dx = to[0] - from[0];
	const dy = to[1] - from[1];
	const length = Math.hypot(dx, dy);
	const angle = Math.atan2(dy, dx);
	const half = thickness / 2;

	return (
		<mesh
			position={[
				from[0] + dx / 2 + outward[0] * half - W / 2,
				bottom + height / 2,
				from[1] + dy / 2 + outward[1] * half - D / 2,
			]}
			rotation={[0, -angle, 0]}
			castShadow
			receiveShadow
		>
			<boxGeometry args={[length, height, thickness]} />
			<meshStandardMaterial
				color={WALL_COLOR}
				roughness={0.95}
				metalness={0}
				side={THREE.DoubleSide}
			/>
		</mesh>
	);
}

/**
 * The far wall, built as a single extruded slab with the window openings cut
 * out as holes. Solid, so the reveals read properly from inside.
 */
function WindowWall({ height }: { height: number }) {
	const geometry = useMemo(() => {
		const shape = new THREE.Shape();
		shape.moveTo(0, 0);
		shape.lineTo(W, 0);
		shape.lineTo(W, height);
		shape.lineTo(0, height);
		shape.closePath();

		for (const w of WINDOWS) {
			const hole = new THREE.Path();
			hole.moveTo(w.x, w.sill);
			hole.lineTo(w.x + w.width, w.sill);
			hole.lineTo(w.x + w.width, Math.min(w.sill + w.height, height));
			hole.lineTo(w.x, Math.min(w.sill + w.height, height));
			hole.closePath();
			shape.holes.push(hole);
		}

		const geo = new THREE.ExtrudeGeometry(shape, {
			depth: ROOM.externalWallThickness,
			bevelEnabled: false,
		});
		// Shape is (planX, height); extrusion runs along +Z, which is plan-Y.
		// The room-side face of this wall belongs at plan y = 0.
		geo.translate(-W / 2, 0, -D / 2 - ROOM.externalWallThickness);
		return geo;
	}, [height]);

	return (
		<mesh geometry={geometry} castShadow receiveShadow>
			<meshStandardMaterial
				color={WALL_COLOR}
				roughness={0.95}
				metalness={0}
				side={THREE.DoubleSide}
			/>
		</mesh>
	);
}

/** Frame, glazing and window board for one opening in the far wall. */
function Window({ opening }: { opening: (typeof WINDOWS)[number] }) {
	const { x, width, sill, height } = opening;
	const { reveal, frame, boardNosing, boardThickness } = WINDOW_DETAIL;
	const cx = x + width / 2 - W / 2;
	const cy = sill + height / 2;
	// Room-side wall face is at world z = -D/2; glazing sits `reveal` behind it.
	const glassZ = -D / 2 - reveal;

	const frameDepth = 60;
	const bars: Array<{
		k: string;
		pos: [number, number, number];
		args: [number, number, number];
	}> = [
		{
			k: "left",
			pos: [x + frame / 2 - W / 2, cy, glassZ - frameDepth / 2],
			args: [frame, height, frameDepth],
		},
		{
			k: "right",
			pos: [x + width - frame / 2 - W / 2, cy, glassZ - frameDepth / 2],
			args: [frame, height, frameDepth],
		},
		{
			k: "head",
			pos: [cx, sill + height - frame / 2, glassZ - frameDepth / 2],
			args: [width, frame, frameDepth],
		},
		{
			k: "cill",
			pos: [cx, sill + frame / 2, glassZ - frameDepth / 2],
			args: [width, frame, frameDepth],
		},
		// Central mullion, so the wide window reads as a standard casement
		{
			k: "mullion",
			pos: [cx, cy, glassZ - frameDepth / 2],
			args: [frame, height - frame * 2, frameDepth],
		},
	];

	return (
		<group>
			{bars.map((b) => (
				<mesh key={b.k} position={b.pos} castShadow>
					<boxGeometry args={b.args} />
					<meshStandardMaterial
						color={FRAME_COLOR}
						roughness={0.5}
						metalness={0}
					/>
				</mesh>
			))}

			<mesh position={[cx, cy, glassZ - frameDepth / 2]}>
				<boxGeometry args={[width - frame * 2, height - frame * 2, 12]} />
				<meshPhysicalMaterial
					color="#dce8ee"
					transparent
					opacity={0.28}
					roughness={0.05}
					metalness={0}
					side={THREE.DoubleSide}
				/>
			</mesh>

			{/* Window board: spans the reveal and projects past the room face */}
			<mesh
				position={[
					cx,
					sill + frame - boardThickness / 2,
					-D / 2 - reveal / 2 + boardNosing / 2,
				]}
				castShadow
				receiveShadow
			>
				<boxGeometry
					args={[width + frame * 2, boardThickness, reveal + boardNosing]}
				/>
				<meshStandardMaterial color="#f6f4ef" roughness={0.4} />
			</mesh>

			{/* Board front edge, so it has a visible thickness */}
			<mesh
				position={[
					cx,
					sill + frame - boardThickness / 2,
					-D / 2 + boardNosing - 2,
				]}
			>
				<boxGeometry args={[width + frame * 2, boardThickness, 4]} />
				<meshStandardMaterial color="#e8e4da" roughness={0.5} />
			</mesh>
		</group>
	);
}

export function RoomShell({
	showWalls = true,
	showCeiling = false,
	/** Walls to leave out, so the camera can see in (dollhouse view). */
	omit = [],
	/** Cuts all vertical elements down to this height, for a cut-away read. */
	cutaway = Number.POSITIVE_INFINITY,
}: {
	showWalls?: boolean;
	showCeiling?: boolean;
	omit?: WallId[];
	cutaway?: number;
}) {
	const H = Math.min(ROOM.ceiling, cutaway);
	const doorNear = DOOR.x;
	const doorFar = DOOR.x + DOOR.openingWidth;
	const hidden = new Set(omit);

	const walls: Array<{
		id: WallId;
		from: [number, number];
		to: [number, number];
		outward: [number, number];
	}> = [
		{ id: "left", from: [0, 0], to: [0, D], outward: [-1, 0] },
		{ id: "right", from: [W, 0], to: [W, NOTCH.y], outward: [1, 0] },
		{
			id: "notchReturn",
			from: [NOTCH.x, NOTCH.y],
			to: [NOTCH.x, D],
			outward: [1, 0],
		},
		{
			id: "notchFace",
			from: [NOTCH.x, NOTCH.y],
			to: [W, NOTCH.y],
			outward: [0, 1],
		},
	];

	return (
		<group>
			<LShapedFloor />

			{showWalls && (
				<group>
					{!hidden.has("far") && (
						<WindowWall height={Math.max(H, ROOM.ceiling)} />
					)}

					{/* Window frames and boards live in the reveal, so only draw them
					    when the wall is at full height. */}
					{!hidden.has("far") && cutaway > 2000 && (
						<group>
							{WINDOWS.map((w) => (
								<Window key={w.id} opening={w} />
							))}
						</group>
					)}

					{/* Service build-up on the left wall: pipes, backer, tile. Its
					    finished face is the wall the fixtures actually sit against. */}
					{!hidden.has("left") && ROOM.serviceVoid > 0 && (
						<mesh
							// Runs the full depth of the room, so it sits centred on z = 0.
							position={[ROOM.serviceVoid / 2 - W / 2, H / 2, 0]}
							castShadow
							receiveShadow
						>
							<boxGeometry args={[ROOM.serviceVoid, H, D]} />
							<meshStandardMaterial color="#dfd9cc" roughness={0.9} />
						</mesh>
					)}

					{walls
						.filter((w) => !hidden.has(w.id))
						.map((w) => (
							<Wall
								key={w.id}
								from={w.from}
								to={w.to}
								outward={w.outward}
								height={H}
							/>
						))}

					{/* Door wall, split around the opening, with a header above it */}
					{!hidden.has("door") && (
						<group>
							<Wall
								from={[0, D]}
								to={[doorNear, D]}
								outward={[0, 1]}
								height={H}
							/>
							<Wall
								from={[doorFar, D]}
								to={[NOTCH.x, D]}
								outward={[0, 1]}
								height={H}
							/>
							{cutaway >= DOOR.openingHeight && (
								<Wall
									from={[doorNear, D]}
									to={[doorFar, D]}
									outward={[0, 1]}
									bottom={DOOR.openingHeight}
									height={H - DOOR.openingHeight}
								/>
							)}
						</group>
					)}
				</group>
			)}

			{/* Boxed-in soil stack, top-left corner */}
			<mesh
				position={[
					STACK.x + STACK.width / 2 - W / 2,
					H / 2,
					STACK.y + STACK.depth / 2 - D / 2,
				]}
				castShadow
				receiveShadow
			>
				<boxGeometry args={[STACK.width, H, STACK.depth]} />
				<meshStandardMaterial color={BOXING_COLOR} roughness={0.9} />
			</mesh>

			{showCeiling && (
				<mesh position={[0, ROOM.ceiling, 0]}>
					<boxGeometry args={[W, 10, D]} />
					<meshStandardMaterial
						color="#f4f1ea"
						roughness={1}
						side={THREE.DoubleSide}
					/>
				</mesh>
			)}
		</group>
	);
}
