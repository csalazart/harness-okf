#!/usr/bin/env node
/**
 * okf-link-skills.js — COPIA los skills okf-* de .harness/skills/ a las carpetas
 * de skills de los agentes IA del proyecto (.claude/skills, .gemini/skills).
 *
 * USO: node .harness/scripts/okf-link-skills.js
 *
 * Fuente de verdad: .harness/skills/okf-<nombre>/SKILL.md (única copia versionada).
 * (si encuentra el formato plano .harness/skills/okf-<nombre>.md lo normaliza
 *  automáticamente a carpeta/SKILL.md antes de copiar)
 *
 * Modelo (igual que harness-kit): se COPIA, nunca se enlaza (sin symlinks ni
 * junctions) y no se usa .agents/. Cada ejecución sobrescribe las copias okf-*
 * del agente, sin tocar skills ajenos. Un enlace heredado (junction/symlink) en
 * <agente>/skills/okf-* se sustituye por la copia sin borrar la fuente.
 * Las copias no se sincronizan solas: re-ejecuta el script tras modificar un skill.
 * Los skills copiados se registran en .gitignore (bloque `# harness-okf:skills`).
 */
'use strict';
const fs = require('fs');
const path = require('path');

// ROOT del proyecto: este script vive en <proyecto>/.harness/scripts/
let ROOT = __dirname.replace(/[\/]\.harness[\/]scripts$/, '');
if (ROOT === __dirname) ROOT = process.cwd(); // ejecutado desde otro sitio

const SRC = path.join(ROOT, '.harness', 'skills');

const AGENTS = [
  { name: 'Claude Code', root: '.claude' },
  { name: 'Gemini', root: '.gemini' },
];

function log(msg) { console.log('  ' + msg); }

// ── 0. fuente ────────────────────────────────────────────────
if (!fs.existsSync(SRC)) {
  console.log('⚠️  No existe .harness/skills/ — instala primero el cerebro (prompts/01_init.md).');
  process.exit(1);
}

// Normalizar formato plano okf-*.md → okf-*/SKILL.md
for (const entry of fs.readdirSync(SRC, { withFileTypes: true })) {
  if (entry.isFile() && /^okf-.+\.md$/i.test(entry.name)) {
    const name = entry.name.replace(/\.md$/i, '');
    const dir = path.join(SRC, name);
    fs.mkdirSync(dir, { recursive: true });
    fs.renameSync(path.join(SRC, entry.name), path.join(dir, 'SKILL.md'));
    log(`🔧 normalizado: skills/${entry.name} → skills/${name}/SKILL.md`);
  }
}

// Skills okf-* disponibles (carpetas con SKILL.md)
const skills = fs.readdirSync(SRC, { withFileTypes: true })
  .filter((e) => e.isDirectory() && /^okf-/.test(e.name)
    && fs.existsSync(path.join(SRC, e.name, 'SKILL.md')))
  .map((e) => e.name);

if (skills.length === 0) {
  console.log('⚠️  No hay skills okf-* en .harness/skills/ — nada que copiar.');
  process.exit(1);
}

console.log('\n════════════════════════════════════════════');
console.log('  OKF SYNC SKILLS');
console.log('════════════════════════════════════════════');
log(`Skills: ${skills.join(', ')}`);

// ── helpers ──────────────────────────────────────────────────
function removeLinkOnly(p) {
  try { fs.unlinkSync(p); } catch { fs.rmdirSync(p); } // junction: rmdir no toca el destino
}
function isLink(p) {
  try { return fs.lstatSync(p).isSymbolicLink(); } catch { return false; }
}
function copyDir(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const e of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, e.name);
    const d = path.join(destDir, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

// ── 1. agentes ───────────────────────────────────────────────
const active = AGENTS.filter((a) => fs.existsSync(path.join(ROOT, a.root)));
if (active.length === 0) {
  log('ℹ️  No se detectó .claude/ ni .gemini/ en el proyecto.');
  log('💡 Crea la carpeta de tu agente (ej. mkdir .claude) y re-ejecuta.');
  console.log('════════════════════════════════════════════\n');
  process.exit(0);
}

let failed = 0;
const ignored = [];

for (const agent of active) {
  const skillsDir = path.join(ROOT, agent.root, 'skills');
  console.log(`\n  ${agent.name} (${agent.root}/skills/)`);
  try {
    // Carpeta skills que es un enlace heredado a .harness/skills → carpeta real
    if (isLink(skillsDir)) {
      removeLinkOnly(skillsDir);
      log('🔧 enlace heredado de la carpeta skills sustituido por carpeta real');
    }
    fs.mkdirSync(skillsDir, { recursive: true });
  } catch (err) { log(`❌ ${agent.root}/skills: ${err.message}`); failed++; continue; }

  for (const name of skills) {
    const src = path.join(SRC, name);
    const dest = path.join(skillsDir, name);
    try {
      const legacy = isLink(dest);
      if (legacy) removeLinkOnly(dest);
      copyDir(src, dest);
      ignored.push(`${agent.root}/skills/${name}/`);
      log(`✅ ${name}: copiado${legacy ? ' (enlace heredado sustituido)' : ''}`);
    } catch (err) {
      log(`❌ ${name}: falló (${err.message})`);
      failed++;
    }
  }
}

// ── 2. .gitignore: bloque propio, sin tocar el de harness-kit ──
if (ignored.length) {
  const gi = path.join(ROOT, '.gitignore');
  const OPEN = '# harness-okf:skills';
  const CLOSE = '# harness-okf:skills end';
  const raw = fs.existsSync(gi) ? fs.readFileSync(gi, 'utf8') : '';
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const o = lines.indexOf(OPEN);
  const c = lines.indexOf(CLOSE);
  if (o !== -1 && c > o) lines.splice(o, c - o + 1);
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  if (lines.length) lines.push('');
  lines.push(OPEN, ...[...new Set(ignored)].sort(), CLOSE, '');
  const next = lines.join('\n').replace(/\n/g, eol);
  if (next !== raw) { fs.writeFileSync(gi, next); log('📝 .gitignore actualizado (# harness-okf:skills)'); }
}

console.log('\n════════════════════════════════════════════');
log('ℹ️  Las copias no se sincronizan solas: re-ejecuta este script si modificas un skill.');
console.log(failed === 0
  ? `  ✅ [SKILLS OK] ${skills.length} skill(s) copiados en ${active.length} agente(s)`
  : `  ❌ [SKILLS PARCIAL] ${failed} fallo(s) — revisa arriba`);
console.log('════════════════════════════════════════════\n');
process.exit(failed > 0 ? 1 : 0);
