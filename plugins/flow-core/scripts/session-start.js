#!/usr/bin/env node
// SessionStart hook: give Claude the project's workflow context.
// Prints (stdout → added to context): ProjectConfig summary, git branch,
// in-progress feature specs and the newest session handoff note.
// Silent when the project has no docs/ProjectConfig.yaml.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

function readStdin() {
  try { return JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { return {}; }
}

function main() {
  const input = readStdin();
  const root = input.cwd || process.cwd();
  const configPath = path.join(root, 'docs', 'ProjectConfig.yaml');
  if (!fs.existsSync(configPath)) return;

  const out = ['## Project workflow context (flow-core)'];

  const config = fs.readFileSync(configPath, 'utf8')
    .split(/\r?\n/)
    .filter(l => l.trim() && !l.trim().startsWith('#'))
    .slice(0, 40);
  out.push('', '`docs/ProjectConfig.yaml`:', '```yaml', ...config, '```');

  try {
    const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'],
      { cwd: root, stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000 }).toString().trim();
    out.push('', `Git branch: \`${branch}\``);
  } catch { /* not a git repo */ }

  const featuresDir = path.join(root, 'docs', 'features');
  if (fs.existsSync(featuresDir)) {
    const active = fs.readdirSync(featuresDir)
      .filter(f => f.endsWith('.md'))
      .filter(f => /\|\s*Status\s*\|\s*(planned|in-progress|in-review)\b/i
        .test(fs.readFileSync(path.join(featuresDir, f), 'utf8')));
    if (active.length) {
      out.push('', 'Active feature specs: ' + active.map(f => `\`docs/features/${f}\``).join(', '));
    }
  }

  const sessionsDir = path.join(root, 'docs', 'sessions');
  if (fs.existsSync(sessionsDir)) {
    const notes = fs.readdirSync(sessionsDir).filter(f => f.endsWith('.md')).sort();
    if (notes.length) {
      const newest = notes[notes.length - 1];
      out.push('', `Newest session note: \`docs/sessions/${newest}\` — read it before continuing earlier work.`);
    }
  }

  out.push('', 'Workflow: /flow-core:grill → /flow-core:plan → /<stack>-flow:feature → /flow-core:review → /flow-core:handoff');
  process.stdout.write(out.join('\n') + '\n');
}

try { main(); } catch (e) { process.stderr.write(`flow-core session-start: ${e.message}\n`); }
process.exit(0);
