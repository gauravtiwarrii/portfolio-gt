# Gaurav Tiwari's portfolio

The source of [hellogaurav.me](https://hellogaurav.me): projects with their architecture, case studies, writing, and a few ways to get in touch.

![The home page at night: a lit glass house with three floors at the edge of a lake](docs/screenshots/home-dark-desktop.jpg)

![The résumé as a walk: a figure with a yellow backpack on a lit jetty, the date Jun 2026 painted on the planks and a heading next to it](docs/screenshots/walk-desktop.jpg)

The design takes one word literally. [PyLake](https://github.com/gauravtiwarrii/pylake), the project it leads with, is a data lakehouse, so the site is a glass house on a lake. Scroll, and the camera crosses the water, goes in and takes the lift, while eight messy orders are refined floor by floor: Bronze, Silver, Gold. The main projects are its rooms, the résumé is a walk along the jetty, the skills are its windows, and the light theme is the morning after. A small demo lets you break the cleaning rules and watch the totals go wrong.

## What's here

| Page | What it does |
| --- | --- |
| `/` | The way through the house, four featured projects, a résumé you can walk through or read as a list, skills traced to projects, live GitHub activity, writing, contact |
| `/projects` | Every project, with search and filters that live in the address |
| `/projects/[slug]` | Case studies with interactive architecture diagrams |
| `/blog` | Articles in Markdown and MDX, with [RSS](https://hellogaurav.me/rss.xml) |
| `/hire` | A 60-second summary for recruiters that prints on paper |
| `/engineer` | The same content as a code editor, with a pretend terminal |
| `/admin` | A password-protected editor for articles |

There is also a command palette (`Ctrl K` or `⌘ K`) and an assistant that answers from the site's own content. The assistant works without an AI service. Connect one and it uses that instead, and says so.

## Run it

You need Node.js 22 or later.

```bash
git clone https://github.com/gauravtiwarrii/portfolio-gt.git
cd portfolio-gt
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000). No configuration is needed: features that depend on an outside service switch themselves off until you add their keys. Copy `.env.example` to `.env.local` to see what's available.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server. Drafts are visible here and nowhere else |
| `npm run build`, `npm start` | Production build and server |
| `npm run check` | Types, lint and unit tests |
| `npm run test:e2e` | Browser tests in Chromium. Build first, and run `npx playwright install chromium` once |
| `npm run links` | Checks that every outside link still answers |
| `npm run icons` | Rebuilds the technology icons after a skill is added |
| `npm run brand` | Rebuilds the favicon and app icons from the monogram |

## How it's put together

Next.js 16 with the App Router, React 19, TypeScript in strict mode and Tailwind CSS 4. Pages are server components and render to static HTML. JavaScript is added only where something is interactive, and the site stays readable without it.

```text
content/blogs/     Articles, as .md or .mdx
src/
  app/             Routes. (site) holds the public pages, admin and api the rest
  components/      Grouped by feature: projects, chat, engineer, world…
  content/         Case studies and legal text
  data/            Profile, projects, experience, skills, certifications
  lib/             Logic without markup: search, diagrams, rate limits, schema
  styles/          Design tokens and component styles
  proxy.ts         Sends signed-out visitors away from /admin
scripts/           Icons, link checks, and the renderer that lights the house
tests/
  unit/            Vitest
  e2e/             Playwright and axe
```

A few decisions worth knowing about:

- **The live world is optional.** The page ships still pictures. Capable devices draw the same views live once the page has settled, with WebGL 2 and no 3D library. Slow devices, data savers and people who prefer less motion keep the stills, and every word reads the same without any of it.
- **The house is made here.** `scripts/lakehouse` holds the model and a small path tracer that works out the light ahead of time, floor by floor. So the floors can light up one by one, and one model serves night and morning.
- **Scrolling stays the browser's.** The camera, the doors and the letters follow the page. Nothing takes over the wheel.
- **One switch controls all motion.** It follows the system setting, and visitors can change it in the footer.
- **Numbers are real or absent.** GitHub figures come from its API and are refreshed every hour, in the background, so nobody waits for them. When the API doesn't answer, the section says so.
- **The contact form tells the truth.** It reports success only after the email service has accepted the message.

## Guides

- [CONTENT_GUIDE.md](CONTENT_GUIDE.md): change text, add projects, write articles
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md): colour, type, motion and component rules
- [DEPLOYMENT.md](DEPLOYMENT.md): environment variables, Vercel, email, domain
- [PROJECT_STATUS.md](PROJECT_STATUS.md): decisions, what was tested, and what's left

## Credits

The typeface is [Special Gothic](https://github.com/AlistairMcCready/Special-Gothic), under the [SIL Open Font License](src/assets/fonts/LICENSE.txt), with [Geist Mono](https://vercel.com/font) for code. Technology icons come from [Simple Icons](https://simpleicons.org).
