<div align="center">

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./public/images/obra-zero-logo-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="./public/images/obra-zero-logo-light.png" />
  <img alt="OBRA ZERO — Construcción segura e inteligente" src="./public/images/obra-zero-logo-light.png" width="320" />
</picture>

<br /><br />

### **Cero suposiciones. Decisiones de ingeniería con evidencia.**

Plataforma de auditoría documental, verificación normativa peruana (`RD 073-2010` · `RNE`) e inspección preventiva en campo.<br />
**Arquitectura híbrida: Inteligencia Artificial para lectura y consulta RAG · Motor determinista para cálculo y control normativo.**

<br />

[![ConstruThon 2026](https://img.shields.io/badge/ConstruThon_2026-AECODE_Perú-EE690B?style=for-the-badge)](https://hackaton.aecode.ai/#unete)
[![Engine V2.0](https://img.shields.io/badge/OBRA_ZERO-Engine_V2.0-0B1014?style=for-the-badge)](#arquitectura-híbrida-ia--motor-determinista)
[![Normativa Perú](https://img.shields.io/badge/Normativa-MVCS_RD_073--2010_%7C_RNE-2E3E4B?style=for-the-badge)](#biblioteca-normativa-oficial-versionada)
[![Tests](https://img.shields.io/badge/Pruebas-35%2F35_Passing-15803D?style=for-the-badge)](#verificación-y-calidad-auditada)

<br />

[Abrir OBRA ZERO](https://obrazero.vercel.app) · [Vista previa](#vista-previa-de-la-plataforma) · [Caso real Ate Vitarte](#caso-real-verificado--vivienda-ate-vitarte-lima) · [Arquitectura e IA](#arquitectura-híbrida-ia--motor-determinista) · [Normativa Peruana](#biblioteca-normativa-oficial-versionada) · [Instalación rápida](#ejecución-en-60-segundos)

</div>

---

## Vista previa de la plataforma

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/hero-landing.png" alt="Portada OBRA ZERO — Auditoría en vivo Ate Vitarte" width="100%" />
      <br /><br />
      <strong>Portada interactiva sin muro de registro</strong><br />
      Acceso directo en 1 clic a la mesa técnica con vista previa de partidas reales del expediente <code>ATE-2026</code> (Ate Vitarte, Lima).
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/auditoria-zero.png" alt="Mesa técnica Auditoría Zero V2 — Indicadores C, K, T y Norma MVCS" width="100%" />
      <br /><br />
      <strong>Mesa técnica Auditoría Zero V2 + Consultor RAG</strong><br />
      Exposición económica determinista (<code>S/ 4,030.23</code>), indicadores normativos diferenciados (<code>C / K / T</code>), enlaces oficiales <code>gob.pe</code> / <code>SPIJ</code> y consultas RAG verificables.
    </td>
  </tr>
</table>

---

## Por qué existe OBRA ZERO

En obras de edificación en el Perú y Latinoamérica, los expedientes técnicos llegan frecuentemente a ejecución con errores silenciosos que nadie detecta hasta que el presupuesto se desborda o ocurre un incidente en campo:

- **Sobremetrados ocultos** entre planillas de ejes / fierro y el presupuesto contratista.
- **Rebajas silenciosas de calidad estructural** (cotizar concreto `f'c = 175 kg/cm²` cuando planos y especificaciones exigen `f'c = 210 kg/cm²` en zona sísmica).
- **Cruces inválidos de unidades** (`m²` contra `gal`, `kg` contra `m³`) sin Análisis de Precios Unitarios (APU) sustentado.
- **Omisión de Seguridad y Salud en el Trabajo (`OE.1.2` / `RNE G.050`)** en presupuestos de obra.
- **Alucinaciones de chatbots genéricos** que inventan artículos legales o hacen aritmética errónea sobre documentos de ingeniería.

> **La tesis técnica de OBRA ZERO:** La IA generativa es excelente para **leer documentos heterogéneos, interpretar evidencia fotográfica y explicar hallazgos**, pero **nunca debe ser el motor de cálculo matemático ni inventar normas**. OBRA ZERO separa ambas responsabilidades con trazabilidad literal hasta la página o celda exacta del documento original.

---

## Caso real verificado — Vivienda Ate Vitarte, Lima

Para probar el sistema fuera de datos ficticios, auditamos las planillas estructurales reales de una vivienda unifamiliar en **Ate Vitarte, Lima** (*Cliente: Arquico — Propietarios: Sr. y Sra. Sánchez · Especialidad: Estructuras · 30 partidas requeridas frente a 29 presupuestadas*) frente a la **Norma Técnica de Metrados (RD 073-2010-VIVIENDA/VMCS-DNC, 154 págs.)**.

<table>
  <thead>
    <tr>
      <th align="left">Partida / Regla evaluada</th>
      <th align="left">Base oficial</th>
      <th align="left">Hallazgo verificado por OBRA ZERO</th>
      <th align="right">Impacto en Costo Directo</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>2.2.1 Cimientos corridos</strong></td>
      <td><code>OE.2.2.1</code> · Pág. 29</td>
      <td>Presupuestado <code>23.38 m³</code> vs. <code>13.48 m³</code> sustentados (<code>+9.90 m³</code>)</td>
      <td align="right"><strong>−S/ 2,653.20</strong> sobrecosto</td>
    </tr>
    <tr>
      <td><strong>2.3.1.3 Acero en columnas</strong></td>
      <td><code>OE.2.3.7.3</code> · Pág. 37</td>
      <td>Presupuestado <code>526.72 kg</code> vs. <code>321.47 kg</code> Hoja de Fierro (<code>+205.25 kg</code>)</td>
      <td align="right"><strong>−S/ 1,190.45</strong> sobrecosto</td>
    </tr>
    <tr>
      <td><strong>2.1.4 Eliminación excedente</strong></td>
      <td><code>OE.2.1.6</code> · Pág. 28</td>
      <td><code>42.17 m³</code> (esponj. implícito <code>1.41</code>) vs. <code>37.26 m³</code> (factor <code>1.25</code>)</td>
      <td align="right"><strong>−S/ 186.58</strong> sobrecosto</td>
    </tr>
    <tr>
      <td><strong>1.2.1 Seguridad SST (G.050)</strong></td>
      <td><code>OE.1.2</code> · Pág. 23</td>
      <td>Partida obligatoria <strong>omitida</strong> en presupuesto contratista</td>
      <td align="right"><strong>+S/ 3,250.00</strong> incorporada</td>
    </tr>
    <tr>
      <td><strong>2.3.1–4 Concreto armado (×4)</strong></td>
      <td><code>RNE E.060</code> · Pág. 32</td>
      <td>Degradado a <code>f'c=175</code> → restituido a <code>f'c=210 kg/cm²</code> (<code>14.89 m³</code>)</td>
      <td align="right"><strong>+S/ 521.15</strong> mejora E.060</td>
    </tr>
    <tr>
      <td><strong>2.4.1 Juntas de dilatación 1"</strong></td>
      <td><code>OE.2.6.1</code> · Pág. 48</td>
      <td>Sugerencia de alineamiento de código interno <code>2.4.1 → OE.2.6.1</code></td>
      <td align="right">Orden normativo</td>
    </tr>
    <tr>
      <td><strong>2.3.3.4 Ladrillo hueco 15×30</strong></td>
      <td><code>OE.2.3.9.2.4</code> · Pág. 38</td>
      <td><code>431 und / 51.67 m² = 8.34 und/m²</code> neto sin desperdicio</td>
      <td align="right"><strong>Conforme</strong></td>
    </tr>
  </tbody>
</table>

| Indicador de cierre | Presupuesto preliminar (REV-01) | Presupuesto corregido con OBRA ZERO (OE) |
| :--- | :---: | :---: |
| **Costo Directo (CD)** | `S/ 51,755.70` | **`S/ 51,496.62`** |
| **Presupuesto Total (GG 10% + U 8% + IGV 18%)** | `S/ 72,064.63` | **`S/ 71,703.89`** |
| **Seguridad y Salud (`OE.1.2` / RNE G.050)** | Omitida | **Incluida (Plan PSST, EPI/EPP, EPC, emergencias)** |
| **Resistencia concreto armado (`RNE E.060`)** | `f'c = 175 kg/cm²` | **`f'c = 210 kg/cm²` en toda la estructura** |
| **Resultado neto** | Exposición de `S/ 4,030.23` en sobremetrados | **Ahorro neto de `S/ 360.74` + obra segura y normada** |

> Los documentos completos generados (PDF y Excel CSV) se encuentran en [`documentos_obra/ate_vitarte/`](./documentos_obra/ate_vitarte/) y el dossier ejecutivo en [`documentos_obra/OBRA_ZERO_Dossier_Ejecutivo_ConstruThon_2026.pdf`](./documentos_obra/OBRA_ZERO_Dossier_Ejecutivo_ConstruThon_2026.pdf).

---

## Arquitectura híbrida: IA + Motor Determinista

OBRA ZERO separa estrictamente la **ingesta/comprensión con IA** del **cálculo determinista y la validación normativa**, garantizando reproducibilidad, cero conversiones inválidas y cero citas inventadas.

```mermaid
flowchart LR
  A["Expediente de Obra<br/>PDF · Excel (.xlsx) · CSV · Fotos"] --> B["Seguridad e Ingesta<br/>Magic bytes · Anti-inyección · OCR check"]
  B --> C["Extracción Híbrida<br/>Gemini AI Logic (JSON Schema)<br/>+ Parser Determinista PDF/XLSX/CSV"]
  C --> D["Emparejamiento V2<br/>Códigos · Sinónimos EPI/EPP<br/>Atributos f'c / Ø · Agrupaciones"]
  D --> E["Validación Dimensional<br/>m↔cm · m²↔cm² · m³↔cm³ · t↔kg<br/>Bloqueo estricto m²↔gal / kg↔m³"]
  E --> F["Motor Matemático Exacto<br/>BigInt 10^6 · ΔQ = Qp−Qr<br/>Excesos · Déficits · Parciales"]
  D --> G["Motor Normativo Versionado<br/>RD 073-2010 · RNE E.060/G.050/E.030<br/>Ámbito Privado/Público · Parciales"]
  F --> H["Validador de Citas & Evidencia<br/>0 normas inventadas · 100% trazable"]
  G --> H
  H --> I["Mesa Técnica OBRA ZERO<br/>Indicadores C/K/T · Visor PDF<br/>Consultor RAG · Obra Shield · RFI · Excel V2"]
```

### Cómo se integra y gobierna la Inteligencia Artificial

| Capa | Rol de la IA (Gemini / Firebase AI Logic) | Candado determinista de ingeniería |
| :--- | :--- | :--- |
| **1. Extracción documental** (`rumiExtract.ts`) | Extrae partidas de PDFs heterogéneos con salida estructurada `JSON Schema` validada con Zod. | Todo texto documental entra etiquetado como `<UNTRUSTED_EVIDENCE>`. Si no hay API o falla la conexión, opera el parser determinista PDF/XLSX/CSV sin perder trazabilidad. |
| **2. Consultor Técnico RAG** (`ragPipeline.ts` + `RagConsultantPanel.tsx`) | Sintetiza respuestas técnicas sobre el expediente y la normativa peruana en lenguaje claro para el ingeniero. | Flujo de 9 pasos: escaneo anti-prompt injection → recuperación de fragmentos oficiales → verificación de vigencia → validación automática de citas contra `OFFICIAL_NORMATIVE_LIBRARY` → abstención (`NO_VERIFICABLE`) si falta respaldo. |
| **3. Obra Shield** (`rumiVision.ts` + `shieldDocumentRisks.ts`) | Estructura observaciones visibles en fotografías de campo (fisuras, humedad, acero expuesto). | Reglas deterministas de peligro inmediato independientes de la IA + 8 detectores de riesgos documentales + bloqueo de lenguaje diagnóstico definitivo (*human-in-the-loop* obligatorio). |
| **4. Cálculos económicos y KPIs** (`calculationEngine.ts`, `metricsEngine.ts`) | **0 % delegado a IA.** La IA nunca suma, resta ni multiplica presupuestos. | Aritmética entera escalada (`BigInt`), desglose separado en Costo Directo e indicadores exactos `C`, `K`, `T` (`null` si denominador = 0). |

---

## Módulos principales del sistema

| Módulo | Capacidades verificadas |
| :--- | :--- |
| **Auditoría Zero V2** | Carga `.pdf`, `.xlsx` (OOXML nativo con coordenadas `Hoja!Celda`) y `.csv`; selector de naturaleza (`privado`/`público`) y alcance (`completo`/`parcial`); exposición económica separada; visor PDF en vivo de la página exacta citada; generador de **RFI** y exportación **Excel V2 (contrato de 30 campos)**. |
| **Consultor Técnico RAG** | Consulta interactiva sobre partidas auditadas y normativa peruana oficial con enlaces directos a `gob.pe` / `SPIJ`, prueba en vivo de bloqueo ante *prompt injection* y abstención transparente cuando no hay evidencia. |
| **Control Normativo MVCS / RNE** | Indicadores diferenciados **C** (Cumplimiento en reglas evaluadas), **K** (Cobertura), **T** (Trazabilidad); catálogo buscable de partidas `OE.1–OE.5`; control de versiones con modificatorias 2026. |
| **Obra Shield** | Doble capa preventiva: **indicios documentales automáticos** (8 categorías de riesgo desde el expediente) + **triage visual fotográfico** en 4 niveles con protocolo de emergencia y firma profesional obligatoria. |

---

## Biblioteca normativa oficial versionada

Todas las citas pasan por [`src/core/engine/evidenceValidator.ts`](./src/core/engine/evidenceValidator.ts), que rechaza cualquier norma inexistente, página fuera de rango físico o dominio distinto a fuentes oficiales peruanas (`gob.pe`, `spij.minjus.gob.pe`, `busquedas.elperuano.pe`):

- **Metrados:** Resolución Directoral N.º 073-2010-VIVIENDA/VMCS-DNC (`OE.1–OE.7` / `HU`, 154 págs. físicas — [SPIJ](https://spij.minjus.gob.pe/Graficos/Peru/2011/Mayo/18/RD-073-2010-VIVIENDA-VMCS-DNC.pdf)).
- **Reglamento Nacional de Edificaciones (MVCS / SENCICO):** `G.010`, `G.020`, `G.030`, `G.040`, `G.050`, `E.020`, `E.030` (con trazabilidad de modificatorias `R.M. 183-2026-VIVIENDA` y [`R.M. 217-2026-VIVIENDA`](https://www.gob.pe/institucion/vivienda/normas-legales/8219609-217-2026-vivienda)), `E.050`, `E.060`, `E.070`, `E.090`, `A.010`, `A.020`, `A.120`, `A.130`, `IS.010`, `EM.010`.
- **Legislación complementaria:** `Ley N.º 29783`, `D.S. N.º 011-2019-TR` (SST Construcción), `D.S. N.º 029-2019-VIVIENDA` (Licencias Ley 29090) y `Ley N.º 32069` / `D.S. N.º 009-2025-EF` (**aplicada exclusivamente a obra pública**, nunca automáticamente a proyectos privados).

---

## Verificación y calidad auditada

```text
Test Files  8 passed (8)
     Tests  35 passed (35)
TypeScript  tsc --noEmit -> 0 errors
Build       vite build   -> clean production bundle
```

- **Matriz obligatoria de 24 escenarios** ([`tests/engineV2.test.ts`](./tests/engineV2.test.ts)): partidas idénticas, excesos, déficits, omisiones reales, presupuestos parciales (`OE.1.2 → NO_VERIFICABLE`), códigos internos distintos, sinónimos (`EPI/EPP`, `Und/Unidad`, `Glb/Global`), conversiones dimensionales exactas (`m↔cm`, `t↔kg`, `m²↔cm²`, `m³↔cm³`), bloqueo dimensional (`m²↔gal`, `kg↔m³`), precios desconocidos (`null`), cantidades `0` (`% = null`), cantidades ausentes, duplicados, agrupaciones, PDFs escaneados sin OCR, normas modificadas (`E.030 2026`), normas inaplicables (`Ley 32069` en obra privada), citas inexistentes, resultados sin evidencia, *prompt injection*, RBAC no autorizado, fallo de conexión con IA, archivos corruptos, idempotencia y lectura real de `.xlsx`.
- **Evaluación sobre conjunto independiente etiquetado (`n = 20` casos sintéticos)** ([`tests/benchmarkEvaluation.test.ts`](./tests/benchmarkEvaluation.test.ts)):
  - **Resultados medidos:** `VP = 16`, `FP = 0`, `FN = 0` → `Precisión = 100.0%` · `Sensibilidad = 100.0%` · `F1 = 100.0%` · `Trazabilidad = 100.0%` · `Citas inventadas = 0`.
  - *Nota de rigor:* corresponde a un conjunto sintético independiente inicial de 20 casos; no equivale a validación clínica masiva en producción ni declara el sistema libre de errores.

---

## Estructura modular del proyecto

```text
obra-zero/
├── src/
│   ├── core/
│   │   ├── engine/                     # OBRA ZERO ENGINE V2.0 (14 módulos desacoplados)
│   │   │   ├── auditOrchestrator.ts    # Orquestador idempotente extremo a extremo
│   │   │   ├── calculationEngine.ts    # Aritmética determinista escalada (BigInt)
│   │   │   ├── unitValidation.ts       # Validación dimensional estricta
│   │   │   ├── itemMatching.ts         # Emparejamiento, sinónimos y agrupaciones
│   │   │   ├── xlsxParser.ts           # Parser nativo OOXML .xlsx (Hoja!Celda)
│   │   │   ├── ocrService.ts           # Frontera honesta para PDFs escaneados
│   │   │   ├── regulatoryLibrary.ts    # 22 normas peruanas oficiales versionadas
│   │   │   ├── regulatoryRuleEngine.ts # Motor de reglas verificables (7 estados / 5 severidades)
│   │   │   ├── evidenceValidator.ts    # Gate automático anti-alucinación de citas
│   │   │   ├── metricsEngine.ts        # Indicadores C, K, T y evaluación P/R/F1
│   │   │   ├── ragPipeline.ts          # Pipeline RAG fundamentado de 9 pasos
│   │   │   ├── shieldDocumentRisks.ts  # 8 detectores de riesgos documentales
│   │   │   ├── securityGuard.ts        # Anti-prompt injection, magic bytes y RBAC
│   │   │   └── types.ts                # Contrato estricto de observación (30+ campos)
│   │   ├── ai/                         # Adaptadores Gemini (Firebase AI Logic) con fallback seguro
│   │   ├── parsers/                    # Extractores PDF.js y CSV RFC-4180
│   │   └── rules/                      # Catálogo OE.1–OE.5 y guardrails de Obra Shield
│   ├── components/                     # NormaMetradosPanel, RagConsultantPanel, EvidenceDrawer, RfiModal
│   └── modules/                        # Landing, Dashboard, ZeroPage, ShieldPage, Reports, Evidence
├── api/                                # Funciones serverless seguras (OpenAI / Gemini proxy en Vercel)
├── tests/                              # 8 suites Vitest (35 pruebas + benchmark independiente)
├── documentos_obra/                    # Dossier ejecutivo PDF, informe V2 y caso real Ate Vitarte
├── vercel.json                         # Enrutamiento SPA + funciones serverless /api/*
└── firestore.rules                     # Reglas de seguridad con RBAC y separación organizacional
```

---

## Ejecución en 60 segundos

### Requisitos
- Node.js `>= 18` y npm.

### 1. Instalar y correr en local
```bash
npm install
npm run dev
```
Abre **http://localhost:5173/** — entrada directa sin barrera de login hacia la portada y la mesa técnica de **Auditoría Zero**.

### 2. Habilitar Inteligencia Artificial en vivo (OpenAI o Gemini — 100 % del lado del servidor)
Copia `.env.example` a `.env` y agrega tu API key **sin prefijo `VITE_`** (las claves corren únicamente en el proxy de servidor en local y en las funciones serverless `api/ai/*` en Vercel, nunca en el navegador):

```bash
cp .env.example .env
```
```env
# Opción 1: OpenAI (GPT-4o / GPT-4o-mini)
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini

# Opción 2: Google AI Studio / Vertex Express — Gemini (capa gratuita; también actúa como respaldo automático)
GEMINI_API_KEY=AIza...
GEMINI_MODEL=gemini-3.5-flash-lite
```
> Sin `.env`, el sistema continúa operando 100 % con el **motor determinista V2.0**, el **parser PDF/XLSX/CSV** y la **síntesis RAG sobre fuentes oficiales**. Si una API externa alcanza límite de cuota (`429`), el sistema conmuta automáticamente sin interrumpir la auditoría.

### 3. Despliegue público en producción (Vercel — 2 minutos)
1. Importa este repositorio en [vercel.com/new](https://vercel.com/new) (`Framework: Vite`, ya configurado en [`vercel.json`](./vercel.json)).
2. En **Settings → Environment Variables**, agrega `OPENAI_API_KEY` (y opcionalmente `OPENAI_MODEL=gpt-4o-mini` o `GEMINI_API_KEY`).
3. Haz clic en **Deploy** — el frontend y los endpoints seguros `/api/ai/status` y `/api/ai/structured` quedan activos con HTTPS listos para evaluación.

### 4. Pruebas y compilación de producción
```bash
npm run typecheck   # Validación estricta TypeScript
npm test            # 35 pruebas automatizadas + benchmark independiente
npm run build       # Bundle listo en dist/ (0 warnings)
```

---

## Limitaciones y responsabilidad profesional

- **Asistencia técnica, no certificación:** OBRA ZERO asiste al ingeniero civil, residente o supervisor; **no sustituye** planos aprobados, estudios de suelos (`E.050`), memoria de cálculo, inspección presencial ni firma profesional colegiada.
- **PDFs escaneados:** si un PDF carece de texto seleccionable y no existe motor OCR externo activo, el sistema se abstiene declarando `NO_VERIFICABLE` en lugar de simular lecturas.
- **Control humano obligatorio:** cada discrepancia, RFI y ficha preventiva conserva estado de revisión (`Pendiente / Revisado / Descartado`) bajo decisión final del profesional competente.

<div align="center">
<br />
<strong>OBRA ZERO</strong> · Construcción segura e inteligente · ConstruThon 2026 (AECODE Perú)
</div>
