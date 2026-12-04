#!/usr/bin/env node
// PostToolUse hook (Edit|Write|MultiEdit): after Claude edits a .go file,
// run gofmt -w on it and go vet on its package. Problems go back to Claude as
// additionalContext. Silently does nothing when Go is not installed.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function readInput() {
  try { return JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { return {}; }
}

function run(cmd, args, cwd, timeoutMs) {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', timeout: timeoutMs, windowsHide: true });
  if (r.error) return { missing: r.error.code === 'ENOENT', ok: false, out: String(r.error.message) };
  return { ok: r.status === 0, out: `${r.stdout || ''}${r.stderr || ''}`.trim() };
}

function findModuleRoot(dir) {
  let d = dir;
  while (true) {
    if (fs.existsSync(path.join(d, 'go.mod'))) return d;
    const parent = path.dirname(d);
    if (parent === d) return null;
    d = parent;
  }
}

function main() {
  const input = readInput();
  const raw = (input.tool_input || {}).file_path;
  if (!raw || !raw.endsWith('.go')) return;

  const file = path.resolve(input.cwd || process.cwd(), raw);
  if (!fs.existsSync(file)) return;

  const problems = [];

  const fmt = run('gofmt', ['-l', '-w', file], path.dirname(file), 15000);
  if (fmt.missing) return; // Go toolchain not installed: nothing to check
  if (!fmt.ok) problems.push(`gofmt failed (syntax error?):\n${fmt.out}`);

  const root = findModuleRoot(path.dirname(file));
  if (root && fmt.ok) {
    const rel = path.relative(root, path.dirname(file)).split(path.sep).join('/');
    const pkg = rel ? `./${rel}` : '.';
    const vet = run('go', ['vet', pkg], root, 60000);
    if (!vet.ok && !vet.missing) problems.push(`go vet ${pkg}:\n${vet.out}`);
  }

  if (!problems.length) return;
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PostToolUse',
      additionalContext: `go-flow check for ${raw}:\n${problems.join('\n\n').slice(0, 4000)}`
    }
  }));
}

try { main(); } catch (e) { process.stderr.write(`go-check: ${e.message}\n`); }
process.exit(0);
