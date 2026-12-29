# Design system

For anyone changing how the site looks. The values live in `src/styles/tokens.css`, the shared pieces in `src/styles/components.css`, and Tailwind reads both through `src/app/globals.css`.

## The idea

A data lakehouse, taken literally: a glass house at the edge of a lake. Data arrives over the water and is refined floor by floor. Bronze is the ground floor, Silver the middle, Gold the top. It's how PyLake works, and it decides most design questions.

- **The home page starts with a way through the house.** The camera crosses the lake as you scroll, goes in on the ground floor, takes the lift up and leaves over the water. The eight sample orders from `src/lib/medallion.ts` are in the picture: eight crates in Bronze, five boxes and three crates set aside in Silver, three gold bars at the top.
- **The main projects are its rooms.** Each fills the width of the page and has its own light, taken from the product it shows.
- **The résumé is a walk along the jetty.** Every lamp is a stop, from the first semester to today, and the walk ends at the house.
- **The skills are its front.** Every window is a technology, and choosing a project lights the ones it used.
- **The contact form is the far shore.** The same house, seen from across the water at first light.

Two rules follow from it:

- **Light means something.** The lamp colour marks what is focused, selected, switched on or pressed. It never decorates.
- **Claims sit next to their proof.** Links that don't work, numbers nobody measured and empty sections don't appear.

A new component should have a job. If it's only there to fill space or to move, leave it out.

## Colour

One place at two times of day: dark is night on the lake, light is the morning after. Both use the same token names, so a component written with tokens works in both.

| Token | Night | Morning | Use |
| --- | --- | --- | --- |
| `--bg` | `#080e15` | `#e8eef1` | Page. The picture of the lake fades into it |
| `--bg-2` | `#0c141d` | `#dee6ea` | Footer, panels |
| `--surface`, `-2`, `-3` | `#111b26` … | `#f8fbfc` … | Raised areas |
| `--fg` | `#ecf2f7` | `#0d1b25` | Main text |
| `--fg-2` | `#abbbc9` | `#3b4e5b` | Supporting text |
| `--fg-3` | `#8c9dac` | `#4c5f6b` | Small print, the palest shade allowed for text |
| `--faint` | `#5e7183` | `#7f929e` | Decoration only, never text |
| `--accent` | `#ffcf9c` | `#8a4513` | Lamplight: focus, selection, what's switched on |
| `--solid` | `#ffd9ac` | `#0d1b25` | The one main button in a group |
| `--water` | `#8ecbea` | `#17607f` | Data on the move, in diagrams |
| `--green` | `#74dcb0` | `#0f6645` | Available, live, success |
| `--red` | `#ff9e92` | `#a92a20` | Errors and rejected rows |
| `--bronze`, `--silver`, `--gold` | metals | darker metals | The refining story, and nothing else |

**Rooms.** A main project redefines these same tokens on its `.room`, so everything inside follows without extra rules. The colours are in `src/styles/work.css` under `data-room`. PyLake, RAEW and InvestIQ stay dark at any hour. MedSarthi, a daytime product, has a morning version.

Text reaches at least 4.5:1 against every ground it's used on. The browser tests check this in both themes, but they can't judge text that lies over a picture. If you put words on the lake, measure them yourself.

The theme lives on `<html data-theme>`. A short script sets it before the first paint, which is why there is no flash.

**Gradients and glows.** Browsers build a small graphics program for every new kind of surface, the first time it appears. On a slow laptop that can stop the page for a quarter of a second, right when it starts to move. So:

- At most four stops, with the first at 0% and the last at 100%. Otherwise the browser adds stops of its own.
- See-through colours come from the channel tokens, such as `rgb(var(--bg-rgb) / 60%)` or `rgb(var(--lamp-rgb) / 42%)`. Where you need `color-mix()`, write the gradient `in srgb`.
- A glow around something round is a radial gradient, not a blurred `box-shadow`. Let it grow with `scale`. Fading it needs another program.
- `Swatches.tsx` paints the slowest kinds once, too faint to see, while nothing moves. If you add a new kind that appears mid-scroll, add it there.

## Type

One family, **Special Gothic**, in two cuts. Its width is adjustable, so headings are set wide and light, like the lettering on a building, and reading text stays at normal width. **Geist Mono** is for code, terminal output and data tables. It isn't for labels or headings.

| Class | Size | Use |
| --- | --- | --- |
| `text-sign` | 50 to 248 px | A main project's name in its room. Set it with `sign()` from `ProjectName.tsx`, which lines the first letter up with the text below |
| `text-sign-long` | 36 to 154 px | The same for names of several words |
| `text-hero` | 33 to 68 px | The home page headline only. It also minds the window's height, so the house stays in view |
| `text-display` | 32 to 66 px | Page and section titles |
| `text-title` | 25 to 42 px | Titles inside a section |
| `text-heading` | 19 to 23 px | Smaller headings |
| `text-lead` | 17 to 20 px | Introductions |
| `text-body` | 16 px | Reading text, up to about 70 characters a line |
| `text-small`, `text-micro` | 14 and 13 px | Captions and details |

Sizes grow with the window, so there are no jumps between breakpoints. Headings are in sentence case and in one colour. The width of the letters is the one effect type gets: section titles and project names widen as they come into view, and the name in the footer stretches under the pointer.

Until the font arrives, Arial stands in, scaled to the same measure (see the top of `base.css`). If you change the font or a heading's width, measure those numbers again, or the page will move as it loads.

## Space and shape

- `.shell` is the page width: 1472 px plus margins that grow from 20 to 64 px.
- `.section` sets the space between sections, from 56 px on phones to 108 px on wide screens.
- Corners are 4, 7, 10 or 16 px (`--r-1` to `--r-4`). Panes of glass are nearly square, things you press are a little rounder.
- Hairlines (`--line`, `--line-2`) separate things. Shadows are for what floats: menus, dialogs and product screenshots.

## The house and the lake

Everything is one world, drawn by one canvas that moves to whichever place on the page needs it: the opening, the walk, the far shore, the 404 page. The files are in `src/components/world/`.

The page ships a still picture as a CSS background, so it needs no JavaScript and matches the theme at first paint. After the page has settled, capable machines draw the same view live and fade it in over the still. Nothing moves when they swap, because both use the numbers in `frames.ts`, and the stills are printed by the same code.

- `can-run.ts` decides who gets the live world. Reduced motion, data savers, weak devices and software graphics keep the stills. Without motion every floor brings its own picture instead.
- `stage.ts` runs it. It rests when nobody can see it, and it lowers its resolution or gives up if the machine can't keep pace. Phones draw a smaller picture.
- `poses.ts` holds the camera's way through the house, `walk.ts` the walk along the jetty, and `scenes.ts` who and what is in each view.
- `looks.ts` holds the light and weather: night, morning, and dawn for the far shore. A theme change blends from one to the other.
- `words.ts` draws the words inside the picture: labels, dates and the name on the roof. They repeat what the page says next to them.
- `world.ts` and `shaders.ts` do the drawing with WebGL 2 and no library.

The light inside the house is worked out ahead of time by the scripts in `scripts/lakehouse/`, floor by floor, which is how floors can be turned up and down.

| To change | Run |
| --- | --- |
| The house or its furniture (`scene.mjs`) | `node scripts/lakehouse/bake.mjs <dir>`, then `node scripts/lakehouse/pack.mjs <dir>`, then the stills |
| Light, weather, water, words or camera | `npm run build`, then `node scripts/lakehouse/stills.mjs` |

Print the stills again after either one, or the picture will jump when the live world takes over. The scripts need a real graphics card. `stills.mjs --try` makes trial prints without touching the site.

**Words over the picture** get a bank of mist behind them, thinner towards its edge (`.sign::before`, `.hero-copy::before`), never a box. In the scene, mist also hangs between the trees, so none of them grows through the name on the roof. Text over a moving picture has to be measured along the whole way, in both themes.

## Motion

Things in a house can do three things, and so can things on this site:

- **They open.** Doors slide aside as you reach a room, letters widen to their full cut, and the next page opens from the link you pressed.
- **They light up.** Lamps along the jetty, windows on the front, floors under the pointer.
- **They rise.** The lift goes from floor to floor.

If an effect is none of these, it probably doesn't belong. There are no sections that fade up as you scroll.

Most of it runs between 150 and 380 ms (`--dur-1` to `--dur-3`) on the `--ease-out` curve. Page changes take 520 ms (`--dur-4`), and night takes 900 ms to become morning.

One switch controls all of it: `<html data-motion>`, set from the system preference and changeable in the footer. Write animations behind `[data-motion="full"]`. With `reduce`, or without JavaScript, the page is still and complete. Paper gets that version too: it never scrolls, so anything that follows the scroll has to be finished there (see the top of `print.css`).

- **Scrolling stays the browser's.** Scroll effects use CSS scroll timelines, and the camera follows the page. Nothing takes over the wheel, the scrollbar or the keys that scroll. On the walk, the left and right arrow keys go from stop to stop. Pressing a floor or a lamp travels there, and any input stops the ride.
- **What follows the scroll is done early.** A heading or a door stands open before it reaches the middle of the window.
- **Page changes** use the browser's View Transitions, see `Doorway.tsx` and "Route changes" in `motion.css`. A project's name goes ahead to its new place. Back is instant, and so are links to a section of another page: they land far down, where there is no edge to open from. Every folder whose pages follow each other needs its own `template.tsx`, or the door between them stays shut.
- **Motion that repeats has to earn its battery use.** It rests while it's out of view or under a dialog, and the packets on a diagram stop after about half a minute. If you add some, animate only `transform` and `opacity`, call `useRestOffscreen` on its container, and pause it in `motion.css` where `data-resting` is handled.
- **Something that will slide away is its own layer from the start** (`will-change`), or the browser draws it again at that very moment.
- **Hover effects are extras.** Anything you learn by hovering can also be reached by keyboard and touch.

### The walk

`Walk.tsx` follows the scroll along `src/data/experience.ts`. The arrow keys and the lamps go from stop to stop, and a link reached with the Tab key brings its sign along. "Read it as a list" shows the same history as a commit graph. That list is what the server sends, and it stays for visitors without JavaScript or motion, in very low windows and on paper.

### The assistant's button

On smaller screens it steps aside while someone reads on and comes back when they turn around, reach the end or tab to it. In the opening it waits next to the text when its corner is taken by the floor links.

## Shared pieces

| Class or component | Use |
| --- | --- |
| `.btn` with `-solid`, `-line`, `-quiet`, `-sm`, `-lg` | Buttons and button-like links. One solid button per group |
| `.icon-btn` | Icon-only buttons, 40 px. Always give them an `aria-label` |
| `.link` | Links inside text |
| `.go` | A link on its own line. Add `data-out` and an arrow only when it leaves the site |
| `.tech` | A technology name |
| `.tip` with `data-tip` | Tooltip, no JavaScript. Never the only place something is said |
| `.field`, `.field-label`, `.field-error` | Form controls |
| `.frame`, `.phone` | Browser and phone frames for real screenshots |
| `.room` with `data-room` | A main project, with its own light |
| `<SectionHead>` | Title, introduction and an optional action |
| `<LakeView>` | The world in another place, such as the far shore behind the contact form |
| `<Lines>` | A heading whose letters widen on the way up. The real text keeps its place |
| `<ProjectName>` | A project's name that travels between pages |
| `<ArchitectureDiagram>` | Draws a system from data. Becomes a list on phones |

Class names of our own must not match a Tailwind utility, or the two will mix.

## Accessibility rules

- Everything works with a keyboard, and focus is always visible.
- Dialogs use the browser's `<dialog>`, which keeps focus inside and gives it back on closing.
- An accessible name starts with the words you can see, so voice control works.
- Touch targets are at least 24 px, and the main ones 40 px or more.
- Colour is never the only signal. Status has a word next to its dot.
- Diagrams have a written description, and so do the pictures of the floors. The live world is hidden from screen readers, because the text next to it says the same.

## Logo and icons

The GT monogram is one line that draws the G, whose top edge is also the bar of the T. On hover, a packet runs along it. It lives in `src/components/ui/Logo.tsx`. Favicons are drawn from the same path by `npm run brand`, except the 16 px version, which is placed by hand so it stays sharp.

Interface icons come from Lucide, technology logos from Simple Icons.

## Left out on purpose

- **Small labels above headings, one coloured word in a title, all-capital labels, gradient text.** They're what every generated page does, and none of them says anything.
- **A 3D library.** The world is about 3,300 lines written for this one house, shaders included. A general library would be a bigger download for the same picture.
- **GSAP and Lenis.** CSS scroll timelines and the Motion library cover what the design needs, without a second animation engine or altered scrolling.
- **A custom cursor, sound that starts by itself, and text that exists only in the picture.** Each takes something away from someone.
- **A component kit.** Native elements and about a dozen classes do the job with less code to maintain.
- **Skill percentages, stock photos, loading screens and invented terminal output.** They look busy and prove nothing.
