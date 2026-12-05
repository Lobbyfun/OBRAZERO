# OBRA ZERO — Construcción segura e inteligente
**Dossier Ejecutivo de Producto y Guía de Presentación · ConstruThon 2026 (AECODE Perú)**

---

## 1. ¿Para qué está hecho OBRA ZERO?
**OBRA ZERO** es una mesa técnica web de **auditoría documental, cumplimiento normativo peruano e inspección preventiva en campo** diseñada para el sector construcción (AEC).

Su propósito es eliminar sobrecostos silenciosos, omisiones de seguridad y errores técnicos **antes de iniciar la ejecución de obra**, unificando en un solo flujo verificable:
1. **Contraste de Especificaciones Técnicas / Metrados vs. Presupuesto de Obra** con citas exactas por página y fila.
2. **Validación automática contra la Norma Técnica de Metrados del MVCS (OE.1–OE.5)**, **RNE E.060 (Concreto Armado)** y **RNE G.050 (Seguridad durante la Construcción)**.
3. **Inspección preventiva de fotografías de campo (Obra Shield)** estructurada para revisión y firma del profesional responsable.

---

## 2. ¿Qué problema real resuelve?
En proyectos de edificación en el Perú y Latinoamérica, los expedientes suelen llegar a obra con fallas costosas que nadie detecta a tiempo:
- **Sobremetrados y desfases presupuestales:** partidas infladas o mal sumadas entre la planilla de metrados y el presupuesto contratista.
- **Rebajas silenciosas de calidad estructural:** cotizar concreto `f'c=175 kg/cm²` cuando las especificaciones exigen `f'c=210 kg/cm²` en zona sísmica.
- **Mezcla de unidades incompatibles:** cruzar `m²` contra `gal` sin un Análisis de Precios Unitarios (APU) sustentado.
- **Omisión de Seguridad y Salud en el Trabajo:** ausencia del capítulo obligatorio `OE.1.2` exigido por la Norma RNE G.050.
- **Falta de evidencia auditable:** observaciones sin página de respaldo ni formato formal para emitir Solicitudes de Aclaración (RFI).

---

## 3. ¿Cómo funciona el sistema paso a paso?

### Módulo 1 · Auditoría Zero (Documentos, Metrados y Norma Técnica MVCS)
1. **Carga del expediente:** el usuario sube Especificaciones/Metrados + Presupuesto en **PDF o Excel CSV** (o carga con 1 clic el caso real de Ate Vitarte).
2. **Extracción con trazabilidad literal:** el sistema lee cada partida, código, unidad, cantidad y precio unitario guardando el **número exacto de página del PDF o fila del CSV**.
3. **Verificación determinista con candado de unidades:** compara requerido vs. presupuestado, cuantifica déficits, excesos, omisiones e impacto económico en soles (`S/`), y **bloquea cualquier cálculo** si las unidades son incompatibles (`m²` vs. `gal`).
4. **Control Normativo MVCS (OE.1–OE.5):**
   - Calcula un **Índice de Cumplimiento (0–100%)** en escala técnica de 20 segmentos.
   - Verifica unidades oficiales en 34 partidas clave de la Norma Técnica de Metrados (MVCS, 154 págs.).
   - Detecta automáticamente omisión obligatoria de `OE.1.2` Seguridad SST (Pág. 23), degradación de `f'c` (RNE E.060, Pág. 32), esponjamiento elevado en eliminación (`OE.2.1.6`, Pág. 28), ratio neto de ladrillo hueco en losas (`OE.2.3.9.2.4`, Pág. 38) y codificación desalineada (`OE.2.6.1`, Pág. 48).
   - Incluye **Catálogo buscable OE.1–OE.5** con regla de medición, unidad oficial y página de la Norma.
5. **Evidencia viva y RFI en un clic:** al abrir cualquier hallazgo, el usuario visualiza la **página exacta del PDF original** dentro del panel lateral, genera la **Solicitud de Aclaración (RFI)** formal, exporta a **Excel (CSV)** y registra su decisión humana (`Pendiente / Revisado / Descartado`).

### Módulo 2 · Obra Shield (Inspección Preventiva de Campo)
- Permite subir fotografías de campo (fisuras, cangrejeras, humedad, acero expuesto o condiciones de seguridad).
- Clasifica cada hallazgo en 4 niveles operativos (**Peligro inmediato**, **Inspección prioritaria**, **Evaluación programada**, **Monitoreo preventivo**) con referencias a **RNE G.050, E.060 y E.070**.
- Declara siempre sus limitaciones técnicas y exige confirmación de un ingeniero civil colegiado (*Human-in-the-loop*).

---

## 4. ¿Qué solución concreta entrega a quien lo usa?

| Perfil de usuario | Solución concreta que obtiene con OBRA ZERO |
| --- | --- |
| **Ingeniero Residente / Oficina Técnica** | Audita expedientes completos en segundos, evita compras mal metradas y emite RFI respaldados por página exacta del PDF. |
| **Supervisor / Auditor de Obra** | Comprueba el cumplimiento de la Norma MVCS (OE.1–OE.5) y centraliza evidencias fotográficas y documentales en un solo registro. |
| **Constructora / Contratista** | Reduce adicionales imprevistos, ordena su presupuesto bajo codificación oficial `OE.` y blinda su margen operativo. |
| **Propietario / Inversionista** | Protege su inversión detectando sobremetrados antes de pagar y garantiza seguridad laboral (G.050) y calidad estructural (E.060). |

---

## 5. Caso Real Verificado: Vivienda Familiar en Ate Vitarte, Lima
*Proyecto: Construcción de Vivienda (Cliente: Arquico / Sr. y Sra. Sánchez) · Especialidad: Estructuras · 30 partidas requeridas vs. 29 presupuestadas.*

| Concepto auditado | Base normativa | Resultado detectado por OBRA ZERO | Impacto en Costo Directo |
| --- | --- | --- | --- |
| **2.2.1 Cimientos corridos** | `OE.2.2.1` (Pág. 29) | Presupuestado `23.38 m³` vs. `13.48 m³` sustentados (`+9.90 m³`) | **-S/ 2,653.20** (sobrecosto eliminado) |
| **2.3.1.3 Acero en columnas** | `OE.2.3.7.3` (Pág. 37) | Presupuestado `526.72 kg` vs. `321.47 kg` Hoja de Fierro (`+205.25 kg`) | **-S/ 1,190.45** (sobrecosto eliminado) |
| **2.1.4 Eliminación excedente** | `OE.2.1.6` (Pág. 28) | `42.17 m³` (esponj. `1.41`) vs. `37.26 m³` (esponj. `1.25`) | **-S/ 186.58** (sobrecosto eliminado) |
| **1.2.1 Seguridad SST (G.050)** | `OE.1.2` (Pág. 23) | Partida obligatoria **omitida** en el presupuesto contratista | **+S/ 3,250.00** (incorporada) |
| **Concreto armado (4 partidas)** | `RNE E.060` (Pág. 32) | Rebajado a `f'c=175` -> restituido a `f'c=210 kg/cm²` (`14.89 m³`) | **+S/ 521.15** (calidad restituida) |
| **2.4.1 Juntas de dilatación** | `OE.2.6.1` (Pág. 48) | Recodificada a `OE.2.6.1` (no `OE.2.4` Estructuras Metálicas) | Orden normativo |
| **2.3.3.4 Ladrillo techo alig.** | `OE.2.3.9.2.4` (Pág. 38) | `431 und / 51.67 m² = 8.34 und/m²` neto sin desperdicio | **CONFORME** |

### Veredicto Económico y Normativo
- **Presupuesto Preliminar (REV-01):** Costo Directo `S/ 51,755.70` · Total c/IGV `S/ 72,064.63` · Cumplimiento MVCS: **30%**
- **Presupuesto Corregido con OBRA ZERO (Norma OE):** Costo Directo `S/ 51,496.62` · Total c/IGV `S/ 71,703.89` · Cumplimiento MVCS: **100%**
- **Conclusión clave:** Solo eliminando los **S/ 4,030.23** de sobremetrados reales, el propietario financia el **100% de la Seguridad y Salud (RNE G.050)**, eleva toda la estructura a **concreto `f'c=210 kg/cm²` (RNE E.060)** y **todavía ahorra S/ 360.74 totales**.

---

## 6. Guion de Demo en Vivo (3 Minutos — ConstruThon 2026)
- **Credenciales de acceso:** `obrazero@gmail.com` / `thewinners`
1. **0:00–0:30 · Acceso y Portada:** Inicia sesión y presenta el propósito de OBRA ZERO (*"Construcción segura e inteligente"*).
2. **0:30–1:30 · Auditoría en vivo (Ate Vitarte):** En **Auditoría Zero**, selecciona **Ate Vitarte (Real)** y pulsa **Ejecutar auditoría**. Muestra el Dictamen (`S/ 4,030.23`) y el medidor MVCS (`30%`).
3. **1:30–2:15 · Evidencia PDF, Norma OE y RFI:** Enseña las observaciones normativas (`OE.1.2`, `RNE E.060`, `OE.2.1.6`), abre `2.2.1 Cimientos corridos`, haz clic en **Ver página PDF** y genera el **RFI**.
4. **2:15–2:45 · Obra Shield:** Muestra el módulo de inspección preventiva de campo y sus niveles de triage.
5. **2:45–3:00 · Cierre ganador:** Resume el impacto real de Ate Vitarte: **más seguridad (G.050), mejor concreto (E.060), 100% Norma OE y menor costo total.**
