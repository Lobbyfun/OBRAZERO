import fs from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const OUT_DIR = path.resolve(process.cwd(), 'public/samples');
const LOGO_DARK_PATH = path.resolve(process.cwd(), 'public/images/obra-zero-logo-dark.png');

const COL_OBSIDIAN = rgb(11 / 255, 16 / 255, 20 / 255);
const COL_ORANGE = rgb(238 / 255, 105 / 255, 11 / 255);
const COL_SLATE = rgb(46 / 255, 62 / 255, 75 / 255);
const COL_INK = rgb(20 / 255, 24 / 255, 29 / 255);
const COL_MUTED = rgb(92 / 255, 104 / 255, 118 / 255);
const COL_ROW_BG = rgb(246 / 255, 248 / 255, 250 / 255);
const COL_BORDER = rgb(218 / 255, 224 / 255, 232 / 255);
const COL_ICE = rgb(187 / 255, 211 / 255, 235 / 255);

function sanitizeWinAnsi(text) {
  return text
    .replace(/²/g, '2')
    .replace(/³/g, '3')
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/•/g, '*');
}

function drawBandHeader(page, { heading, sub, pageNum, totalPages, font, bold, logoImage }) {
  const { width } = page.getSize();
  page.drawRectangle({ x: 0, y: 774, width, height: 68, color: COL_OBSIDIAN });
  page.drawRectangle({ x: 0, y: 771, width, height: 3, color: COL_ORANGE });

  if (logoImage) {
    const logoH = 36;
    const logoW = (logoImage.width / logoImage.height) * logoH;
    page.drawImage(logoImage, { x: 40, y: 790, width: logoW, height: logoH });
  }

  page.drawText(sanitizeWinAnsi(heading), {
    x: 118,
    y: 809,
    size: 11,
    font: bold,
    color: rgb(1, 1, 1),
  });
  page.drawText(sanitizeWinAnsi(sub), {
    x: 118,
    y: 792,
    size: 8.5,
    font,
    color: COL_ICE,
  });

  page.drawLine({
    start: { x: 40, y: 48 },
    end: { x: width - 40, y: 48 },
    thickness: 0.6,
    color: COL_BORDER,
  });
  page.drawText('Vivienda Multifamiliar A-01 | Expediente ET-A01-2026', {
    x: 40,
    y: 33,
    size: 8,
    font,
    color: COL_MUTED,
  });
  page.drawText(`Pagina ${pageNum} de ${totalPages}`, {
    x: width - 100,
    y: 33,
    size: 8,
    font: bold,
    color: COL_SLATE,
  });
}

async function createSpecPdf(logoBytes) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logoImage = logoBytes ? await doc.embedPng(logoBytes) : null;

  const pagesData = [
    {
      pageNum: 1,
      heading: 'ESPECIFICACIONES TECNICAS DE ARQUITECTURA E INSTALACIONES',
      lines: [
        'PROYECTO: VIVIENDA MULTIFAMILIAR A-01',
        'UBICACION: LIMA METROPOLITANA, PERU  |  REVISION: REV-02  |  FECHA: 2026',
        'DOCUMENTO: ET-A01-2026  |  RESPONSABLE: OFICINA TECNICA',
        '',
        '1. ALCANCE GENERAL',
        'El presente documento define las cantidades requeridas y criterios tecnicos',
        'minimos para las partidas de carpinteria, acabados e instalaciones de la',
        'Vivienda A-01. Toda diferencia respecto al presupuesto debera ser observada',
        'mediante Solicitud de Aclaracion (RFI) antes de la ejecucion en obra.',
        '',
        'Resumen de capitulos incluidos:',
        '  Pagina 2: Capitulo 01 - Carpinteria de madera y metalica',
        '  Pagina 3: Capitulo 01.03 y 02 - Instalaciones electricas y revoques',
        '  Pagina 4: Capitulo 02.02 y 03 - Pintura y pisos ceramicos',
        '  Pagina 5: Capitulo 04 - Instalaciones sanitarias (almacenamiento)',
      ],
    },
    {
      pageNum: 2,
      heading: 'CAPITULO 01 - CARPINTERIA DE MADERA Y ALUMINIO',
      lines: [
        'PARTIDA | DESCRIPCION | UNIDAD | CANTIDAD REQUERIDA',
        '------------------------------------------------------------------------',
        '01.01 | Puertas de madera | und | 20',
        'Detalle: Puertas de madera contraplacada de cedro 0.90 x 2.10 m,',
        'incluye marco cajon, tres bisagras aluminizadas y cerradura tubular.',
        'Referencia de plano: A-02 Cuadro de vanos. Cantidad requerida: 20 und.',
        '',
        '01.02 | Ventanas de aluminio | und | 12',
        'Detalle: Ventanas de aluminio anodizado serie 25 con vidrio templado 6 mm,',
        'sellado perimetral con silicona neutra y felpa hermetica.',
        'Referencia de plano: A-03 Elevaciones. Cantidad requerida: 12 und.',
      ],
    },
    {
      pageNum: 3,
      heading: 'CAPITULO 01.03 Y 02.01 - ILUMINACION Y REVOQUES',
      lines: [
        'PARTIDA | DESCRIPCION | UNIDAD | CANTIDAD REQUERIDA',
        '------------------------------------------------------------------------',
        '01.03 | Luminarias LED 18W | und | 30',
        'Detalle: Luminarias LED empotradas 18W luz neutra 4000K grado IP44,',
        'con driver certificado. Referencia de plano: IE-01. Requerido: 30 und.',
        '',
        '02.01 | Tarrajeo frotachado en muros | m2 | 185.50',
        'Detalle: Tarrajeo frotachado en muros interiores con mortero cemento-arena',
        'proporcion 1:5 espesor minimo 1.5 cm. Plano A-04. Requerido: 185.50 m2.',
      ],
    },
    {
      pageNum: 4,
      heading: 'CAPITULO 02.02 Y 03.01 - PINTURA Y PISOS CERAMICOS',
      lines: [
        'PARTIDA | DESCRIPCION | UNIDAD | CANTIDAD REQUERIDA',
        '------------------------------------------------------------------------',
        '02.02 | Pintura latex satinado | m2 | 185.50',
        'Detalle: Aplicacion de imprimante sellador y dos manos de pintura latex',
        'satinado lavable sobre muros tarrajeados. Plano A-04. Requerido: 185.50 m2.',
        '',
        '03.01 | Ceramico antideslizante 45x45 | m2 | 42.00',
        'Detalle: Piso ceramico antideslizante 45 x 45 cm alto transito en banos',
        'y cocina asentado con pegamento flexible. Plano A-05. Requerido: 42.00 m2.',
      ],
    },
    {
      pageNum: 5,
      heading: 'CAPITULO 04 - INSTALACIONES SANITARIAS',
      lines: [
        'PARTIDA | DESCRIPCION | UNIDAD | CANTIDAD REQUERIDA',
        '------------------------------------------------------------------------',
        '04.01 | Cisterna prefabricada 2500L | und | 1',
        'Detalle: Cisterna prefabricada de polietileno bicapa capacidad 2,500 L',
        'con kit de valvulas, filtro y boya de nivel. Plano IS-01. Requerido: 1 und.',
        '',
        'FIN DEL DOCUMENTO DE ESPECIFICACIONES TECNICAS - VIVIENDA A-01',
      ],
    },
  ];

  for (const p of pagesData) {
    const page = doc.addPage([595.28, 841.89]);
    drawBandHeader(page, {
      heading: p.heading,
      sub: 'VIVIENDA MULTIFAMILIAR A-01 | LIMA METROPOLITANA, PERU',
      pageNum: p.pageNum,
      totalPages: pagesData.length,
      font,
      bold,
      logoImage,
    });

    let y = 736;
    for (const line of p.lines) {
      const isRow = /^\d{2}\.\d{2}\s*\|/.test(line);
      if (isRow) {
        page.drawRectangle({ x: 42, y: y - 5, width: 511, height: 20, color: COL_ROW_BG });
        page.drawRectangle({ x: 42, y: y - 5, width: 3, height: 20, color: COL_ORANGE });
      }
      page.drawText(sanitizeWinAnsi(line), {
        x: 50,
        y,
        size: isRow ? 10.2 : 9.8,
        font: isRow ? bold : font,
        color: isRow ? COL_OBSIDIAN : COL_INK,
      });
      y -= 20;
    }
  }

  const bytes = await doc.save();
  await fs.writeFile(path.join(OUT_DIR, 'especificacion_tecnica_vivienda_A01.pdf'), bytes);
}

async function createBudgetPdf(logoBytes) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logoImage = logoBytes ? await doc.embedPng(logoBytes) : null;

  const pagesData = [
    {
      pageNum: 1,
      heading: 'PRESUPUESTO DE OBRA - VIVIENDA MULTIFAMILIAR A-01',
      lines: [
        'DOCUMENTO: PRES-A01-2026  |  REVISION: REV-02',
        'MONEDA: SOLES PERUANOS (S/)  |  BASE: COSTO DIRECTO REFERENCIAL',
        '',
        'CODIGO | PARTIDA | UNIDAD | CANTIDAD | P.U. (S/) | PARCIAL (S/)',
        '------------------------------------------------------------------------',
        '01.01 | Puertas de madera | und | 15 | 450.00 | 6,750.00',
        '01.02 | Ventanas de aluminio | und | 10 | 680.00 | 6,800.00',
        '01.03 | Luminarias LED 18W | und | 30 | 85.00 | 2,550.00',
        '',
        'Subtotal Capitulo 01 (Carpinteria e iluminacion): S/ 16,100.00',
      ],
    },
    {
      pageNum: 2,
      heading: 'PRESUPUESTO DE OBRA - CAPITULOS 02 Y 03 (ACABADOS)',
      lines: [
        'CODIGO | PARTIDA | UNIDAD | CANTIDAD | P.U. (S/) | PARCIAL (S/)',
        '------------------------------------------------------------------------',
        '02.01 | Tarrajeo frotachado en muros | m2 | 185.50 | 38.00 | 7,049.00',
        '02.02 | Pintura latex satinado | gal | 18 | 95.00 | 1,710.00',
        '03.01 | Ceramico antideslizante 45x45 | m2 | 48.00 | 72.00 | 3,456.00',
        '',
        'Subtotal Capitulos 02 y 03: S/ 12,215.00',
        'TOTAL COSTO DIRECTO PRESUPUESTADO: S/ 28,315.00',
        '',
        'Nota: Precios unitarios vigentes sujetos a verificacion de metrados.',
      ],
    },
  ];

  for (const p of pagesData) {
    const page = doc.addPage([595.28, 841.89]);
    drawBandHeader(page, {
      heading: p.heading,
      sub: 'PRESUPUESTO BASE DE OBRA | MONEDA: SOLES PERUANOS (S/)',
      pageNum: p.pageNum,
      totalPages: pagesData.length,
      font,
      bold,
      logoImage,
    });

    let y = 736;
    for (const line of p.lines) {
      const isRow = /^\d{2}\.\d{2}\s*\|/.test(line);
      if (isRow) {
        page.drawRectangle({ x: 42, y: y - 5, width: 511, height: 21, color: COL_ROW_BG });
        page.drawRectangle({ x: 42, y: y - 5, width: 3, height: 21, color: COL_ORANGE });
      }
      page.drawText(sanitizeWinAnsi(line), {
        x: 50,
        y,
        size: isRow ? 10 : 9.8,
        font: isRow ? bold : font,
        color: isRow ? COL_OBSIDIAN : COL_INK,
      });
      y -= 22;
    }
  }

  const bytes = await doc.save();
  await fs.writeFile(path.join(OUT_DIR, 'presupuesto_obra_vivienda_A01.pdf'), bytes);
}

await fs.mkdir(OUT_DIR, { recursive: true });
let logoBytes = null;
try {
  logoBytes = await fs.readFile(LOGO_DARK_PATH);
} catch {
  logoBytes = null;
}

await createSpecPdf(logoBytes);
await createBudgetPdf(logoBytes);
console.log('Generated updated Vivienda A-01 sample PDFs in', OUT_DIR);
