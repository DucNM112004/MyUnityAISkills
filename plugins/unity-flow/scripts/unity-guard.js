#!/usr/bin/env node
// PreToolUse hook (Edit|Write|MultiEdit|NotebookEdit): block edits Unity must own.
// - *.meta files (Unity generates them; hand edits break GUID references)
// - Library/, Temp/, Logs/, obj/, UserSettings/ inside a Unity project (generated)
// Exit 2 + stderr = block and tell Claude why. Exit 0 = allow.
'use strict';
const fs = require('fs');
const path = require('path');

const GENERATED_DIRS = ['library', 'temp', 'logs', 'obj', 'usersettings'];

function readInput() {
  try { return JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { return {}; }
}

function isUnityProjectRoot(dir) {
  return fs.existsSync(path.join(dir, 'ProjectSettings', 'ProjectVersion.txt'));
}

function main() {
  const input = readInput();
  const toolInput = input.tool_input || {};
  const raw = toolInput.file_path || toolInput.notebook_path;
  if (!raw) return 0;

  const file = path.resolve(input.cwd || process.cwd(), raw);

  if (file.toLowerCase().endsWith('.meta')) {
    process.stderr.write(
      `Blocked by unity-flow: ${raw} is a Unity .meta file. Unity creates and owns .meta files; ` +
      'editing them by hand breaks GUID references. Create or move the asset itself and let Unity regenerate the .meta.\n');
    return 2;
  }

  // Walk up: is any ancestor a generated folder directly under a Unity project root?
  let dir = path.dirname(file);
  while (true) {
    const parent = path.dirname(dir);
    if (parent === dir) break;
    if (GENERATED_DIRS.includes(path.basename(dir).toLowerCase()) && isUnityProjectRoot(parent)) {
      process.stderr.write(
        `Blocked by unity-flow: ${raw} is inside the generated Unity folder ${path.basename(dir)}/. ` +
        'Unity regenerates it; change the source asset or setting instead.\n');
      return 2;
    }
    dir = parent;
  }
  return 0;
}

let code = 0;
try { code = main(); } catch (e) { process.stderr.write(`unity-guard: ${e.message}\n`); code = 0; }
process.exit(code);
