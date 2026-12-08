#!/usr/bin/env node
// Copy chosen skills from this library into a project's .claude/skills/.
//
//   node install.js --list
//   node install.js <project> <skill|preset>... [--hook] [--force]
//   node install.js <project> --update [--force]
//   node install.js <project> --remove <skill>...
//
// Required skills (skills.json "requires") are installed too. What was installed,
// with a hash per file, is recorded in <project>/.claude/workflow-skills.json so
// --update can refresh it without overwriting files edited in the project
// (those are skipped unless --force). Folders in .claude/skills/ that this
// script did not install are never touched.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const LIB = __dirname;
const manifest = JSON.parse(fs.readFileSync(path.join(LIB, 'skills.json'), 'utf8'));
const HOOK_CMD = 'node "$CLAUDE_PROJECT_DIR/.claude/hooks/session-start.js"';

function fail(msg) { console.error(`error: ${msg}`); process.exit(1); }
const sha1 = buf => crypto.createHash('sha1').update(buf).digest('hex');

function listFiles(dir, base = dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listFiles(p, base));
    else out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out;
}

function libVersion() {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'],
      { cwd: LIB, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch { return 'unknown'; }
}

// Expand presets and add required skills, dependencies first.
function resolve(names) {
  const order = [];
  const visit = (n, from) => {
    if (manifest.presets[n]) { manifest.presets[n].forEach(m => visit(m, n)); return; }
    const s = manifest.skills[n];
    if (!s) fail(`unknown skill "${n}"${from ? ` (required by ${from})` : ''}. Run --list.`);
    if (order.includes(n)) return;
    s.requires.forEach(r => visit(r, n));
    order.push(n);
  };
  names.forEach(n => visit(n));
  return order;
}

function readRecord(project) {
  const p = path.join(project, '.claude', 'workflow-skills.json');
  if (!fs.existsSync(p)) return { skills: {}, hook: null };
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { fail(`cannot parse ${p}`); }
}

function writeRecord(project, rec) {
  rec.source = LIB;
  rec.version = libVersion();
  rec.updated = new Date().toISOString().slice(0, 10);
  const p = path.join(project, '.claude', 'workflow-skills.json');
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(rec, null, 2) + '\n');
}

// Files in the project that differ from what was installed (edited locally).
function editedFiles(dest, recorded) {
  return Object.entries(recorded || {}).filter(([rel, hash]) => {
    const p = path.join(dest, rel);
    return fs.existsSync(p) && sha1(fs.readFileSync(p)) !== hash;
  }).map(([rel]) => rel);
}

function copySkill(project, name, rec, force) {
  const src = path.join(LIB, 'skills', name);
  const dest = path.join(project, '.claude', 'skills', name);
  const known = rec.skills[name];
  if (fs.existsSync(dest) && !known && !force) {
    return `skipped ${name}: .claude/skills/${name} exists and was not installed by this script (use --force to replace)`;
  }
  const edited = known ? editedFiles(dest, known.files) : [];
  if (edited.length && !force) {
    return `skipped ${name}: edited in the project (${edited.join(', ')}); use --force to overwrite`;
  }
  if (known) { // drop files the library no longer has
    for (const rel of Object.keys(known.files)) {
      if (!fs.existsSync(path.join(src, rel))) fs.rmSync(path.join(dest, rel), { force: true });
    }
  }
  const files = {};
  for (const rel of listFiles(src)) {
    const buf = fs.readFileSync(path.join(src, rel));
    fs.mkdirSync(path.dirname(path.join(dest, rel)), { recursive: true });
    fs.writeFileSync(path.join(dest, rel), buf);
    files[rel] = sha1(buf);
  }
  rec.skills[name] = { files };
  return `installed ${name}`;
}

function installHook(project, rec) {
  const dest = path.join(project, '.claude', 'hooks', 'session-start.js');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(LIB, manifest.hook.file), dest);

  const settingsPath = path.join(project, '.claude', 'settings.json');
  let settings = {};
  if (fs.existsSync(settingsPath)) {
    try { settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8')); }
    catch { return 'hook copied, but .claude/settings.json does not parse: add the SessionStart hook by hand'; }
  }
  settings.hooks = settings.hooks || {};
  const list = settings.hooks[manifest.hook.event] = settings.hooks[manifest.hook.event] || [];
  const present = list.some(g => (g.hooks || []).some(h => (h.command || '').includes('session-start.js')));
  if (!present) {
    list.push({ matcher: manifest.hook.matcher, hooks: [{ type: 'command', command: HOOK_CMD, timeout: 15 }] });
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + '\n');
  }
  rec.hook = true;
  return present ? 'updated session-start hook (settings already had it)' : 'installed session-start hook (.claude/settings.json)';
}

function main() {
  const args = process.argv.slice(2);
  const flags = new Set(args.filter(a => a.startsWith('--')));
  const rest = args.filter(a => !a.startsWith('--'));

  if (flags.has('--list') || !args.length) {
    console.log('Skills:');
    for (const [n, s] of Object.entries(manifest.skills)) {
      const req = s.requires.length ? `  (needs ${s.requires.join(', ')})` : '';
      console.log(`  ${n.padEnd(9)} ${s.type.padEnd(9)} ${s.summary}${req}`);
    }
    console.log('Presets:');
    for (const [n, list] of Object.entries(manifest.presets)) console.log(`  ${n.padEnd(9)} ${list.join(', ')}`);
    console.log(`Hook (--hook): ${manifest.hook.summary}`);
    console.log('\nUsage: node install.js <project> <skill|preset>... [--hook] [--force] | --update | --remove <skill>...');
    return;
  }

  const [projectArg, ...names] = rest;
  const project = path.resolve(projectArg || '');
  if (!projectArg || !fs.existsSync(project)) fail(`project folder not found: ${projectArg || '(none)'}`);
  const rec = readRecord(project);
  const force = flags.has('--force');
  const log = [];

  if (flags.has('--remove')) {
    if (!names.length) fail('name the skills to remove');
    for (const n of names) {
      if (!rec.skills[n]) { log.push(`skipped ${n}: not installed by this script`); continue; }
      const users = Object.keys(rec.skills).filter(o => o !== n && !names.includes(o) &&
        manifest.skills[o] && manifest.skills[o].requires.includes(n));
      if (users.length && !force) { log.push(`skipped ${n}: required by ${users.join(', ')} (use --force)`); continue; }
      fs.rmSync(path.join(project, '.claude', 'skills', n), { recursive: true, force: true });
      delete rec.skills[n];
      log.push(`removed ${n}`);
    }
  } else {
    const wanted = flags.has('--update')
      ? Object.keys(rec.skills).filter(n => manifest.skills[n])
      : resolve(names);
    if (!wanted.length) fail(flags.has('--update') ? 'nothing installed yet' : 'name at least one skill or preset (see --list)');
    for (const n of wanted) log.push(copySkill(project, n, rec, force));
    if (flags.has('--hook') || (flags.has('--update') && rec.hook)) log.push(installHook(project, rec));
  }

  writeRecord(project, rec);
  console.log(log.join('\n'));
  console.log(`record: .claude/workflow-skills.json (library ${rec.version})`);
}

try { main(); } catch (e) { fail(e.message); }
