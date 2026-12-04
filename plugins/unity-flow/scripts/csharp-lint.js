#!/usr/bin/env node
// PostToolUse hook (Edit|Write|MultiEdit): fast, non-blocking checks of the team's Unity
// rules on the C# file Claude just changed. Findings go back to Claude as additionalContext.
// Heuristic (regex) only: it misses things and can be wrong; /flow-core:review is the real check.
'use strict';
const fs = require('fs');
const path = require('path');

function readInput() {
  try { return JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { return {}; }
}

function stripComments(line, state) {
  // Removes // comments and /* */ blocks (state.inBlock carries across lines). Strings are not parsed.
  let out = '';
  for (let i = 0; i < line.length; i++) {
    if (state.inBlock) {
      if (line[i] === '*' && line[i + 1] === '/') { state.inBlock = false; i++; }
      continue;
    }
    if (line[i] === '/' && line[i + 1] === '/') break;
    if (line[i] === '/' && line[i + 1] === '*') { state.inBlock = true; i++; continue; }
    out += line[i];
  }
  return out;
}

const HOT_METHOD = /\bvoid\s+(Update|FixedUpdate|LateUpdate)\s*\(/;
const LOOKUP_IN_HOT = /\b(GetComponent(InChildren|InParent|s)?\s*[<(]|GameObject\.Find|FindObjectOfType|FindFirstObjectByType|FindAnyObjectByType|FindObjectsOfType|FindObjectsByType|Camera\.main)\b/;
const LEGACY_INPUT = /\bInput\.(GetKey|GetKeyDown|GetKeyUp|GetAxis|GetAxisRaw|GetButton|GetButtonDown|GetButtonUp|GetMouseButton|GetMouseButtonDown|GetMouseButtonUp|mousePosition|touches|GetTouch)\b/;
const RAW_LOG = /\bDebug\.(Log|LogWarning|LogError|LogFormat|LogWarningFormat|LogErrorFormat)\s*\(/;
// public field: "public <type> _name;" or "= value;" — no parentheses (method), no braces/arrow (property)
const PUBLIC_FIELD = /^\s*public\s+(?!(static|const|readonly|override|abstract|virtual|class|struct|enum|interface|event|delegate|record|partial|sealed|async|extern|implicit|explicit|operator)\b)[\w<>\[\],.?\s]+\s+\w+\s*(=[^;{}]*)?;\s*$/;

function lint(text, fileName) {
  const findings = [];
  const state = { inBlock: false };
  const isGameDebug = /^GameDebug\.cs$/i.test(path.basename(fileName));
  const isEditor = /[\\/]Editor[\\/]/i.test(fileName);
  const isTest = /[\\/]Tests?[\\/]/i.test(fileName);

  let hotName = null;
  let hotDepth = 0;
  let pendingHot = null;
  let depth = 0;

  text.split(/\r?\n/).forEach((rawLine, idx) => {
    const line = stripComments(rawLine, state);
    const n = idx + 1;

    if (!hotName) {
      const m = line.match(HOT_METHOD);
      if (m) pendingHot = m[1];
    }

    if (hotName && LOOKUP_IN_HOT.test(line)) {
      findings.push(`L${n}: lookup inside ${hotName}() — cache the reference in Awake (rule: no GetComponent/Find/Camera.main in Update loops).`);
    }
    if (!isGameDebug && !isEditor && RAW_LOG.test(line)) {
      findings.push(`L${n}: raw Debug.Log* — use GameDebug.Log/LogWarning/LogError.`);
    }
    if (!isEditor && LEGACY_INPUT.test(line)) {
      findings.push(`L${n}: legacy Input Manager API — use the new Input System.`);
    }
    if (!isTest && PUBLIC_FIELD.test(line)) {
      findings.push(`L${n}: public field — use [SerializeField] private with a read-only property.`);
    }

    for (const ch of line) {
      if (ch === '{') {
        depth++;
        if (pendingHot && !hotName) { hotName = pendingHot; hotDepth = depth; pendingHot = null; }
      } else if (ch === '}') {
        if (hotName && depth === hotDepth) hotName = null;
        depth--;
      }
    }
    // expression-bodied hot method: "void Update() => Foo();"
    if (pendingHot && /=>/.test(line)) {
      if (LOOKUP_IN_HOT.test(line)) {
        findings.push(`L${n}: lookup inside ${pendingHot}() — cache the reference in Awake.`);
      }
      pendingHot = null;
    }
  });
  return findings;
}

function main() {
  const input = readInput();
  const toolInput = input.tool_input || {};
  const raw = toolInput.file_path;
  if (!raw || !raw.toLowerCase().endsWith('.cs')) return;

  const file = path.resolve(input.cwd || process.cwd(), raw);
  if (!/[\\/]Assets[\\/]/.test(file) || !fs.existsSync(file)) return;

  const findings = lint(fs.readFileSync(file, 'utf8'), file);
  if (!findings.length) return;

  const shown = findings.slice(0, 15);
  const more = findings.length > shown.length ? `\n…and ${findings.length - shown.length} more.` : '';
  const message = `unity-flow lint for ${raw} (heuristic; fix real violations, ignore false positives):\n- ` +
    shown.join('\n- ') + more;

  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: message }
  }));
}

try { main(); } catch (e) { process.stderr.write(`csharp-lint: ${e.message}\n`); }
process.exit(0);
