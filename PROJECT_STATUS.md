# Project status

Working checklist for the portfolio rebuild (28 and 29 December 2026). Read this
first when picking the work back up.

## Decisions

- Rebuilt in place in this repository. Every public URL from the old site still works.
- Content facts come from the résumés, the public repositories and the live sites.
  Anything without evidence is left out of the code, not hidden behind a flag, because
  hidden entries still reach the browser bundle.
- Identity: a data lakehouse, taken literally. A glass house on a lake, whose three floors
  are PyLake's Bronze, Silver and Gold. You can go inside. DESIGN_SYSTEM.md explains it, and
  "The redesign" below says how it came about.
- The home page paints its opening view first and lays out the rest right after. That's the
  `data-opening` mark in `src/lib/preferences.ts` and `base.css`. In the hero the words come
  before the picture in the code, because they decide how tall it is.
- No GSAP, no Lenis, no shadcn CLI. CSS scroll-driven animation and a small amount of
  Motion cover the brief without hijacking native scrolling.
- TypeScript is held at 6.0 and ESLint at 9 because `eslint-config-next` 16.5 needs them.
- Ads and the consent question appear only when both a publisher ID and an ad unit exist.
- One stylesheet serves every public page. Splitting it per page made browsers warn about
  prefetched styles that weren't used. Only the admin has its own.
- The first screenshot of a case study loads in both themes at once. A hint for the right
  theme alone makes Firefox print a warning.
- The contact form checks its fields when it's sent, not when you leave one. An error that
  appears mid-click moves the button away from the pointer.

## Checklist

### 1. Discovery
- [x] Audit repository, résumés, public repositories and live project sites
- [x] Verify every external link
- [x] Upgrade dependencies (Next 16.5, React 19.3, Tailwind 4.3)

### 2. Creative direction
- [x] Concept, palette, type and layout
- [x] Tokens, fonts, logo, icons

### 3. Core
- [x] Data modules: profile, projects, experience, skills, certifications
- [x] Nine case studies
- [x] Layout: nav, footer, theme and motion switches
- [x] Home, /projects, /about, /contact, legal pages, 404, error pages

### 4. Advanced
- [x] The live world: lake, house and jetty, with still pictures as its fallback
- [x] Command palette
- [x] Ask Gaurav assistant with local fallback
- [x] Engineer Mode
- [x] Recruiter Mode
- [x] Blog and RSS
- [x] Contact API
- [x] Admin, with signed sessions

### 5. Production readiness
- [x] SEO: metadata, JSON-LD, sitemap, robots, OG images, manifest, icons
- [x] Security headers, CSP, rate limits, env validation
- [x] Unit tests (`npm test`)
- [x] Typecheck and lint
- [x] Production build after the last changes, with the bundle checked for leaks
- [x] Browser tests (`npm run test:e2e`) and axe in both themes
- [x] Loading speed and layout shift, see "Measured" below
- [x] `.env.example`, README, DEPLOYMENT, CONTENT_GUIDE, DESIGN_SYSTEM

### 6. Final review
- [x] Admin checked in a real browser
- [x] Print layout of /hire
- [x] Screenshots at every target width in both themes
- [x] Critique and refinement passes
- [x] Final desktop, tablet and phone screenshots in `docs/screenshots/`

## The redesign

It came in two steps. Text, facts, addresses and functions carried over both times, and so did
the accessibility rules.

### 28 December: the lakehouse

It replaced this rebuild's first look later the same day.

| Before | Now |
| --- | --- |
| A 3D drawing of stacked boxes in the hero, made with three.js | A house on a lake, rendered in this repository |
| Black pages with blue accents, Geist with an italic serif | Night or morning on the lake, one lamp colour, Special Gothic |
| The main projects shared one black background | Each is a full-width room in the colours of its product |
| Skills as rows of chips, joined to projects by lines | The front of the house. Pick a project and its windows light up |
| A form on black | The same house, seen from the far shore |

"How I like to work" moved from the home page to `/about`. PyLake's feature list is on its case
study only.

### 29 December: inside the house

Gaurav picked ten portfolios as the bar. This is what each of them is known for, and what it
became here. Nothing was copied.

| Known for | Here |
| --- | --- |
| Active Theory and Lusion: one 3D world you move through | Scrolling takes the camera over the lake, into Bronze, up through Silver and Gold and out over the water (`Voyage`) |
| Dennis Snellenberg: page changes, giant names, buttons with some pull | A page opens like a door from the link you pressed (`Doorway`). Project names are as wide as the room. The main buttons lean towards the pointer (`Handles`) |
| Obys: type that moves | Headings open as you reach them (`Lines`), and the name at the end stretches to the full width (`SignName`) |
| Robby Leonardi: a résumé you play | A walk along the jetty, one lamp for each stop, with the arrow keys too. A list is one press away (`Walk`) |
| Rauno Freiberg: small instruments | The lift says which floor you're on, and the lamps how far you've walked |
| Midudev: colour as identity | Each room keeps the colours of its product, also on its own page and in the lists |
| Emil Kowalski and Paco Coursey: restraint | Short timings, a command palette that is simply there, and nothing fades in just because it can |
| Lee Robinson: fast, with the words first | Words and a still picture come first, the live world after that. There's no loading screen |

Left out on purpose: loading screens, taking over the scroll, hiding the pointer, sound that plays
by itself, and text that exists only in a picture.

### What changed in the code

- Removed: `components/three/`, `skills/SkillLineage`, `about/BioText`, `motion/Magnetic`,
  `motion/PointerField`, `ui/Accent`, `styles/engine.css`, `styles/sections.css`, two Geist files
  for share images, and the packages `three`, `@react-three/fiber`, `@react-three/drei` and
  `@types/three`.
- Added: `components/world/`, `components/voyage/`, `experience/Walk`, `motion/Doorway`,
  `motion/Handles`, `motion/Lines`, `motion/SignName`, `motion/Swatches`, `sections/Floors`,
  `projects/ProjectName`, `skills/SkillFacade`, `about/Bio`, `styles/lake.css`,
  `styles/voyage.css`, `styles/walk.css`, `public/lakehouse/`, `scripts/lakehouse/`,
  `assets/house/`, `assets/og/`, two Special Gothic files for share images.
- Fixed on the way:
  - In Firefox, Back returns to where you were straight away. It used to land hundreds of
    pixels off, or glide there from the top (`ReturnToPlace.tsx`).
  - The contents list of an article follows a link even when the page can't scroll any further.
  - The first article published after a restart appears in 0.2 seconds instead of six.
  - The GitHub figures are part of the page. They used to arrive a moment later and push the rest
    down, and without JavaScript they never came.

### The earlier versions

Both are kept in Gaurav's own copy of this repository, as commits without a branch. A normal
`git push` doesn't send them, so a fresh clone doesn't have them. They hold every file git can
see, so not `.env.local`.

| Version | Name |
| --- | --- |
| Before the redesign | `refs/backup/before-ui-redesign` |
| The lakehouse, before you could go inside | `refs/backup/lakehouse-v1` |

To look at one, open it in a folder next to this one. Nothing here is touched:

```bash
git worktree add ../portfolio-earlier refs/backup/lakehouse-v1
cd ../portfolio-earlier
npm install
npm run dev
```

To go on from one of them instead, commit what is here first, then start a branch from it, for
example with `git switch -c earlier-look refs/backup/lakehouse-v1`, and run `npm install`.

## Measured

On the production build, on this computer, in Chromium. A slow phone here is a 390 px screen
with the processor slowed four times and a 1.6 Mbps connection. The times are medians.

| Page | First paint | Blocked time | Downloaded |
| --- | --- | --- | --- |
| Home, slow phone | 1.4 s | 0.6 s | 751 KB |
| PyLake, slow phone | 1.7 s | 0.5 s | 634 KB |
| Projects, slow phone | 1.2 s | 0.4 s | 446 KB |
| About, slow phone | 1.3 s | 0.4 s | 397 KB |
| An article, slow phone | 1.2 s | 0.4 s | 399 KB |
| Home, desktop | 0.2 s | 0.2 s | 986 KB |

- On the phone the largest item paints together with the first one, on each of these pages.
- Nothing moved while loading. With fonts held back for 1.5 seconds, the worst of 60 screens
  scored 0.026, where anything under 0.1 counts as good.
- On this computer, with integrated graphics, the live world is there about 4 seconds after the
  page opens. Until then the still picture shows the same view. When a device can't keep up, the
  world is drawn at a smaller size.
- The palest text reaches 4.55:1, measured on the pixels behind it on every kind of page, in
  both themes.
- The browser tests also ran in Firefox 162, which looks the same and runs the live world. Eight
  of 90 still fail there, none because of the site. Five need Chromium: they print a PDF, read the
  clipboard or expect a browser without a graphics card. Three count a note as an error that
  Firefox prints when a page is left while the pages behind its links are still being fetched ahead.

## Left for Gaurav

- [ ] Read the first-person text, and change what doesn't sound right
- [ ] Read the seven article drafts. They aren't in the repository yet, see CONTENT_GUIDE.md
- [ ] Try the site on an iPhone. Safari couldn't be tested here, Chrome and Firefox were
- [ ] Add the keys you want from `.env.example`, starting with the contact form
- [ ] Release it: DEPLOYMENT.md, "Before the first release"
