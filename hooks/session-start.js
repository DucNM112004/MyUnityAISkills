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

// "project: x · stack: Unity 6 · build: `...`"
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
  if (value('build')) parts.push('build: `' + value('build') + '`');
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

  // Newest note whose spec is still open. A note names its spec on a "Spec: `docs/features/x.md`"
  // line; notes without one (or with "Spec: none") always count.
  const sessionsDir = path.join(root, 'docs', 'sessions');
  if (fs.existsSync(sessionsDir)) {
    const notes = fs.readdirSync(sessionsDir).filter(f => f.endsWith('.md')).sort().reverse();
    const isClosed = note => {
      const head = fs.readFileSync(path.join(sessionsDir, note), 'utf8').slice(0, 2000);
      const m = head.match(/^Spec:\s*`?(docs\/features\/[^`\s]+\.md)`?/m);
      if (!m) return false;
      const specPath = path.join(root, m[1]);
      if (!fs.existsSync(specPath)) return false;
      return /^\|?\s*Status\s*[:|]\s*(done|dropped)\b/im.test(fs.readFileSync(specPath, 'utf8'));
    };
    const newest = notes.find(n => !isClosed(n));
    if (newest) {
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
