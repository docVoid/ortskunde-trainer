const METERS_PER_DEGREE_LATITUDE = 110540;
const METERS_PER_DEGREE_LONGITUDE_AT_EQUATOR = 111320;
const COORDINATE_PRECISION = 1e5;

export function roundCoordinate(x) {
  return Math.round(x * COORDINATE_PRECISION) / COORDINATE_PRECISION;
}

export function bearing(a, b) {
  const rad = Math.PI / 180;
  const y = Math.sin((b[0] - a[0]) * rad) * Math.cos(b[1] * rad);
  const x = Math.cos(a[1] * rad) * Math.sin(b[1] * rad) - Math.sin(a[1] * rad) * Math.cos(b[1] * rad) * Math.cos((b[0] - a[0]) * rad);
  return (Math.atan2(y, x) / rad + 360) % 360;
}

export function turnAngle(a, b) {
  let w = b - a;
  while (w > 180) w -= 360;
  while (w < -180) w += 360;
  return w;
}

function toMeterPlane(p, referenceLatitude) {
  const kx = METERS_PER_DEGREE_LONGITUDE_AT_EQUATOR * Math.cos((referenceLatitude * Math.PI) / 180);
  return [p[0] * kx, p[1] * METERS_PER_DEGREE_LATITUDE];
}

export function metersBetween(a, b) {
  const [ax, ay] = toMeterPlane(a, a[1]);
  const [bx, by] = toMeterPlane(b, a[1]);
  return Math.hypot(ax - bx, ay - by);
}

export function distanceToSegment(p, a, b) {
  const [P, A, B] = [p, a, b].map((q) => toMeterPlane(q, p[1]));
  const dx = B[0] - A[0];
  const dy = B[1] - A[1];
  const l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / l)) : 0;
  return Math.hypot(P[0] - A[0] - t * dx, P[1] - A[1] - t * dy);
}

export function densify(line, spacingMeters = 8) {
  const out = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const n = Math.max(1, Math.ceil(metersBetween(a, b) / spacingMeters));
    for (let k = 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}

function samePoint(p, q) {
  return p[0] === q[0] && p[1] === q[1];
}

function joinLine(line, others) {
  if (samePoint(line.at(-1), others[0])) return [...line, ...others.slice(1)];
  if (samePoint(line.at(-1), others.at(-1))) return [...line, ...[...others].reverse().slice(1)];
  if (samePoint(line[0], others.at(-1))) return [...others, ...line.slice(1)];
  if (samePoint(line[0], others[0])) return [...[...others].reverse(), ...line.slice(1)];
  return null;
}

function joinLines(lines) {
  const rest = lines.map((l) => [...l]);
  const done = [];
  while (rest.length) {
    let currentRun = rest.shift();
    let index;
    while ((index = rest.findIndex((l) => joinLine(currentRun, l))) >= 0) {
      currentRun = joinLine(currentRun, rest[index]);
      rest.splice(index, 1);
    }
    done.push(currentRun);
  }
  return done;
}

export function waysToGeometry(elements) {
  const lines = elements
    .filter((e) => e.type === "way" && e.geometry)
    .map((e) => e.geometry.map((p) => [roundCoordinate(p.lon), roundCoordinate(p.lat)]));
  if (lines.length === 0) return null;
  if (lines.length === 1) return { type: "LineString", coordinates: lines[0] };
  return { type: "MultiLineString", coordinates: joinLines(lines) };
}

function allPoints(geo) {
  if (geo.type === "LineString") return geo.coordinates;
  if (geo.type === "MultiLineString") return geo.coordinates.flat();
  return [geo.coordinates];
}

export function pointOnLine(geo) {
  const pts = allPoints(geo);
  const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const distanceToCenter = (p) => (p[0] - mx) ** 2 + (p[1] - my) ** 2;
  return pts.reduce((best, p) => (distanceToCenter(p) < distanceToCenter(best) ? p : best), pts[0]);
}

export function decodePolyline6(text) {
  const pts = [];
  let i = 0;
  let lat = 0;
  let lon = 0;
  const nextNumber = () => {
    let bitShift = 0;
    let value = 0;
    let byte;
    do {
      byte = text.charCodeAt(i++) - 63;
      value |= (byte & 0x1f) << bitShift;
      bitShift += 5;
    } while (byte >= 0x20);
    return value & 1 ? ~(value >> 1) : value >> 1;
  };
  while (i < text.length) {
    lat += nextNumber();
    lon += nextNumber();
    pts.push([lon / 1e6, lat / 1e6]);
  }
  return pts;
}
