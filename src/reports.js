// Everything that decides something about a report. No page, no map, no storage,
// so all of it can be tested in plain Node.

export const KINDS = {
  pothole: 'Pothole',
  light: 'Broken street light',
  leak: 'Water leak',
  tree: 'Fallen tree',
  rubbish: 'Rubbish',
  other: 'Something else',
};

export const NEAR_METRES = 30;
export const MAX_TEXT = 280;

/** Returns the reasons a report can't be saved, by field. Empty when it can. */
export function problems(input) {
  const found = {};
  if (!Object.hasOwn(KINDS, input.kind ?? '')) found.kind = 'Choose what is wrong.';
  const text = (input.text ?? '').trim();
  if (input.kind === 'other' && !text) found.text = 'Say what it is, so somebody can fix it.';
  if (text.length > MAX_TEXT) found.text = `Keep it under ${MAX_TEXT} characters.`;
  if (!isPlace(input)) found.place = 'Put the pin on the map.';
  return found;
}

export function isPlace({ lat, lng }) {
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

export function create(input, { id, now }) {
  return {
    id,
    kind: input.kind,
    text: (input.text ?? '').trim(),
    lat: round(input.lat),
    lng: round(input.lng),
    photo: input.photo ?? null,
    created: now,
    fixed: null,
    seen: 1,
  };
}

// Five decimals are about a metre. More digits say nothing true about a pothole.
const round = (degrees) => Math.round(degrees * 1e5) / 1e5;

/** Distance in metres along the surface of the earth. */
export function metres(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371008.8 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** The closest open report of the same kind, if one is near enough to be the same thing. */
export function duplicateOf(input, reports) {
  let best = null;
  for (const report of reports) {
    if (report.fixed || report.kind !== input.kind) continue;
    const distance = metres(input, report);
    if (distance <= NEAR_METRES && (!best || distance < best.distance)) best = { report, distance };
  }
  return best;
}

const change = (reports, id, edit) => reports.map((r) => (r.id === id ? { ...r, ...edit(r) } : r));

export const seeAgain = (reports, id) => change(reports, id, (r) => ({ seen: r.seen + 1 }));
export const setFixed = (reports, id, when) => change(reports, id, () => ({ fixed: when }));
export const remove = (reports, id) => reports.filter((r) => r.id !== id);

/** Open ones first, the most seen on top, then the newest. */
export function inOrder(reports) {
  return [...reports].sort(
    (a, b) => Boolean(a.fixed) - Boolean(b.fixed) || b.seen - a.seen || b.created - a.created,
  );
}

/** Plain text that works in a mail, a message or a city's web form. */
export function asMessage(report) {
  const lines = [
    `${KINDS[report.kind]} at ${report.lat.toFixed(5)}, ${report.lng.toFixed(5)}`,
    report.text,
    `Map: https://www.openstreetmap.org/?mlat=${report.lat}&mlon=${report.lng}#map=19/${report.lat}/${report.lng}`,
    `Reported ${new Date(report.created).toISOString().slice(0, 10)}, seen ${times(report.seen)}.`,
  ];
  return lines.filter(Boolean).join('\n');
}

export const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

export function ago(then, now) {
  const minutes = Math.floor((now - then) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}
