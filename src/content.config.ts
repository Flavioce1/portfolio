// Content collections: everything shown on the site lives in src/content/.
// Each schema below is checked at build time, so a typo in a file fails the build
// instead of producing a broken page.
import { defineCollection } from 'astro:content'
import { file, glob } from 'astro/loaders'
import { z } from 'astro/zod'

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '*.md' }),
  schema: z.object({
    title: z.string(),
    /** One sentence, shown next to the thumbnail. */
    summary: z.string(),
    /** Position in the list: 1 comes first. */
    order: z.number(),
    period: z.string(),
    status: z.string().optional(),
    tags: z.array(z.string()).default([]),
    links: z
      .object({
        code: z.url().optional(),
        demo: z.url().optional(),
        writeup: z.url().optional(),
      })
      .default({}),
    /**
     * The data flow drawn in the thumbnail: 2 to 6 short steps.
     * `gate: true` marks the one step that filters the data, if there is one.
     */
    pipeline: z
      .array(z.object({ label: z.string().max(12), gate: z.boolean().default(false) }))
      .min(2)
      .max(6)
      .refine((steps) => steps.filter((step) => step.gate).length <= 1, {
        message: 'A pipeline has one gate at most.',
      }),
    /** Text alternative of the thumbnail. */
    thumbAlt: z.string(),
    /**
     * An extra figure under the thumbnail, from the ones the site knows how to draw:
     * `w-balance` is the chart of the W′ balance model.
     */
    figure: z.enum(['w-balance']).optional(),
    /** Open questions, shown on the page until they are answered. */
    todo: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
})

const experience = defineCollection({
  loader: file('./src/content/experience.json'),
  schema: z.object({
    order: z.number(),
    org: z.string(),
    location: z.string(),
    roles: z.array(z.object({ title: z.string(), period: z.string() })),
    points: z.array(z.string()).default([]),
  }),
})

const education = defineCollection({
  loader: file('./src/content/education.json'),
  schema: z.object({
    order: z.number(),
    school: z.string(),
    location: z.string(),
    degree: z.string(),
    detail: z.string().optional(),
    period: z.string(),
  }),
})

const notes = defineCollection({
  loader: glob({ base: './src/content/notes', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    /** Drafts are visible with `npm run dev` only. */
    draft: z.boolean().default(false),
  }),
})

export const collections = { projects, experience, education, notes }
