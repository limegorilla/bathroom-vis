/**
 * Geometry checks for the bathroom.
 *
 * This exists so that correctness comes from arithmetic on the config, not from
 * eyeballing a render. Screenshots are still needed for lighting, materials and
 * composition — but a dimension being wrong, or two things intersecting, should
 * be caught here first, in a third of a second.
 *
 *   pnpm verify
 *
 * Exits non-zero if any check fails.
 */
import {
	BASIN_STAND,
	FURNITURE,
	LEFT_RUN_DEPTH,
	LEFT_RUN_FILLER,
	PAN_RECT,
	RUNS,
	unitRect,
	VANITY_RECT,
} from '../src/scene/furniture.ts'
import {
	BATH,
	DOOR,
	NOTCH,
	ROOM,
	SHOWER,
	STACK,
	VANITY,
	WC,
	WINDOWS,
	WINDOW_DETAIL,
} from '../src/scene/config.ts'

// ---------------------------------------------------------------------------
// Tiny assertion harness
// ---------------------------------------------------------------------------

const results = []

/** fail: physically impossible, or contradicts what we were told */
function must(label, ok, detail) {
	results.push({ level: ok ? 'ok' : 'fail', label, detail })
}
/** warn: possible, but you should look at it deliberately */
function should(label, ok, detail) {
	results.push({ level: ok ? 'ok' : 'warn', label, detail })
}
/** info: a fact worth knowing, not a judgement */
function note(label, detail) {
	results.push({ level: 'info', label, detail })
}

// ---------------------------------------------------------------------------
// Geometry helpers (all plan-space, millimetres)
// ---------------------------------------------------------------------------

const rect = (x, y, w, h) => ({ x, y, w, h, right: x + w, bottom: y + h })

/** The room footprint, minus the bottom-right notch. */
const ROOM_POLY = [
	[0, 0],
	[ROOM.width, 0],
	[ROOM.width, NOTCH.y],
	[NOTCH.x, NOTCH.y],
	[NOTCH.x, ROOM.depth],
	[0, ROOM.depth],
]

function pointInRoom(x, y) {
	let inside = false
	for (let i = 0, j = ROOM_POLY.length - 1; i < ROOM_POLY.length; j = i++) {
		const [xi, yi] = ROOM_POLY[i]
		const [xj, yj] = ROOM_POLY[j]
		const intersects =
			yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi
		if (intersects) inside = !inside
	}
	return inside
}

const overlapArea = (a, b) =>
	Math.max(0, Math.min(a.right, b.right) - Math.max(a.x, b.x)) *
	Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y))

/** Shorter of the horizontal and vertical gaps between two rects (0 if touching). */
function gapBetween(a, b) {
	const dx = Math.max(0, Math.max(a.x, b.x) - Math.min(a.right, b.right))
	const dy = Math.max(0, Math.max(a.y, b.y) - Math.min(a.bottom, b.bottom))
	return Math.hypot(dx, dy)
}

// ---------------------------------------------------------------------------
// Footprints
// ---------------------------------------------------------------------------

const FIXTURES = [
	{ id: 'bath', ...rect(BATH.x, BATH.y, BATH.width, BATH.length) },
	{ id: 'wc', ...rect(WC.x, WC.y, WC.width, WC.depth) },
	// The vanity is against the left wall: its depth runs along x.
	{ id: 'vanity', ...rect(VANITY.x, VANITY.y, VANITY.depth, VANITY.width) },
	{ id: 'shower', ...rect(SHOWER.x, SHOWER.y, SHOWER.width, SHOWER.length) },
]

const STACK_RECT = rect(STACK.x, STACK.y, STACK.width, STACK.depth)

// ---------------------------------------------------------------------------
// Shell
// ---------------------------------------------------------------------------

must(
	'external wall is thicker than the window reveal',
	ROOM.externalWallThickness > WINDOW_DETAIL.reveal,
	`wall ${ROOM.externalWallThickness}mm vs reveal ${WINDOW_DETAIL.reveal}mm`,
)

for (const w of WINDOWS) {
	must(
		`window "${w.id}" fits on the far wall`,
		w.x >= 0 && w.x + w.width <= ROOM.width,
		`spans x ${w.x}..${w.x + w.width} of ${ROOM.width}mm`,
	)
	must(
		`window "${w.id}" fits under the ceiling`,
		w.sill + w.height <= ROOM.ceiling,
		`head at ${w.sill + w.height}mm, ceiling ${ROOM.ceiling}mm`,
	)
}

const windowsSorted = [...WINDOWS].sort((a, b) => a.x - b.x)
for (let i = 1; i < windowsSorted.length; i++) {
	const pier = windowsSorted[i].x - (windowsSorted[i - 1].x + windowsSorted[i - 1].width)
	must(
		`pier between windows "${windowsSorted[i - 1].id}" and "${windowsSorted[i].id}"`,
		pier > 0,
		`${pier}mm of wall`
	)
}

must(
	'window sills above the level of fixtures below them',
	WINDOWS.every((w) => w.sill >= 1000),
	`min sill ${Math.min(...WINDOWS.map((w) => w.sill))}mm`,
)

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

for (const f of FIXTURES) {
		// Inset by a hair: a fixture that sits flush against a wall lands exactly
		// on the boundary, where point-in-polygon is inherently ambiguous.
		const e = 1
		const corners = [
			[f.x + e, f.y + e],
			[f.right - e, f.y + e],
			[f.x + e, f.bottom - e],
			[f.right - e, f.bottom - e],
		]
		must(
			`${f.id} is inside the room footprint`,
			corners.every(([x, y]) => pointInRoom(x, y)),
			`x ${f.x}..${f.right}, y ${f.y}..${f.bottom}`,
		)
}

for (let i = 0; i < FIXTURES.length; i++) {
	for (let j = i + 1; j < FIXTURES.length; j++) {
		const a = FIXTURES[i]
		const b = FIXTURES[j]
		must(
			`${a.id} does not overlap ${b.id}`,
			overlapArea(a, b) === 0,
			`${Math.round(overlapArea(a, b))}mm² of overlap`,
		)
	}
}

for (const f of FIXTURES) {
	must(
		`${f.id} does not clash with the soil stack boxing`,
		overlapArea(f, STACK_RECT) === 0,
		'',
	)
}

// ---------------------------------------------------------------------------
// Specific relationships worth stating out loud
// ---------------------------------------------------------------------------

const bathEndsAt = BATH.y + BATH.length
const bathToNotch = NOTCH.y - bathEndsAt
note(
	'bath foot to notch wall',
	bathToNotch === 0
		? 'exact butt joint — the notch wall closes the end of the bath'
		: `${bathToNotch}mm gap`,
)

const wcToBath = BATH.x - (WC.x + WC.width)
should('gap between WC and bath', wcToBath >= 200, `${wcToBath}mm`)

// Provisional-set figures only. The fitted run is checked in its own section
// below, and is what the plan actually uses.
note(
	'provisional set, WC to shower',
	`${SHOWER.y - (WC.y + WC.depth)}mm — superseded by the fitted run`
)

// ---------------------------------------------------------------------------
// Left-wall service void
// ---------------------------------------------------------------------------

const VOID = ROOM.serviceVoid

must(
	'service void is deep enough for pipework',
	VOID >= 60,
	`${VOID}mm for vertical runs`
)

must(
	'service void takes a concealed valve body',
	VOID >= 90,
	`${VOID}mm; concealed bodies are typically 70-90mm`
)

must(
	'service void leaves a usable room width',
	ROOM.finishedWidth >= 2000,
	`${ROOM.finishedWidth}mm finished width (was ${ROOM.width}mm)`
)

/** Clear wall between the shower and the door opening, for a given void depth. */
function doorSideReturn(voidDepth) {
	return DOOR.x - (voidDepth + SHOWER.width)
}

must(
	'wall return beside the door survives the service void',
	doorSideReturn(VOID) >= 100,
	`${Math.round(doorSideReturn(VOID))}mm with a ${VOID}mm void ` +
		`(was ${Math.round(doorSideReturn(0))}mm)`
)

// ---------------------------------------------------------------------------
// Shower — quadrant tray
// ---------------------------------------------------------------------------

must(
	'quadrant fits the corner without reaching the door opening',
	SHOWER.x + SHOWER.width <= DOOR.x,
	`tray reaches x ${SHOWER.x + SHOWER.width}, door opening starts at ${DOOR.x}`
)

must(
	'tray is the declared 1200 x 900',
	Math.min(SHOWER.width, SHOWER.length) === 900 &&
		Math.max(SHOWER.width, SHOWER.length) === 1200,
	`${SHOWER.width} along the door wall x ${SHOWER.length} up the left wall`
)

must(
	'slimline tray sits low enough to walk onto',
	SHOWER.trayHeight <= 40,
	`${SHOWER.trayHeight}mm`
)

/**
 * Tray outline: a quarter ellipse of semi-axes `width` x `length`, matching the
 * enclosure setting-out. Mirrors `trayCurve()` in Fixtures.tsx.
 */
function showerPolygon(xOverride = SHOWER.x) {
	const { y, width, length } = SHOWER
	const cornerY = y + length
	const pts = [[xOverride, cornerY]]
	const n = 64
	// Walk the ellipse backwards from the door-wall end to the left-wall end
	for (let i = 0; i <= n; i++) {
		const t = (i / n) * (Math.PI / 2)
		pts.push([xOverride + width * Math.cos(t), cornerY - length * Math.sin(t)])
	}
	return pts
}

must(
	'enclosure is smaller than the tray on both sides',
	SHOWER.enclosure.width < SHOWER.width && SHOWER.enclosure.length < SHOWER.length,
	`enclosure ${SHOWER.enclosure.width} x ${SHOWER.enclosure.length} on a ${SHOWER.width} x ${SHOWER.length} tray`
)

must(
	'enclosure upstand is a sensible depth',
	SHOWER.width - SHOWER.enclosure.width === SHOWER.length - SHOWER.enclosure.length &&
		SHOWER.width - SHOWER.enclosure.width >= 10 &&
		SHOWER.width - SHOWER.enclosure.width <= 40,
	`${SHOWER.width - SHOWER.enclosure.width}mm all round`
)

must(
	'enclosure spans the stated adjustment range',
	SHOWER.enclosure.width === 865 && SHOWER.enclosure.maxLength === 1185,
	`${SHOWER.enclosure.length} x ${SHOWER.enclosure.width} closed, up to ${SHOWER.enclosure.maxLength} x ${SHOWER.enclosure.maxWidth}`
)

// The other orientation is the one the setting-out diagram implies, but it does
// not survive the doorway — say so explicitly rather than leaving it unsaid.
{
	const alongDoorWall = SHOWER.length
	const clash = SHOWER.x + alongDoorWall - DOOR.x
	note(
		'long side is up the left wall',
		`${alongDoorWall}mm along the door wall instead would overrun the door opening by ${clash}mm ` +
			`(tray would reach x ${SHOWER.x + alongDoorWall}, opening starts at x ${DOOR.x})`
	)
}

must(
	'door opening fits within the curved front',
	SHOWER.opening > 300 && SHOWER.opening < Math.PI * SHOWER.enclosure.width * 0.6,
	`${SHOWER.opening}mm clear opening`
)

note(
	'quadrant geometry',
	`tray ${SHOWER.width} x ${SHOWER.length}, enclosure ${SHOWER.enclosure.width} x ${SHOWER.enclosure.length} ` +
		`(up to ${SHOWER.enclosure.maxWidth} x ${SHOWER.enclosure.maxLength} adjusted out), ` +
		`${SHOWER.opening}mm opening, tray ${SHOWER.trayHeight}mm high`
)

const pointSegDist = (px, py, ax, ay, bx, by) => {
	const vx = bx - ax
	const vy = by - ay
	const l2 = vx * vx + vy * vy
	let t = l2 === 0 ? 0 : ((px - ax) * vx + (py - ay) * vy) / l2
	t = Math.max(0, Math.min(1, t))
	return Math.hypot(px - (ax + t * vx), py - (ay + t * vy))
}

function pointToPolygon(px, py, poly) {
	let min = Infinity
	for (let i = 0; i < poly.length; i++) {
		const [ax, ay] = poly[i]
		const [bx, by] = poly[(i + 1) % poly.length]
		min = Math.min(min, pointSegDist(px, py, ax, ay, bx, by))
	}
	return min
}

const walkFrom = [DOOR.x + DOOR.openingWidth / 2, ROOM.depth]
const walkTo = BASIN_STAND

function clearanceAlongWalk(poly) {
	let min = Infinity
	let at = null
	for (let t = 0; t <= 1; t += 0.005) {
		const px = walkFrom[0] + (walkTo[0] - walkFrom[0]) * t
		const py = walkFrom[1] + (walkTo[1] - walkFrom[1]) * t
		const d = pointToPolygon(px, py, poly)
		if (d < min) {
			min = d
			at = [px, py]
		}
	}
	return { min, at }
}

const SHOWER_POLY = showerPolygon()
const walk = clearanceAlongWalk(SHOWER_POLY)

must(
	'door-to-basin walk does not pass through the shower',
	walk.min > 0,
	`closest approach ${Math.round(walk.min)}mm at (${Math.round(walk.at[0])}, ${Math.round(walk.at[1])})`
)

note(
	'beeline door-to-basin clearance',
	`${Math.round(walk.min)}mm — pessimistic, the real route turns before the shower`
)

// Straight-sided comparison, to show what the curve is buying.
const squarePoly = [
	[SHOWER.x, SHOWER.y],
	[SHOWER.x + SHOWER.width, SHOWER.y],
	[SHOWER.x + SHOWER.width, SHOWER.y + SHOWER.length],
	[SHOWER.x, SHOWER.y + SHOWER.length],
]
const squareWalk = clearanceAlongWalk(squarePoly)
must(
	'quadrant front is no worse than a square tray',
	walk.min >= squareWalk.min,
	`${Math.round(squareWalk.min)}mm square -> ${Math.round(walk.min)}mm curved`
)

// ---------------------------------------------------------------------------
// Fitted furniture — Winsford runs
// ---------------------------------------------------------------------------

const FURNITURE_RECTS = RUNS.map((u) => ({ id: u.id, ...rect(unitRect(u).x, unitRect(u).y, unitRect(u).w, unitRect(u).h) }))

for (const f of FURNITURE_RECTS) {
	const e = 1
	const corners = [
		[f.x + e, f.y + e],
		[f.right - e, f.y + e],
		[f.x + e, f.bottom - e],
		[f.right - e, f.bottom - e],
	]
	must(
		`${f.id} sits inside the room`,
		corners.every(([x, y]) => pointInRoom(x, y)),
		`x ${f.x}..${f.right}, y ${f.y}..${f.bottom}`
	)
}

for (let i = 0; i < FURNITURE_RECTS.length; i++) {
	for (let j = i + 1; j < FURNITURE_RECTS.length; j++) {
		const a = FURNITURE_RECTS[i]
		const b = FURNITURE_RECTS[j]
		must(`${a.id} does not overlap ${b.id}`, overlapArea(a, b) === 0, `${Math.round(overlapArea(a, b))}mm²`)
	}
}

must(
	'left run filler is not negative',
	LEFT_RUN_FILLER >= 0,
	`${LEFT_RUN_FILLER}mm — a negative value means the run is too long for the wall`
)

const vanityUnit = RUNS.find((u) => u.product.kind === 'vanity')
must('the run contains a vanity unit', Boolean(vanityUnit), '')

if (vanityUnit) {
	const vanityEnd = vanityUnit.y + vanityUnit.length
	const gap = SHOWER.y - vanityEnd
	must(
		'vanity clears the shower by the intended gap',
		Math.abs(gap - FURNITURE.gapToShower) <= 1,
		`${gap}mm (target ${FURNITURE.gapToShower}mm)`
	)
}

// Each run has to sit on one line, or the front face steps.
for (const orientation of ['left', 'far']) {
	const run = RUNS.filter((u) => u.orientation === orientation)
	const depths = [...new Set(run.map((u) => u.depth))]
	must(
		`${orientation} run sits on a single depth`,
		depths.length === 1,
		`${depths.join(', ')}mm`
	)
}

must(
	'both runs are the same depth',
	LEFT_RUN_DEPTH === RUNS.find((u) => u.orientation === 'far')?.depth,
	`left ${LEFT_RUN_DEPTH}mm vs far ${RUNS.find((u) => u.orientation === 'far')?.depth}mm — they meet flush in the corner`
)

must(
	'no slimline units are used',
	RUNS.every((u) => u.depth !== 207),
	`slimline is 207mm; every unit here is ${LEFT_RUN_DEPTH}mm`
)

// The WC is meant to be the last thing in the far run, nearest the bath.
const farRun = RUNS.filter((u) => u.orientation === 'far').sort((a, b) => a.x - b.x)
const lastFar = farRun[farRun.length - 1]
must(
	'toilet unit is at the far end of the run',
	lastFar?.product.kind === 'wc',
	`${lastFar?.id} ends at x ${lastFar?.x + lastFar?.length}`
)

must(
	'toilet unit clears the bath',
	lastFar && lastFar.x + lastFar.length <= BATH.x,
	`${lastFar ? BATH.x - (lastFar.x + lastFar.length) : '?'}mm between the run and the bath at x ${BATH.x}`
)

// The wall-hung pan is the thing that eats floor, so check it explicitly.
const PAN = rect(PAN_RECT.x, PAN_RECT.y, PAN_RECT.w, PAN_RECT.h)
must('wall-hung pan is inside the room', pointInRoom(PAN.x + 1, PAN.y + 1), `x ${PAN.x}..${PAN.right}, y ${PAN.y}..${PAN.bottom}`)

for (const f of FURNITURE_RECTS) {
	must(`pan does not foul ${f.id}`, overlapArea(PAN, f) === 0, '')
}

const panToVanity = gapBetween(PAN, FURNITURE_RECTS.find((r) => r.id === 'left-vanity600') ?? PAN)
should('elbow room between the pan and the vanity', panToVanity >= 150, `${Math.round(panToVanity)}mm`)

// The two gaps that actually decide whether the room works.
const PAN_FRONT = PAN_RECT.y + PAN_RECT.h
const walkwayWidth = SHOWER.y - PAN_FRONT
should(
	'walkway between the WC and the shower',
	walkwayWidth >= 600,
	`${Math.round(walkwayWidth)}mm`
)

const BASIN_APPROACH = (() => {
	// Clear floor in front of the vanity, within the vanity's own y band.
	const yTop = Math.max(VANITY_RECT.y, PAN_FRONT)
	const yBottom = VANITY_RECT.y + VANITY_RECT.h
	const frontX = VANITY_RECT.x + VANITY_RECT.w
	const east = BATH.x
	return { width: east - frontX, band: Math.round(yBottom - yTop) }
})()
should(
	'floor in front of the fitted vanity',
	BASIN_APPROACH.width >= 600 && BASIN_APPROACH.band >= 300,
	`${BASIN_APPROACH.width}mm deep, ${BASIN_APPROACH.band}mm of the vanity frontage unobstructed`
)

note(
	'fitted run layout',
	RUNS.map(
		(u) =>
			`${u.key} (${u.length}x${u.depth}) at ${u.orientation === 'left' ? `y ${u.y}` : `x ${u.x}`}`
	).join('  |  ')
)

note(
	'wall-hung pan',
	`${PAN_RECT.w} x ${PAN_RECT.h}mm, projects to y ${PAN_RECT.y + PAN_RECT.h}, no cistern`
)

// The far run is only as long as the units in it — say where it stops.
const farEnd = Math.max(...RUNS.filter((u) => u.orientation === 'far').map((u) => u.x + u.length))
const farSpare = ROOM.width - farEnd
note('far wall run ends at', `x ${farEnd}, leaving ${farSpare}mm of wall`)


// ---------------------------------------------------------------------------
// Door
// ---------------------------------------------------------------------------

const LEAF = DOOR.leaf;
const LINING = (DOOR.openingWidth - LEAF.width - 2 * DOOR.gap) / 2;

must(
	'leaf fits inside the opening',
	LEAF.width + 2 * (LINING + DOOR.gap) === DOOR.openingWidth,
	`${LEAF.width} leaf + 2 x (${LINING} lining + ${DOOR.gap} gap) = ${DOOR.openingWidth}`
)

must(
	'opening height clears the ceiling',
	DOOR.openingHeight <= ROOM.ceiling,
	`${DOOR.openingHeight}mm opening, ${ROOM.ceiling}mm ceiling`
)

must(
	'opening sits within the door wall',
	DOOR.x >= 0 && DOOR.x + DOOR.openingWidth <= NOTCH.x,
	`spans x ${DOOR.x}..${DOOR.x + DOOR.openingWidth}, wall ends at ${NOTCH.x}`
)

// The notch cannot shrink in x: its width is set by the bath, and its wall is
// the continuation of the bath's outer face.
must(
	'notch is at least as wide as the bath',
	NOTCH.width >= BATH.width,
	`notch ${NOTCH.width}mm vs bath ${BATH.width}mm — the notch wall lines up with the bath face`
)

const showerSide = DOOR.x - (SHOWER.x + SHOWER.width)
should(
	'wall return between the shower and the opening',
	showerSide >= 100,
	`${showerSide}mm available for the casing`
)

// ---------------------------------------------------------------------------
// Door swing — evaluated for BOTH hinge sides, so the choice is made on numbers
// ---------------------------------------------------------------------------

const D = ROOM.depth;

function geometryFor(side) {
	const hingeRight = side === 'right';
	const hingePlanX = hingeRight
		? DOOR.x + DOOR.openingWidth - LINING - DOOR.gap
		: DOOR.x + LINING + DOOR.gap;
	const leafFreeEdge = hingePlanX + (hingeRight ? -LEAF.width : LEAF.width);
	// Where the leaf ends up standing when open 90 degrees.
	const openNear = hingePlanX - LEAF.thickness / 2;
	const openFar = hingePlanX + LEAF.thickness / 2;
	return { hingeRight, hingePlanX, leafFreeEdge, openNear, openFar };
}

/** Does a rect intersect the quarter disc swept by the leaf? */
function swingClash(rect, g) {
	const qx0 = g.hingeRight ? rect.x : Math.max(rect.x, g.hingePlanX);
	const qx1 = g.hingeRight ? Math.min(rect.right, g.hingePlanX) : rect.right;
	const qy0 = rect.y;
	const qy1 = Math.min(rect.bottom, D);
	if (qx1 <= qx0 || qy1 <= qy0) return null;

	const cx = Math.max(qx0, Math.min(g.hingePlanX, qx1));
	const cy = Math.max(qy0, Math.min(D, qy1));
	const d = Math.hypot(cx - g.hingePlanX, cy - D);
	return { d, inside: d < LEAF.width - 0.5 };
}

const swings = {}

for (const side of ['right', 'left']) {
	const g = geometryFor(side);
	const blocking = []

	for (const f of FIXTURES) {
		const clash = swingClash(f, g);
		if (clash?.inside) blocking.push(`${f.id} at ${Math.round(clash.d)}mm`)
	}

	const openToNotch = NOTCH.x - g.openFar;
	const openToShower = g.openNear - (SHOWER.x + SHOWER.width);
	// The free edge is the side of the doorway that has no hinge, so it is the
	// one that meets whatever the opening is pushed up against.
	const closedReturn = g.hingeRight
		? g.leafFreeEdge - (SHOWER.x + SHOWER.width)
		: NOTCH.x - g.leafFreeEdge;

	swings[side] = {
		blocking,
		openToNotch: Math.round(openToNotch),
		openToShower: Math.round(openToShower),
		closedReturn: Math.round(closedReturn)
	}
}

const active = swings[DOOR.hinge]

must(
	`configured ${DOOR.hinge} hinge does not swing into a fixture`,
	active.blocking.length === 0,
	active.blocking.length ? active.blocking.join(', ') : `radius ${LEAF.width}mm is clear`
)

// Opening 90 degrees must not drive the leaf into a wall.
const tightest = DOOR.hinge === 'right' ? active.openToNotch : active.openToShower
const tightestWhat = DOOR.hinge === 'right' ? 'notch return wall' : 'shower enclosure'
should(
	`open leaf clears the ${tightestWhat}`,
	tightest >= 50,
	`${tightest}mm when fully open, ${DOOR.hinge} hinge`
)

{
	const g = geometryFor(DOOR.hinge)
	const a = Math.min(g.hingePlanX, g.leafFreeEdge)
	const b = Math.max(g.hingePlanX, g.leafFreeEdge)
	note(
		'leaf when closed',
		`occupies x ${Math.round(a)}..${Math.round(b)} (${Math.round(b - a)}mm wide, ` +
			`thickness ${LEAF.thickness}mm), hanging in a ${DOOR.openingWidth}mm opening at ` +
			`x ${DOOR.x}..${DOOR.x + DOOR.openingWidth}`
	)
}

note(
	'hinge option — right',
	`opens toward the notch wall: ${swings.right.openToNotch}mm clear when open, ` +
		`free edge ${swings.right.closedReturn}mm from the shower when closed, ` +
		`swing blocked by ${swings.right.blocking.join(', ') || 'nothing'}`
)

note(
	'hinge option — left',
	`opens toward the shower: ${swings.left.openToShower}mm clear when open, ` +
		`free edge ${swings.left.closedReturn}mm from the notch when closed, ` +
		`swing blocked by ${swings.left.blocking.join(', ') || 'nothing'}`
)

// Window 1 vs the soil stack boxing, which is full height in the corner.
for (const w of WINDOWS) {
	const stackOverlap = Math.max(0, STACK.width - w.x)
	if (stackOverlap > 0) {
		must(
			`soil stack boxing does not obscure window "${w.id}"`,
			false,
			`${stackOverlap}mm of the window's left edge is behind a full-height boxing`,
		)
	}
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

const icon = { ok: '  ok  ', warn: ' warn ', fail: ' FAIL ', info: ' info ' }
const colour = {
	ok: '\x1b[32m',
	warn: '\x1b[33m',
	fail: '\x1b[31m',
	info: '\x1b[36m',
}
const dim = '\x1b[2m'
const reset = '\x1b[0m'

const width = Math.max(...results.map((r) => r.label.length))
for (const r of results) {
	const head = `${colour[r.level]}${icon[r.level]}${reset}`
	const detail = r.detail ? `${dim}${r.detail}${reset}` : ''
	console.log(`${head} ${r.label.padEnd(width)}  ${detail}`)
}

const counts = results.reduce((acc, r) => ({ ...acc, [r.level]: (acc[r.level] ?? 0) + 1 }), {})
console.log(
	`\n${counts.ok ?? 0} ok, ${counts.info ?? 0} info, ${counts.warn ?? 0} warnings, ${counts.fail ?? 0} failures`
)

process.exit(counts.fail > 0 ? 1 : 0)
