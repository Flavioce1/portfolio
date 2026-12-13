# Portfolio

Personal site of Flavien Hue: one static page with projects, experience and education, plus
technical notes.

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

## Where things are

| Path                                             | What it holds                                      |
| ------------------------------------------------ | -------------------------------------------------- |
| `src/content/site.json`                          | Name, tagline, introduction, links, certificates   |
| `src/content/now.md`                             | The "Now" section and its date                     |
| `src/content/projects/`                          | One Markdown file per project                      |
| `src/content/experience.json`, `education.json`  | The two timelines                                  |
| `src/content/notes/`                             | Technical notes (Markdown or MDX)                  |
| `src/content.config.ts`                          | The schema of each collection                      |
| `src/pages/`                                     | Pages and generated files (`og.png`, `robots.txt`) |
| `src/components/`, `src/layouts/`, `src/styles/` | Markup and styles                                  |
| `src/lib/`                                       | Pure functions: build info, ray tracing            |
| `src/scripts/`                                   | Browser code of the animations                     |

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
    gate: true # drawn as a dashed box: where data is filtered
  - label: output
thumbAlt: 'Data flow of the project: ...' # text alternative of the thumbnail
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

Each animation is a static SVG drawn at build time, plus a small script that is fetched only when
the picture scrolls into view. Visitors who ask for reduced motion keep the static picture and the
script is never downloaded. Every animation also runs alone on `/lab`, with its settings exposed.

| Animation     | Where        | Code                                                              |
| ------------- | ------------ | ----------------------------------------------------------------- |
| Lens and rays | Home, header | `src/lib/optics.ts` (Snell's law), `src/scripts/lens.ts` (motion) |

To add one: write its script in `src/scripts/` with an exported `mount(element)` function, register
it in `src/scripts/islands.ts`, and put `data-island="<name>"` on its element.

## Add a note

Create a `.md` or `.mdx` file in `src/content/notes/` with `title`, `description` and `date` in its
front matter. Math goes between `$...$` (inline) or `$$...$$` (block). A note with `draft: true` is
visible with `npm run dev` only.
