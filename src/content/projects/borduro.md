---
title: Borduro
summary: 'A real-time race coach for indoor cycling. Ask “can I attack?” in the middle of a race and get a spoken answer in one or two sentences, grounded in live power, fatigue and the distance left.'
order: 1
period: 2026 – present
status: Open source, in progress
tags: [TypeScript, Electron, React, Bluetooth LE, whisper.cpp, Vitest]
links:
  code: https://github.com/Flavioce1/borduro
  writeup: https://github.com/Flavioce1/borduro/blob/main/docs/AI-DESIGN.md
pipeline:
  - label: sensors
  - label: engine
  - label: facts only
    gate: true
  - label: LLM
  - label: voice
thumbAlt: "Data flow of Borduro: Bluetooth sensors feed a deterministic engine on the rider's computer. Only an allow-listed set of facts reaches the language model, and its answer is read aloud."
figure: w-balance
---

The code computes and the model only rephrases. Every number comes from deterministic, unit-tested
physiology models (critical power, W′ balance), and only a small, allow-listed set of validated facts
reaches the language model. The model is swappable: a hosted API or a local model through Ollama. The
project is tested on real rides, with the protocols and results in the repository.
