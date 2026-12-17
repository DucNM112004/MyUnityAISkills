---
name: unity-skills
description: Choose which Unity skills from the team's skill library to add to this project — the unity engine skill and unity-<package> skills — showing which ones fit the project's packages, then installing the chosen ones. User-invoked, typically at the start of a session.
argument-hint: "[skill names to add]"
disable-model-invocation: true
---

# /unity-skills: choose Unity skills for this project

Arguments: $ARGUMENTS

## 1. Find the library

Read `.claude/workflow-skills.json` and take `source`: the skill library's folder on this machine. If the file or that folder is missing, ask the user for the library path. Run every command below with that path; never copy skill files by hand.

## 2. Show the choices

Run `node "<source>/install.js" --list . --json`. Keep the skills whose `group` is `unity`, except this command itself (`unity-skills`).

- **Names given in the arguments:** skip the question and install those (step 3). Unknown names: say so and show the list.
- **Otherwise** show a short table of the Unity skills that are **not installed**: name, summary, and why it fits (`fits`: the package or folder found) or `—`. Order: those that fit first, then the rest. Mention in one line which are already installed. Leave out `skipped` ones, but name them in one line ("not suggested here: …").
- Nothing left to add: say so and stop.

Ask which to add with a multiple-choice question, those that fit pre-recommended. More than four candidates: list them all and ask the user to name the ones they want. Adding one that does not fit is allowed: the user may know the project better than the package list.

## 3. Install

Run `node "<source>/install.js" . <chosen names>` and show its output. The installer adds required skills (`unity` comes with every package skill) and never touches skills the project edited or did not install with it.

For skills that fit but the user did not choose, ask once whether to stop suggesting them in this project; on yes, run `node "<source>/install.js" . --skip <names>`.

## 4. Finish

Tell the user:

- What was added. If a new skill is not available in this session yet, start a new session.
- Commit `.claude/skills/<name>/` for each new skill (and `.claude/workflow-skills.json` if the project commits it), so teammates get the same skills.
- `node "<source>/install.js" . --remove <name>` takes one out again.
