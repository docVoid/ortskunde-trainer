import { distanceToSegment, turnAngle, bearing, metersBetween, densify } from "./geometry.mjs";

const STRAIGHT_UP_TO_DEGREES = 50;
const ROUNDABOUT_STRAIGHT_UP_TO_DEGREES = 35;
const UTURN_FROM_DEGREES = 160;
const STRUCTURE_SNAP_RADIUS_METERS = 6;
const DENSIFY_STEP_METERS = 8;
const CROSSING_TOLERANCE_DEGREES = 50;
const STRUCTURE_MIN_LENGTH_METERS = 40;
const INTERCHANGE_SNAP_RADIUS_METERS = 250;
const INTERSECTION_RADIUS_METERS = 60;
const DEPART_MIN_LENGTH_METERS = 60;
const ROUNDABOUT_TYPES = ["roundabout", "rotary", "exit roundabout", "roundabout turn"];
const ROAD_NUMBER_ONLY = /^[AB]\s?\d+$/;

function sideFromModifier(modifier) {
  if (modifier?.includes("right")) return "right";
  if (modifier?.includes("left")) return "left";
  return "straight";
}

function directionFromAngle(w, straightUpTo) {
  if (Math.abs(w) > UTURN_FROM_DEGREES) return "uturn";
  if (Math.abs(w) <= straightUpTo) return "straight";
  return w > 0 ? "right" : "left";
}

export function directionFrom(m) {
  if (m.modifier === "uturn") return "uturn";
  const w = turnAngle(m.bearing_before, m.bearing_after);
  if (Math.abs(w) > UTURN_FROM_DEGREES) return "uturn";
  const side = sideFromModifier(m.modifier);
  if (["turn", "end of road", "off ramp", "on ramp"].includes(m.type)) return side;
  if (m.type === "fork") return m.modifier?.startsWith("slight") ? "straight" : side;
  return directionFromAngle(w, STRAIGHT_UP_TO_DEGREES);
}

function roundaboutDirection(m, line) {
  const exitBearing = line.length > 1 ? bearing(line.at(-2), line.at(-1)) : m.bearing_after;
  return directionFromAngle(turnAngle(m.bearing_before, exitBearing), ROUNDABOUT_STRAIGHT_UP_TO_DEGREES);
}

function roundaboutHint(m) {
  if (m.type === "exit roundabout" || m.type === "exit rotary") return undefined;
  return m.exit ? `Kreisverkehr, ${m.exit}. Ausfahrt` : "Kreisverkehr";
}

function crossesStructure(travelBearing, a, b) {
  return Math.abs(Math.abs(turnAngle(travelBearing, bearing(a, b))) - 90) <= CROSSING_TOLERANCE_DEGREES;
}

function metersOnStructure(points, structure) {
  let n = 0;
  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    const travelBearing = bearing(points[i - 1], p);
    const onStructure = structure.lines.some((line) =>
      line.some(
        (b, j) => j > 0 && distanceToSegment(p, line[j - 1], b) < STRUCTURE_SNAP_RADIUS_METERS && !crossesStructure(travelBearing, line[j - 1], b),
      ),
    );
    if (onStructure) n++;
  }
  return n * DENSIFY_STEP_METERS;
}

function isInsideBounds(points, bounds) {
  return !bounds || points.some((p) => p[0] >= bounds[0] && p[0] <= bounds[2] && p[1] >= bounds[1] && p[1] <= bounds[3]);
}

function streetsOfSegment(step, nextStep) {
  return [step.name, ...(step.ref ?? "").split(";"), nextStep?.name, ...(nextStep?.ref ?? "").split(";")]
    .filter(Boolean)
    .map((x) => x.trim());
}

function crossedStructures(step, nextStep, name, structures) {
  const line = step.geometry?.coordinates ?? [];
  if (!structures.length || line.length < 2) return [];
  const points = densify(line, DENSIFY_STEP_METERS);
  const onStreets = streetsOfSegment(step, nextStep);
  const hit = [];
  for (const b of structures) {
    if (b.name === name) continue;
    if (!b.anyStreet && b.streets && !onStreets.some((x) => b.streets.includes(x))) continue;
    if (!isInsideBounds(points, b.bounds)) continue;
    if (metersOnStructure(points, b) < (b.minMeter ?? STRUCTURE_MIN_LENGTH_METERS)) continue;
    const first = points.findIndex((p) =>
      b.lines.some((l) => l.some((q, j) => j > 0 && distanceToSegment(p, l[j - 1], q) < STRUCTURE_SNAP_RADIUS_METERS)),
    );
    hit.push({ b, first });
  }
  return hit
    .sort((x, y) => x.first - y.first)
    .map(({ b }) => b)
    .filter((b) => b.lines.length > 0);
}

function aliasesFromRef(step, name) {
  const aliases = [];
  if (step.ref && step.name) aliases.push(step.ref);
  if (step.ref) aliases.push(step.ref.replace(/\s+/g, ""));
  return [...new Set(aliases)].filter((a) => a !== name);
}

function trunkRoadNumber(step) {
  return (step.ref ?? "")
    .split(";")
    .map((x) => x.trim())
    .find((x) => /^[AB]\s?\d+/.test(x));
}

function interchangeStep(direction, interchange, lastRoadNumber) {
  const roadNumber = lastRoadNumber ? lastRoadNumber.replace(/\s+/g, "") : "";
  return {
    direction,
    label: roadNumber ? `${roadNumber} AS ${interchange.name}` : `AS ${interchange.name}`,
    aliases: [`AS ${interchange.name}`, `Anschlussstelle ${interchange.name}`],
  };
}

function rawSteps(osrmSteps, { structures = [], interchanges = [], intersections = [] }) {
  const steps = [];
  let pendingDirection = null;
  let lastRoadNumber = null;
  let intersectionDirection = null;
  const addStep = (step) => {
    if (steps.at(-1)?.label !== step.label) steps.push(step);
  };
  const alreadyNamed = (label) => steps.some((x) => x.label === label);
  const inIntersection = (pt) => intersections.find((x) => metersBetween(x.point, pt) < (x.radius ?? INTERSECTION_RADIUS_METERS));

  for (let i = 0; i < osrmSteps.length; i++) {
    const s = osrmSteps[i];
    const m = s.maneuver;
    const name = (s.ref && !s.name ? s.ref : s.name)?.trim();
    if (m.type === "arrive") break;
    if (m.type === "depart" && name && (s.distance ?? 0) > DEPART_MIN_LENGTH_METERS) {
      addStep({ direction: "straight", label: name, aliases: [] });
    }
    if (m.type !== "depart") {
      let direction = directionFrom(m);
      let hint;
      const roundabout = ROUNDABOUT_TYPES.includes(m.type);
      const k = inIntersection(m.location);
      if (roundabout) {
        direction = roundaboutDirection(m, s.geometry?.coordinates ?? []);
        hint = roundaboutHint(m);
      }
      if (k) {
        if (!alreadyNamed(k.name)) {
          addStep({ direction: "straight", label: k.name, aliases: k.aliases ?? [], ...(m.exit ? { hint: `${m.exit}. Ausfahrt` } : {}) });
          intersectionDirection = null;
        }
        hint = undefined;
        if (!intersectionDirection && direction !== "straight" && !roundabout) intersectionDirection = direction;
        const nextStep = osrmSteps[i + 1];
        if (nextStep && nextStep.maneuver.type !== "arrive" && inIntersection(nextStep.maneuver.location) === k) continue;
        if (name === k.name) continue;
        if (intersectionDirection) direction = intersectionDirection;
      }
      if (m.type === "off ramp") {
        const interchange = interchanges.find(
          (x) => metersBetween(x.point, m.location) < INTERCHANGE_SNAP_RADIUS_METERS && !/dreieck|kreuz/i.test(x.name),
        );
        if (interchange) {
          addStep(interchangeStep(direction, interchange, lastRoadNumber));
          pendingDirection = null;
          if (!name) continue;
          direction = "straight";
        }
      }
      if (!name) {
        if (direction !== "straight") pendingDirection = direction;
        continue;
      }
      if (pendingDirection && direction === "straight") direction = pendingDirection;
      pendingDirection = null;
      addStep({
        direction,
        label: name,
        aliases: aliasesFromRef(s, name),
        ...(hint ? { hint } : {}),
        trunkRoad: trunkRoadNumber(s) ?? null,
      });
    }
    if (s.ref) lastRoadNumber = s.ref.split(";")[0];
    else if (s.name) lastRoadNumber = null;
    for (const b of crossedStructures(s, osrmSteps[i + 1], name, structures)) {
      if (!alreadyNamed(b.name)) addStep({ direction: "straight", label: b.name, aliases: b.aliases ?? [] });
    }
  }
  return steps;
}

function removeExitAndReentry(steps) {
  const result = [...steps];
  for (let i = result.length - 2; i > 0; i--) {
    const isInterchange = / AS /.test(" " + result[i].label);
    if (isInterchange && result[i - 1].label === result[i + 1].label) result.splice(i, 2);
  }
  return result;
}

function mergeTrunkRoadRuns(steps) {
  const merged = [];
  let run = null;
  for (const x of steps) {
    if (x.trunkRoad === undefined) {
      merged.push(x);
      continue;
    }
    const roadNumber = x.trunkRoad ? x.trunkRoad.replace(/\s+/g, "") : null;
    if (roadNumber && run?.roadNumber === roadNumber) {
      for (const n of [x.label, ...x.aliases]) {
        if (n !== run.row.label && !run.row.aliases.includes(n)) run.row.aliases.push(n);
      }
      if (!ROAD_NUMBER_ONLY.test(x.label) && !run.names.includes(x.label)) run.names.push(x.label);
      continue;
    }
    if (roadNumber) {
      const names = ROAD_NUMBER_ONLY.test(x.label) ? [] : [x.label];
      const row = { ...x, label: roadNumber, aliases: [...new Set([...names, ...x.aliases])].filter((a) => a !== roadNumber) };
      run = { roadNumber, row, names };
      merged.push(row);
    } else {
      run = null;
      merged.push(x);
    }
  }
  return merged;
}

function viaStreetsHint(x) {
  if (!x.trunkRoad || !/^[AB]\d+$/.test(x.label)) return x.hint;
  const names = x.aliases.filter((a) => !/^[ABE]\s?\d+$/.test(a));
  if (!names.length) return x.hint;
  return [`über ${names.join(", ")}`, x.hint].filter(Boolean).join(" · ");
}

function cleanUp(x) {
  const { trunkRoad, hint: _previousHint, ...rest } = x;
  const hint = viaStreetsHint(x);
  return hint === undefined ? rest : { ...rest, hint };
}

export function osrmToSteps(route, extras = {}) {
  const osrmSteps = route.legs.flatMap((l) => l.steps);
  return mergeTrunkRoadRuns(removeExitAndReentry(rawSteps(osrmSteps, extras))).map(cleanUp);
}
