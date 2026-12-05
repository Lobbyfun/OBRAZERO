import fs from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const OUT_DIR = path.resolve(process.cwd(), 'documentos_obra');
const LOGO_DARK_PATH = path.resolve(process.cwd(), 'public/images/obra-zero-logo-dark.png');

// OBRA ZERO official palette in normalized RGB
const COL_OBSIDIAN = rgb(11 / 255, 16 / 255, 20 / 255); // #0B1014
const COL_ORANGE = rgb(238 / 255, 105 / 255, 11 / 255); // #EE690B
const COL_SLATE = rgb(46 / 255, 62 / 255, 75 / 255); // #2E3E4B
const COL_INK = rgb(20 / 255, 24 / 255, 29 / 255);
const COL_MUTED = rgb(92 / 255, 104 / 255, 118 / 255);
const COL_ROW_BG = rgb(246 / 255, 248 / 255, 250 / 255);
const COL_BORDER = rgb(218 / 255, 224 / 255, 232 / 255);
const COL_ICE = rgb(187 / 255, 211 / 255, 235 / 255);

function winAnsi(text) {
  return text
    .replace(/²/g, '2')
    .replace(/³/g, '3')
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/•/g, '*')
    .replace(/°/g, 'o');
}

function formatMoney(n) {
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const SPEC_ITEMS = [
  {
    page: 2,
    chapter: 'CAPITULO 01 - ESTRUCTURAS DE CONCRETO ARMADO',
    code: '01.01',
    name: "Concreto premezclado f'c=280 kg/cm2 en columnas y placas",
    unit: 'm3',
    qty: '145.00',
    detail:
      'Detalle: Concreto premezclado resistencia f\'c=280 kg/cm2, cemento Tipo I, asentamiento 4 a 6 pulgadas, vibrado mecanico y curado continuo conforme a norma RNE E.060. Plano E-04.',
  },
  {
    page: 2,
    chapter: 'CAPITULO 01 - ESTRUCTURAS DE CONCRETO ARMADO',
    code: '01.02',
    name: 'Acero de refuerzo corrugado fy=4200 kg/cm2 grado 60',
    unit: 'kg',
    qty: '18,400.00',
    detail:
      'Detalle: Acero corrugado ASTM A615 grado 60 habilitado, doblado y colocado con recubrimiento minimo normativo, traslapes y ganchos estandar segun planos E-04 a E-07.',
  },
  {
    page: 2,
    chapter: 'CAPITULO 01 - ESTRUCTURAS DE CONCRETO ARMADO',
    code: '01.03',
    name: 'Encofrado y desencofrado normal en vigas y losas',
    unit: 'm2',
    qty: '420.00',
    detail:
      'Detalle: Encofrado con panel fenolico de 18 mm, puntales metalicos regulables y desmoldante quimico, asegurando alineamiento y nivelacion segun tolerancias RNE E.060.',
  },
  {
    page: 3,
    chapter: 'CAPITULO 02 - ALBANILERIA, REVOQUES E IMPERMEABILIZACION',
    code: '02.01',
    name: 'Muro de ladrillo King Kong 18 huecos aparejo de soga',
    unit: 'm2',
    qty: '310.00',
    detail:
      'Detalle: Unidad de albanileria arcilla cocida Tipo IV asentada con mortero cemento-arena 1:4, juntas de 1.0 a 1.5 cm, control de plomo segun norma RNE E.070. Plano A-02.',
  },
  {
    page: 3,
    chapter: 'CAPITULO 02 - ALBANILERIA, REVOQUES E IMPERMEABILIZACION',
    code: '02.02',
    name: 'Tarrajeo primario y frotachado en muros interiores e=1.5cm',
    unit: 'm2',
    qty: '620.00',
    detail:
      'Detalle: Revoque con mortero cemento-arena fina proporcion 1:5, acabado frotachado parejo y cintas maestras aplomadas sobre muros previamente humedecidos. Plano A-03.',
  },
  {
    page: 3,
    chapter: 'CAPITULO 02 - ALBANILERIA, REVOQUES E IMPERMEABILIZACION',
    code: '02.03',
    name: 'Impermeabilizante elastomerico en azotea dos capas',
    unit: 'm2',
    qty: '240.00',
    detail:
      'Detalle: Sistema impermeabilizante acrilico elastomerico con malla de refuerzo en encuentros y dos manos cruzadas sobre losa de azotea nivelada. Medicion por area cubierta (Plano A-05).',
  },
  {
    page: 4,
    chapter: 'CAPITULO 03 - CARPINTERIA Y PISOS DE ACABADO',
    code: '03.01',
    name: 'Puertas contraplacadas de madera cedro 0.90x2.10m',
    unit: 'und',
    qty: '40',
    detail:
      'Detalle: Hoja contraplacada en cedro selecto espesor 45 mm, marco cajon, tres bisagras aluminizadas de 3.5 pulgadas y cerradura de manija acero inoxidable. Cuadro de vanos A-06.',
  },
  {
    page: 4,
    chapter: 'CAPITULO 03 - CARPINTERIA Y PISOS DE ACABADO',
    code: '03.02',
    name: 'Porcelanato rectificado 60x60 cm alto transito',
    unit: 'm2',
    qty: '380.00',
    detail:
      'Detalle: Piso porcelanato esmaltado rectificado PEI-4 formato 60x60 cm asentado con pegamento blanco flexible y fragua epoxica de 2 mm en salas, pasadizos y cocinas. Plano A-07.',
  },
  {
    page: 5,
    chapter: 'CAPITULO 04 - INSTALACIONES ELECTRICAS Y SANITARIAS',
    code: '04.01',
    name: 'Luminarias LED panel empotrable 24W 4000K',
    unit: 'und',
    qty: '96',
    detail:
      'Detalle: Luminaria LED panel empotrable cuadrada de 24W luz neutra 4000K, flujo minimo 2,160 lm, driver certificado y proteccion IP44 en zonas humedas. Plano IE-02.',
  },
  {
    page: 5,
    chapter: 'CAPITULO 04 - INSTALACIONES ELECTRICAS Y SANITARIAS',
    code: '04.02',
    name: 'Electrobomba centrifuga 2.0 HP con tablero alternador',
    unit: 'und',
    qty: '2',
    detail:
      'Detalle: Sistema de bombeo duplex con dos electrobombas centrifugas de 2.0 HP, tanque hidroneumatico, valvulas check de bronce y tablero de alternancia automatica. Plano IS-03.',
  },
];

const BUDGET_ITEMS = [
  {
    page: 1,
    code: '01.01',
    name: "Concreto premezclado f'c=280 kg/cm2 en columnas y placas",
    unit: 'm3',
    qty: 128.0,
    unitPrice: 420.0,
  },
  {
    page: 1,
    code: '01.02',
    name: 'Acero de refuerzo corrugado fy=4200 kg/cm2 grado 60',
    unit: 'kg',
    qty: 16250.0,
    unitPrice: 5.4,
  },
  {
    page: 1,
    code: '01.03',
    name: 'Encofrado y desencofrado normal en vigas y losas',
    unit: 'm2',
    qty: 420.0,
    unitPrice: 62.0,
  },
  {
    page: 1,
    code: '02.01',
    name: 'Muro de ladrillo King Kong 18 huecos aparejo de soga',
    unit: 'm2',
    qty: 285.0,
    unitPrice: 84.5,
  },
  {
    page: 2,
    code: '02.02',
    name: 'Tarrajeo primario y frotachado en muros interiores e=1.5cm',
    unit: 'm2',
    qty: 620.0,
    unitPrice: 36.0,
  },
  {
    page: 2,
    code: '02.03',
    name: 'Impermeabilizante elastomerico en azotea dos capas',
    unit: 'gal',
    qty: 26,
    unitPrice: 135.0,
  },
  {
    page: 2,
    code: '03.01',
    name: 'Puertas contraplacadas de madera cedro 0.90x2.10m',
    unit: 'und',
    qty: 34,
    unitPrice: 520.0,
  },
  {
    page: 2,
    code: '03.02',
    name: 'Porcelanato rectificado 60x60 cm alto transito',
    unit: 'm2',
    qty: 410.0,
    unitPrice: 118.0,
  },
  {
    page: 2,
    code: '04.01',
    name: 'Luminarias LED panel empotrable 24W 4000K',
    unit: 'und',
    qty: 96,
    unitPrice: 78.0,
  },
];

function wrapText(text, maxChars) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length <= maxChars) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawHeaderAndFooter(page, { title, subtitle, pageNum, totalPages, font, bold, logoImage }) {
  const { width } = page.getSize();
  // Obsidian top header bar
  page.drawRectangle({ x: 0, y: 772, width, height: 70, color: COL_OBSIDIAN });
  // OBRA ZERO Orange accent hairline
  page.drawRectangle({ x: 0, y: 769, width, height: 3, color: COL_ORANGE });

  if (logoImage) {
    const logoH = 38;
    const logoW = (logoImage.width / logoImage.height) * logoH;
    page.drawImage(logoImage, {
      x: 40,
      y: 788,
      width: logoW,
      height: logoH,
    });
  }

  page.drawText(winAnsi(title), {
    x: 120,
    y: 808,
    size: 11.5,
    font: bold,
    color: rgb(1, 1, 1),
  });
  page.drawText(winAnsi(subtitle), {
    x: 120,
    y: 790,
    size: 8.5,
    font,
    color: COL_ICE,
  });

  // Clean footer
  page.drawLine({
    start: { x: 40, y: 50 },
    end: { x: width - 40, y: 50 },
    thickness: 0.6,
    color: COL_BORDER,
  });
  page.drawText(
    winAnsi('Edificio Residencial Los Cedros - Torre B | Expediente EXP-CED-2026-REV03'),
    {
      x: 40,
      y: 34,
      size: 8,
      font,
      color: COL_MUTED,
    },
  );
  page.drawText(winAnsi(`Pagina ${pageNum} de ${totalPages}`), {
    x: width - 102,
    y: 34,
    size: 8,
    font: bold,
    color: COL_SLATE,
  });
}

async function generateSpecificationsPdf(logoBytes) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logoImage = logoBytes ? await doc.embedPng(logoBytes) : null;
  const totalPages = 5;

  // PAGE 1: Executive Cover & Scope
  {
    const page = doc.addPage([595.28, 841.89]);
    drawHeaderAndFooter(page, {
      title: 'ESPECIFICACIONES TECNICAS Y PLANILLA DE METRADOS',
      subtitle: 'EDIFICIO RESIDENCIAL LOS CEDROS - TORRE B | SAN ISIDRO, LIMA, PERU',
      pageNum: 1,
      totalPages,
      font,
      bold,
      logoImage,
    });

    // Metadata box
    page.drawRectangle({
      x: 40,
      y: 625,
      width: 515,
      height: 115,
      color: COL_ROW_BG,
      borderColor: COL_BORDER,
      borderWidth: 0.8,
    });
    page.drawRectangle({ x: 40, y: 625, width: 4, height: 115, color: COL_ORANGE });

    const metaLines = [
      'PROYECTO: Edificio Residencial Los Cedros - Torre B (5 Niveles + Semisotano)',
      'UBICACION: Av. Los Cedros 480, San Isidro, Lima Metropolitana, Peru',
      'DOCUMENTO: ET-CED-2026-REV03   |   ESPECIALIDAD: Estructuras, Arquitectura e Instalaciones',
      'NORMATIVA APLICABLE: Reglamento Nacional de Edificaciones (RNE E.030, E.060, E.070, IS.010)',
      'RESPONSABLE: Oficina Tecnica de Ingenieria   |   ESTADO: Emitido para Cotizacion y Obra',
    ];
    let my = 720;
    for (const ml of metaLines) {
      page.drawText(winAnsi(ml), { x: 54, y: my, size: 9, font: my === 720 ? bold : font, color: COL_INK });
      my -= 20;
    }

    let y = 590;
    page.drawText('1. ALCANCE Y CRITERIOS DE MEDICION', { x: 40, y, size: 11, font: bold, color: COL_OBSIDIAN });
    y -= 20;

    const introParagraphs = [
      'El presente expediente define las especificaciones tecnicas, calidades minimas de materiales y cantidades de metrado requeridas para la construccion de la Torre B del Edificio Residencial Los Cedros.',
      'Todas las cantidades indicadas corresponden a la Revision 03 de los planos aprobados de estructuras, arquitectura e instalaciones. Cualquier discrepancia en cantidades, unidades de medida o partidas omitidas respecto al presupuesto contratista debera observarse formalmente mediante Solicitud de Aclaracion (RFI) previa al inicio de obra.',
    ];
    for (const para of introParagraphs) {
      for (const ln of wrapText(para, 92)) {
        page.drawText(winAnsi(ln), { x: 40, y, size: 9.5, font, color: COL_INK });
        y -= 15;
      }
      y -= 8;
    }

    y -= 8;
    page.drawText('2. INDICE DE CAPITULOS Y PARTIDAS REQUERIDAS', {
      x: 40,
      y,
      size: 11,
      font: bold,
      color: COL_OBSIDIAN,
    });
    y -= 22;

    const toc = [
      'Pagina 2  -  Capitulo 01: Estructuras de Concreto Armado (Partidas 01.01 a 01.03)',
      'Pagina 3  -  Capitulo 02: Albanileria, Revoques e Impermeabilizacion (Partidas 02.01 a 02.03)',
      'Pagina 4  -  Capitulo 03: Carpinteria de Madera y Pisos de Acabado (Partidas 03.01 a 03.02)',
      'Pagina 5  -  Capitulo 04: Instalaciones Electricas y Sanitarias (Partidas 04.01 a 04.02)',
    ];
    for (const item of toc) {
      page.drawRectangle({ x: 40, y: y - 5, width: 515, height: 22, color: COL_ROW_BG });
      page.drawText(winAnsi(item), { x: 52, y: y + 2, size: 9.5, font: bold, color: COL_SLATE });
      y -= 28;
    }

    y -= 24;
    page.drawText('3. CONTROL DE CALIDAD Y SEGURIDAD EN OBRA', {
      x: 40,
      y,
      size: 11,
      font: bold,
      color: COL_OBSIDIAN,
    });
    y -= 18;
    const note =
      'No se aceptaran equivalencias de unidades sin Analisis de Precios Unitarios (APU) sustentado y aprobado por la Supervision. Las partidas de equipamiento electromecanico y proteccion impermeable son de ejecucion obligatoria.';
    for (const ln of wrapText(note, 92)) {
      page.drawText(winAnsi(ln), { x: 40, y, size: 9.5, font, color: COL_MUTED });
      y -= 15;
    }
  }

  // PAGES 2..5: Structured Chapter Pages (100% deterministic pipe-delimited rows!)
  for (const pageNum of [2, 3, 4, 5]) {
    const items = SPEC_ITEMS.filter((it) => it.page === pageNum);
    const page = doc.addPage([595.28, 841.89]);
    drawHeaderAndFooter(page, {
      title: items[0].chapter,
      subtitle: 'ESPECIFICACIONES TECNICAS Y METRADOS REQUERIDOS | EDIFICIO LOS CEDROS',
      pageNum,
      totalPages,
      font,
      bold,
      logoImage,
    });

    let y = 735;
    page.drawRectangle({ x: 40, y: y - 6, width: 515, height: 22, color: COL_SLATE });
    page.drawText('CODIGO | PARTIDA | UNIDAD | CANTIDAD REQUERIDA', {
      x: 48,
      y: y + 1,
      size: 9,
      font: bold,
      color: rgb(1, 1, 1),
    });
    y -= 32;

    for (const it of items) {
      const pipeLine = `${it.code} | ${it.name} | ${it.unit} | ${it.qty}`;
      const detailLines = wrapText(it.detail, 88);
      const blockHeight = 26 + detailLines.length * 14 + 14;

      page.drawRectangle({
        x: 40,
        y: y - blockHeight + 16,
        width: 515,
        height: blockHeight,
        color: COL_ROW_BG,
        borderColor: COL_BORDER,
        borderWidth: 0.7,
      });
      page.drawRectangle({
        x: 40,
        y: y - blockHeight + 16,
        width: 3,
        height: blockHeight,
        color: COL_ORANGE,
      });

      page.drawText(winAnsi(pipeLine), {
        x: 50,
        y,
        size: 9.5,
        font: bold,
        color: COL_OBSIDIAN,
      });
      y -= 18;

      for (const dl of detailLines) {
        page.drawText(winAnsi(dl), {
          x: 50,
          y,
          size: 8.8,
          font,
          color: COL_MUTED,
        });
        y -= 14;
      }

      y -= 24;
    }

    if (pageNum === 5) {
      y -= 18;
      page.drawLine({
        start: { x: 40, y },
        end: { x: 240, y },
        thickness: 0.8,
        color: COL_SLATE,
      });
      page.drawText('Ing. Responsable de Oficina Tecnica', {
        x: 40,
        y: y - 14,
        size: 8.8,
        font: bold,
        color: COL_INK,
      });
      page.drawText('Revision 03 - Edificio Residencial Los Cedros', {
        x: 40,
        y: y - 26,
        size: 8,
        font,
        color: COL_MUTED,
      });
    }
  }

  const bytes = await doc.save();
  await fs.writeFile(path.join(OUT_DIR, 'Especificaciones_Tecnicas_Edificio_Los_Cedros.pdf'), bytes);
}

async function generateBudgetPdf(logoBytes) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logoImage = logoBytes ? await doc.embedPng(logoBytes) : null;
  const totalPages = 2;

  const directCost = BUDGET_ITEMS.reduce((acc, it) => acc + it.qty * it.unitPrice, 0);
  const generalExpenses = directCost * 0.1;
  const utility = directCost * 0.08;
  const subtotal = directCost + generalExpenses + utility;
  const igv = subtotal * 0.18;
  const grandTotal = subtotal + igv;

  for (const pageNum of [1, 2]) {
    const items = BUDGET_ITEMS.filter((it) => it.page === pageNum);
    const page = doc.addPage([595.28, 841.89]);
    drawHeaderAndFooter(page, {
      title:
        pageNum === 1
          ? 'PRESUPUESTO DE OBRA - EDIFICIO RESIDENCIAL LOS CEDROS'
          : 'PRESUPUESTO DE OBRA - ACABADOS, INSTALACIONES Y RESUMEN',
      subtitle: 'DOCUMENTO: PRES-CED-2026-REV03 | MONEDA: SOLES PERUANOS (S/)',
      pageNum,
      totalPages,
      font,
      bold,
      logoImage,
    });

    let y = 738;

    if (pageNum === 1) {
      page.drawRectangle({
        x: 40,
        y: 668,
        width: 515,
        height: 76,
        color: COL_ROW_BG,
        borderColor: COL_BORDER,
        borderWidth: 0.7,
      });
      page.drawRectangle({ x: 40, y: 668, width: 4, height: 76, color: COL_ORANGE });
      page.drawText('PROYECTO: Edificio Residencial Los Cedros - Torre B (5 Niveles)', {
        x: 52,
        y: 726,
        size: 9.2,
        font: bold,
        color: COL_INK,
      });
      page.drawText('UBICACION: San Isidro, Lima, Peru   |   BASE DE PRECIOS: Costo Directo Vigente', {
        x: 52,
        y: 708,
        size: 8.8,
        font,
        color: COL_MUTED,
      });
      page.drawText('MODALIDAD: Suma Alzada Referencial   |   MONEDA: Soles Peruanos (S/)', {
        x: 52,
        y: 690,
        size: 8.8,
        font,
        color: COL_MUTED,
      });
      y = 638;
    }

    page.drawRectangle({ x: 40, y: y - 6, width: 515, height: 22, color: COL_SLATE });
    page.drawText('CODIGO | PARTIDA | UNIDAD | CANTIDAD | P.U. (S/) | PARCIAL (S/)', {
      x: 46,
      y: y + 1,
      size: 8.5,
      font: bold,
      color: rgb(1, 1, 1),
    });
    y -= 28;

    let pageSubtotal = 0;
    items.forEach((it, idx) => {
      const partial = it.qty * it.unitPrice;
      pageSubtotal += partial;
      const qtyStr = Number.isInteger(it.qty) ? String(it.qty) : formatMoney(it.qty);
      const rowLine = `${it.code} | ${it.name} | ${it.unit} | ${qtyStr} | ${formatMoney(it.unitPrice)} | ${formatMoney(partial)}`;

      if (idx % 2 === 0) {
        page.drawRectangle({ x: 40, y: y - 7, width: 515, height: 24, color: COL_ROW_BG });
      }
      page.drawLine({
        start: { x: 40, y: y - 7 },
        end: { x: 555, y: y - 7 },
        thickness: 0.4,
        color: COL_BORDER,
      });
      page.drawText(winAnsi(rowLine), {
        x: 46,
        y,
        size: 8.3,
        font: bold,
        color: COL_OBSIDIAN,
      });
      y -= 28;
    });

    y -= 8;
    page.drawText(
      winAnsi(
        `Subtotal Pagina ${pageNum}: S/ ${formatMoney(pageSubtotal)}`,
      ),
      {
        x: 345,
        y,
        size: 9.5,
        font: bold,
        color: COL_SLATE,
      },
    );

    if (pageNum === 2) {
      y -= 36;
      page.drawRectangle({
        x: 250,
        y: y - 108,
        width: 305,
        height: 122,
        color: COL_ROW_BG,
        borderColor: COL_BORDER,
        borderWidth: 0.8,
      });
      page.drawRectangle({ x: 250, y: y + 11, width: 305, height: 3, color: COL_ORANGE });

      const summaryRows = [
        ['COSTO DIRECTO PRESUPUESTADO', `S/ ${formatMoney(directCost)}`, false],
        ['Gastos Generales (10.00%)', `S/ ${formatMoney(generalExpenses)}`, false],
        ['Utilidad Referencial (8.00%)', `S/ ${formatMoney(utility)}`, false],
        ['Subtotal antes de impuestos', `S/ ${formatMoney(subtotal)}`, false],
        ['I.G.V. (18.00%)', `S/ ${formatMoney(igv)}`, false],
        ['PRESUPUESTO TOTAL DE OBRA', `S/ ${formatMoney(grandTotal)}`, true],
      ];

      let sy = y - 6;
      for (const [label, val, isTotal] of summaryRows) {
        page.drawText(winAnsi(label), {
          x: 262,
          y: sy,
          size: isTotal ? 9.5 : 8.5,
          font: isTotal ? bold : font,
          color: isTotal ? COL_OBSIDIAN : COL_SLATE,
        });
        page.drawText(winAnsi(val), {
          x: 455,
          y: sy,
          size: isTotal ? 9.5 : 8.5,
          font: bold,
          color: isTotal ? COL_ORANGE : COL_INK,
        });
        sy -= 18;
      }

      const footY = y - 140;
      page.drawLine({
        start: { x: 40, y: footY },
        end: { x: 240, y: footY },
        thickness: 0.8,
        color: COL_SLATE,
      });
      page.drawText('Presupuestos y Costos - Contratista General', {
        x: 40,
        y: footY - 14,
        size: 8.8,
        font: bold,
        color: COL_INK,
      });
      page.drawText('Cotizacion sujeta a verificacion de metrados y planos vigentes.', {
        x: 40,
        y: footY - 26,
        size: 8,
        font,
        color: COL_MUTED,
      });
    }
  }

  const bytes = await doc.save();
  await fs.writeFile(path.join(OUT_DIR, 'Presupuesto_Obra_Edificio_Los_Cedros.pdf'), bytes);
}

async function generateCsvPair() {
  const bom = '\uFEFF';
  const specHeader = 'codigo,partida,descripcion,unidad,cantidad_requerida';
  const specRows = SPEC_ITEMS.map(
    (it) =>
      `"${it.code}","${it.name.replace(/"/g, '""')}","${it.detail.replace(/^Detalle:\s*/, '').replace(/"/g, '""')}","${it.unit}","${it.qty.replace(/,/g, '')}"`,
  );
  await fs.writeFile(
    path.join(OUT_DIR, 'Especificaciones_Tecnicas_Edificio_Los_Cedros.csv'),
    bom + [specHeader, ...specRows].join('\r\n') + '\r\n',
    'utf8',
  );

  const budHeader = 'codigo,partida,unidad,cantidad_presupuestada,precio_unitario,parcial';
  const budRows = BUDGET_ITEMS.map((it) => {
    const partial = (it.qty * it.unitPrice).toFixed(2);
    return `"${it.code}","${it.name.replace(/"/g, '""')}","${it.unit}","${it.qty}","${it.unitPrice.toFixed(2)}","${partial}"`;
  });
  await fs.writeFile(
    path.join(OUT_DIR, 'Presupuesto_Obra_Edificio_Los_Cedros.csv'),
    bom + [budHeader, ...budRows].join('\r\n') + '\r\n',
    'utf8',
  );
}

await fs.mkdir(OUT_DIR, { recursive: true });
let logoBytes = null;
try {
  logoBytes = await fs.readFile(LOGO_DARK_PATH);
} catch {
  logoBytes = null;
}

await generateSpecificationsPdf(logoBytes);
await generateBudgetPdf(logoBytes);
await generateCsvPair();
console.log('Generated Los Cedros PDFs and CSVs cleanly in', OUT_DIR);
