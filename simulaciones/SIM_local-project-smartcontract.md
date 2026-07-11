# SIMULACIÓN — Instalar harness-okf en `local-project-smartcontract`
> Escenario: proyecto CON harness-kit ya instalado. Dry-run, nada se instala.
> Fecha simulación: 2026-07-11

---

## FASE A — Descubrimiento (lo que el instalador detectaría)

| Detección | Resultado real |
|---|---|
| Proyecto | **Monster Treasure Chest** — NFT con utilidad, Solidity/Hardhat, Polygon (+ Solana planificado) |
| Tipo | **Mixto**: código (`contract/`, `frontend/`, `scripts/`) + mucha documentación (`docs/`, `migracion/`) |
| `.harness/` existe | ✅ Sí — harness-kit v3: `context/`, `logs/`, `rules/`, `skills/`, `workspaces/`, `STATE.md`. **Sin `knowledge/`** (harness anterior a OKF) → no hay bundle viejo que importar |
| AGENTS.md | ✅ Existe, con Handshake (§1, "Paso 0 — FAST LOAD") y "Mapa del repositorio" (§2) |
| CLAUDE.md | ✅ Existe y ya importa `@AGENTS.md` → no se toca |
| Carpetas de agentes | `.claude/` (skills ya es **junction** → `.harness/skills`), `.agents/`, GEMINI.md presente |
| Node | ✅ (proyecto Hardhat) |
| Fuentes candidatas | `contract/contracts/MasterKey.sol` + `interfaces/IMasterKey.sol`, `docs/MIGRATION_HARNESS_GUIDE.md`, `docs/references/` (cursos ERC-20/721/1155, Hardhat, Ethers.js, Marketplace), `migracion/`, `metadata/` |

## FASE B — Propuesta (lo que se te presentaría para tu OK)

**Tipos** (base + propios): `Concepto`, `Entidad`, `Fuente`, `Playbook`, `Sintesis`, `Overview` + **`SmartContract`** (contratos propios con `resource:` al .sol) + **`SecurityInvariant`** (propiedades que el contrato debe cumplir siempre).

**Categorías de `wiki/`:**

| Categoría | Contenido |
|---|---|
| `contratos` | MasterKey.sol, interfaces, mocks — tipo `SmartContract` |
| `estandares` | ERC-721/1155/20, OpenZeppelin, metadata NFT |
| `seguridad` | Invariantes, vulnerabilidades, checklist pre-deploy |
| `despliegue` | Hardhat, Polygon, verificación, plan Solana |
| `fuentes` | Documentos ingeridos |

**Reglas de dominio para el SCHEMA:** toda dirección de contrato desplegado lleva red + fecha; todo cambio en un `.sol` obliga a revisar su página `SmartContract`; los invariantes de seguridad nunca se borran, se marcan obsoletos con motivo.

**Primeras páginas candidatas:** `contratos/masterkey.md` (SmartContract, resource: `contract/contracts/MasterKey.sol`), `contratos/imasterkey.md`, `seguridad/invariantes.md`, `despliegue/hardhat-setup.md`, `estandares/erc721.md`.

## FASE C — Cómo quedaría el proyecto (🆕 = lo añadido; el resto NO se toca)

```
local-project-smartcontract/
├── AGENTS.md                        ← ✏️ EDITADO: +sección "## Cerebro OKF" al final
│                                       + línea en Handshake Paso 0: "si la tarea requiere
│                                       conocimiento de dominio, lee .harness/llm-wiki/index.md"
├── CLAUDE.md                        ← ✔️ intacto (ya importa @AGENTS.md)
├── GEMINI.md, init.js, contract/, frontend/, docs/, …   ← ✔️ intactos
├── .claude/skills  → junction a .harness/skills          ← ✔️ intacto
└── .harness/
    ├── STATE.md, context/, rules/, workspaces/, logs/    ← ✔️ intactos (harness-kit)
    ├── skills/
    │   ├── load-memory.md, update-memory.md              ← ✔️ intactos
    │   ├── 🆕 okf-ingest/SKILL.md · 🆕 okf-query/SKILL.md · 🆕 okf-lint/SKILL.md
    ├── 🆕 scripts/okf-check.js · okf-link-skills.js
    └── 🆕 llm-wiki/
        ├── README.md · SCHEMA.md · index.md (god node) · log.md
        ├── raw/index.md          ← inventario: MasterKey.sol ⬜, MIGRATION_GUIDE ⬜,
        │                            docs/references/* ⬜, metadata/ ⬜
        ├── wiki/{contratos,estandares,seguridad,despliegue,fuentes}/index.md
        └── _templates/ (5 plantillas)
```

**Skills** (`okf-link-skills.js`): `.claude/skills` ya es junction a `.harness/skills` → caso 1, **no hace nada** y los okf-* son visibles al instante. `.agents/skills` ídem si está enlazada; si es carpeta real, enlace por-skill.

**Sección añadida a AGENTS.md** (al final):

```markdown
## Cerebro OKF
Conocimiento de dominio del proyecto: `.harness/llm-wiki/` (punto de entrada:
`index.md`). Operaciones: skills `okf-ingest` / `okf-query` / `okf-lint`.
Frontera: `.harness/context/` = dónde vamos (sesión) · `.harness/llm-wiki/` = qué sabemos (dominio).
```

## FASE D — Cierre

- `okf-check.js` → `[OKF OK]` esperado (esqueleto conforme).
- Primeras ingestas sugeridas: 1) `MasterKey.sol` + `IMasterKey.sol` (el corazón del proyecto), 2) `docs/MIGRATION_HARNESS_GUIDE.md`, 3) material ERC-721 de `docs/references/13-*`.
- **Seed opcional:** no hay `.harness/knowledge/` viejo, pero SÍ existe el brain `LLM-Wiki-OKF/brains/smartcontract-nft/` → el instalador ofrecería copiarlo como arranque (categorías coinciden casi 1:1).

## Riesgos / notas de este proyecto

- 79 ficheros modificados sin commit + harness-kit embebido como subcarpeta → conviene commitear ANTES de instalar para poder revertir limpio.
- `docs/references/` es enorme (material de curso con node_modules/artifacts): ingerir selectivamente, nunca en bloque.
