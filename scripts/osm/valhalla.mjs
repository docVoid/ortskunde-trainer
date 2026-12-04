import { decodePolyline6, turnAngle, bearing } from "./geometry.mjs";
import { valhallaRoute } from "./network.mjs";

const MANEUVER_AS_OSRM = {
  7: ["new name", "straight"],
  8: ["continue", "straight"],
  9: ["turn", "slight right"],
  10: ["turn", "right"],
  11: ["turn", "sharp right"],
  12: ["turn", "uturn"],
  13: ["turn", "uturn"],
  14: ["turn", "sharp left"],
  15: ["turn", "left"],
  16: ["turn", "slight left"],
  17: ["on ramp", "straight"],
  18: ["off ramp", "slight right"],
  19: ["off ramp", "slight left"],
  20: ["off ramp", "slight right"],
  21: ["off ramp", "slight left"],
  22: ["fork", "straight"],
  23: ["fork", "slight right"],
  24: ["fork", "slight left"],
  25: ["merge", "straight"],
  37: ["merge", "slight right"],
  38: ["merge", "slight left"],
};
const is = {
  depart: (kind) => kind >= 1 && kind <= 3,
  arrive: (kind) => kind >= 4 && kind <= 6,
  roundaboutEntry: (kind) => kind === 26,
  roundaboutExit: (kind) => kind === 27,
};
const ROAD_NUMBER = /^(A|B|L|K|St)\s?\d+/;

const WALKING_OPTIONS = {
  step_penalty: 3600,
  walkway_factor: 4,
  sidewalk_factor: 4,
  driveway_factor: 2,
  alley_factor: 1,
  use_ferry: 0,
};
const TARGET_REACHED_METERS = 25;
const TURN_FROM_DEGREES = 30;
const UTURN_FROM_DEGREES = 160;

function maneuverKind(maneuverList, nextManeuver) {
  if (is.depart(maneuverList.type)) return { kind: "depart" };
  if (is.arrive(maneuverList.type)) return { kind: "arrive" };
  if (is.roundaboutEntry(maneuverList.type)) {
    const withExit = nextManeuver && is.roundaboutExit(nextManeuver.type);
    return { kind: "roundabout", exit: maneuverList.roundabout_exit_count, exitManeuver: withExit ? nextManeuver : null };
  }
  const [kind, modifier] = MANEUVER_AS_OSRM[maneuverList.type] ?? ["turn", "straight"];
  return { kind, modifier };
}

export function valhallaToOsrm(answer) {
  const leg = answer?.trip?.legs?.[0];
  if (!leg) return null;
  const form = decodePolyline6(leg.shape);
  const roadNumbers = (names) => names.filter((n) => ROAD_NUMBER.test(n));
  const name = (names) => names.find((n) => !ROAD_NUMBER.test(n)) ?? "";
  const osrmSteps = [];
  const maneuverList = leg.maneuvers;
  for (let i = 0; i < maneuverList.length; i++) {
    const m = maneuverList[i];
    const { kind, modifier, exit, exitManeuver } = maneuverKind(m, maneuverList[i + 1]);
    const names = exitManeuver?.street_names ?? m.street_names ?? m.begin_street_names ?? [];
    const end = exitManeuver?.end_shape_index ?? m.end_shape_index;
    if (exitManeuver) i++;
    const b = m.begin_shape_index;
    const before = b > 0 ? bearing(form[b - 1], form[b]) : 0;
    const after = b + 1 < form.length ? bearing(form[b], form[b + 1]) : before;
    osrmSteps.push({
      name: name(names),
      ref: roadNumbers(names).join(";") || undefined,
      distance: (m.length ?? 0) * 1000,
      geometry: { coordinates: form.slice(b, end + 1) },
      maneuver: { type: kind, modifier, bearing_before: before, bearing_after: after, location: form[b], ...(exit ? { exit } : {}) },
    });
  }
  return { distance: answer.trip.summary.length * 1000, legs: [{ steps: osrmSteps }], geometry: { coordinates: form } };
}

function roughMeters(a, b) {
  return Math.hypot((a[0] - b[0]) * 74000, (a[1] - b[1]) * 111000);
}

function turnModifier(angle) {
  if (Math.abs(angle) > UTURN_FROM_DEGREES) return "uturn";
  if (angle > TURN_FROM_DEGREES) return "right";
  if (angle < -TURN_FROM_DEGREES) return "left";
  return "straight";
}

export async function appendPedestrianZone(route, target) {
  const osrmSteps = route.legs.flatMap((l) => l.steps);
  const end = route.geometry?.coordinates?.at(-1) ?? osrmSteps.at(-1)?.maneuver.location;
  if (!end || roughMeters(end, target) < TARGET_REACHED_METERS) return null;
  const walk = valhallaToOsrm(await valhallaRoute(end, target, undefined, { cost: "pedestrian", options: WALKING_OPTIONS }));
  if (!walk) return null;
  const walkSteps = walk.legs[0].steps.filter((x) => x.maneuver.type !== "arrive");
  if (!walkSteps.length) return null;
  const carGeometry = osrmSteps.flatMap((x) => x.geometry?.coordinates ?? []);
  const before = carGeometry.length > 1 ? bearing(carGeometry.at(-2), carGeometry.at(-1)) : osrmSteps.at(-1).maneuver.bearing_before;
  const walkGeometry = walkSteps[0].geometry.coordinates;
  const after = walkGeometry.length > 1 ? bearing(walkGeometry[0], walkGeometry[1]) : before;
  const turnIn = {
    ...walkSteps[0],
    maneuver: { ...walkSteps[0].maneuver, type: "turn", modifier: turnModifier(turnAngle(before, after)), bearing_before: before, bearing_after: after },
  };
  const lastStep = walk.legs[0].steps.at(-1);
  const arrive = { ...lastStep, maneuver: { ...lastStep.maneuver, type: "arrive" } };
  return {
    ...route,
    distance: (route.distance ?? 0) + walk.distance,
    legs: [{ steps: [...osrmSteps.filter((x) => x.maneuver.type !== "arrive"), turnIn, ...walkSteps.slice(1), arrive] }],
    geometry: { coordinates: [...(route.geometry?.coordinates ?? []), ...walk.geometry.coordinates] },
    pedestrianZone: Math.round(walk.distance),
  };
}
