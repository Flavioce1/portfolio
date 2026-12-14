# Portfolio

Personal site of Flavien Hue: one static page with projects, experience and education, plus
technical notes.

Live at <https://flavienhue.vercel.app>.

![Home page](docs/screenshot-desktop.png)

## Stack

- [Astro](https://astro.build) with TypeScript. The site is static: pages are plain HTML and CSS, and
  JavaScript is added only where a feature needs it.
- Content in Markdown and JSON files (Astro content collections), checked against a schema at build
  time.
- Notes in Markdown or MDX, with LaTeX (KaTeX) and syntax highlighting (Shiki).
- Self-hosted fonts (Source Serif 4, JetBrains Mono), light and dark themes.
- Open Graph image generated at build time, JSON-LD, sitemap and `robots.txt`.

## Run it locally

Requires Node.js 22.12 or later.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # production build in dist/
npm run preview  # serve the production build
npm run check    # type-check the project
npm test         # unit tests
```

Set `SITE_URL` to the public address when building for production (for example
`SITE_URL=https://example.com npm run build`). It is used for canonical links, the sitemap and the
Open Graph image.

## CV

The CV is written in LaTeX in `cv/cv.tex`. `npm run cv` compiles it to `public/cv.pdf` with
[Tectonic](https://tectonic-typesetting.github.io) (`brew install tectonic` on macOS). The PDF is
committed, so the site builds without LaTeX.

## Deployment

The site is deployed on Vercel: every push to `main` builds and publishes it. `vercel.json` only
names the framework. When `SITE_URL` is not set, the build uses the production address of the Vercel
project.

## Where things are

| Path                                             | What it holds                                                          |
| ------------------------------------------------ | ---------------------------------------------------------------------- |
| `src/content/site.json`                          | Name, tagline, introduction, links, certificates                       |
| `src/content/now.md`                             | The "Now" section and its date                                         |
| `src/content/projects/`                          | One Markdown file per project                                          |
| `src/content/experience.json`, `education.json`  | The two timelines                                                      |
| `src/content/notes/`                             | Technical notes (Markdown or MDX)                                      |
| `src/content.config.ts`                          | The schema of each collection                                          |
| `src/pages/`                                     | Pages and generated files (`og.png`, `robots.txt`)                     |
| `src/components/`, `src/layouts/`, `src/styles/` | Markup and styles                                                      |
| `src/lib/`                                       | Pure functions: build info, ray tracing, tokens, pipelines, W′ balance |
| `src/scripts/`                                   | Browser code: animations, command palette, console note                |

## Add a project

Create a Markdown file in `src/content/projects/`, for example `my-project.md`:

```md
---
title: My project
summary: 'One sentence that says what it is.'
order: 6 # position in the list, 1 comes first
period: '2027'
status: Open source # optional
tags: [Python, PyTorch]
links: # all optional
  code: https://github.com/Flavioce1/my-project
  demo: https://example.com
  writeup: https://example.com/post
pipeline: # the data flow drawn in the thumbnail: 2 to 6 steps, 12 characters at most each
  - label: input
  - label: model
  - label: filter
    gate: true # drawn as a dashed box: where data is filtered (one gate at most)
  - label: output
thumbAlt: 'Data flow of the project: ...' # text alternative of the thumbnail
figure: w-balance # optional: an extra figure under the thumbnail (only `w-balance` exists)
---

A short paragraph with more detail.
```

No code change is needed: the page, the thumbnail and the sitemap are rebuilt from this file. If a
field is missing or misspelled, `npm run build` fails and names the file.

A `todo` list in a content file shows a visible marker on the page until the entry is removed:

```yaml
todo:
  - 'Confirm this number'
```

The CV link in the header appears once `public/cv.pdf` exists. Without the file, the link is left out.

## Animations

Each animation starts as static HTML or SVG written at build time. A small script is fetched only
when the element scrolls into view. Every animation also runs alone on `/lab`, with its settings
exposed.

| Animation             | Where                             | Code                                                                       |
| --------------------- | --------------------------------- | -------------------------------------------------------------------------- |
| Lens and rays         | Home, header                      | `src/lib/optics.ts` (Snell's law), `src/scripts/lens.ts` (motion)          |
| Tokens on hover       | Home, name and project titles     | `src/lib/tokens.ts` (split at build time), `src/scripts/tokens.ts` (hover) |
| Packets in a pipeline | Home, project thumbnails          | `src/lib/pipeline.ts` (layout, packets), `src/scripts/pipeline.ts` (time)  |
| W′ balance            | Home, under the Borduro thumbnail | `src/lib/wbalance.ts` (model, chart), `src/scripts/wbalance.ts` (time)     |

Reduced motion: an animation that moves keeps its static picture and its script is never
downloaded. The tokens only change colors, so they still work, without transitions.

The packets and the W′ chart run for four seconds when they come into view, then only while their
project is hovered or holds the keyboard focus (`src/scripts/playback.ts`). How many packets there
are, and how many pass a gate, is a drawing choice, not a measurement.

The W′ chart runs the update rule of Borduro's engine on a made-up rider and a made-up ride: it
shows how the model behaves, not a recorded race.

The tokens are real: `src/lib/tokens.ts` runs the `o200k_base` encoding (GPT-4o and later OpenAI
models) when the site is built, and the page ships the resulting IDs. The tokenizer itself, about
1 MB, is never sent to the home page. `/lab` can load it on request to try other texts.

To add one: write its script in `src/scripts/` with an exported `mount(element, { motion })`
function, register it in `src/scripts/islands.ts` (with `moves: true` if it should be skipped under
reduced motion), and put `data-island="<name>"` on its element.

## Command palette

`Cmd+K` (`Ctrl+K` on Windows and Linux), or the "Go to" button of the top bar, opens a search box
that jumps to a section, a project or a link. Its list is written at build time from
`src/content/` by `src/components/CommandPalette.astro`: a new project appears in it without any
code change. `src/scripts/palette.ts` filters the list and handles the keyboard.

`src/scripts/hello.ts` prints a short note in the browser console about how the page works.

## Add a note

Create a `.md` or `.mdx` file in `src/content/notes/` with `title`, `description` and `date` in its
front matter. Math goes between `$...$` (inline) or `$$...$$` (block). A note with `draft: true` is
visible with `npm run dev` only.
