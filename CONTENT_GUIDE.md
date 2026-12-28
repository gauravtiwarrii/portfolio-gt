# Content guide

Where each piece of text lives, and how to change it. Most edits touch one file, and the pages, assistant, command palette, Engineer Mode, sitemap and structured data all follow.

Two rules keep the site honest:

1. **Write down only what you can show.** A live link, a public repository, a certificate or a resume entry counts. A number you can't point to doesn't.
2. **Leave out what isn't ready.** Everything in `src/data` is public the moment it's committed, because it ships to browsers and sits in a public repository. Don't park unconfirmed details there.

After any change, run `npm run check`. It catches missing images, broken references and invalid dates.

## Find the right file

| To change | Edit |
| --- | --- |
| Name, headline, email, links, location, availability | `src/data/profile.ts` |
| About text and "How I like to work" | `src/data/profile.ts` (`bio`, `principles`) |
| Resumes | Replace the PDFs in `public/`, keeping their names. Labels are in `src/data/profile.ts` |
| Portrait | Replace `public/profile.png` with a square photo, at least 1000 × 1000 pixels |
| Projects | `src/data/projects.ts` |
| Case studies | `src/content/projects/` |
| Jobs and milestones | `src/data/experience.ts` |
| Certifications | `src/data/certifications.ts` |
| Skills | `src/data/skills.ts` |
| Menu | `src/data/navigation.ts` |
| Articles | `content/blogs/` |
| Privacy, cookies, terms, disclaimer | `src/content/legal.ts`. Update `LEGAL_UPDATED` too |

## Common changes

### You're no longer looking for work

Set `availability.open` to `false` in `src/data/profile.ts`. The green badge disappears, and the recruiter page and assistant change their answers.

### You moved

Change `location.current` and `location.currentShort` in `src/data/profile.ts`. If the time zone changed, update `timeZone` and `timeZoneLabel` for the clock next to the contact form.

### You started a new flagship project

Change `currently` in `src/data/profile.ts`. The date next to it is read from the repository you name there.

## Projects

Add an entry to `src/data/projects.ts`. An existing one is the best template. The fields that need care:

- `slug` becomes the address, `/projects/your-slug`. Don't change it later, or old links will break.
- `sortKey` is a year and month, such as `2026-12`. It only controls the order.
- `period` is what visitors read. Leave it out if you can't date the work.
- `status.tone` is `live`, `beta`, `archived` or `private`.
- `links` should only hold addresses that work. `npm run links` checks them all.
- `origin` says how the project came about. Call a take-home assignment a take-home assignment.
- `featured` numbers the four projects on the home page. Their layouts are designed one by one in `src/components/sections/Work.tsx`, so swapping one means editing that file. Each also has its own colours, set under its `data-room` name in `src/styles/work.css`.

### Add a case study

1. Set `caseStudy` to `"full"` or `"brief"` on the project.
2. Write the study. Full ones have a file each, and short ones share `src/content/projects/briefs.ts`.
3. Register it in `src/content/projects/index.ts`.

Leave out any optional section you have nothing true to say about, and it won't appear. `outcomes` is for things a reader can check, such as a live address or a recorded test run.

Architecture diagrams are data. List the columns from left to right, describe each part, then connect them with `edges`. The drawing and the phone version are generated.

### Add screenshots

Save them as WebP in `public/projects/<slug>/`, about 1600 pixels wide and under 150 KB if you can. Remove names, emails, phone numbers and anything about a client's customers first. Write `alt` text that says what the screen shows, and give the real `width` and `height` so the page doesn't jump.

If a product has a light theme, add `srcLight` and visitors see the one that matches the site.

If the product has a long page, set `walkthrough` on the case study to a picture of all of it. In the project's room it then scrolls past inside the browser frame. About 1800 pixels wide and 4000 high works well, without anything that lies over the page, such as a cookie banner.

When every caption follows the pattern `Name: what it shows`, the screens become tabs with those names. To say something about all of them, such as "A real screen, from a sample workspace", set `screenshotNote` on the case study.

## Experience, certifications and skills

Every role and milestone in `src/data/experience.ts` becomes a stop on the walk along the jetty and an entry in the list, in the order of the dates. There's nothing else to do. The jetty has room for 16 stops, and a test says so if there are more.

**Jobs** group roles under one organisation. An empty `end` shows "Present". Leave `responsibilities` empty until they're confirmed: the role then appears with its title and dates only.

**Certifications** take an optional `verifyUrl`. Open the link yourself first and check what else it shows, since some certificates include a score.

**Skills** have three levels. `core` means used heavily in shipped work, `working` means used in at least one project, and `explored` means studied or tried. `projects` lists the project slugs that prove it. If a skill has a logo, set `icon` to its [Simple Icons](https://simpleicons.org) name and run `npm run icons`. The building on the home page makes room for new windows and floors by itself.

## Articles

Articles are files in `content/blogs/`. The file name is the address.

```md
---
title: "A title in plain words"
excerpt: "One or two sentences for lists, search results and share cards."
date: "2026-12-28"
tags: ["Data Engineering"]
draft: true
---

Your text, in Markdown.
```

An article goes public when `draft` is removed or `false`, and it has a title, excerpt, date and at least 1,500 characters. Until then it's visible only in the admin and while running `npm run dev`. Add `updated` when you make a real change later.

### The seven drafts

Seven articles are waiting for review. They're in `content/blogs/` on your computer and not in the repository, because anyone can read that. They speak in your voice, so read them as if someone else had written them and change anything that isn't how you'd put it. Four have a comment starting with "Gaurav:" where your own experience would make the article stronger.

When one is ready, delete any comment, set the date, remove `draft: true` and commit the file.

### Live components

Rename a file from `.md` to `.mdx` to use these:

```mdx
<Note>A short aside in a box.</Note>

<Architecture project="pylake" />

<MedallionDemo />
```

`.mdx` files can run code, so they can only be edited in the repository, not in the admin.

### Write in the browser

`/admin` has an editor with a preview. It saves straight to `content/blogs/`, so it works when you run the site on your own computer. On Vercel the files are read-only, and the editor gives you a finished file to download and commit instead.

## Before you publish

- Would you be comfortable explaining every sentence in an interview?
- Does any screenshot or example show someone's personal details?
- Do `npm run check` and `npm run links` pass?
