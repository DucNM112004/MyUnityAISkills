#!/usr/bin/env node
// SessionStart hook: give Claude the project's workflow context.
// Prints (stdout → added to context): a one-line ProjectConfig summary, git branch,
// in-progress feature specs and the newest session handoff note.
// Kept short on purpose: it runs on every start, resume, clear and compact.
// Silent when the project has no docs/ProjectConfig.yaml.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

function readStdin() {
  try { return JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { return {}; }
}

// "project: x · stack: Unity 6 · ai_mode: guided · test: `...`"
function summarizeConfig(configText) {
  const lines = configText.split('\n');
  const strip = l => l.replace(/\s+#.*$/, '').trim();
  const value = key => {
    const line = lines.map(strip).find(l => l.startsWith(key + ':') && l !== key + ':');
    return line ? line.slice(key.length + 1).trim().replace(/^["']|["']$/g, '') : '';
  };
  const parts = [];
  if (value('project_name')) parts.push(`project: ${value('project_name')}`);
  if (value('stack')) parts.push(`stack: ${value('stack')}`);
  if (value('ai_mode')) parts.push(`ai_mode: ${value('ai_mode')}`);
  if (value('test')) parts.push('test: `' + value('test') + '`');
  return parts.join(' · ');
}

function main() {
  const input = readStdin();
  const root = input.cwd || process.cwd();
  const configPath = path.join(root, 'docs', 'ProjectConfig.yaml');
  if (!fs.existsSync(configPath)) return;

  const configText = fs.readFileSync(configPath, 'utf8').replace(/\r\n/g, '\n');
  const out = ['## Project workflow context'];
  out.push('', summarizeConfig(configText) + ' (full config: `docs/ProjectConfig.yaml`)');

  try {
    const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'],
      { cwd: root, stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000 }).toString().trim();
    out.push('', `Git branch: \`${branch}\``);
  } catch { /* not a git repo */ }

  const featuresDir = path.join(root, 'docs', 'features');
  if (fs.existsSync(featuresDir)) {
    const active = fs.readdirSync(featuresDir)
      .filter(f => f.endsWith('.md'))
      // "Status: planned · Size: M" (current template) or "| Status | planned |" (older specs)
      .filter(f => /^\|?\s*Status\s*[:|]\s*(designed|planned|in-progress|in-review)\b/im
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

  // Only the workflow commands this project installed, in order.
  const flow = ['grill', 'design', 'slice', 'build', 'review', 'handoff']
    .filter(n => fs.existsSync(path.join(root, '.claude', 'skills', n, 'SKILL.md')))
    .map(n => (n === 'design' ? '/design (size M/L)' : `/${n}`));
  if (flow.length) out.push('', 'Workflow: ' + flow.join(' → '));
  process.stdout.write(out.join('\n') + '\n');
}

try { main(); } catch (e) { process.stderr.write(`session-start hook: ${e.message}\n`); }
process.exit(0);
