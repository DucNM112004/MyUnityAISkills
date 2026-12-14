---
name: audit
description: Report-only assessment of an existing codebase, area by area from docs/ARCHITECTURE.md, against the project's rules and /review's check lists. Separates real risks from the project's own consistent choices, ranks what to fix, and proposes rule lines. Never changes code. User-invoked on an existing project, after /map.
argument-hint: "[area from the map, or a folder; empty = every area in the map]"
disable-model-invocation: true
---

# /audit — assess existing code, change nothing

Scope: $ARGUMENTS (empty: every area in the map).

`/review` judges one diff against one spec. `/audit` judges code that already exists, part by part. **It never edits code, specs, ADRs or the map.** It writes one report, `docs/audits/YYYY-MM-DD-<scope>.md`, plus rule lines only when the user accepts them.

## 0. Preconditions

- `docs/ProjectConfig.yaml` missing → tell the user to run `/setup` first, and stop.
- `docs/ARCHITECTURE.md` missing → the parts of an audit are the map's areas, and reading the map instead of re-scanning the code saves most of the cost. Suggest `/map` first and stop. Exception: a folder given as the argument is audited as one part without a map.
- **Resume.** If `docs/audits/` has a report for the same scope with a part still `pending`, ask whether to continue it. If yes, skip its `done` parts.
- **Criteria**, in order of authority: `CLAUDE.md`, `.claude/rules/`, `docs/standards/` and ADRs (the project overrides everything below); then `.claude/skills/review/references/smells.md` and `defects.md`, plus `unity-smells.md` when `stack` in `docs/ProjectConfig.yaml` names Unity. Read them once; sub-agents get their paths, not their text.

## 1. Plan the parts

- One part per map area in scope. Merge tiny areas; split an area with several unrelated owners. Take each part's owner paths from the map.
- **Order:** parts that others depend on come first (from the map's sections on getting references, assemblies and startup), so shared code is judged before the code that uses it.
- Show the plan, one line per part (area, owner paths, rough file count), and the criteria list. Ask once to confirm or trim it. More than ~8 parts: recommend starting with the 3–4 riskiest (on Unity: saving, getting references, content loading, UI) and auditing the rest in a later run.
- Create the report from `.claude/skills/audit/templates/audit-report.md` with every part `pending`. Write each part into it as soon as it is finished, so a stopped audit resumes from the file.

## 2. Per part

1. **Scan for leads.** Grep the part's files for the check lists' signals (`.Result`, `using UnityEditor` outside Editor folders, `Resources.Load`, empty `catch`, `static .* Instance`, `Find` calls in `Update`…). A hit is a lead to read, not a finding.
2. **Read** the owner, the files with leads, and the map's example consumer. In a big part, sample rather than read every file, and record what was sampled.
3. **Judge** each lead, and whatever else you see while reading, with `/review`'s finding rules: trigger → what goes wrong → consequence, with `file:line`; look for what would disprove it first; read every site before a claim about all of them; say nothing about code you did not read.
4. **Classify** each finding:
   - **Risk**: a hard check, a pattern from `defects.md` whose trigger can happen, or a smell whose consequence you can name in this code.
   - **Project choice**: a convention the code follows consistently that differs from the baselines (singletons for every manager, logic in MonoBehaviours, one big `GameManager`). It is not a defect. Report it once per pattern with where it is used (count and how you counted) and what it costs, so the team can keep it on purpose (→ rule) or move away from it (→ ADR).
   - Matters of taste: drop them.
5. **Re-check every Risk** by re-reading its cited code, as `/review`'s step 5 does. Drop or downgrade what the re-read disproves.
6. **Write the part** into the report: rating, strengths, risks, project choices, what was sampled and what was not inspected. Set its status to `done`.

**Rating** per part: `ok` (no risk found in what was read), `watch` (risks with a workaround or limited reach), `act` (a risk that loses data, breaks a build or a core flow, or recurs across the part). A rating is a judgement on what was read, not a measurement; say so in the report.

**Large scope:** one sub-agent per part or small group of parts, in one message. Each gets the part's paths and map section, the criteria paths, steps 1–5 and "under 350 words per part". Before writing their parts, re-read the cited code of every Risk they report: a sub-agent's report is not evidence.

## 3. Across parts

After the last part, look at what single parts could not see:

- the same helper or logic copied into several parts;
- dependency direction: runtime code reaching Editor code, a low-level area calling up into UI or features, cycles between areas or assemblies;
- conflicts with an ADR or a rule that show up in more than one part, quoting both sides;
- totals: risks per part and per kind. Every number says how it was gathered (Grep pattern, read, or sampled) and must support the claim it is cited for.

## 4. Priorities and proposals

Rank the risks: data loss and broken builds first, then broken core flows, then how many parts share it, then cost to fix. For each top item (at most ~10) write the change, why (its consequence), its size (S/M/L) and the **next step**:

- `spec`: a planned change. If the player should see no difference, it is a rework spec: `/grill rework <report path> R<n>`. Otherwise a feature spec through `/grill`.
- `ADR`: the team must decide first (for example, moving away from singletons).
- `rule`: a project choice to make explicit.

For `rule` items, and for each project choice the team wants to keep or stop, propose one line for `CLAUDE.md`, `.claude/rules/<area>.md` or `docs/standards/`. Write only the lines the user accepts, and record the answer in the report. Where the map turned out wrong, suggest `/map <area>`; don't edit the map.

## 5. Finish

Show the report path, the top 3–5 priorities, the rating of each part, and what was not verified: the audit reads code only, so compile and runtime were not run, and sampled parts were not read in full. Suggest committing the report. Do not start fixing anything.

Stopping before the end: the report already holds the finished parts; suggest `/handoff`, and the next `/audit` with the same scope resumes from the report.
