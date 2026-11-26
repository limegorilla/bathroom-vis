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
// Openings
// ---------------------------------------------------------------------------

must(
	'door opening sits within the door wall',
	DOOR.x >= 0 && DOOR.x + DOOR.width <= NOTCH.x,
	`spans x ${DOOR.x}..${DOOR.x + DOOR.width}, wall ends at ${NOTCH.x}`,
)

must(
	'door opening clears the ceiling',
	DOOR.height <= ROOM.ceiling,
	`${DOOR.height}mm opening`,
)

const doorRightJambToNotch = NOTCH.x - (DOOR.x + DOOR.width)
should(
	'usable wall between the door jamb and the notch corner',
	doorRightJambToNotch >= 300,
	`${doorRightJambToNotch}mm — too narrow for a door lining plus anything useful`,
)

const showerToDoorJamb = SHOWER.x + SHOWER.width - DOOR.x
should(
	'wall return beside the door on the shower side',
	showerToDoorJamb < 0,
	`${showerToDoorJamb}mm — the shower enclosure is flush with the door opening`,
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

const wcFrontToShower = SHOWER.y - (WC.y + WC.depth)
should(
	'circulation past the front of the WC',
	wcFrontToShower >= 600,
	`${wcFrontToShower}mm between the WC and the shower`,
)

const vanityToWc = WC.x - (VANITY.x + VANITY.depth)
should('standing room at the basin', vanityToWc >= 600, `${vanityToWc}mm`)

// ---------------------------------------------------------------------------
// Door swing
// ---------------------------------------------------------------------------

const SWING_R = DOOR.width
const hingeX = DOOR.hinge === 'right' ? DOOR.x + DOOR.width : DOOR.x
const hingeY = ROOM.depth

/**
 * Does a rect intersect the quarter disc swept by the door leaf?
 *
 * Clip the rect to the quadrant's bounding box first, then measure to the
 * hinge. If the closest point is inside the radius, the leaf hits it.
 */
function swingClash(rect) {
	const qx0 = Math.min(rect.x, hingeX)
	const qx1 = Math.min(rect.right, hingeX)
	const qy0 = rect.y
	const qy1 = Math.min(rect.bottom, hingeY)
	if (qx1 <= qx0 || qy1 <= qy0) return null

	const cx = Math.max(qx0, Math.min(hingeX, qx1))
	const cy = Math.max(qy0, Math.min(hingeY, qy1))
	const d = Math.hypot(cx - hingeX, cy - hingeY)
	return { d, inside: d < SWING_R - 0.5 }
}

note(
	'door hinge',
	`${DOOR.hinge} jamb at x=${hingeX}, swinging ${DOOR.opensInward ? 'inward' : 'outward'}, radius ${SWING_R}mm`
)

for (const f of FIXTURES) {
	const clash = swingClash(f)
	if (!clash) continue
	must(
		`door swing clears ${f.id}`,
		!clash.inside,
		`closest approach ${Math.round(clash.d)}mm vs ${SWING_R}mm radius`
	)
}

// The leaf, standing wide open at 90°, occupies a band from the hinge across
// the room. Near-side face is what matters for walking past it.
const openLeafX = hingeX - SWING_R
const openLeafToNotch = NOTCH.x - (hingeX + DOOR.leafThickness / 2)
should(
	'an open door does not jam against the notch wall',
	openLeafToNotch >= 300,
	`${Math.round(openLeafToNotch)}mm from the notch return wall when fully open`
)

// Closed, the leaf's free edge meets whatever is beside the opening.
const closedFreeEdge = DOOR.hinge === 'right' ? DOOR.x : DOOR.x + DOOR.width
const stackEdge = SHOWER.x + SHOWER.width
should(
	'wall return between the closed door and the shower',
	Math.abs(closedFreeEdge - stackEdge) > 60,
	`${Math.round(closedFreeEdge - stackEdge)}mm — the leaf's free edge meets the shower enclosure`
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
