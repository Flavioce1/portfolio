---
title: OptikIA
summary: 'A web app for French opticians, live at optikia.com: a free lens-equivalence tool and an LLM assistant for questions about the trade.'
order: 2
period: 2026 – present
status: Live
tags: [Next.js, TypeScript, PostgreSQL, Drizzle ORM, AI SDK, Vercel]
links:
  demo: https://optikia.com
pipeline:
  - label: question
  - label: LLM
  - label: 4 tools
  - label: PostgreSQL
  - label: answer
thumbAlt: 'Data flow of the OptikIA assistant: a question goes to the language model, which queries the lens catalog in PostgreSQL through four tools before it answers.'
---

The equivalence tool is deterministic: from a lens reference, it returns the corresponding reference
from another manufacturer, with an attribute-by-attribute comparison. The curated catalog holds 472
lens ranges from 18 manufacturers and 4,028 equivalence pairs (counted in August 2026). The assistant
queries the same catalog through four database tools. Its guardrails are covered by a 122-case
evaluation set that is replayed when the system prompt changes. It has 10+ registered users so far, and
most visits go to the free equivalence tool. The repository is private.
