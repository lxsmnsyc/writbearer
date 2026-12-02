---
id: mj-medium
title: Medium
status: todo
priority: should
type: feature
outline: true
milestone: more-jobs
size: XL
depends_on:
  - on: job-registry
    kind: contract
    via: job-def
  - on: cc-corpses
    kind: hard
    why: needs laying to rest
  - on: cc-side-switch
    kind: hard
    why: needs side switching (Possess)
  - on: cc-buffs
    kind: hard
    why: needs per-job buffs
  - on: cc-afflictions
    kind: hard
    why: needs fear
  - on: cc-el-spectral
    kind: hard
    why: needs the Spectral status and Spectral attacks
---

# Medium

## Goal

The Medium job: themes Links, Rites, Haunting (doc 12), drawn as 4 spells, 1 innate passive and 12 elite upgrades as in `docs/design/16-builds.md`; Spectral damage, per-job buffs, laying corpses to rest, possessing monsters. Mercs are never raised and stand up by lives, so laying to rest targets monster corpses only (`no-raises`, `merc-lives`). Check the Medium's Rites against that when refining.

## Context

- Split when refined into a job node (job, look, spells, innate) and an upgrades node, as the starting jobs did.

- Source: `docs/design/12-new-jobs.md#medium`
- Items: `../../COVERAGE.md`, entries with target `mj-medium`.

## Maintainer decision (2026-12-02)

Mercs have lives and never die for good, so raising adds little. The Medium's skills work with the souls of fallen monsters instead, for example spending them to shield the bearer or to call a spirit that fights for a short time (`GOAL.md`, fifth round).
