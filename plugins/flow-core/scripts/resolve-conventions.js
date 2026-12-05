#!/usr/bin/env node
// Resolve a project's conventions from docs/ProjectConfig.yaml into generated files.
//
//   node resolve-conventions.js --project <dir> --library <stack-plugin>/conventions [--list] [--check]
//
// Library layout (in a stack plugin, e.g. unity-flow/conventions/):
//   _library.json                 axes, defaults, generated rule-file names and path globs
//   _base*.md / _base*.lint.json  always included
//   <axis>/<option>.md            one module per option   (+ optional <option>.lint.json)
// Project overrides (in the game project):
//   docs/conventions/<axis>.md    replaces the library module for that axis (+ <axis>.lint.json)
//   docs/conventions/project.md   always added on top (+ project.lint.json)
//
// Outputs (in the project; commit them so the team shares them):
//   .claude/flow/conventions.md        everything Claude must follow, for skills to read
//   .claude/flow/conventions.lock.json resolved choices + lint rules, for hooks
//   .claude/rules/<rulesFile>          the "## Rules" sections, path-scoped (auto-loaded)
//   .claude/rules/<testRulesFile>      rules of modules with rules_target: tests
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// ---------- tiny YAML subset: maps, scalars, block lists, flow lists, comments ----------
function stripComment(line) {
  let q = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === '#' && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i);
  }
  return line;
}
function scalar(v) {
  v = v.trim();
  if (v === '') return null;
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1);
  if (v.startsWith('[') && v.endsWith(']')) {
    const inner = v.slice(1, -1).trim();
    return inner ? inner.split(',').map(s => scalar(s)) : [];
  }
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return v;
}
function parseYaml(text) {
  const root = {};
  const stack = [{ indent: -1, obj: root }];
  let pendingKey = null; // { parent, key, indent }
  for (const raw of text.split(/\r?\n/)) {
    const line = stripComment(raw).replace(/\s+$/, '');
    if (!line.trim()) continue;
    const indent = line.match(/^ */)[0].length;
    const body = line.trim();
    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) stack.pop();
    const parent = stack[stack.length - 1].obj;
    if (body.startsWith('- ')) {
      if (pendingKey && Array.isArray(pendingKey.parent[pendingKey.key]) === false) {
        pendingKey.parent[pendingKey.key] = [];
      }
      const target = pendingKey ? pendingKey.parent[pendingKey.key] : null;
      if (Array.isArray(target)) target.push(scalar(body.slice(2)));
      continue;
    }
    const m = body.match(/^([^:]+):(.*)$/);
    if (!m) continue;
    const key = m[1].trim();
    const rest = m[2];
    if (rest.trim() === '') {
      parent[key] = {};
      pendingKey = { parent, key, indent };
      stack.push({ indent, obj: parent[key] });
    } else {
      parent[key] = scalar(rest);
      pendingKey = null;
    }
  }
  // empty maps that were really block lists were converted above; leave other empty maps as {}
  return root;
}
function get(obj, dotted) {
  return dotted.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), obj);
}

// ---------- modules ----------
function readModule(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const meta = {};
  let body = text;
  const fm = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (fm) {
    for (const l of fm[1].split('\n')) {
      const m = l.match(/^([\w-]+):\s*(.*)$/);
      if (m) meta[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
    }
    body = text.slice(fm[0].length);
  }
  return { file, meta, body: body.trim() };
}
function section(body, name) {
  const re = new RegExp(`^## ${name}\\s*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm');
  const m = body.match(re);
  return m ? m[1].trim() : '';
}
function demote(body) {
  return body.replace(/^(#{1,5}) /gm, '$1# ');
}
function readLint(file) {
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(`invalid JSON in ${file}: ${e.message}`);
  }
}
function options(library, axis) {
  const dir = path.join(library, axis);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.md')).map(f => f.slice(0, -3)).sort();
}

// ---------- main ----------
function args() {
  const a = { list: false, check: false };
  const v = process.argv.slice(2);
  for (let i = 0; i < v.length; i++) {
    if (v[i] === '--project') a.project = v[++i];
    else if (v[i] === '--library') a.library = v[++i];
    else if (v[i] === '--list') a.list = true;
    else if (v[i] === '--check') a.check = true;
  }
  return a;
}

function resolve(projectDir, library) {
  const errors = [];
  const libMeta = readLint(path.join(library, '_library.json'));
  if (!libMeta) throw new Error(`no _library.json in ${library}`);

  const configPath = path.join(projectDir, 'docs', 'ProjectConfig.yaml');
  if (!fs.existsSync(configPath)) throw new Error(`missing ${configPath}`);
  const configText = fs.readFileSync(configPath, 'utf8').replace(/\r\n/g, '\n');
  const config = parseYaml(configText);
  const chosen = config.conventions || {};
  const projConvDir = path.join(projectDir, 'docs', 'conventions');

  const modules = []; // { axis, value, source, module, lint }
  // base modules (always)
  for (const f of fs.readdirSync(library).filter(f => /^_base.*\.md$/.test(f)).sort()) {
    const m = readModule(path.join(library, f));
    modules.push({ axis: '_base', value: f.slice(0, -3), source: `plugin:${f}`, module: m,
      lint: readLint(path.join(library, f.replace(/\.md$/, '.lint.json'))) });
  }

  const axes = libMeta.axes || {};
  for (const axis of Object.keys(chosen)) {
    if (!axes[axis] && !fs.existsSync(path.join(projConvDir, `${axis}.md`))) {
      errors.push(`unknown axis "${axis}" (known: ${Object.keys(axes).join(', ')}); add docs/conventions/${axis}.md to define a project-only axis`);
    }
  }
  const allAxes = [...new Set([...Object.keys(axes), ...Object.keys(chosen)])];
  const resolved = {};
  for (const axis of allAxes) {
    const value = chosen[axis] !== undefined && chosen[axis] !== null ? String(chosen[axis]) : (axes[axis] || {}).default;
    const projectFile = path.join(projConvDir, `${axis}.md`);
    if (fs.existsSync(projectFile)) {
      modules.push({ axis, value, source: `project:docs/conventions/${axis}.md`, module: readModule(projectFile),
        lint: readLint(path.join(projConvDir, `${axis}.lint.json`)) });
      resolved[axis] = { value, source: `project:docs/conventions/${axis}.md` };
      continue;
    }
    if (!value) { errors.push(`axis "${axis}" has no value and no default`); continue; }
    if (value === 'custom') { errors.push(`axis "${axis}" is "custom" but docs/conventions/${axis}.md does not exist`); continue; }
    const libFile = path.join(library, axis, `${value}.md`);
    if (!fs.existsSync(libFile)) {
      errors.push(`axis "${axis}": no option "${value}" (available: ${options(library, axis).join(', ') || 'none'}, or write docs/conventions/${axis}.md)`);
      continue;
    }
    modules.push({ axis, value, source: `plugin:${axis}/${value}.md`, module: readModule(libFile),
      lint: readLint(path.join(library, axis, `${value}.lint.json`)) });
    resolved[axis] = { value, source: `plugin:${axis}/${value}.md` };
  }
  const projectExtra = path.join(projConvDir, 'project.md');
  if (fs.existsSync(projectExtra)) {
    modules.push({ axis: 'project', value: 'project', source: 'project:docs/conventions/project.md',
      module: readModule(projectExtra), lint: readLint(path.join(projConvDir, 'project.lint.json')) });
  }
  if (errors.length) return { errors };

  // ---------- build outputs ----------
  const codeRoots = [].concat(get(config, libMeta.codeRootsKey || '') || libMeta.defaultCodeRoots || []).filter(Boolean);
  const disabled = [].concat(get(config, 'lint.disabled') || []).filter(Boolean);
  const hash = crypto.createHash('sha1').update(configText).digest('hex');
  const header = (what) => `<!-- GENERATED by /flow-core:configure from docs/ProjectConfig.yaml (config sha1 ${hash.slice(0, 12)}). ` +
    `Do not edit: change ProjectConfig "conventions:" or docs/conventions/*.md, then re-run /flow-core:configure. -->\n# ${what}\n`;

  // conventions.md (full brief for skills)
  const table = ['| Axis | Choice | Source |', '|---|---|---|',
    ...Object.entries(resolved).map(([a, r]) => `| ${a} | ${r.value} | ${r.source} |`)];
  const brief = [header('Project conventions'),
    'These conventions **override every code example in the flow skills**. When a skill example differs (e.g. it uses `Awaitable` but async is `unitask`), translate it using the module below.\n',
    ...table, ''];
  for (const x of modules) {
    const title = x.axis === '_base' ? ((x.module.meta.rules_target || 'code') === 'tests' ? 'Base test rules (all projects)' : 'Base rules (all projects)') : x.axis === 'project' ? 'Project-specific' : `${x.axis}: ${x.value}`;
    brief.push(`## ${title}`, `<!-- source: ${x.source} -->`, '', demote(x.module.body), '');
  }

  // rules files (Rules sections only)
  const rulesFor = (target) => modules
    .map(x => ({ x, rules: section(x.module.body, 'Rules') }))
    .filter(({ x, rules }) => rules && (x.module.meta.rules_target || 'code') === target)
    .map(({ x, rules }) => `## ${x.axis === '_base' ? (target === 'tests' ? 'Base (tests)' : 'Base') : x.axis === 'project' ? 'Project' : `${x.axis}: ${x.value}`}\n\n${rules}`);
  const globs = (patterns) => patterns.flatMap(p => p.includes('{root}')
    ? (codeRoots.length ? codeRoots : ['.']).map(r => {
      const root = String(r).replace(/^\.\/?/, '').replace(/\/$/, '');
      return root ? p.replace('{root}', root) : p.replace('{root}/', '');
    }) : [p]);
  const rulesDoc = (patterns, title, parts) =>
    `---\npaths:\n${globs(patterns).map(g => `  - "${g}"`).join('\n')}\n---\n\n${header(title)}\n` +
    'Checklist used by `/flow-core:review`. Details and code patterns: `.claude/flow/conventions.md`.\n\n' + parts.join('\n\n') + '\n';

  // lint (for hooks)
  const lint = { hotMethods: [], rules: [] };
  for (const x of modules) {
    if (!x.lint) continue;
    if (x.lint.hotMethods) lint.hotMethods.push(...[].concat(x.lint.hotMethods));
    for (const r of x.lint.rules || []) {
      lint.rules = lint.rules.filter(e => e.id !== r.id); // later modules override earlier ones by id
      lint.rules.push({ ...r, from: x.source });
    }
  }
  lint.rules = lint.rules.filter(r => !disabled.includes(r.id));

  const lock = {
    version: 1,
    stack: config.stack || libMeta.stack,
    configSha1: hash,
    codeRoots,
    conventions: resolved,
    lint: { ...lint, disabled }
  };

  const out = {};
  out[path.join('.claude', 'flow', 'conventions.md')] = brief.join('\n');
  out[path.join('.claude', 'flow', 'conventions.lock.json')] = JSON.stringify(lock, null, 2) + '\n';
  out[path.join('.claude', 'rules', libMeta.rulesFile)] = rulesDoc(libMeta.rulesPaths, 'Code conventions', rulesFor('code'));
  const testParts = rulesFor('tests');
  if (libMeta.testRulesFile && testParts.length) {
    out[path.join('.claude', 'rules', libMeta.testRulesFile)] = rulesDoc(libMeta.testRulesPaths, 'Test conventions', testParts);
  }
  return { out, lock };
}

function main() {
  const a = args();
  if (!a.library) throw new Error('--library is required');
  const library = path.resolve(a.library);
  if (a.list) {
    const lib = readLint(path.join(library, '_library.json'));
    for (const [axis, info] of Object.entries(lib.axes)) {
      console.log(`${axis} (default ${info.default}): ${options(library, axis).join(', ')}  — ${info.description || ''}`);
    }
    return 0;
  }
  if (!a.project) throw new Error('--project is required');
  const project = path.resolve(a.project);
  const result = resolve(project, library);
  if (result.errors) {
    console.error('Conventions not resolved:\n- ' + result.errors.join('\n- '));
    return 1;
  }
  const changed = [];
  for (const [rel, content] of Object.entries(result.out)) {
    const file = path.join(project, rel);
    const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
    if (old !== content) changed.push(rel.split(path.sep).join('/'));
    if (!a.check && old !== content) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, content);
    }
  }
  const lines = Object.entries(result.lock.conventions).map(([k, v]) => `  ${k}: ${v.value}  (${v.source})`);
  console.log(`Stack: ${result.lock.stack}\nConventions:\n${lines.join('\n')}`);
  console.log(`Lint rules: ${result.lock.lint.rules.map(r => r.id).join(', ') || 'none'}` +
    (result.lock.lint.disabled.length ? `  (disabled: ${result.lock.lint.disabled.join(', ')})` : ''));
  if (a.check) {
    console.log(changed.length ? `STALE: ${changed.join(', ')}` : 'Up to date.');
    return changed.length ? 1 : 0;
  }
  console.log(changed.length ? `Written: ${changed.join(', ')}` : 'No changes.');
  return 0;
}

try { process.exit(main()); } catch (e) { console.error(`resolve-conventions: ${e.message}`); process.exit(1); }
