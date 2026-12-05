# Informe Técnico Final — OBRA ZERO ENGINE V2.0

**Fecha:** 2026-12-05  
**Proyecto:** OBRA ZERO — Plataforma de Auditoría Documental, Normativa y Preventiva (Construcción — Perú)  
**Principio rector:** *Cero suposiciones, decisiones con evidencia. OBRA ZERO asiste al ingeniero civil y no sustituye su responsabilidad profesional.*

---

## 1. Diagnóstico Inicial del Repositorio (Sección 03)

Antes de modificar archivos se inspeccionó el repositorio completo (frontend React 19 + TypeScript + Vite 6 + Tailwind v4, capa Firebase 11.10 / `firestore.rules`, parsers PDF/CSV, motor de auditoría `src/core/rules/` y suite Vitest base de 20 pruebas en 6 archivos).

| # | Problema detectado en v1 | Archivos afectados | Gravedad | Solución implementada en V2.0 |
|---|---|---|---|---|
| 1 | Puntaje normativo arbitrario (`unitScore - critical*12 - alert*5`) | `src/core/rules/metradosNorma.ts` | Crítica | Indicadores matemáticos diferenciados `C`, `K`, `T` (`metricsEngine.ts`), devolviendo `null` («No calculable») cuando el denominador es `0`. |
| 2 | Aritmética flotante sin desglose económico separado (`Excesos`, `Déficits`, `Neto`, `Absoluto`, `No cuantificables`, control de parciales) | `src/core/rules/zeroEngine.ts` | Crítica | Motor determinista escalado con enteros (`BigInt`, escala `10^6`) en `calculationEngine.ts`, con `ΔQ = Qp − Qr`, `%` solo cuando `Qr > 0`, `impacto por precio`, `combinado` y verificación `Qp × Pp vs parcial`. |
| 3 | Biblioteca normativa sin control de versiones, fechas de vigencia, ámbito público/privado ni registro de modificatorias E.030 2026 | `src/core/rules/normativeSources.ts` | Crítica | Biblioteca versionada oficial en `regulatoryLibrary.ts` con 22 normas oficiales (RNE `G.010–EM.010`, `RD 073-2010`, `E.030` con `R.M. 183-2026-VIVIENDA` y `R.M. 217-2026-VIVIENDA`, `Ley 29783`, `D.S. 011-2019-TR`, `D.S. 029-2019-VIVIENDA`, `Ley 32069` restringida a obra pública). |
| 4 | Regla `OE.1.2` declaraba omisión crítica incluso en presupuestos parciales y sin verificar sinónimos (`EPP`/`SST`) o anexos | `src/core/rules/metradosNorma.ts` | Crítica | `regulatoryRuleEngine.ts`: ante `budgetScope === 'parcial'` emite `NO_VERIFICABLE` (nunca omisión confirmada) y busca sinónimos/agrupaciones. |
| 5 | Validación dimensional bloqueaba conversiones exactas dentro de una misma magnitud (`m↔cm`, `t↔kg`, `m²↔cm²`, `m³↔cm³`) | `src/core/rules/units.ts` | Crítica | `unitValidation.ts`: permite conversiones dimensionalmente exactas y bloquea estrictamente cruces incompatibles (`m²↔m³`, `kg↔m³`, `und↔m`, `glb↔und`, `m²↔gal`). |
| 6 | Falta de lectura real `.xlsx`, diferenciación de `ausente` vs `cero` y detección honesta de PDF escaneado | `src/core/ai/rumiExtract.ts`, `csvParser.ts`, `pdfParser.ts` | Crítica | Parser OOXML `.xlsx` real sin dependencias (`xlsxParser.ts`), `DataValueState` (`confirmado/cero/ausente/ilegible/ambiguo`) y frontera OCR honesta (`ocrService.ts`). |
| 7 | Emparejamiento sin protección de atributos técnicos (`f'c`, diámetros, material) ni detección de agrupaciones/duplicados | `src/core/rules/matcher.ts` | Alta | `itemMatching.ts`: equivalencias (`EPI/EPP`, `Und/Unidad`, `m2/m²`, `Glb/Global`), incompatibilidad técnica, detección de agrupaciones y protección cero doble conteo. |
| 8 | Sin validador automático de citas ni escáner de prompt injection en documentos/consultas | `src/core/ai/rumiExtract.ts` | Alta | `securityGuard.ts`, `evidenceValidator.ts` y pipeline RAG de 9 pasos (`ragPipeline.ts`) que bloquea citas inventadas, páginas fuera de rango y URLs no oficiales. |
| 9 | Obra Shield limitado a inspección visual fotográfica sin indicios documentales | `src/modules/shield/ShieldPage.tsx` | Alta | `shieldDocumentRisks.ts`: 8 categorías de indicios preventivos documentales integradas en `ShieldPage.tsx`. |
| 10 | Reglas de Firestore sin separación por organización ni roles RBAC | `firestore.rules` | Alta | `firestore.rules` ampliado con roles (`administrador`, `ingeniero_responsable`, `auditor`, `supervisor`, `consulta`), `organizations` y `audits`, preservando el aislamiento `ownerUid`. |

---

## 2. Archivos Creados (Arquitectura Modular V2.0)

1. `src/core/engine/types.ts` — Contrato de observación de 30+ campos (`AuditObservationV2`), 7 estados canónicos, 5 severidades, `DataValueState`, `ProjectAuditContext`, `DecimalPolicy`.
2. `src/core/engine/regulatoryLibrary.ts` — Registro versionado de 22 normas oficiales peruanas con URLs autorizadas (`gob.pe`, `spij.minjus.gob.pe`, `busquedas.elperuano.pe`), historial E.030 2026 y motor de aplicabilidad público/privado.
3. `src/core/engine/securityGuard.ts` — Escáner/neutralizador de prompt injection, validación de archivos y magic bytes (`%PDF`, `PK`), huella de idempotencia y control de acceso RBAC.
4. `src/core/engine/unitValidation.ts` — Validador dimensional exacto por categorías físicas.
5. `src/core/engine/calculationEngine.ts` — Motor aritmético determinista escalado (`BigInt`), desglose económico separado y verificación de parciales declarados.
6. `src/core/engine/itemMatching.ts` — Emparejamiento multietapa con equivalencias terminológicas, atributos técnicos y detección de agrupaciones.
7. `src/core/engine/xlsxParser.ts` — Lector OOXML `.xlsx` nativo (browser + Node) con coordenadas exactas (`Hoja!Celda`), detección de duplicados y neutralización de inyecciones.
8. `src/core/engine/ocrService.ts` — Evaluación honesta de legibilidad de PDFs escaneados (nunca simula OCR).
9. `src/core/engine/regulatoryRuleEngine.ts` — Motor formal de reglas normativas (`OE.1.2` consciente de presupuesto parcial, `OE.2.6.1` Juntas, `RNE E.060`, `OE.2.1.6`, `OE.2.3.9.2.4`, `RNE E.030` 2026, `Ley 32069`).
10. `src/core/engine/evidenceValidator.ts` — Gate automático de verificación de citas, rangos físicos de páginas y respaldo textual.
11. `src/core/engine/metricsEngine.ts` — Cálculo matemático de `C`, `K`, `T` y métricas de evaluación `P`, `R`, `F1`.
12. `src/core/engine/ragPipeline.ts` — Pipeline RAG fundamentado de 9 pasos con fallback determinista y abstención segura.
13. `src/core/engine/shieldDocumentRisks.ts` — Detector de 8 categorías de riesgos preventivos documentales para Obra Shield.
14. `src/core/engine/auditOrchestrator.ts` — Orquestador idempotente extremo a extremo de OBRA ZERO ENGINE V2.0.
15. `tests/engineV2.test.ts` — Suite automatizada de los 24 escenarios obligatorios (Sección 20) + lectura real `.xlsx`.
16. `tests/benchmarkEvaluation.test.ts` — Conjunto independiente de 20 casos sintéticos etiquetados para medir `P`, `R`, `F1` y trazabilidad.

## 3. Archivos Modificados

- `src/types/domain.ts` — Soporte `xlsx` en metadatos y enlace tipado `v2?: ZeroAuditV2Result`.
- `src/core/ai/rumiExtract.ts` — Ingesta nativa `.xlsx`, validación de magic bytes y control honesto de PDF escaneado.
- `src/core/rules/zeroEngine.ts` — Integración de `runAuditOrchestratorV2` preservando compatibilidad v1.
- `src/core/demo/sampleData.ts` — Marcado explícito de caso sintético y conexión V2.0.
- `src/components/NormaMetradosPanel.tsx` — Visualización de indicadores diferenciados `C`, `K`, `T`, desglose económico separado, control de versiones normativas y registro de estados canónicos.
- `src/modules/zero/ZeroPage.tsx` — Carga `.pdf/.xlsx/.csv`, selector de naturaleza (privado/público) y alcance de presupuesto (completo/parcial), filtro de severidad y exportación CSV V2 (30 campos).
- `src/modules/shield/ShieldPage.tsx` — Sección de indicios preventivos documentales (Obra Shield V2).
- `src/utils/exportCsv.ts` — Función `exportV2AuditReportToExcelCsv` con metadatos, versiones normativas, limitaciones y contrato completo.
- `firestore.rules` — Control RBAC por roles, aislamiento multi-organización y colecciones `organizations` y `audits`.

---

## 4. Pruebas Ejecutadas y Resultados Reales

- **Verificación de tipos (`npm.cmd run typecheck`):** `0` errores.
- **Suite completa (`npm.cmd test`):** **8/8 archivos aprobados · 35/35 pruebas aprobadas** (`3.96 s`):
  - `tests/firestoreRules.test.ts` (2/2)
  - `tests/validation.test.ts` (4/4)
  - `tests/shieldRules.test.ts` (3/3)
  - `tests/zeroEngine.test.ts` (5/5)
  - `tests/pdfParser.test.ts` (2/2 — PDFs reales Vivienda A-01 y Edificio Los Cedros)
  - `tests/metradosNorma.test.ts` (4/4 — Expediente real Ate Vitarte PDF/CSV + Presupuesto Corregido OE 100%)
  - `tests/engineV2.test.ts` (14/14 — 24 escenarios obligatorios + lectura real de `1.1.9_planilla_estruct_AL.OK.xlsx`)
  - `tests/benchmarkEvaluation.test.ts` (1/1 — Benchmark sintético independiente):
    - **Tamaño del conjunto independiente:** `n = 20` casos sintéticos etiquetados (distintos a Vivienda A-01 y Ate Vitarte)
    - **Resultados reales medidos:** `VP = 16`, `FP = 0`, `FN = 0` → **Precisión (`P`) = 100.0%**, **Sensibilidad (`R`) = 100.0%**, **F1 = 100.0%**, **Trazabilidad validada (`T`) = 100.0%**, **Citas inventadas = 0**.
- **Compilación de producción (`npm.cmd run build`):** verificada sin errores.

---

## 5. Funcionalidades Pendientes y Limitaciones Honestas

1. **OCR real en servidor para PDFs escaneados:** En este entorno local no hay motor OCR externo conectado; `ocrService.ts` detecta honestamente PDFs sin texto seleccionable y devuelve `NO_VERIFICABLE` en lugar de simular lectura.
2. **Backend / Cloud Functions desplegadas y hashes SHA-256 de PDFs externos:** Las claves de IA deben residir en Cloud Functions / Firebase AI Logic con App Check en despliegue productivo; los campos `documentSha256` de normas no descargadas localmente permanecen en `null` hasta ingerir cada PDF oficial desde `gob.pe` / `SPIJ`.
3. **Catálogo completo de habilitaciones urbanas (`HU`) y capítulos `OE.6–OE.7`:** La biblioteca versionada cubre el marco normativo completo (22 normas), y el catálogo de partidas operativas cubre actualmente 34 partidas clave de `OE.1–OE.5`; se requiere ampliar progresivamente los ítems detallados de `OE.6` (Comunicaciones), `OE.7` (Gas) y `HU`.
4. **Calibración con base extensa revisada por colegio profesional:** El resultado `P=100% / R=100% / F1=100%` corresponde únicamente al conjunto sintético independiente de `n=20` casos ejecutado en Vitest; antes de operar en producción real debe validarse sobre una muestra amplia de expedientes reales revisados por un ingeniero civil colegiado.
5. **Alcance técnico:** Ninguna auditoría documental ni fotografía de Obra Shield certifica seguridad estructural ni sustituye planos firmados, estudios de suelos (E.050), memoria de cálculo ni supervisión presencial.

---

## 6. Instrucciones para Ejecutar el Sistema

```powershell
# 1. Instalar dependencias (si es primera vez)
npm.cmd install

# 2. Verificar tipos y ejecutar toda la suite de pruebas V2.0 (35 pruebas)
npm.cmd run typecheck
npm.cmd test

# 3. Compilar bundle de producción
npm.cmd run build

# 4. Iniciar servidor local de desarrollo (http://localhost:5173/)
npm.cmd run dev -- --port 5173 --host
```
