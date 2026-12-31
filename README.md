# ReportIt

[![tests](https://github.com/asafyace/reportit/actions/workflows/test.yml/badge.svg)](https://github.com/asafyace/reportit/actions/workflows/test.yml) [![license: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE) ![node 22+](https://img.shields.io/badge/node-22%2B-339933)

Batel and I wrote the first version as a student project in 2019. In December 2026 it was built again, and the first page is kept in [2019](2019) so you can compare them.

Report a street hazard on a map, and find out if somebody already did.

It is a small before and after of one page: no account, no server, photos stripped of their location, and tests where there were none.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/desktop_dark_list.jpg"><img src="docs/desktop_light_list.jpg" alt="A list of five reports next to a city map. The pothole on top was seen four times and is selected on the map." width="100%"></picture>

## ✨ Technologies

- `JavaScript`
- `HTML and CSS`
- `Leaflet`
- `OpenStreetMap`
- `Node.js`
- `Playwright`

## 🚀 Features

- **Asks before it doubles.** A second pothole within 30 metres of an open one brings up a question. If it's the same one, the first report counts one more person and moves up the list.
- **Cleans the photo.** A phone writes the place and its model into every picture. ReportIt draws the picture again, smaller, so only the pixels stay.
- **Writes the message for you.** One button copies the place, a map link and how many people saw it, ready for a mail or the form of your city.
- **Keeps everything on your device.** There is no account and no server.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/phone_dark_form.jpg"><img src="docs/phone_light_form.jpg" alt="The form on a phone: six kinds of hazard, the place under the pin, a note and a photo" width="320"></picture>

## 📍 The Process

<img src="docs/2019_desktop.jpg" alt="The page from 2019: a blue banner with a logo, and an empty map with an error under it" width="100%">

This is what the first version shows today. What was wrong with it, read again seven years later:

| 2019 | Now |
|---|---|
| The map needed a key, which was in the code and stopped working | OpenStreetMap, no key |
| Refuse to share your location and the map opened in Australia, the place in the example it was copied from | It stays where you are looking, and tells you to drag the pin |
| `succes:` instead of `success:`, so a sent report never got an answer | Every action says what happened |
| You had to give your name, your mail address and a photo | Only what is broken and where |
| The questions page promised an AI that recognises the hazard. No such code is in this repository | It says only what it does |
| No tests | 21 for the logic, 11 in a browser on a desktop and a phone |

Batel and I wrote the first version in the spring of 2019, and both our names are in the history. In December 2026 I asked Claude to build it again, and it wrote the new code, the tests and this text. The old page is unchanged, except that its form and links no longer lead to places that aren't ours any more.

## 🚦 Running the Project

You need Node 22 or newer, and nothing to install:

```bash
git clone https://github.com/asafyace/reportit && cd reportit
npm start
```

Open http://localhost:8080 and press **Show me some examples**.

## How it works

| Look here | For this |
|---|---|
| [src/reports.js](src/reports.js) | Every decision: what is valid, what is near, what comes first |
| [src/store.js](src/store.js) | Saving, and what gives way when the browser is full: the photo, never the report |
| [src/photo.js](src/photo.js) | Making the photo small and clean |
| [src/map.js](src/map.js) | The only file that knows the map |
| [src/app.js](src/app.js) | The page |

There is no framework and no build step. The page is small enough that both would be most of it. [Leaflet](https://leafletjs.com) draws the map and is included in the repository, so the page loads code from nowhere else.

## Tests

```bash
npm test                                          # the logic, nothing to install
npm ci && npx playwright install chromium         # once
npm run e2e                                       # the page in a browser
```

The browser tests fail when the page contacts any address except the map's, and when a report's text is run instead of shown. A photo with a hidden text inside goes in, and the test looks for that text in what is saved.

## Limits

- Reports live in one browser. Two people see each other's reports only if somebody builds the server.
- The map pictures come from OpenStreetMap's public server, which is fine for trying it and not for a busy site.
- "Within 30 metres" is a guess. Nobody measured it on real streets.
- Not tested in Firefox or Safari.

New code: [MIT](LICENSE). Leaflet: [BSD 2-Clause](vendor/leaflet/LICENSE). Map: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
