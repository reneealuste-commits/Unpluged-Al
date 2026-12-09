/** Solar position for Tallinn. Spencer / NOAA equations, accurate to about a degree. */

export const TALLINN = { lat: 59.437, lon: 24.753 };

export interface SolarPosition {
  /** Degrees above the horizon. Negative at night. */
  altitudeDeg: number;
  /** Compass bearing of the sun, degrees clockwise from north. */
  azimuthDeg: number;
  /** Hours east of UTC. Estonia is 2 in winter and 3 in summer. */
  tzHours: number;
}

const RAD = Math.PI / 180;

/** Daylight-saving is approximate: 27 March through 25 October. */
export function tallinnTz(dayOfYear: number): number {
  return dayOfYear >= 86 && dayOfYear < 299 ? 3 : 2;
}

export function solarPosition(dayOfYear: number, hour: number, lat = TALLINN.lat, lon = TALLINN.lon): SolarPosition {
  const day = Math.min(365, Math.max(1, dayOfYear));
  const tzHours = tallinnTz(day);
  const gamma = (2 * Math.PI) / 365 * (day - 1 + (hour - 12) / 24);
  const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma) - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
  const timeOffset = eqTime + 4 * lon - 60 * tzHours;
  const trueSolar = hour * 60 + timeOffset;
  const ha = ((trueSolar / 4) - 180) * RAD;
  const latR = lat * RAD;
  const cosZenith = Math.sin(latR) * Math.sin(decl) + Math.cos(latR) * Math.cos(decl) * Math.cos(ha);
  const zenith = Math.acos(Math.max(-1, Math.min(1, cosZenith)));
  const altitudeDeg = 90 - zenith / RAD;
  const azimuth = Math.atan2(
    Math.sin(ha),
    Math.cos(ha) * Math.sin(latR) - Math.tan(decl) * Math.cos(latR),
  );
  return { altitudeDeg, azimuthDeg: (azimuth / RAD + 180 + 360) % 360, tzHours };
}

/** Direction from the house toward the sun. +Z is north, +X is east, Y is up. */
export function sunVector(sun: SolarPosition): [number, number, number] {
  const az = sun.azimuthDeg * RAD;
  const alt = sun.altitudeDeg * RAD;
  const c = Math.cos(alt);
  return [Math.sin(az) * c, Math.sin(alt), Math.cos(az) * c];
}

const OUTWARD: Record<string, { x: number; z: number }> = {
  ees: { x: 0, z: -1 },
  taga: { x: 0, z: 1 },
  vasak: { x: -1, z: 0 },
  parem: { x: 1, z: 0 },
};

export interface LitWindow {
  wall: string;
  widthMm: number;
  heightMm: number;
  sillMm: number;
  /** How far the room extends inward from this wall, mm. */
  depthMm: number;
}

/** Approximate share of the floor with direct sun. 0 at night or on a shaded wall. */
export function litFloorShare(areaM2: number, windows: LitWindow[], sun: SolarPosition, facingDeg: number): number {
  if (sun.altitudeDeg <= 1 || areaM2 <= 0.2) return 0;
  const az = sun.azimuthDeg * RAD;
  const alt = sun.altitudeDeg * RAD;
  const sunH = { x: Math.sin(az), z: Math.cos(az) };
  const theta = (facingDeg - 180) * RAD;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  let share = 0;
  for (const win of windows) {
    const local = OUTWARD[win.wall];
    if (!local) continue;
    const world = {
      x: local.x * cosT + local.z * sinT,
      z: -local.x * sinT + local.z * cosT,
    };
    const into = world.x * sunH.x + world.z * sunH.z;
    if (into <= 0.05) continue;
    const cosBeta = Math.min(1, into);
    const tanAlt = Math.tan(alt);
    if (tanAlt < 0.04) continue;
    const near = (win.sillMm / tanAlt) * cosBeta;
    const far = ((win.sillMm + win.heightMm) / tanAlt) * cosBeta;
    const depth = Math.max(0, Math.min(win.depthMm, far) - Math.min(win.depthMm, near));
    share += (depth * win.widthMm) / 1e6 / areaM2;
  }
  return Math.max(0, Math.min(1, share));
}

const COMPASS = ["põhi", "kirre", "ida", "kagu", "lõuna", "edel", "lääs", "loe"];

export function compassName(deg: number): string {
  const index = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return COMPASS[index];
}

const MONTHS = ["jaanuar", "veebruar", "märts", "aprill", "mai", "juuni", "juuli", "august", "september", "oktoober", "november", "detsember"];

export function dayLabel(dayOfYear: number): string {
  const day = Math.min(365, Math.max(1, Math.round(dayOfYear)));
  const date = new Date(Date.UTC(2026, 0, day));
  return `${date.getUTCDate()}. ${MONTHS[date.getUTCMonth()]}`;
}

export function hourLabel(hour: number): string {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60) % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
