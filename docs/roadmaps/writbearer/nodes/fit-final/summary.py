"""Sums fit-final's sim reports into Markdown tables.

python3 docs/roadmaps/writbearer/nodes/fit-final/summary.py reports/a.md [reports/b.md ...]

One row per party and report: the share beating each phase's boss, the
share reaching and beating the Creditor, the living merc level and souls at
it, and the fight time per run. A last row per report sums the 4-merc parties.
"""

import re
import sys
from pathlib import Path

ROW = re.compile(r"^\| (\d) \| (\d+)% \| (\d+)% \| (\d+)% \| ([\d.-]+) \|")
CRED = re.compile(
    r"Creditor \(level (\d+)\): reached (\d+)%, beaten (\d+)% \((\d+) of (\d+) that reached it\)\. "
    r"At the seal: living merc level ([\d.-]+), mercs alive ([\d.-]+), souls ([\d.-]+), raised ([\d.-]+), fight ([\d.-]+) s"
)
RUN = re.compile(r"Run length: (\d+) areas\. Fight time per run: ([\d.]+) min over every run, ([\d.-]+)( min)? over")
RUNS = re.compile(r"^(\d+) runs, (\d+) won")


def parse(path):
    parties = []
    cur = None
    for line in Path(path).read_text().splitlines():
        if line.startswith("### "):
            cur = {"party": line[4:], "beat": {}, "level": {}}
            parties.append(cur)
            continue
        if cur is None:
            continue
        m = RUNS.match(line)
        if m:
            cur["runs"] = int(m.group(1))
        m = ROW.match(line)
        if m:
            cur["beat"][int(m.group(1))] = int(m.group(4))
            cur["level"][int(m.group(1))] = m.group(5)
        m = CRED.search(line)
        if m:
            cur["cred"] = m.groups()
        m = RUN.search(line)
        if m:
            cur["areas"], cur["time"], cur["full"] = m.group(1), m.group(2), m.group(3)
    return parties


def sets():
    """One row per report: the 4-merc parties summed."""
    print("| Set | P1 boss | P2 boss | P3 boss | Creditor L | Reach | Beat (of reached) | Merc L at seal | Souls | Areas | Fight min / run | Fight min / full run |")
    print("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |")
    for path in sys.argv[2:]:
        four = [p for p in parse(path) if len(p["party"].split(", ")) == 4 and p.get("cred")]
        if not four:
            continue
        runs = sum(p["runs"] for p in four)
        reached = sum(int(p["cred"][4]) for p in four)
        beat = sum(int(p["cred"][3]) for p in four)

        def weighted(i):
            pairs = [(float(p["cred"][i]), int(p["cred"][4])) for p in four if p["cred"][i] != "-"]
            n = sum(w for _, w in pairs)
            return f"{sum(v * w for v, w in pairs) / n:.1f}" if n else "-"

        full = [(float(p["full"]), int(p["cred"][4])) for p in four if p["full"] != "-"]
        n = sum(w for _, w in full)
        full_min = f"{sum(v * w for v, w in full) / n:.1f}" if n else "-"
        run_min = sum(float(p["time"]) * p["runs"] for p in four) / runs
        bosses = [f"{round(sum(p['beat'].get(i, 0) * p['runs'] for p in four) / runs)}%" for i in (1, 2, 3)]
        print(
            f"| {Path(path).stem} | {bosses[0]} | {bosses[1]} | {bosses[2]} | {four[0]['cred'][0]} | {round(100 * reached / runs)}% | {beat} of {reached} | {weighted(5)} | {weighted(7)} | {four[0]['areas']} | {run_min:.1f} | {full_min} |"
        )


def main():
    if sys.argv[1] == "--sets":
        sets()
        return
    print("| Set | Party | P1 boss | P2 boss | P3 boss | Creditor L | Reach | Beat (of reached) | Merc L at seal | Souls | Raised | Areas | Fight min / run | Fight min / full run |")
    print("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |")
    for path in sys.argv[1:]:
        name = Path(path).stem
        four_reached = four_beat = four_runs = 0
        for p in parse(path):
            c = p.get("cred")
            if not c:
                continue
            lv, reach, _, beat, reached, mlv, _, souls, raised, _ = c
            n = p.get("runs", 0)
            if len(p["party"].split(", ")) == 4:
                four_runs += n
                four_reached += int(reached)
                four_beat += int(beat)
            beats = [f"{p['beat'].get(i, 0)}%" if i < 4 else "" for i in (1, 2, 3)]
            print(
                f"| {name} | {p['party']} | {beats[0]} | {beats[1]} | {beats[2]} | {lv} | {reach}% | {beat} of {reached} | {mlv} | {souls} | {raised} | {p['areas']} | {p['time']} | {p['full']} |"
            )
        if four_runs:
            share = round(100 * four_reached / four_runs)
            print(
                f"| {name} | **4-merc parties** | | | | | {share}% | {four_beat} of {four_reached} | | | | | | |"
            )


main()
