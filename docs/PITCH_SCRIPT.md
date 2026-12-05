# Guion de Pitch (4–5 minutos) — OBRA ZERO (ConstruThon 2026)

> **Propuesta central:** *Cero suposiciones. Decisiones de ingeniería con evidencia.*  
> Plataforma de auditoría documental preventiva, verificación normativa peruana (`RD 073-2010` · `RNE`), consulta RAG con fuentes oficiales e inspección visual preventiva en campo (**Obra Shield**).

---

## Estructura cronometrada

### 0:00 – 0:45 | El problema real en el Perú
> «En obras de edificación en el Perú, millones de soles se pierden antes de vaciar la primera zapata. No por falta de talento, sino por expedientes técnicos que llegan a obra con sobremetrados silenciosos, rebajas de resistencia de concreto, cruces imposibles de unidades o presupuestos sin partida de seguridad `RNE G.050`.  
> Si le pasas esos documentos a un chatbot genérico, alucina artículos legales y falla en la aritmética. Por eso creamos **OBRA ZERO Engine V2.0**: la IA lee, interpreta y explica; pero un motor matemático y normativo determinista verifica cada sol y cada artículo oficial.»

### 0:45 – 2:15 | Demo en vivo — Auditoría Zero sobre un caso real (Vivienda Ate Vitarte, Arquico)
- Entrar directamente a la plataforma (sin barreras de registro) → abrir **Auditoría Zero**.
- Clic en **«Cargar caso real: Ate Vitarte (PDF)»** → clic en **«Ejecutar auditoría»**.
- Mostrar el hallazgo real sobre las planillas estructurales de una vivienda unifamiliar en **Ate Vitarte, Lima (30 partidas vs. 29 presupuestadas)**:
  1. **S/ 4,030.23 en sobrecostos verificados en Costo Directo** con trazabilidad por página y fila (`2.2.1` Cimientos corridos `+2.37 m³`, `2.3.1.3` Acero columnas `+368.17 kg`, `2.3.3.4` Ladrillos techo `+145 und`, `2.3.4.3` Acero escalera `+213.68 kg`).
  2. **Riesgo estructural crítico (`RNE E.060`):** vigas y losas presupuestadas en `f'c = 175 kg/cm²` cuando las especificaciones técnicas exigen `f'c = 210 kg/cm²`.
  3. **Incumplimiento de seguridad (`OE.1.2` / `RNE G.050`):** presupuesto sin partidas de seguridad y salud en el trabajo.
  4. **Impacto real:** corrigiendo únicamente el sobremetrado detectado, el propietario financia el **100 % de la seguridad `OE.1.2`**, sube el concreto a **`f'c = 210 kg/cm²`**, incluye las juntas sísmicas **`OE.2.6.1`** y **todavía ahorra S/ 360.74 netos**.
- Abrir el **Panel de Evidencia** en una partida crítica y generar en 1 clic la **Solicitud de Aclaración (RFI)** formal para la oficina técnica.

### 2:15 – 3:05 | Demo en vivo — Consultor Técnico RAG + Seguridad Anti-Inyección
- Bajar al panel **Consultor Técnico RAG** dentro de **Auditoría Zero**.
- Hacer una pregunta real (*«¿Cómo se mide OE.2.6.1 Juntas según la Norma Técnica?»* o *«¿Por qué se bloquea f'c = 175 kg/cm² en vigas?»*) → mostrar respuesta con **citas verificables y enlaces oficiales a `gob.pe` y `SPIJ`**.
- Disparar el botón de prueba **«Prueba anti-inyección»** → demostrar cómo el escudo `securityGuard.ts` neutraliza el prompt injection y responde `ABSTENCION_SEGURIDAD` sin inventar normas ni ceder ante instrucciones maliciosas.

### 3:05 – 3:55 | Demo en vivo — Obra Shield (Prevención visual y riesgos documentales)
- Ir a **Obra Shield**.
- Mostrar cómo el módulo cruza **evidencia fotográfica de campo** con **riesgos documentales** del expediente (`shieldDocumentRisks.ts`).
- Seleccionar el caso de **humedad y acero expuesto en viga** → mostrar cómo el guardrail determinista dispara **al instante** la alerta de peligro inmediato recomendando restringir el área y convocar a un ingeniero civil / Defensa Civil, declarando explícitamente qué datos faltan medir en sitio y sin emitir diagnósticos estructurales falsos.

### 3:55 – 4:45 | Arquitectura híbrida, calidad verificada y cierre
- Explicar por qué esta arquitectura gana en producción:
  - **IA donde brilla (Firebase AI Logic · Gemini 2.5 Flash):** lectura de PDFs heterogéneos, análisis visual preliminar y síntesis RAG con salida JSON controlada por **Zod**.
  - **Motor determinista donde importa la exactitud:** aritmética de punto fijo (`BigInt`, escala `10⁶`), bloqueo estricto de unidades incompatibles (`m²` vs `gal`), 22 normas peruanas oficiales versionadas (incluyendo `E.030` `R.M. 183-2026` y `R.M. 217-2026-VIVIENDA`, `RD 073-2010`, `G.050`, `Ley 32069` restringida a obras públicas).
  - **Calidad auditada:** **35/35 pruebas automatizadas** en Vitest (`100 %` precisión, sensibilidad, F1 y trazabilidad en benchmark sintético controlado `n = 20`) + reglas RBAC de Firestore por organización.
- **Cierre:** «En OBRA ZERO la IA interpreta, nuestro motor normativo verifica y el ingeniero civil decide. Muchas gracias.»

---

## Defensa rápida para preguntas del jurado

- **¿Qué pasa si el LLM alucina una cantidad, una suma o un artículo del RNE?**  
  El modelo nunca ejecuta sumas, restas, multiplicaciones ni decide equivalencias entre unidades. Toda operación matemática corre en `calculationEngine.ts` con aritmética entera escalada (`BigInt`), la compatibilidad dimensional corre en `unitValidation.ts` y toda consulta normativa pasa por `ragPipeline.ts` y `regulatoryLibrary.ts` con fuentes oficiales `gob.pe` / `SPIJ`. Si no hay evidencia suficiente, el sistema responde explícitamente **«No verificable con la documentación disponible»**.
- **¿OBRA ZERO reemplaza al ingeniero civil o emite certificaciones?**  
  No. OBRA ZERO es una herramienta preventiva de soporte técnico. Toda observación exige validación profesional en sitio y revisión documental completa; nunca certifica seguridad estructural solo a partir de fotos o presupuestos.
- **¿Cómo manejan archivos escaneados (PDF sin capa de texto)?**  
  `ocrService.ts` detecta honestamente cuando un PDF carece de capa textual e informa que requiere OCR externo configurado en servidor — nunca simula ni inventa texto extraído.
- **¿Cómo protegen expedientes confidenciales y claves de API?**  
  El procesamiento documental y las hojas `.xlsx` / `.pdf` / `.csv` corren en memoria del navegador con validación de magic bytes y sanitización anti-inyección. La conexión a Gemini utiliza **Firebase AI Logic** (cero API keys de Gemini en el cliente o en GitHub) y **Cloud Firestore** aplica aislamiento por `organizationId` y `ownerUid` con roles RBAC.
