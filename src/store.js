import { KINDS, isPlace } from './reports.js';

const KEY = 'reportit.v2';

/** Reads what is saved. Anything damaged is left out instead of breaking the page. */
export function load(storage) {
  try {
    const saved = JSON.parse(storage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter(isReport) : [];
  } catch {
    return [];
  }
}

function isReport(r) {
  return (
    r !== null && typeof r === 'object' && typeof r.id === 'string' && Object.hasOwn(KINDS, r.kind ?? '') &&
    typeof r.text === 'string' && isPlace(r) && Number.isFinite(r.created) && Number.isInteger(r.seen) &&
    (r.fixed === null || Number.isFinite(r.fixed)) &&
    (r.photo === null || (typeof r.photo === 'string' && r.photo.startsWith('data:image/jpeg;base64,')))
  );
}

/**
 * Saves the reports. A browser gives a site about 5 MB, and photos fill it.
 * When it is full, the photo of the report being saved is given up before the report is.
 * Answers with what was saved, or null when even that failed.
 */
export function save(storage, reports, newestId) {
  if (write(storage, reports)) return { reports, photoLost: false };
  const lighter = reports.map((r) => (r.id === newestId ? { ...r, photo: null } : r));
  if (reports.some((r) => r.id === newestId && r.photo) && write(storage, lighter)) {
    return { reports: lighter, photoLost: true };
  }
  return null;
}

function write(storage, reports) {
  try {
    storage.setItem(KEY, JSON.stringify(reports));
    return true;
  } catch {
    return false;
  }
}
