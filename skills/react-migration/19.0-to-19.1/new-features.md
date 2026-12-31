# React 19.0 → 19.1 New Features

**Version:** React 19.0.x → 19.1.x.

## Read this when

- A new DOM or RSC capability appears while preparing or verifying the 19.0 → 19.1 step, or `R19.1-07`/`R19.1-09` needs
  deferred-feature detail.

## Deferred DOM additions (R19.1-07)

Recognize and defer:

- `<script>`/`<template>` inside `<select>`
- Dialog `beforetoggle`/`toggle` events

Do not adopt or rewrite working UI for them during the compatibility step.

## Deferred RSC capabilities (R19.1-09)

Recognize and defer:

- `unstable_prerender`
- Edge streaming
- `registerServerReference` in client builds
- `react-server-dom-parcel`
- Wire-format hint and console.log changes

Do not adopt them during the step.

## Deferred Owner Stack adoption (R19.1-01)

Owner Stack development behavior belongs to `runtime-compatibility.md`. Defer `captureOwnerStack` adoption until after
acceptance; do not add debug tooling during the compatibility step.

## Sources

- [React 19.1.0 release](https://github.com/react/react/releases/tag/v19.1.0) (accessed 2026-12-31).
- [React changelog](https://github.com/react/react/blob/main/CHANGELOG.md) (accessed 2026-12-31).
