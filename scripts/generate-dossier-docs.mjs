import fs from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const OUT_DIR = path.resolve(process.cwd(), 'documentos_obra');
const LOGO_DARK_PATH = path.resolve(process.cwd(), 'public', 'images', 'obra-zero-logo-dark.png');

// Official OBRA ZERO Brand Palette
const COL_OBSIDIAN = rgb(11 / 255, 16 / 255, 20 / 255); // #0B1014
const COL_ORANGE = rgb(238 / 255, 105 / 255, 11 / 255); // #EE690B
const COL_COPPER = rgb(131 / 255, 55 / 255, 29 / 255); // #83371D
const COL_SLATE = rgb(46 / 255, 62 / 255, 75 / 255); // #2E3E4B
const COL_ICE = rgb(187 / 255, 211 / 255, 235 / 255); // #BBD3EB
const COL_PAPER = rgb(243 / 255, 242 / 255, 238 / 255); // #F3F2EE
const COL_CARD = rgb(250 / 255, 249 / 255, 246 / 255); // #FAF9F6
const COL_BORDER = rgb(214 / 255, 217 / 255, 222 / 255);
const COL_INK = rgb(18 / 255, 24 / 255, 30 / 255);
const COL_MUTED = rgb(88 / 255, 102 / 255, 114 / 255);
const COL_RED = rgb(185 / 255, 28 / 255, 28 / 255);
const COL_GREEN = rgb(21 / 255, 128 / 255, 61 / 255);

function winAnsi(text) {
  return String(text)
    .replace(/²/g, '2')
    .replace(/³/g, '3')
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/•/g, '*')
    .replace(/→/g, '->')
    .replace(/°/g, 'o')
    .replace(/×/g, 'x')
    .replace(/Á/g, 'A')
    .replace(/É/g, 'E')
    .replace(/Í/g, 'I')
    .replace(/Ó/g, 'O')
    .replace(/Ú/g, 'U')
    .replace(/á/g, 'a')
    .replace(/é/g, 'e')
    .replace(/í/g, 'i')
    .replace(/ó/g, 'o')
    .replace(/ú/g, 'u')
    .replace(/Ñ/g, 'N')
    .replace(/ñ/g, 'n')
    .replace(/¿/g, '')
    .replace(/¡/g, '');
}

function wrapText(text, maxChars) {
  const words = winAnsi(text).split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > maxChars) {
      if (current) lines.push(current);
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawHeaderAndFooter(page, { title, subtitle, pageNum, totalPages, font, bold, logoImage }) {
  const { width, height } = page.getSize();

  // Top obsidian banner
  page.drawRectangle({ x: 0, y: height - 76, width, height: 76, color: COL_OBSIDIAN });
  page.drawRectangle({ x: 0, y: height - 79, width, height: 3, color: COL_ORANGE });

  if (logoImage) {
    const dims = logoImage.scale(0.088);
    page.drawImage(logoImage, {
      x: 36,
      y: height - 64,
      width: dims.width,
      height: dims.height,
    });
  } else {
    page.drawText('OBRA ZERO', {
      x: 36,
      y: height - 44,
      size: 14,
      font: bold,
      color: rgb(1, 1, 1),
    });
  }

  page.drawText(winAnsi(title), {
    x: 120,
    y: height - 35,
    size: 12,
    font: bold,
    color: rgb(1, 1, 1),
  });
  page.drawText(winAnsi(subtitle), {
    x: 120,
    y: height - 52,
    size: 8.4,
    font,
    color: COL_ICE,
  });

  // Footer
  page.drawLine({
    start: { x: 36, y: 44 },
    end: { x: width - 36, y: 44 },
    thickness: 0.6,
    color: COL_BORDER,
  });
  page.drawText('OBRA ZERO - Construccion segura e inteligente | Dossier Ejecutivo ConstruThon 2026', {
    x: 36,
    y: 29,
    size: 7.8,
    font,
    color: COL_MUTED,
  });
  page.drawText(`Pagina ${pageNum} de ${totalPages}`, {
    x: width - 94,
    y: 29,
    size: 7.8,
    font: bold,
    color: COL_SLATE,
  });
}

function drawSectionHeading(page, { num, title, y, bold }) {
  page.drawRectangle({ x: 36, y: y - 2, width: 22, height: 16, color: COL_OBSIDIAN });
  page.drawText(num, { x: 41, y: y + 2, size: 8.5, font: bold, color: COL_ORANGE });
  page.drawText(winAnsi(title), { x: 66, y: y + 2, size: 11, font: bold, color: COL_OBSIDIAN });
  page.drawLine({
    start: { x: 36, y: y - 7 },
    end: { x: 559, y: y - 7 },
    thickness: 0.7,
    color: COL_BORDER,
  });
  return y - 22;
}

async function generateDossierPdf(logoBytes) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logoImage = logoBytes ? await doc.embedPng(logoBytes) : null;
  const totalPages = 4;

  // =========================================================================
  // PAGE 1: QUE ES OBRA ZERO, PARA QUE ESTA HECHO Y QUE PROBLEMA RESUELVE
  // =========================================================================
  {
    const page = doc.addPage([595.28, 841.89]);
    drawHeaderAndFooter(page, {
      title: 'DOSSIER EJECUTIVO DE PRODUCTO - OBRA ZERO',
      subtitle: 'CONSTRUTHON 2026 (AECODE) | CONSTRUCCION SEGURA E INTELIGENTE',
      pageNum: 1,
      totalPages,
      font,
      bold,
      logoImage,
    });

    // Hero Value Proposition Obsidian Plate
    page.drawRectangle({ x: 36, y: 632, width: 523, height: 110, color: COL_OBSIDIAN });
    page.drawRectangle({ x: 36, y: 632, width: 4, height: 110, color: COL_ORANGE });
    page.drawText('PROPUESTA DE VALOR', {
      x: 52,
      y: 724,
      size: 8,
      font: bold,
      color: COL_ORANGE,
    });
    page.drawText('Verifica cada partida antes de construir y protege cada obra en campo.', {
      x: 52,
      y: 702,
      size: 13.5,
      font: bold,
      color: rgb(1, 1, 1),
    });
    const heroDesc =
      'OBRA ZERO es una mesa tecnica de auditoria documental, cumplimiento normativo (Norma Tecnica de Metrados MVCS, RNE E.060 y G.050) e inspeccion preventiva en campo. Detecta sobrecostos, omisiones criticas y riesgos de obra con trazabilidad literal por pagina antes de gastar un solo sol.';
    let hy = 682;
    for (const ln of wrapText(heroDesc, 88)) {
      page.drawText(ln, { x: 52, y: hy, size: 8.8, font, color: COL_ICE });
      hy -= 13;
    }

    // Section 01: El problema real
    let y = drawSectionHeading(page, {
      num: '01',
      title: 'EL PROBLEMA REAL QUE RESOLVEMOS EN CONSTRUCCION',
      y: 602,
      bold,
    });

    const problems = [
      {
        tag: 'SOBRECOSTOS OCULTOS',
        title: 'Desfases entre planos, especificaciones y presupuesto contratista',
        desc: 'Las partidas mal metradas o infladas (ej. cimientos corridos o acero de columnas) pasan desapercibidas hasta que el presupuesto colapsa en plena ejecucion.',
      },
      {
        tag: 'RIESGO ESTRUCTURAL',
        title: 'Rebajas silenciosas de calidad y mezclas de unidades invalidas',
        desc: "Cotizar concreto f'c=175 kg/cm2 cuando los planos exigen f'c=210 kg/cm2 en zona sismica, o cruzar m2 contra galones sin APU verificado, genera fallas y sobrecostos.",
      },
      {
        tag: 'SEGURIDAD OMITIDA',
        title: 'Ausencia de Seguridad SST (OE.1.2 / RNE G.050) y evidencia dispersa',
        desc: 'Muchos expedientes omiten la partida obligatoria de Seguridad y Salud y carecen de un registro trazable que respalde inspecciones y solicitudes de aclaracion (RFI).',
      },
    ];

    for (const p of problems) {
      page.drawRectangle({
        x: 36,
        y: y - 50,
        width: 523,
        height: 54,
        color: COL_CARD,
        borderColor: COL_BORDER,
        borderWidth: 0.7,
      });
      page.drawRectangle({ x: 36, y: y - 50, width: 3, height: 54, color: COL_RED });
      page.drawText(p.tag, { x: 48, y: y - 10, size: 7.5, font: bold, color: COL_COPPER });
      page.drawText(winAnsi(p.title), { x: 168, y: y - 10, size: 9, font: bold, color: COL_INK });
      let dy = y - 24;
      for (const ln of wrapText(p.desc, 90)) {
        page.drawText(ln, { x: 48, y: dy, size: 8.2, font, color: COL_MUTED });
        dy -= 11.5;
      }
      y -= 64;
    }

    // Section 02: Para quien esta hecho
    y -= 6;
    y = drawSectionHeading(page, {
      num: '02',
      title: 'PARA QUIEN ESTA HECHO ESTE SITIO WEB',
      y,
      bold,
    });

    const personas = [
      [
        'Ingenieros Residentes y Oficina Tecnica',
        'Cruzan especificaciones y presupuestos en segundos, detectan errores antes de licitar y emiten RFI respaldados con pagina exacta del PDF.',
      ],
      [
        'Supervisores y Auditores de Obra',
        'Validan cumplimiento de la Norma Tecnica de Metrados MVCS (OE.1-OE.5), verifican unidades oficiales y documentan observaciones de campo.',
      ],
      [
        'Constructoras y Contratistas',
        'Evitan adicionales imprevistos, protegen su margen real y presentan presupuestos transparentes alineados a RNE E.060 y G.050.',
      ],
      [
        'Propietarios e Inversionistas',
        'Obtienen certeza real sobre lo que pagan: detectan sobremetrados y verifican que su edificacion cumpla resistencia y seguridad.',
      ],
    ];

    // 2x2 grid
    const colW = 254;
    const rowH = 74;
    for (let i = 0; i < personas.length; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const px = 36 + col * (colW + 15);
      const py = y - row * (rowH + 12);

      page.drawRectangle({
        x: px,
        y: py - rowH + 8,
        width: colW,
        height: rowH,
        color: COL_PAPER,
        borderColor: COL_BORDER,
        borderWidth: 0.7,
      });
      page.drawRectangle({ x: px, y: py + 5, width: colW, height: 3, color: COL_SLATE });
      page.drawText(winAnsi(personas[i][0]), {
        x: px + 10,
        y: py - 10,
        size: 8.8,
        font: bold,
        color: COL_OBSIDIAN,
      });
      let ly = py - 24;
      for (const ln of wrapText(personas[i][1], 44)) {
        page.drawText(ln, { x: px + 10, y: ly, size: 7.9, font, color: COL_MUTED });
        ly -= 11;
      }
    }
  }

  // =========================================================================
  // PAGE 2: COMO FUNCIONA EL SISTEMA PASO A PASO
  // =========================================================================
  {
    const page = doc.addPage([595.28, 841.89]);
    drawHeaderAndFooter(page, {
      title: 'COMO FUNCIONA EL SISTEMA PASO A PASO',
      subtitle: 'FLUJO OPERATIVO INTEGRAL DE VERIFICACION DOCUMENTAL, NORMATIVA Y CAMPO',
      pageNum: 2,
      totalPages,
      font,
      bold,
      logoImage,
    });

    let y = drawSectionHeading(page, {
      num: '03',
      title: 'MODULO 1 - AUDITORIA ZERO (DOCUMENTOS, METRADOS Y NORMA MVCS)',
      y: 734,
      bold,
    });

    const stepsZero = [
      {
        step: 'PASO 1',
        title: 'Carga de expediente (PDF o Excel CSV)',
        desc: 'El usuario carga las Especificaciones Tecnicas / Planilla de Metrados y el Presupuesto de Obra en la bandeja superior, o selecciona un expediente real precargado con un clic.',
      },
      {
        step: 'PASO 2',
        title: 'Extraccion literal con trazabilidad por pagina y fila',
        desc: 'El sistema lee todas las partidas, codigos, unidades, cantidades y precios unitarios preservando la referencia exacta (archivo, pagina del PDF o numero de fila del CSV) para auditoria posterior.',
      },
      {
        step: 'PASO 3',
        title: 'Cruce determinista con candado de seguridad de unidades',
        desc: 'Compara cada partida requerida contra el presupuesto. Calcula deficits, excesos, partidas omitidas e impacto en soles (S/). Si detecta unidades incompatibles (ej. m2 vs gal), BLOQUEA el calculo en lugar de inventar una equivalencia.',
      },
      {
        step: 'PASO 4',
        title: 'Motor de Control Normativo MVCS (OE.1 - OE.5, RNE E.060 y G.050)',
        desc: 'Evalua automaticamente las 34 partidas clave de la Norma Tecnica de Metrados: verifica unidades oficiales, exige OE.1.2 Seguridad SST (G.050), alerta rebajas de resistencia f\'c (E.060), revisa factores de esponjamiento (OE.2.1.6), ratios fisicos en losas (OE.2.3.9.2.4) y codificacion oficial.',
      },
    ];

    for (const s of stepsZero) {
      const descLines = wrapText(s.desc, 84);
      const boxH = Math.max(52, 22 + descLines.length * 10.6 + 8);
      page.drawRectangle({
        x: 36,
        y: y - boxH + 4,
        width: 523,
        height: boxH,
        color: COL_CARD,
        borderColor: COL_BORDER,
        borderWidth: 0.7,
      });
      page.drawRectangle({ x: 36, y: y - boxH + 4, width: 52, height: boxH, color: COL_OBSIDIAN });
      page.drawText(s.step, {
        x: 44,
        y: y - boxH / 2 + 1,
        size: 8.2,
        font: bold,
        color: COL_ORANGE,
      });
      page.drawText(winAnsi(s.title), { x: 98, y: y - 11, size: 9.1, font: bold, color: COL_OBSIDIAN });
      let dy = y - 23;
      for (const ln of descLines) {
        page.drawText(ln, { x: 98, y: dy, size: 7.9, font, color: COL_MUTED });
        dy -= 10.6;
      }
      y -= boxH + 8;
    }

    y -= 10;
    y = drawSectionHeading(page, {
      num: '04',
      title: 'MODULO 2 - OBRA SHIELD (INSPECCION PREVENTIVA EN CAMPO)',
      y,
      bold,
    });

    const shieldText = [
      'Clasificacion preventiva por evidencia fotografica de obra: permite registrar fotografias de fisuras, cangrejeras, humedad, acero expuesto o condiciones inseguras en obra.',
      'Triage operativo en 4 niveles claros: Peligro inmediato (restriccion y evaluacion urgente), Inspeccion prioritaria, Evaluacion programada y Monitoreo preventivo, con referencias RNE G.050, E.060 y E.070.',
      'Rigor tecnico garantizado: Obra Shield nunca reemplaza un dictamen estructural oficial; cada ficha incluye explicitamente sus limitaciones y exige validacion de un ingeniero civil colegiado.',
    ];
    const shieldWrapped = shieldText.map((p) => wrapText('* ' + p, 92));
    const totalShieldLines = shieldWrapped.reduce((acc, arr) => acc + arr.length, 0);
    const shieldBoxH = totalShieldLines * 11 + shieldWrapped.length * 4 + 14;

    page.drawRectangle({
      x: 36,
      y: y - shieldBoxH + 4,
      width: 523,
      height: shieldBoxH,
      color: COL_PAPER,
      borderColor: COL_BORDER,
      borderWidth: 0.7,
    });
    page.drawRectangle({ x: 36, y: y - shieldBoxH + 4, width: 4, height: shieldBoxH, color: COL_SLATE });
    let sy = y - 10;
    for (const lines of shieldWrapped) {
      for (const ln of lines) {
        page.drawText(ln, { x: 48, y: sy, size: 8, font, color: COL_INK });
        sy -= 11;
      }
      sy -= 4;
    }

    y -= shieldBoxH + 18;
    y = drawSectionHeading(page, {
      num: '05',
      title: 'ENTREGABLES ACCIONABLES Y CONTROL HUMANO (HUMAN-IN-THE-LOOP)',
      y,
      bold,
    });

    const outputs = [
      ['Visor PDF en vivo', 'Abre la pagina exacta del documento original donde aparece la partida observada sin salir de la mesa de auditoria.'],
      ['Generador de RFI', 'Redacta la Solicitud de Aclaracion (RFI) lista para enviar al contratista con metrados, cita literal y norma aplicable.'],
      ['Catalogo Norma OE', 'Buscador integrado de partidas oficiales MVCS (OE.1-OE.5) con unidad reglamentaria, regla de medicion y pagina exacta.'],
      ['Exportacion e Informe', 'Exporta hallazgos auditados a Excel (CSV) y genera informes ejecutivos imprimibles con trazabilidad de revision humana.'],
    ];

    for (let i = 0; i < outputs.length; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const ox = 36 + col * 269;
      const oy = y - row * 66;

      page.drawRectangle({
        x: ox,
        y: oy - 54,
        width: 254,
        height: 58,
        color: COL_CARD,
        borderColor: COL_BORDER,
        borderWidth: 0.7,
      });
      page.drawText(winAnsi(outputs[i][0]), { x: ox + 10, y: oy - 11, size: 8.8, font: bold, color: COL_OBSIDIAN });
      let ly = oy - 24;
      for (const ln of wrapText(outputs[i][1], 44)) {
        page.drawText(ln, { x: ox + 10, y: ly, size: 7.9, font, color: COL_MUTED });
        ly -= 10.8;
      }
    }
  }

  // =========================================================================
  // PAGE 3: CASO REAL VERIFICADO - VIVIENDA ATE VITARTE, LIMA
  // =========================================================================
  {
    const page = doc.addPage([595.28, 841.89]);
    drawHeaderAndFooter(page, {
      title: 'IMPACTO REAL COMPROBADO - CASO ATE VITARTE, LIMA',
      subtitle: 'AUDITORIA SOBRE EXPEDIENTE REAL DE ESTRUCTURAS | CLIENTE: ARQUICO (SR. Y SRA. SANCHEZ)',
      pageNum: 3,
      totalPages,
      font,
      bold,
      logoImage,
    });

    let y = drawSectionHeading(page, {
      num: '06',
      title: 'HALLAZGOS DETECTADOS POR OBRA ZERO EN UN EXPEDIENTE REAL',
      y: 734,
      bold,
    });

    const introCase =
      'Para demostrar valor real fuera de escenarios ficticios, auditamos las planillas reales de estructuras de una vivienda familiar en Ate Vitarte, Lima (30 partidas requeridas frente a 29 presupuestadas) contra la Norma Tecnica de Metrados del MVCS (154 paginas):';
    for (const ln of wrapText(introCase, 94)) {
      page.drawText(ln, { x: 36, y, size: 8.6, font, color: COL_INK });
      y -= 13;
    }
    y -= 8;

    // Table header
    page.drawRectangle({ x: 36, y: y - 6, width: 523, height: 22, color: COL_OBSIDIAN });
    page.drawText('HALLAZGO AUDITADO | BASE NORMATIVA | DESVIACION DETECTADA | IMPACTO DIRECTO', {
      x: 44,
      y: y + 1,
      size: 7.9,
      font: bold,
      color: rgb(1, 1, 1),
    });
    y -= 28;

    const rows = [
      ['2.2.1 Cimientos corridos', 'OE.2.2.1 (Pag. 29)', '23.38 vs 13.48 m3 (+9.90 m3)', '-S/ 2,653.20 sobrecosto', COL_RED],
      ['2.3.1.3 Acero en columnas', 'OE.2.3.7.3 (Pag. 37)', '526.72 vs 321.47 kg (+205.25 kg)', '-S/ 1,190.45 sobrecosto', COL_RED],
      ['2.1.4 Eliminacion excedente', 'OE.2.1.6 (Pag. 28)', '42.17 vs 37.26 m3 (esponj. 1.41->1.25)', '-S/ 186.58 sobrecosto', COL_ORANGE],
      ['1.2.1 Seguridad SST (G.050)', 'OE.1.2 (Pag. 23)', 'Partida obligatoria OMITIDA', '+S/ 3,250.00 incorporada', COL_RED],
      ['2.3.1-4 Concreto armado (4x)', 'RNE E.060 (Pag. 32)', "Degradado f'c=175 -> 210 kg/cm2", '+S/ 521.15 mejora f\'c', COL_RED],
      ['2.4.1 Juntas dilatacion 1"', 'OE.2.6.1 (Pag. 48)', 'Codigo 2.4.1 -> OE.2.6.1 corregido', 'Orden normativo', COL_SLATE],
      ['2.3.3.4 Ladrillo hueco 15x30', 'OE.2.3.9.2.4 (Pag. 38)', '431 und / 51.67 m2 = 8.34 und/m2', 'CONFORME (exacto)', COL_GREEN],
    ];

    for (let i = 0; i < rows.length; i++) {
      const [item, norm, dev, imp, col] = rows[i];
      if (i % 2 === 0) {
        page.drawRectangle({ x: 36, y: y - 7, width: 523, height: 24, color: COL_CARD });
      }
      page.drawRectangle({ x: 36, y: y - 7, width: 3, height: 24, color: col });
      page.drawLine({
        start: { x: 36, y: y - 7 },
        end: { x: 559, y: y - 7 },
        thickness: 0.4,
        color: COL_BORDER,
      });
      page.drawText(winAnsi(item), { x: 45, y: y + 1, size: 8, font: bold, color: COL_INK });
      page.drawText(winAnsi(norm), { x: 185, y: y + 1, size: 7.7, font, color: COL_SLATE });
      page.drawText(winAnsi(dev), { x: 280, y: y + 1, size: 7.7, font, color: COL_MUTED });
      page.drawText(winAnsi(imp), { x: 444, y: y + 1, size: 7.9, font: bold, color: col });
      y -= 26;
    }

    // Dramatic Before vs After Financial Box
    y -= 14;
    page.drawRectangle({ x: 36, y: y - 148, width: 523, height: 152, color: COL_OBSIDIAN });
    page.drawRectangle({ x: 36, y: y - 148, width: 4, height: 152, color: COL_ORANGE });

    page.drawText('RESULTADO FINANCIERO Y NORMATIVO CON OBRA ZERO', {
      x: 52,
      y: y - 14,
      size: 8.5,
      font: bold,
      color: COL_ORANGE,
    });

    // Two side-by-side comparison columns inside obsidian plate
    // Left: Preliminar
    page.drawText('ANTES (PRESUPUESTO PRELIMINAR REV-01)', {
      x: 52,
      y: y - 36,
      size: 8.2,
      font: bold,
      color: COL_ICE,
    });
    page.drawText('Costo Directo: S/ 51,755.70', { x: 52, y: y - 54, size: 9, font, color: rgb(1, 1, 1) });
    page.drawText('Total con GG, U e IGV: S/ 72,064.63', { x: 52, y: y - 69, size: 9, font: bold, color: rgb(1, 1, 1) });
    page.drawText('Cumplimiento MVCS: 30% (5 criticas, 2 alertas)', {
      x: 52,
      y: y - 85,
      size: 8.1,
      font,
      color: rgb(248 / 255, 113 / 255, 113 / 255),
    });
    page.drawText("Sin Seguridad G.050 y concreto rebajado a f'c=175.", {
      x: 52,
      y: y - 99,
      size: 7.8,
      font,
      color: COL_ICE,
    });

    // Vertical divider
    page.drawLine({
      start: { x: 304, y: y - 32 },
      end: { x: 304, y: y - 106 },
      thickness: 0.6,
      color: COL_SLATE,
    });

    // Right: Corregido OE
    page.drawText('DESPUES (CORREGIDO CON OBRA ZERO)', {
      x: 320,
      y: y - 36,
      size: 8.2,
      font: bold,
      color: rgb(74 / 255, 222 / 255, 128 / 255),
    });
    page.drawText('Costo Directo: S/ 51,496.62', { x: 320, y: y - 54, size: 9, font, color: rgb(1, 1, 1) });
    page.drawText('Total con GG, U e IGV: S/ 71,703.89', { x: 320, y: y - 69, size: 9, font: bold, color: rgb(1, 1, 1) });
    page.drawText('Cumplimiento MVCS: 100% (0 criticas, 0 alertas)', {
      x: 320,
      y: y - 85,
      size: 8.1,
      font,
      color: rgb(74 / 255, 222 / 255, 128 / 255),
    });
    page.drawText("Incluye SST G.050 + concreto f'c=210 + codigos OE.", {
      x: 320,
      y: y - 99,
      size: 7.8,
      font,
      color: COL_ICE,
    });

    // Bottom punchline bar
    page.drawRectangle({ x: 52, y: y - 138, width: 492, height: 24, color: COL_SLATE });
    page.drawText(
      'CONSECUENCIA REAL: Al eliminar S/ 4,030.23 en sobremetrados, la obra paga SST G.050 + f\'c=210 y AHORRA S/ 360.74.',
      {
        x: 60,
        y: y - 129,
        size: 7.9,
        font: bold,
        color: rgb(1, 1, 1),
      },
    );

    // Bottom engineering takeaway
    y -= 176;
    page.drawText('VALOR DIFERENCIAL PARA EL JURADO', {
      x: 36,
      y,
      size: 9.5,
      font: bold,
      color: COL_OBSIDIAN,
    });
    y -= 15;
    const diffText =
      'OBRA ZERO no ofrece promesas genericas ni automatizaciones opacas: toma un expediente peruano real de Ate Vitarte, detecta errores humanos verificables por pagina y demuestra matematicamente que construir mas seguro y conforme a norma puede costar MENOS dinero.';
    for (const ln of wrapText(diffText, 94)) {
      page.drawText(ln, { x: 36, y, size: 8.6, font, color: COL_MUTED });
      y -= 13;
    }
  }

  // =========================================================================
  // PAGE 4: SOLUCIONES CONCRETAS + GUION DE DEMO EN VIVO (3 MINUTOS)
  // =========================================================================
  {
    const page = doc.addPage([595.28, 841.89]);
    drawHeaderAndFooter(page, {
      title: 'SOLUCION AL USUARIO Y GUION DE DEMO - CONSTRUTHON 2026',
      subtitle: 'VENTAJAS COMPETITIVAS, CONFIABILIDAD TECNICA Y RECORRIDO DE PRESENTACION',
      pageNum: 4,
      totalPages,
      font,
      bold,
      logoImage,
    });

    let y = drawSectionHeading(page, {
      num: '07',
      title: 'QUE SOLUCION CONCRETA OBTIENE QUIEN USA OBRA ZERO',
      y: 734,
      bold,
    });

    const pillars = [
      [
        '1. Cero sobrecostos por sobremetrado',
        'Identifica excesos y deficits antes de firmar contrato o comprar materiales, cuantificando exactamente el impacto en S/.',
      ],
      [
        '2. Cumplimiento automatico con MVCS y RNE',
        'Audita unidades oficiales OE.1-OE.5, exige Seguridad SST (G.050) y frena rebajas estructurales de concreto (E.060).',
      ],
      [
        '3. Cero errores por mezcla de unidades',
        'Si una partida cruza unidades incompatibles (m2 vs gal), el sistema bloquea el calculo y exige un APU sustentado.',
      ],
      [
        '4. Evidencia lista para negociar o auditar',
        'Cada observacion cita la pagina exacta del PDF original, abre el documento en vivo y genera el RFI formal en un clic.',
      ],
      [
        '5. Prevencion de accidentes y fallas en campo',
        'Obra Shield ordena fotografias de obra por urgencia operativa y vincula criterios preventivos con aprobacion profesional.',
      ],
    ];

    for (const [title, desc] of pillars) {
      page.drawRectangle({
        x: 36,
        y: y - 34,
        width: 523,
        height: 38,
        color: COL_CARD,
        borderColor: COL_BORDER,
        borderWidth: 0.6,
      });
      page.drawRectangle({ x: 36, y: y - 34, width: 3, height: 38, color: COL_ORANGE });
      page.drawText(winAnsi(title), { x: 48, y: y - 9, size: 8.6, font: bold, color: COL_OBSIDIAN });
      page.drawText(winAnsi(desc), { x: 48, y: y - 23, size: 7.9, font, color: COL_MUTED });
      y -= 44;
    }

    y -= 12;
    y = drawSectionHeading(page, {
      num: '08',
      title: 'GUION DE PRESENTACION EN VIVO (3 MINUTOS PARA GANAR)',
      y,
      bold,
    });

    const scriptSteps = [
      [
        '0:00 - 0:30 | Acceso y Portada',
        'Ingresar en pantalla inicial con obrazero@gmail.com / thewinners. Mostrar portada de OBRA ZERO: "Construccion segura e inteligente antes de ejecutar el primer sol."',
      ],
      [
        '0:30 - 1:30 | Caso Real Ate Vitarte',
        'Ir a Auditoria Zero, clic en "Ate Vitarte (Real)" y clic en "Ejecutar auditoria". Mostrar la placa obsidiana de Dictamen (S/ 4,030.23 en sobrecostos) y el medidor MVCS en 30%.',
      ],
      [
        '1:30 - 2:15 | Evidencia PDF, Norma OE y RFI',
        'Mostrar el Registro Normativo (omision OE.1.2 G.050, degradacion f\'c=210->175 E.060, esponjamiento 1.41). Abrir "2.2.1 Cimientos corridos", pulsar "Ver pagina PDF" y "RFI".',
      ],
      [
        '2:15 - 2:45 | Obra Shield en Campo',
        'Cambiar a Obra Shield y mostrar el triage preventivo de fotografias de obra con niveles de prioridad y validacion por ingeniero colegiado.',
      ],
      [
        '2:45 - 3:00 | Cierre Contundente',
        'Mostrar el Presupuesto Corregido Norma OE: "Eliminando solo los errores reales detectados, pagamos 100% de Seguridad G.050, subimos concreto a f\'c=210 y aun ahorramos S/ 360.74."',
      ],
    ];

    for (const [time, action] of scriptSteps) {
      page.drawRectangle({
        x: 36,
        y: y - 40,
        width: 523,
        height: 44,
        color: COL_PAPER,
        borderColor: COL_BORDER,
        borderWidth: 0.6,
      });
      page.drawText(winAnsi(time), { x: 46, y: y - 10, size: 8.3, font: bold, color: COL_COPPER });
      let ly = y - 22;
      for (const ln of wrapText(action, 92)) {
        page.drawText(ln, { x: 46, y: ly, size: 7.9, font, color: COL_INK });
        ly -= 10.5;
      }
      y -= 50;
    }

    // Bottom signature seal
    y -= 6;
    page.drawRectangle({ x: 36, y: y - 34, width: 523, height: 38, color: COL_OBSIDIAN });
    page.drawText('OBRA ZERO  |  CONSTRUCCION SEGURA E INTELIGENTE', {
      x: 48,
      y: y - 13,
      size: 9,
      font: bold,
      color: rgb(1, 1, 1),
    });
    page.drawText('Acceso demo: obrazero@gmail.com  /  Clave: thewinners  |  ConstruThon 2026 - AECODE Peru', {
      x: 48,
      y: y - 26,
      size: 8,
      font,
      color: COL_ICE,
    });
  }

  const bytes = await doc.save();
  await fs.writeFile(path.join(OUT_DIR, 'OBRA_ZERO_Dossier_Ejecutivo_ConstruThon_2026.pdf'), bytes);
}

async function generateDossierMarkdown() {
  const md = `# OBRA ZERO — Construcción segura e inteligente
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
- **Rebajas silenciosas de calidad estructural:** cotizar concreto \`f'c=175 kg/cm²\` cuando las especificaciones exigen \`f'c=210 kg/cm²\` en zona sísmica.
- **Mezcla de unidades incompatibles:** cruzar \`m²\` contra \`gal\` sin un Análisis de Precios Unitarios (APU) sustentado.
- **Omisión de Seguridad y Salud en el Trabajo:** ausencia del capítulo obligatorio \`OE.1.2\` exigido por la Norma RNE G.050.
- **Falta de evidencia auditable:** observaciones sin página de respaldo ni formato formal para emitir Solicitudes de Aclaración (RFI).

---

## 3. ¿Cómo funciona el sistema paso a paso?

### Módulo 1 · Auditoría Zero (Documentos, Metrados y Norma Técnica MVCS)
1. **Carga del expediente:** el usuario sube Especificaciones/Metrados + Presupuesto en **PDF o Excel CSV** (o carga con 1 clic el caso real de Ate Vitarte).
2. **Extracción con trazabilidad literal:** el sistema lee cada partida, código, unidad, cantidad y precio unitario guardando el **número exacto de página del PDF o fila del CSV**.
3. **Verificación determinista con candado de unidades:** compara requerido vs. presupuestado, cuantifica déficits, excesos, omisiones e impacto económico en soles (\`S/\`), y **bloquea cualquier cálculo** si las unidades son incompatibles (\`m²\` vs. \`gal\`).
4. **Control Normativo MVCS (OE.1–OE.5):**
   - Calcula un **Índice de Cumplimiento (0–100%)** en escala técnica de 20 segmentos.
   - Verifica unidades oficiales en 34 partidas clave de la Norma Técnica de Metrados (MVCS, 154 págs.).
   - Detecta automáticamente omisión obligatoria de \`OE.1.2\` Seguridad SST (Pág. 23), degradación de \`f'c\` (RNE E.060, Pág. 32), esponjamiento elevado en eliminación (\`OE.2.1.6\`, Pág. 28), ratio neto de ladrillo hueco en losas (\`OE.2.3.9.2.4\`, Pág. 38) y codificación desalineada (\`OE.2.6.1\`, Pág. 48).
   - Incluye **Catálogo buscable OE.1–OE.5** con regla de medición, unidad oficial y página de la Norma.
5. **Evidencia viva y RFI en un clic:** al abrir cualquier hallazgo, el usuario visualiza la **página exacta del PDF original** dentro del panel lateral, genera la **Solicitud de Aclaración (RFI)** formal, exporta a **Excel (CSV)** y registra su decisión humana (\`Pendiente / Revisado / Descartado\`).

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
| **Constructora / Contratista** | Reduce adicionales imprevistos, ordena su presupuesto bajo codificación oficial \`OE.\` y blinda su margen operativo. |
| **Propietario / Inversionista** | Protege su inversión detectando sobremetrados antes de pagar y garantiza seguridad laboral (G.050) y calidad estructural (E.060). |

---

## 5. Caso Real Verificado: Vivienda Familiar en Ate Vitarte, Lima
*Proyecto: Construcción de Vivienda (Cliente: Arquico / Sr. y Sra. Sánchez) · Especialidad: Estructuras · 30 partidas requeridas vs. 29 presupuestadas.*

| Concepto auditado | Base normativa | Resultado detectado por OBRA ZERO | Impacto en Costo Directo |
| --- | --- | --- | --- |
| **2.2.1 Cimientos corridos** | \`OE.2.2.1\` (Pág. 29) | Presupuestado \`23.38 m³\` vs. \`13.48 m³\` sustentados (\`+9.90 m³\`) | **-S/ 2,653.20** (sobrecosto eliminado) |
| **2.3.1.3 Acero en columnas** | \`OE.2.3.7.3\` (Pág. 37) | Presupuestado \`526.72 kg\` vs. \`321.47 kg\` Hoja de Fierro (\`+205.25 kg\`) | **-S/ 1,190.45** (sobrecosto eliminado) |
| **2.1.4 Eliminación excedente** | \`OE.2.1.6\` (Pág. 28) | \`42.17 m³\` (esponj. \`1.41\`) vs. \`37.26 m³\` (esponj. \`1.25\`) | **-S/ 186.58** (sobrecosto eliminado) |
| **1.2.1 Seguridad SST (G.050)** | \`OE.1.2\` (Pág. 23) | Partida obligatoria **omitida** en el presupuesto contratista | **+S/ 3,250.00** (incorporada) |
| **Concreto armado (4 partidas)** | \`RNE E.060\` (Pág. 32) | Rebajado a \`f'c=175\` -> restituido a \`f'c=210 kg/cm²\` (\`14.89 m³\`) | **+S/ 521.15** (calidad restituida) |
| **2.4.1 Juntas de dilatación** | \`OE.2.6.1\` (Pág. 48) | Recodificada a \`OE.2.6.1\` (no \`OE.2.4\` Estructuras Metálicas) | Orden normativo |
| **2.3.3.4 Ladrillo techo alig.** | \`OE.2.3.9.2.4\` (Pág. 38) | \`431 und / 51.67 m² = 8.34 und/m²\` neto sin desperdicio | **CONFORME** |

### Veredicto Económico y Normativo
- **Presupuesto Preliminar (REV-01):** Costo Directo \`S/ 51,755.70\` · Total c/IGV \`S/ 72,064.63\` · Cumplimiento MVCS: **30%**
- **Presupuesto Corregido con OBRA ZERO (Norma OE):** Costo Directo \`S/ 51,496.62\` · Total c/IGV \`S/ 71,703.89\` · Cumplimiento MVCS: **100%**
- **Conclusión clave:** Solo eliminando los **S/ 4,030.23** de sobremetrados reales, el propietario financia el **100% de la Seguridad y Salud (RNE G.050)**, eleva toda la estructura a **concreto \`f'c=210 kg/cm²\` (RNE E.060)** y **todavía ahorra S/ 360.74 totales**.

---

## 6. Guion de Demo en Vivo (3 Minutos — ConstruThon 2026)
- **Credenciales de acceso:** \`obrazero@gmail.com\` / \`thewinners\`
1. **0:00–0:30 · Acceso y Portada:** Inicia sesión y presenta el propósito de OBRA ZERO (*"Construcción segura e inteligente"*).
2. **0:30–1:30 · Auditoría en vivo (Ate Vitarte):** En **Auditoría Zero**, selecciona **Ate Vitarte (Real)** y pulsa **Ejecutar auditoría**. Muestra el Dictamen (\`S/ 4,030.23\`) y el medidor MVCS (\`30%\`).
3. **1:30–2:15 · Evidencia PDF, Norma OE y RFI:** Enseña las observaciones normativas (\`OE.1.2\`, \`RNE E.060\`, \`OE.2.1.6\`), abre \`2.2.1 Cimientos corridos\`, haz clic en **Ver página PDF** y genera el **RFI**.
4. **2:15–2:45 · Obra Shield:** Muestra el módulo de inspección preventiva de campo y sus niveles de triage.
5. **2:45–3:00 · Cierre ganador:** Resume el impacto real de Ate Vitarte: **más seguridad (G.050), mejor concreto (E.060), 100% Norma OE y menor costo total.**
`;
  await fs.writeFile(
    path.join(OUT_DIR, 'OBRA_ZERO_Dossier_Ejecutivo_ConstruThon_2026.md'),
    md,
    'utf8',
  );
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  let logoBytes = null;
  try {
    logoBytes = await fs.readFile(LOGO_DARK_PATH);
  } catch {
    logoBytes = null;
  }

  await generateDossierPdf(logoBytes);
  await generateDossierMarkdown();
  console.log('Dossier Ejecutivo OBRA ZERO generado (PDF + Markdown) en documentos_obra/.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
