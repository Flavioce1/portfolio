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
thumbAlt: 'Data flow of the OptikIA assistant: a question goes to the language model, which queries the lens catalogue in PostgreSQL through four tools before it answers.'
todo:
  - 'Catalogue and evaluation figures: the CV and the README disagree, confirm before publishing any number'
---

The equivalence tool is deterministic: from a lens reference, it returns the corresponding reference
at another manufacturer, with an attribute-by-attribute comparison, over a curated catalogue covering
18 manufacturers. The assistant queries the same catalogue through four database tools. Its guardrails
are covered by an evaluation set that is replayed when the system prompt changes. The repository is
private.
