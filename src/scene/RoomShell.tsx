import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { DOOR, NOTCH, ROOM, STACK, WINDOW_DETAIL, WINDOWS } from "./config";

const WALL_COLOR = "#e8e3d6";
const BOXING_COLOR = "#ddd6c8";
const FLOOR_COLOR = "#bf8a55";
const FRAME_COLOR = "#f2f1ed";
const SERVICE_COLOR = "#dfd9cc";

const W = ROOM.width;
const D = ROOM.depth;

/**
 * Culls a whole group of wall geometry based on which side of its plane the
 * camera is on.
 *
 * `outward` is the direction pointing away from the room. When the camera is on
 * that side it is looking *at* the wall from outside, so the wall is hidden and
 * you can see in. From inside, the dot product is negative and the wall stays
 * visible — so you still see proper interior faces when looking out.
 *
 * The epsilon stops a wall flickering as the camera crosses its own plane; at
 * that point the wall is edge-on and contributes nothing anyway.
 */
function useXRayCull(
	xray: boolean,
	/** A point on the wall's plane, in plan coords */
	planePoint: [number, number],
	/** Unit normal pointing away from the room, in plan coords */
	outward: [number, number],
) {
	const ref = useRef<THREE.Group>(null);

	useFrame(({ camera }) => {
		const group = ref.current;
		if (!group) return;
		if (!xray) {
			group.visible = true;
			return;
		}
		// Convert the camera into plan coords so this reads like the config.
		const camX = camera.position.x + W / 2;
		const camZ = camera.position.z + D / 2;
		const side =
			(camX - planePoint[0]) * outward[0] + (camZ - planePoint[1]) * outward[1];
		group.visible = side <= 1;
	});

	return ref;
}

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

/** The far wall as one extruded slab, with the window openings cut out. */
function WindowWallGeometry() {
	return useMemo(() => {
		const shape = new THREE.Shape();
		shape.moveTo(0, 0);
		shape.lineTo(W, 0);
		shape.lineTo(W, ROOM.ceiling);
		shape.lineTo(0, ROOM.ceiling);
		shape.closePath();

		for (const w of WINDOWS) {
			const hole = new THREE.Path();
			hole.moveTo(w.x, w.sill);
			hole.lineTo(w.x + w.width, w.sill);
			hole.lineTo(w.x + w.width, w.sill + w.height);
			hole.lineTo(w.x, w.sill + w.height);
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
	}, []);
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
	/** Hide any wall the camera is looking at from outside, so you can see in. */
	xray = false,
}: {
	showWalls?: boolean;
	showCeiling?: boolean;
	xray?: boolean;
}) {
	const doorNear = DOOR.x;
	const doorFar = DOOR.x + DOOR.openingWidth;

	// One cull group per wall plane. Anything in the group disappears together.
	const farRef = useXRayCull(xray, [0, 0], [0, -1]);
	const leftRef = useXRayCull(xray, [0, 0], [-1, 0]);
	const rightRef = useXRayCull(xray, [W, 0], [1, 0]);
	const doorRef = useXRayCull(xray, [0, D], [0, 1]);
	const notchReturnRef = useXRayCull(xray, [NOTCH.x, NOTCH.y], [1, 0]);
	const notchFaceRef = useXRayCull(xray, [NOTCH.x, NOTCH.y], [0, 1]);

	const wallGeometry = WindowWallGeometry();

	return (
		<group>
			<LShapedFloor />

			{showWalls && (
				<group>
					{/* Far wall, its windows and boards */}
					<group ref={farRef}>
						<mesh geometry={wallGeometry} castShadow receiveShadow>
							<meshStandardMaterial
								color={WALL_COLOR}
								roughness={0.95}
								metalness={0}
								side={THREE.DoubleSide}
							/>
						</mesh>
						{WINDOWS.map((w) => (
							<Window key={w.id} opening={w} />
						))}
					</group>

					{/* Left wall plus its service build-up */}
					<group ref={leftRef}>
						<Wall from={[0, 0]} to={[0, D]} outward={[-1, 0]} />
						{ROOM.serviceVoid > 0 && (
							<mesh
								// Runs the full depth of the room, so it sits centred on z = 0.
								position={[ROOM.serviceVoid / 2 - W / 2, ROOM.ceiling / 2, 0]}
								castShadow
								receiveShadow
							>
								<boxGeometry args={[ROOM.serviceVoid, ROOM.ceiling, D]} />
								<meshStandardMaterial color={SERVICE_COLOR} roughness={0.9} />
							</mesh>
						)}
					</group>

					{/* Right wall, stopping at the notch */}
					<group ref={rightRef}>
						<Wall from={[W, 0]} to={[W, NOTCH.y]} outward={[1, 0]} />
					</group>

					{/* Door wall, split around the opening, with a header above it */}
					<group ref={doorRef}>
						<Wall from={[0, D]} to={[doorNear, D]} outward={[0, 1]} />
						<Wall from={[doorFar, D]} to={[NOTCH.x, D]} outward={[0, 1]} />
						<Wall
							from={[doorNear, D]}
							to={[doorFar, D]}
							outward={[0, 1]}
							bottom={DOOR.openingHeight}
							height={ROOM.ceiling - DOOR.openingHeight}
						/>
					</group>

					{/* Notch return wall, running from the door wall back to the inset */}
					<group ref={notchReturnRef}>
						<Wall
							from={[NOTCH.x, NOTCH.y]}
							to={[NOTCH.x, D]}
							outward={[1, 0]}
						/>
					</group>

					{/* Wall between the room and the inset */}
					<group ref={notchFaceRef}>
						<Wall
							from={[NOTCH.x, NOTCH.y]}
							to={[W, NOTCH.y]}
							outward={[0, 1]}
						/>
					</group>
				</group>
			)}

			{/* Boxed-in soil stack, top-left corner. Not a wall, so never culled. */}
			<mesh
				position={[
					STACK.x + STACK.width / 2 - W / 2,
					ROOM.ceiling / 2,
					STACK.y + STACK.depth / 2 - D / 2,
				]}
				castShadow
				receiveShadow
			>
				<boxGeometry args={[STACK.width, ROOM.ceiling, STACK.depth]} />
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
