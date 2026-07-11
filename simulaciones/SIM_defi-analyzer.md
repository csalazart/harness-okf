# SIMULACIÓN — Instalar harness-okf en `defi-analyzer`
> Escenario: proyecto SIN harness-kit (solo CLAUDE.md y .claude/). Dry-run, nada se instala.
> Fecha simulación: 2026-07-11

---

## FASE A — Descubrimiento (lo que el instalador detectaría)

| Detección | Resultado real |
|---|---|
| Proyecto | **DeFi Analyzer** — sistema multi-agente TS para rankear pools DeFi por riesgo/retorno (Solana + BSC), foco en rangos CLMM/DLMM |
| Tipo | **Código** (TypeScript, 6 conectores en `src/connectors/`) con docs (`docs/`) y prompts sueltos |
| `.harness/` existe | ❌ No → el instalador la CREA (solo con lo de okf) |
| AGENTS.md | ❌ No existe → se CREA con la sección "## Cerebro OKF" |
| CLAUDE.md | ✅ Existe (en inglés, guía del proyecto) pero SIN import → se le AÑADE la línea `@AGENTS.md` |
| Carpetas de agentes | `.claude/` existe (settings.local.json, sin skills/) — `.gemini/` y `.agents/` no |
| Node | ✅ (proyecto Node 18+, pnpm) |
| Fuentes candidatas | `docs/apis-and-integrations.md`, `CLAUDE.md` (contexto), `src/connectors/*.ts` (6 ficheros), `prompt-analisis-tokes.txt`, prompts fiscales ×2 |
| Aviso | El CLAUDE.md menciona `knowledge/` y `data/` como estructura planificada, pero NO existen en disco — sin conflicto con `llm-wiki/` |

## FASE B — Propuesta (lo que se te presentaría para tu OK)

**Tipos** (base + propios): `Concepto`, `Entidad`, `Fuente`, `Playbook`, `Sintesis`, `Overview` + **`Connector`** (fuente de datos con `resource:` al .ts) + **`Protocolo`** (protocolo DeFi analizado).

**Categorías de `wiki/`:**

| Categoría | Contenido |
|---|---|
| `conceptos` | AMM, CLMM, DLMM, impermanent loss, métricas de pool |
| `conectores` | Una `Entidad`/`Connector` por API: defillama, dexscreener, geckoterminal, jupiter, meteora, tradingview — con sección `## Discrepancias` entre fuentes |
| `protocolos` | Meteora, Jupiter, DEXes BSC |
| `estrategias` | Scoring riesgo/retorno, gestión de posiciones LP, filtros de selección |
| `fuentes` | Documentos ingeridos |

**Reglas de dominio para el SCHEMA:** todo dato de mercado (APR, TVL, precio, fee) lleva `tags: [volatil]` + fecha inline — sin fecha no vale; cuando dos APIs discrepan sobre el mismo pool, documentar ambas cifras y cuál se considera autoritativa; los prompts fiscales se ingieren como fuentes pero lo fiscal se marca `(dominio España, verificar con normativa vigente)`.

**Primeras páginas candidatas:** `conectores/meteora.md` (resource: `src/connectors/meteora.ts`), `conceptos/dlmm.md`, `conceptos/impermanent-loss.md`, `estrategias/scoring-riesgo-retorno.md`, `conceptos/metricas-pool.md`.

## FASE C — Cómo quedaría el proyecto (🆕 = lo añadido; el resto NO se toca)

```
defi-analyzer/
├── 🆕 AGENTS.md                     ← creado, solo con la sección "## Cerebro OKF"
├── CLAUDE.md                        ← ✏️ EDITADO: +1 línea `@AGENTS.md` (resto intacto)
├── src/, docs/, package.json, …     ← ✔️ intactos
├── .claude/
│   ├── settings.local.json          ← ✔️ intacto
│   └── 🆕 skills/
│       ├── okf-ingest  → junction a .harness/skills/okf-ingest
│       ├── okf-query   → junction · okf-lint → junction
└── 🆕 .harness/                     ← creada desde cero (SOLO contiene lo de okf)
    ├── skills/okf-{ingest,query,lint}/SKILL.md
    ├── scripts/okf-check.js · okf-link-skills.js
    └── llm-wiki/
        ├── README.md · SCHEMA.md · index.md (god node) · log.md
        ├── raw/index.md          ← inventario: apis-and-integrations.md ⬜,
        │                            connectors/*.ts ⬜, prompts fiscales ⬜,
        │                            docs Meteora/Jupiter (a buscar)
        ├── wiki/{conceptos,conectores,protocolos,estrategias,fuentes}/index.md
        └── _templates/ (5 plantillas)
```

**AGENTS.md creado** (contenido íntegro):

```markdown
# AGENTS.md — defi-analyzer

## Cerebro OKF
Conocimiento de dominio del proyecto: `.harness/llm-wiki/` (punto de entrada:
`index.md`, cargarlo cuando la tarea requiera conocimiento del dominio DeFi).
Operaciones: skills `okf-ingest` / `okf-query` / `okf-lint`.
Validación: `node .harness/scripts/okf-check.js`.
```

**Skills** (`okf-link-skills.js`): `.claude/` existe sin `skills/` → caso 2, crea `.claude/skills/` con **junctions por skill** (Windows, sin admin). Si mañana instalas harness-kit, su instalador encontrará `.claude/skills` como carpeta real con los okf-* dentro y añadirá los suyos sin conflicto.

## FASE D — Cierre

- `okf-check.js` → `[OKF OK]` esperado.
- Primeras ingestas sugeridas: 1) `docs/apis-and-integrations.md`, 2) `src/connectors/meteora.ts` + docs oficiales DLMM, 3) prompts fiscales (a `fuentes`, alimentan futuras páginas de estrategia fiscal).
- **Seed opcional:** existe `LLM-Wiki-OKF/brains/defi-analyzer/` → el instalador ofrecería copiarlo (las 6 categorías del brain del vault mapean directamente a las propuestas).

## Notas de este proyecto

- Es el caso "solo okf, sin harness-kit" — demuestra que la herramienta es autónoma.
- Si después se instala harness-kit, generará su AGENTS.md desde plantilla: **vigilar que fusione y no sobrescriba** la sección "## Cerebro OKF" (pendiente conocido para la futura cirugía de harness-kit).
