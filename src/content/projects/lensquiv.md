---
title: Lensquiv
summary: 'An internal web tool for the sales staff of the optical shop where I work: it guides lens choice for a prescription and computes the insurance lens category of each eye.'
order: 3
period: '2026'
status: Internal tool
tags: [Next.js, TypeScript, PostgreSQL, Drizzle ORM, Vitest]
pipeline:
  - label: prescription
  - label: calculator
  - label: category
thumbAlt: 'Data flow of Lensquiv: a prescription goes through the category calculator, which returns the insurer lens category for each eye.'
---

The category calculator is a pure function with no network call and no LLM, covered by unit tests.
From the sphere, the cylinder and the lens type, it returns the regulatory codes used for insurance
coverage in France (VU1–VU7, VM1–VM7, and V01–V04 for the 100% Santé basket). The repository is
private.
