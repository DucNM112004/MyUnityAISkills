#!/usr/bin/env node
// Unity cold batch-mode runner: starts a new Unity process per run. Use it when no Editor has the
// project open (CI, or a machine without the Unity CLI); otherwise prefer unity-cli.js, which runs
// inside the open Editor in seconds.
//
//   node unity-batch.js compile [--project .] [--editor <Unity exe>]
//   node unity-batch.js test    [--platform EditMode|PlayMode] [--filter <regex;names>] [--project .] [--editor <exe>]
//   node unity-batch.js parse-log <log file>        (summarise an existing Editor/batch log)
//   node unity-batch.js parse-results <xml file>    (summarise an existing NUnit result file)
//
// Editor path: --editor, else docs/ProjectConfig.yaml -> unity.editor_path, else $UNITY_EDITOR,
// else the Unity Hub default for the version in ProjectSettings/ProjectVersion.txt.
// Unity locks a project to one instance: if the project is open in the Editor this exits 3
// (pass --force to try anyway). `test` stops early if com.unity.test-framework is not installed.
// Output goes to <project>/TestResults/.
// Exit codes: 0 ok, 1 compile errors / failing tests, 3 could not run (see message).
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) args[key] = true;
      else { args[key] = next; i++; }
    } else args._.push(a);
  }
  return args;
}

function fail(msg, code = 3) {
  console.error(msg);
  process.exit(code);
}

function readText(p) {
  try { return fs.readFileSync(p, 'utf8'); } catch { return null; }
}

function editorVersion(project) {
  const txt = readText(path.join(project, 'ProjectSettings', 'ProjectVersion.txt'));
  const m = txt && txt.match(/m_EditorVersion:\s*(\S+)/);
  return m ? m[1] : null;
}

function configEditorPath(project) {
  const yaml = readText(path.join(project, 'docs', 'ProjectConfig.yaml'));
  if (!yaml) return null;
  // Minimal read of `unity:` -> `editor_path:` (no YAML dependency).
  let inUnity = false;
  for (const line of yaml.split(/\r?\n/)) {
    if (/^\S/.test(line)) inUnity = /^unity:\s*(#.*)?$/.test(line);
    else if (inUnity) {
      const m = line.match(/^\s+editor_path:\s*("([^"]*)"|'([^']*)'|([^#\s][^#]*?))\s*(#.*)?$/);
      if (m) return (m[2] || m[3] || m[4] || '').trim() || null;
    }
  }
  return null;
}

function hubDefault(version) {
  if (!version) return null;
  if (process.platform === 'win32') return `C:/Program Files/Unity/Hub/Editor/${version}/Editor/Unity.exe`;
  if (process.platform === 'darwin') return `/Applications/Unity/Hub/Editor/${version}/Unity.app/Contents/MacOS/Unity`;
  return path.join(os.homedir(), 'Unity', 'Hub', 'Editor', version, 'Editor', 'Unity');
}

function resolveEditor(project, args) {
  const version = editorVersion(project);
  const candidates = [
    ['--editor', typeof args.editor === 'string' ? args.editor : null],
    ['ProjectConfig unity.editor_path', configEditorPath(project)],
    ['$UNITY_EDITOR', process.env.UNITY_EDITOR || null],
    [`Unity Hub default for ${version || '?'}`, hubDefault(version)],
  ];
  for (const [source, p] of candidates) {
    if (p && fs.existsSync(p)) return { exe: p, source, version };
  }
  const tried = candidates.filter(c => c[1]).map(c => `  ${c[0]}: ${c[1]}`).join('\n');
  fail(`Unity editor not found${version ? ` (project uses ${version})` : ''}. Tried:\n${tried || '  nothing'}\n` +
       'Set unity.editor_path in docs/ProjectConfig.yaml or pass --editor.');
}

// Test Framework version: resolved (packages-lock.json, includes indirect dependencies) or declared (manifest.json).
// Returns { version, source } or null when the package is known to be absent, or undefined when unknown.
function testFrameworkPackage(project) {
  const id = 'com.unity.test-framework';
  const read = f => { try { return JSON.parse(readText(path.join(project, 'Packages', f)) || 'null'); } catch { return null; } };
  const lock = read('packages-lock.json');
  if (lock && lock.dependencies) {
    const e = lock.dependencies[id];
    return e ? { version: e.version, source: e.depth > 0 ? 'indirect dependency' : 'manifest' } : null;
  }
  const manifest = read('manifest.json');
  if (manifest && manifest.dependencies) {
    const v = manifest.dependencies[id];
    return v ? { version: v, source: 'manifest' } : undefined; // may still come in indirectly; unknown until resolved
  }
  return undefined;
}

function builtInVersion(editorExe, id) {
  // <Editor dir>/Data/Resources/PackageManager/BuiltInPackages/<id>/package.json (Windows/Linux layout)
  const dirs = [path.join(path.dirname(editorExe), 'Data'), path.join(path.dirname(editorExe), '..', 'Resources')];
  for (const d of dirs) {
    const p = path.join(d, 'Resources', 'PackageManager', 'BuiltInPackages', id, 'package.json');
    try { return JSON.parse(fs.readFileSync(p, 'utf8')).version; } catch { /* try next */ }
  }
  return null;
}

// Unity keeps Temp/UnityLockfile open while the project is loaded.
function projectIsOpen(project) {
  const lock = path.join(project, 'Temp', 'UnityLockfile');
  if (!fs.existsSync(lock)) return false;
  if (process.platform !== 'win32') return true; // cannot cheaply test the lock; assume open
  try { const fd = fs.openSync(lock, 'r+'); fs.closeSync(fd); return false; } // stale lockfile
  catch { return true; }
}

function run(exe, unityArgs) {
  const started = Date.now();
  const r = spawnSync(exe, unityArgs, { stdio: 'ignore', windowsHide: true });
  if (r.error) fail(`Could not start Unity: ${r.error.message}`);
  return { code: r.status, seconds: Math.round((Date.now() - started) / 1000) };
}

function summariseLog(logText) {
  const errors = new Map();
  let warnings = 0;
  for (const line of logText.split(/\r?\n/)) {
    const m = line.match(/^(.*?\.cs)\((\d+),(\d+)\):\s*(error|warning)\s+(CS\d+):\s*(.*)$/);
    if (!m) continue;
    if (m[4] === 'warning') { warnings++; continue; }
    const key = `${m[1]}:${m[2]}:${m[3]} ${m[5]}`;
    if (!errors.has(key)) errors.set(key, `${m[1].replace(/\\/g, '/')}(${m[2]},${m[3]}): ${m[5]} ${m[6].trim()}`);
  }
  const otherErrors = [];
  for (const re of [/Scripts have compiler errors\./, /Aborting batchmode due to failure/,
                    /An error occurred while resolving packages/, /It looks like another Unity instance is running/,
                    /No valid Unity Editor license found/, /Multiple Unity instances cannot open the same project/]) {
    const m = logText.match(re);
    if (m) otherErrors.push(m[0]);
  }
  return { errors: [...errors.values()], warnings, otherErrors };
}

function decodeXml(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}

function summariseResults(xml) {
  const run = xml.match(/<test-run\b([^>]*)>/);
  const attr = (src, name) => { const m = src && src.match(new RegExp(`\\b${name}="([^"]*)"`)); return m ? m[1] : null; };
  const totals = run ? {
    total: +attr(run[1], 'total') || 0, passed: +attr(run[1], 'passed') || 0,
    failed: +attr(run[1], 'failed') || 0, skipped: +attr(run[1], 'skipped') || 0,
    result: attr(run[1], 'result') || '?', duration: attr(run[1], 'duration'),
  } : null;
  const failures = [];
  const caseRe = /<test-case\b([^>]*?)(\/>|>([\s\S]*?)<\/test-case>)/g;
  let m;
  while ((m = caseRe.exec(xml))) {
    if (attr(m[1], 'result') !== 'Failed') continue;
    const body = m[3] || '';
    const msg = body.match(/<message>\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*<\/message>/);
    const stack = body.match(/<stack-trace>\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*<\/stack-trace>/);
    const firstFrame = stack ? (stack[1].split(/\r?\n/).find(l => /\.cs:\d+|\.cs:line \d+/.test(l)) || '').trim() : '';
    failures.push({
      name: decodeXml(attr(m[1], 'fullname') || attr(m[1], 'name') || '?'),
      message: msg ? msg[1].trim() : '',
      at: firstFrame,
    });
  }
  return { totals, failures };
}

function printLogSummary(s, logPath) {
  if (s.errors.length) {
    console.log(`Compile errors (${s.errors.length}):`);
    for (const e of s.errors.slice(0, 50)) console.log(`  ${e}`);
    if (s.errors.length > 50) console.log(`  ... ${s.errors.length - 50} more in ${logPath}`);
  }
  for (const e of s.otherErrors) console.log(`Log: ${e}`);
  console.log(`Warnings: ${s.warnings}. Full log: ${logPath}`);
}

function printResults(r, xmlPath) {
  if (!r.totals) { console.log(`No <test-run> in ${xmlPath}.`); return; }
  const t = r.totals;
  console.log(`Tests: ${t.result} — ${t.passed}/${t.total} passed, ${t.failed} failed, ${t.skipped} skipped` +
              (t.duration ? ` (${Math.round(+t.duration)}s)` : ''));
  for (const f of r.failures.slice(0, 30)) {
    console.log(`  FAIL ${f.name}`);
    if (f.message) console.log(`       ${f.message.split(/\r?\n/).slice(0, 4).join('\n       ')}`);
    if (f.at) console.log(`       ${f.at}`);
  }
  if (r.failures.length > 30) console.log(`  ... ${r.failures.length - 30} more in ${xmlPath}`);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];

  if (cmd === 'parse-log') {
    const text = readText(args._[1] || '') ?? fail(`Cannot read log: ${args._[1]}`);
    const s = summariseLog(text);
    printLogSummary(s, args._[1]);
    process.exit(s.errors.length ? 1 : 0);
  }
  if (cmd === 'parse-results') {
    const xml = readText(args._[1] || '') ?? fail(`Cannot read results: ${args._[1]}`);
    const r = summariseResults(xml);
    printResults(r, args._[1]);
    process.exit(r.totals && r.totals.failed === 0 ? 0 : 1);
  }
  if (cmd !== 'compile' && cmd !== 'test') {
    fail('Usage: unity-batch.js compile|test|parse-log <log>|parse-results <xml> ' +
         '[--project .] [--editor exe] [--platform EditMode|PlayMode] [--filter f] [--force]');
  }

  const project = path.resolve(typeof args.project === 'string' ? args.project : '.');
  if (!fs.existsSync(path.join(project, 'ProjectSettings'))) fail(`Not a Unity project: ${project}`);
  if (!args.force && projectIsOpen(project)) {
    fail('The project is open in the Unity Editor (Temp/UnityLockfile is held). Batch mode cannot open it.\n' +
         'Close the Editor, run in a second checkout (git worktree) of the project, or use the Editor Test Runner\n' +
         'and paste the results.');
  }
  const editor = resolveEditor(project, args);
  const outDir = path.join(project, 'TestResults');
  fs.mkdirSync(outDir, { recursive: true });
  console.log(`Unity ${editor.version || ''} (${editor.source}): ${editor.exe}`);

  if (cmd === 'compile') {
    const logPath = path.join(outDir, 'compile.log');
    const r = run(editor.exe, ['-batchmode', '-nographics', '-quit', '-projectPath', project, '-logFile', logPath]);
    const s = summariseLog(readText(logPath) || '');
    printLogSummary(s, logPath);
    const ok = r.code === 0 && s.errors.length === 0;
    console.log(`${ok ? 'COMPILE OK' : 'COMPILE FAILED'} (exit ${r.code}, ${r.seconds}s)`);
    process.exit(ok ? 0 : 1);
  }

  const tf = testFrameworkPackage(project);
  if (tf === null) {
    const v = builtInVersion(editor.exe, 'com.unity.test-framework');
    fail('The Unity Test Framework package (com.unity.test-framework) is not installed, so there are no tests to run.\n' +
         `Add it to Packages/manifest.json ("com.unity.test-framework": "${v || '<version>'}"${v ? `, the version bundled with Unity ${editor.version}` : ''})\n` +
         'or with Window > Package Manager > Unity Registry > Test Framework, then run again.');
  }
  if (tf) console.log(`Test Framework ${tf.version} (${tf.source})`);
  else console.log('Test Framework: not declared in manifest.json and packages-lock.json is missing; trying anyway.');

  const platform = typeof args.platform === 'string' ? args.platform : 'EditMode';
  if (!/^(EditMode|PlayMode)$/.test(platform)) fail(`--platform must be EditMode or PlayMode, got ${platform}`);
  const xmlPath = path.join(outDir, `${platform.toLowerCase()}.xml`);
  const logPath = path.join(outDir, `${platform.toLowerCase()}.log`);
  try { fs.unlinkSync(xmlPath); } catch { /* none yet */ }
  const unityArgs = ['-batchmode', '-projectPath', project, '-runTests', '-testPlatform', platform,
                     '-testResults', xmlPath, '-logFile', logPath];
  if (platform === 'EditMode') unityArgs.splice(1, 0, '-nographics');
  if (typeof args.filter === 'string') unityArgs.push('-testFilter', args.filter);
  const r = run(editor.exe, unityArgs);
  const xml = readText(xmlPath);
  if (!xml) {
    // No results: usually compile errors or a startup failure.
    printLogSummary(summariseLog(readText(logPath) || ''), logPath);
    fail(`TESTS DID NOT RUN (exit ${r.code}, ${r.seconds}s). Read ${logPath}.`, r.code === 0 ? 3 : 1);
  }
  const res = summariseResults(xml);
  printResults(res, xmlPath);
  // Unity: 0 = all passed, 2 = some failed, other = run failed.
  console.log(`exit ${r.code}, ${r.seconds}s`);
  process.exit(r.code === 0 && res.totals && res.totals.failed === 0 ? 0 : 1);
}

if (require.main === module) main();
module.exports = { testFrameworkPackage, readText };
