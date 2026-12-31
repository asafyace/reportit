import { KINDS, ago, asMessage, create, duplicateOf, inOrder, problems, remove, seeAgain, setFixed, times } from './reports.js';
import { examples } from './examples.js';
import { createMap } from './map.js';
import { load, save } from './store.js';
import { shrink } from './photo.js';

const $ = (id) => document.getElementById(id);
const form = $('form');

let reports = load(localStorage);
let selected = null;
let place = null;
let photo = null;

const map = createMap($('map'), {
  onPick(point) {
    place = point;
    $('place').textContent = `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`;
    hint('place', '');
  },
  onOpen: open,
});

for (const [kind, label] of Object.entries(KINDS)) {
  const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'kind', value: kind });
  const chip = document.createElement('label');
  chip.className = `chip kind-${kind}`;
  chip.append(input, make('span', label));
  $('kinds').append(chip);
}

function make(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function button(label, action, className) {
  const element = make('button', label, className);
  element.type = 'button';
  element.addEventListener('click', action);
  return element;
}

function say(text) {
  $('status').textContent = text;
}

function hint(field, text) {
  const element = $(`${field}-problem`);
  element.textContent = text;
  element.hidden = !text;
}

function keep(next, newestId) {
  const saved = save(localStorage, next, newestId);
  if (!saved) {
    say('This browser has no room left. Delete an old report and try again.');
    return false;
  }
  reports = saved.reports;
  draw();
  return saved;
}

function draw() {
  const now = Date.now();
  const list = $('list');
  list.replaceChildren(...inOrder(reports).map((report) => row(report, now)));
  const open = reports.filter((r) => !r.fixed).length;
  $('count').textContent = reports.length ? `${open} open, ${reports.length - open} fixed` : '';
  $('empty').hidden = reports.length > 0;
  map.show(reports, selected);
}

function row(report, now) {
  const item = make('li', '', `report kind-${report.kind}`);
  item.classList.toggle('fixed', Boolean(report.fixed));
  const head = button('', () => open(report.id === selected ? null : report.id), 'head');
  head.setAttribute('aria-expanded', String(report.id === selected));
  head.append(make('span', '', 'dot'), make('strong', KINDS[report.kind]));
  const when = report.fixed ? `fixed ${ago(report.fixed, now)}` : ago(report.created, now);
  head.append(make('span', report.seen > 1 ? `${when}, seen ${times(report.seen)}` : when, 'when'));
  item.append(head);
  if (report.text) item.append(make('p', report.text));
  if (report.id !== selected) return item;

  if (report.photo) item.append(Object.assign(make('img'), { src: report.photo, alt: `Photo of the ${KINDS[report.kind].toLowerCase()}` }));
  const actions = make('div', '', 'actions');
  actions.append(
    button('Copy for the city', () => copy(report), 'quiet'),
    button(report.fixed ? 'Open again' : 'Mark as fixed', () => keep(setFixed(reports, report.id, report.fixed ? null : Date.now())), 'quiet'),
    button('Delete', () => {
      selected = null;
      if (keep(remove(reports, report.id))) say(`${KINDS[report.kind]} deleted.`);
    }, 'quiet danger'),
  );
  item.append(actions);
  return item;
}

async function copy(report) {
  try {
    await navigator.clipboard.writeText(asMessage(report));
    say('Copied. Paste it into a mail or the form on your city’s site.');
  } catch {
    say('The browser didn’t allow copying.');
  }
}

function open(id) {
  selected = id;
  draw();
  const report = reports.find((r) => r.id === id);
  if (!report) return;
  if (form.hidden) map.goTo(report);
  document.querySelector('.head[aria-expanded="true"]')?.scrollIntoView({ block: 'nearest' });
}

function startReport() {
  document.body.classList.add('reporting');
  form.hidden = false;
  $('browse').hidden = true;
  selected = null;
  map.resized();
  draw();
  map.startDraft();
  say('');
  $('form-title').focus();
}

function endReport() {
  document.body.classList.remove('reporting');
  form.hidden = true;
  $('browse').hidden = false;
  form.reset();
  photo = null;
  $('preview').hidden = true;
  for (const field of ['kind', 'text', 'place', 'photo']) hint(field, '');
  map.endDraft();
  map.resized();
  $('start').focus();
}

$('start').addEventListener('click', startReport);
$('cancel').addEventListener('click', endReport);

$('examples').addEventListener('click', () => {
  if (keep([...reports, ...examples(Date.now())])) map.fitAll(reports);
});

$('locate').addEventListener('click', () => {
  if (!navigator.geolocation) return hint('place', 'This browser can’t tell where you are. Drag the pin instead.');
  $('locate').disabled = true;
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      $('locate').disabled = false;
      if (!form.hidden) map.moveDraft({ lat: coords.latitude, lng: coords.longitude });
    },
    () => {
      $('locate').disabled = false;
      hint('place', 'I couldn’t get your location. Drag the pin instead.');
    },
    { enableHighAccuracy: true, timeout: 10000 },
  );
});

$('photo').addEventListener('change', async (event) => {
  const [file] = event.target.files;
  photo = null;
  $('preview').hidden = true;
  hint('photo', '');
  if (!file) return;
  try {
    photo = await shrink(file);
    $('preview').src = photo;
    $('preview').hidden = false;
  } catch {
    event.target.value = '';
    hint('photo', 'That file isn’t a picture this browser can open.');
  }
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const input = { kind: form.elements.kind.value, text: form.elements.text.value, photo, ...place };
  const found = problems(input);
  for (const field of ['kind', 'text', 'place']) hint(field, found[field] ?? '');
  if (found.kind) return $('kinds').querySelector('input').focus();
  if (found.text) return form.elements.text.focus();
  if (found.place) return;

  const twin = duplicateOf(input, reports);
  if (!twin) return finish(input);
  const { report, distance } = twin;
  $('twin-text').textContent =
    `A ${KINDS[report.kind].toLowerCase()} was reported ${Math.max(1, Math.round(distance))} metres from your pin, ${ago(report.created, Date.now())}.`;
  $('twin-note').textContent = report.text;
  $('twin').returnValue = '';
  $('twin').showModal();
  $('twin').onclose = () => {
    if ($('twin').returnValue === 'same') {
      if (!keep(seeAgain(reports, report.id))) return;
      endReport();
      open(report.id);
      say('Counted. More people seeing it moves it up the list.');
    } else if ($('twin').returnValue === 'different') finish(input);
  };
});

function finish(input) {
  const report = create(input, { id: crypto.randomUUID(), now: Date.now() });
  const saved = keep([...reports, report], report.id);
  if (!saved) return;
  endReport();
  open(report.id);
  say(saved.photoLost
    ? 'Saved without the photo, because this browser has no room left.'
    : 'Saved on this device. Copy it for the city to send it.');
}

// Another tab may have changed the list.
addEventListener('storage', () => {
  reports = load(localStorage);
  draw();
});

draw();
if (reports.length) map.fitAll(reports);
