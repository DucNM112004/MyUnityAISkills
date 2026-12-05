#!/usr/bin/env node
// Unity live runner: compiles and tests inside the Unity Editor that is already open, through the
// Unity CLI (`unity`, 1.x) and the project's Pipeline package (com.unity.pipeline >= 1.0.0).
// No new Unity process, no project lock: a recompile takes ~2 s and an EditMode run ~1 s.
//
//   node unity-cli.js status   [--project .]
//   node unity-cli.js compile  [--project .] [--strict] [--timeout 120]
//   node unity-cli.js test     [--platform EditMode|PlayMode] [--filter <text>] [--filter-type TestName|Assembly|Category]
//                              [--project .] [--timeout 600] [--no-compile]
//   node unity-cli.js console  [--project .] [--level log|warn|error] [--tail 50]
//
// `test` recompiles first and stops on compile errors: the Editor would otherwise run the last
// assemblies that compiled, so results would describe old code.
// Results go to <project>/TestResults/<platform>.json.
// Exit codes: 0 ok, 1 compile errors / failing tests, 3 could not run (see message).
// When no Editor has the project open, use unity-batch.js (cold batch mode) instead.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { testFrameworkPackage, readText } = require('./unity-batch.js');

const MIN_PIPELINE = [1, 0, 0];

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

const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function unity(cliArgs, timeoutMs = 15 * 60 * 1000) {
  const r = spawnSync('unity', cliArgs, {
    encoding: 'utf8', windowsHide: true, timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, UNITY_NO_BANNER: '1', UNITY_NON_INTERACTIVE: '1', UNITY_NO_PAGER: '1' },
  });
  if (r.error) {
    if (r.error.code === 'ENOENT') {
      fail('The Unity CLI (`unity`) is not installed or not on PATH.\n' +
           'Install it (Windows): irm https://unity.com/install.ps1 | iex   (macOS/Linux: curl -fsSL https://unity.com/install.sh | bash)\n' +
           'then open a new shell. Without it, use unity-batch.js with the Editor closed.');
    }
    return { code: -1, out: '', err: r.error.message, json: null };
  }
  let json = null;
  try { json = JSON.parse(r.stdout); } catch { /* not JSON */ }
  return { code: r.status, out: r.stdout || '', err: r.stderr || '', json };
}

// The Pipeline server restarts on every domain reload and rotates its token: callers see exit 12
// or a 401 for a few seconds. Wait for the Editor and retry.
function transient(r) {
  return r.code === 12 || r.code === 17 || /401 Unauthorized|EDITOR_NOT_RUNNING|Server Busy/.test(r.out + r.err);
}

function waitReady(project, seconds = 120) {
  return unity(['status', '--until-ready', '--project-path', project, '--timeout', String(seconds), '--format', 'json']);
}

function unityRetry(project, cliArgs, tries = 4) {
  let r;
  for (let i = 0; i < tries; i++) {
    r = unity(cliArgs);
    if (!transient(r)) return r;
    waitReady(project, 60);
  }
  return r;
}

function cmd(project, words, params = []) {
  return unityRetry(project, ['command', ...words, ...params, '--project-path', project, '--result-only', '--format', 'json']);
}

function cmdError(r) {
  const e = r.json && r.json.success === false && r.json.errors && r.json.errors[0];
  return e ? `${e.code}: ${e.message}` : null;
}

function explainExit(r, what) {
  const detail = cmdError(r) || (r.err || r.out).trim().split(/\r?\n/).slice(-3).join('\n');
  const why = {
    12: 'No running Editor answered (closed, still importing, or in Safe Mode because of compile errors).',
    14: 'The Editor did not answer in time (long import or compile). Run again with a larger --timeout.',
    17: 'The Editor is busy (importing, compiling or building). Run again when it is idle.',
    18: 'A dialog is blocking the Editor. See it with `unity command editor dialog`, answer it in the Editor, then run again.',
  }[r.code];
  fail(`${what} failed (unity exit ${r.code}). ${why || ''}\n${detail}`);
}

function semver(v) {
  const m = String(v || '').match(/(\d+)\.(\d+)\.(\d+)/);
  return m ? [+m[1], +m[2], +m[3]] : null;
}

function atLeast(v, min) {
  for (let i = 0; i < 3; i++) if (v[i] !== min[i]) return v[i] > min[i];
  return true;
}

function pipelinePackage(project) {
  const read = f => { try { return JSON.parse(readText(path.join(project, 'Packages', f)) || 'null'); } catch { return null; } };
  const lock = read('packages-lock.json');
  const fromLock = lock && lock.dependencies && lock.dependencies['com.unity.pipeline'];
  if (fromLock) return fromLock.version;
  const manifest = read('manifest.json');
  return (manifest && manifest.dependencies && manifest.dependencies['com.unity.pipeline']) || null;
}

const norm = p => path.resolve(p).replace(/[\\/]+$/, '').toLowerCase();

function findEditor(project) {
  const r = unity(['status', '--project-path', project, '--format', 'json']);
  const items = (r.json && r.json.data && (r.json.data.instances || r.json.data.items)) || [];
  return items.find(i => norm(i.projectPath || i.project || '') === norm(project)) || null;
}

function noEditor(project) {
  fail(`No Unity Editor with the Pipeline server has ${project} open.\n` +
       'Options:\n' +
       '  1. Open the project in the Unity Editor (or: unity open . --until-ready) and run again.\n' +
       '  2. Start a headless Editor that stays warm for many runs: unity open . --batchmode --until-ready\n' +
       '     (stop it later with: unity close .)\n' +
       '  3. One-off cold run with the Editor closed: node unity-batch.js compile|test ...');
}

function preflight(project) {
  if (!fs.existsSync(path.join(project, 'ProjectSettings'))) fail(`Not a Unity project: ${project}`);
  const ver = unity(['--version']);
  const cli = semver(ver.out);
  if (!cli || cli[0] < 1) fail(`Unity CLI 1.x required, found: ${(ver.out || ver.err).trim() || 'unknown'}. Run: unity self-update`);
  const pv = pipelinePackage(project);
  if (!pv) {
    fail('The Pipeline package (com.unity.pipeline) is not in this project, so the CLI cannot reach the Editor.\n' +
         'Add it with `unity pipeline install` (edits Packages/manifest.json; needs Unity 6.0+), let the Editor\n' +
         'recompile, then run again. Ask the user before installing.');
  }
  const v = semver(pv);
  if (v && !atLeast(v, MIN_PIPELINE)) {
    fail(`Pipeline package ${pv} is too old: commands were renamed in 1.0 (run_tests -> test run).\n` +
         'Upgrade it with `unity pipeline upgrade` (edits Packages/manifest.json). Ask the user first.');
  }
  let ed = findEditor(project);
  if (!ed) noEditor(project);
  if (ed.state !== 'ready') {
    const w = waitReady(project, 120);
    if (w.code !== 0) {
      fail(`The Editor for ${project} is "${ed.state}" and did not become ready in 120 s.\n` +
           'It may be importing, showing a dialog, or in Safe Mode (compile errors). Check the Editor window.');
    }
    ed = findEditor(project) || ed;
  }
  return { editor: ed, pipeline: pv, cli: cli.join('.') };
}

function rel(project, file) {
  const f = String(file || '').replace(/\\/g, '/');
  const p = project.replace(/\\/g, '/');
  return f.toLowerCase().startsWith(p.toLowerCase() + '/') ? f.slice(p.length + 1) : f;
}

function compileErrorsFromConsole(project) {
  const seen = new Map();
  for (const e of consoleSince(project, null, 'error', 500)) {
    const m = /^(.*?\.cs)\((\d+),(\d+)\):\s*error\s+(CS\d+):\s*(.*)$/m.exec(e.message || '');
    // The buffer keeps history: drop entries for files that no longer exist (older ones may still be stale).
    if (m && fs.existsSync(path.resolve(project, m[1]))) seen.set(`${m[1]}:${m[2]}:${m[3]}:${m[4]}`, { file: m[1], line: +m[2], column: +m[3], code: m[4], message: m[5].trim() });
  }
  return [...seen.values()];
}

function compile(project, args) {
  const params = ['recompile', '--project-path', project, '--format', 'json',
                  '--timeout', String(+args.timeout || 120)];
  if (args.strict) params.push('--strict');
  const started = Date.now();
  const r = unityRetry(project, params);
  let data = r.json && r.json.data;
  // Unchanged broken scripts: the Editor skips the recompile and returns no error list. Read the console.
  if (!data && /still have compile errors/.test(cmdError(r) || r.err)) {
    data = { status: 'unchanged', errors: compileErrorsFromConsole(project), warnings: [] };
  }
  if (!data) explainExit(r, 'Recompile');
  const errors = data.errors || [];
  const warnings = data.warnings || [];
  const secs = ((Date.now() - started) / 1000).toFixed(1);
  if (errors.length) {
    console.log(`Compile errors (${errors.length}):`);
    for (const e of errors.slice(0, 50)) {
      console.log(e.file ? `  ${rel(project, e.file)}(${e.line},${e.column}): ${e.code} ${e.message}` : `  ${e.raw || e.message}`);
    }
    if (errors.length > 50) console.log(`  ... ${errors.length - 50} more`);
  }
  if (args.strict && warnings.length) {
    for (const w of warnings.slice(0, 30)) console.log(`  warning ${rel(project, w.file)}(${w.line},${w.column}): ${w.code} ${w.message}`);
  }
  const ok = r.code === 0 && errors.length === 0;
  console.log(`${ok ? 'COMPILE OK' : 'COMPILE FAILED'} (${data.status}, ${warnings.length} warnings, ${secs}s)`);
  return ok;
}

function consoleCursor(project) {
  const r = cmd(project, ['console', 'status']);
  return r.json && typeof r.json.cursor === 'number' ? { cursor: r.json.cursor, session: r.json.session } : null;
}

function consoleSince(project, since, level = 'log', tail = 500) {
  const params = ['--tail', String(tail), '--level', level];
  if (since) params.push('--since', String(since.cursor), '--since-session', since.session);
  const r = cmd(project, ['console', 'get'], params);
  return (r.json && r.json.entries) || [];
}

// Pipeline 1.0.1: `test status` answers "Unknown error" after a PlayMode run with a failing test.
// The Editor still logs the totals, so read them from the console.
function collectorTotals(project, since) {
  for (const e of consoleSince(project, since).reverse()) {
    const m = /\[TestResultCollector\] Run finished: (\d+) total, (\d+) passed, (\d+) failed/.exec(e.message || '');
    if (m) return { total: +m[1], passed: +m[2], failed: +m[3] };
  }
  return null;
}

// EditMode runs synchronously over HTTP; with --format json the CLI streams one JSON line per test
// (passed ones included). Exit 0 = all passed, 6 = some failed, 2 = no test matched.
function runEditMode(project, params, timeout, noMatch, noTests) {
  const cliArgs = ['command', 'test', 'run', ...params, '--project-path', project, '--format', 'json',
                   '--timeout', String(timeout + 30)];
  let r;
  for (let i = 0; i < 3; i++) {
    r = unity(cliArgs);
    if (!transient(r)) break;
    waitReady(project, 60);
  }
  if (noMatch(r.out + r.err)) noTests();
  const results = [];
  for (const line of r.out.split(/\r?\n/)) {
    if (!line.startsWith('{')) continue;
    try { const o = JSON.parse(line); if (o.fullName && o.status) results.push(o); } catch { /* not a result line */ }
  }
  if (!results.length) explainExit(r, 'The EditMode test run');
  const count = s => results.filter(x => x.status === s).length;
  const passed = count('Passed');
  const failed = count('Failed');
  return { status: 'completed', summary: { total: results.length, passed, failed, skipped: results.length - passed - failed }, results };
}

// PlayMode must run async (entering Play Mode reloads the domain and drops the HTTP request): start, then poll.
function runPlayMode(project, params, timeout, started, noMatch, noTests) {
  const since = consoleCursor(project);
  const start = cmd(project, ['test', 'run'], [...params, '--async-tests', 'true']);
  if (noMatch(start.out + start.err)) noTests();
  if (start.code !== 0) explainExit(start, 'Starting the PlayMode run');
  let sawRunning = false;
  let lastError = null;
  while ((Date.now() - started) / 1000 < timeout + 30) {
    sleep(1000);
    const s = cmd(project, ['test', 'status'], ['--detail', 'failures']);
    const st = s.json && s.json.status;
    if (st === 'running') { sawRunning = true; continue; }
    if (st === 'completed') return s.json;
    lastError = cmdError(s) || (s.err || s.out).trim();
    if (noMatch(lastError)) noTests();
    if (sawRunning && /Unknown error/.test(lastError || '')) {
      const totals = collectorTotals(project, since);
      if (totals) return { status: 'completed', summary: totals, results: null, degraded: true };
    }
  }
  fail(`No PlayMode result after ${timeout}s.${lastError ? ` Last answer: ${lastError}` : ''}\n` +
       'Check the Test Runner window in the Editor, or run unity-batch.js with the Editor closed.');
}

function test(project, args) {
  const platform = typeof args.platform === 'string' ? args.platform : 'EditMode';
  if (!/^(EditMode|PlayMode)$/.test(platform)) fail(`--platform must be EditMode or PlayMode, got ${platform}`);
  const tf = testFrameworkPackage(project);
  if (tf === null) {
    fail('The Unity Test Framework package (com.unity.test-framework) is not installed, so there are no tests to run.\n' +
         'Add it in Window > Package Manager > Unity Registry > Test Framework, or to Packages/manifest.json.');
  }
  if (!args['no-compile']) {
    if (!compile(project, args)) fail('TESTS NOT RUN: fix the compile errors first (the Editor would run the old assemblies).', 1);
    waitReady(project, 120);
  }
  const timeout = +args.timeout || 600;
  const params = ['--mode', platform === 'PlayMode' ? 'playmode' : 'editor'];
  if (typeof args.filter === 'string') params.push('--filter', args.filter);
  if (typeof args['filter-type'] === 'string') params.push('--filter-type', args['filter-type']);
  const started = Date.now();
  const noMatch = text => /No selected tests found|No \w+ tests matched/.test(text || '');
  const noTests = () => fail(`No ${platform} tests ran${args.filter ? ` for filter "${args.filter}"` : ''}.`, 3);
  const result = platform === 'EditMode'
    ? runEditMode(project, params, timeout, noMatch, noTests)
    : runPlayMode(project, params, timeout, started, noMatch, noTests);
  const secs = ((Date.now() - started) / 1000).toFixed(1);

  const outDir = path.join(project, 'TestResults');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, `${platform.toLowerCase()}.json`);
  fs.writeFileSync(outPath, JSON.stringify(result, null, 2));

  const t = result.summary || { total: 0, passed: 0, failed: 0, skipped: 0 };
  if (!t.total) fail(`No ${platform} tests ran${args.filter ? ` for filter "${args.filter}"` : ''} (${secs}s).`, 3);
  const verdict = t.failed ? 'Failed' : 'Passed';
  console.log(`Tests (${platform}): ${verdict} — ${t.passed}/${t.total} passed, ${t.failed} failed, ${t.skipped || 0} skipped (${secs}s)`);
  const failures = (result.results || []).filter(x => x.status === 'Failed');
  for (const f of failures.slice(0, 30)) {
    console.log(`  FAIL ${f.fullName}`);
    if (f.message) console.log(`       ${f.message.trim().split(/\r?\n/).slice(0, 4).join('\n       ')}`);
    const frame = (f.stackTrace || '').split(/\r?\n/).find(l => /\.cs:\d+|\.cs:line \d+/.test(l));
    if (frame) console.log(`       ${rel(project, frame.trim().replace(/^.* in /, ''))}`);
  }
  if (failures.length > 30) console.log(`  ... ${failures.length - 30} more in ${outPath}`);
  if (result.degraded) {
    console.log('  (Failure names unavailable: Pipeline 1.0.1 cannot report a failed PlayMode run. Open Window > General >\n' +
                '   Test Runner in the Editor for details, or run unity-batch.js test --platform PlayMode with the Editor closed.)');
  }
  return t.failed === 0;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const sub = args._[0];
  if (!['status', 'compile', 'test', 'console'].includes(sub)) {
    fail('Usage: unity-cli.js status|compile|test|console [--project .] [--platform EditMode|PlayMode] ' +
         '[--filter f] [--filter-type TestName|Assembly|Category] [--strict] [--timeout s] [--level error] [--tail n]');
  }
  const project = path.resolve(typeof args.project === 'string' ? args.project : '.');
  const info = preflight(project);
  console.log(`Editor ${info.editor.version || info.editor.editorVersion || ''} pid ${info.editor.pid} port ${info.editor.port}` +
              ` (${info.editor.state}), Pipeline ${info.pipeline}, CLI ${info.cli}`);

  if (sub === 'status') process.exit(0);
  if (sub === 'compile') process.exit(compile(project, args) ? 0 : 1);
  if (sub === 'test') process.exit(test(project, args) ? 0 : 1);
  if (sub === 'console') {
    const level = typeof args.level === 'string' ? args.level : 'error';
    const entries = consoleSince(project, null, level, +args.tail || 50);
    for (const e of entries) {
      console.log(`[${e.level}] ${(e.message || '').split(/\r?\n/)[0]}`);
      const frame = (e.stackTrace || '').split(/\r?\n/).find(l => /\.cs:\d+/.test(l));
      if (frame) console.log(`    ${frame.trim()}`);
    }
    console.log(`${entries.length} ${level}+ entries.`);
    process.exit(0);
  }
}

main();
