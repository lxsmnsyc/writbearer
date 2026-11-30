#!/bin/sh
# Runs each line of a set list ("name args...") as a 32-seed sim set, 3 at
# once, each to reports/<name>.md. Run from the repo root:
#   sh docs/roadmaps/writbearer/nodes/fit-final/sets.sh docs/roadmaps/writbearer/nodes/fit-final/wave1.txt
OUT=docs/roadmaps/writbearer/nodes/fit-final/reports
mkdir -p "$OUT"
xargs -P "${2:-3}" -L 1 sh -c 'name=$0; node tools/run-sim.ts --seeds 32 "$@" > '"$OUT"'/$name.md 2>&1; echo "$name exit $?"' < "$1"
