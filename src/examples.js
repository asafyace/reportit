// Made up reports around a public square, so the page can be tried without a walk outside.
const HOUR = 3600e3;
const list = [
  ['pothole', 'Deep, right in the bike lane.', 32.07782, 34.77465, 30, 4],
  ['light', 'Dark for the whole crossing.', 32.07611, 34.77296, 50, 2],
  ['leak', '', 32.07921, 34.77238, 3, 1],
  ['tree', 'Blocks half the pavement after the storm.', 32.07512, 34.77551, 20, 3],
  ['rubbish', 'Boxes next to the bin, cleared.', 32.07705, 34.77118, 90, 1, 12],
];

export const examples = (now) =>
  list.map(([kind, text, lat, lng, hours, seen, fixedHours], i) => ({
    id: `example-${i + 1}`,
    kind, text, lat, lng, seen,
    photo: null,
    created: now - hours * HOUR,
    fixed: fixedHours ? now - fixedHours * HOUR : null,
  }));
