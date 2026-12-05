import fs from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const OUT_DIR = path.resolve(process.cwd(), 'documentos_obra', 'ate_vitarte');
const SAMPLES_DIR = path.resolve(process.cwd(), 'public', 'samples');
const LOGO_DARK_PATH = path.resolve(process.cwd(), 'public', 'images', 'obra-zero-logo-dark.png');

// Official OBRA ZERO palette in normalized RGB
const COL_OBSIDIAN = rgb(11 / 255, 16 / 255, 20 / 255); // #0B1014
const COL_ORANGE = rgb(238 / 255, 105 / 255, 11 / 255); // #EE690B
const COL_SLATE = rgb(46 / 255, 62 / 255, 75 / 255); // #2E3E4B
const COL_INK = rgb(20 / 255, 24 / 255, 29 / 255);
const COL_MUTED = rgb(92 / 255, 104 / 255, 118 / 255);
const COL_ROW_BG = rgb(246 / 255, 248 / 255, 250 / 255);
const COL_BORDER = rgb(218 / 255, 224 / 255, 232 / 255);
const COL_ICE = rgb(187 / 255, 211 / 255, 235 / 255);
const COL_EMERALD = rgb(16 / 255, 128 / 255, 86 / 255);

function winAnsi(text) {
  return String(text)
    .replace(/²/g, '2')
    .replace(/³/g, '3')
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/•/g, '*')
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
    .replace(/ñ/g, 'n');
}

function formatMoney(n) {
  return Number(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatQty(n) {
  const num = Number(n);
  if (Number.isInteger(num) && num >= 100) return String(num);
  return num.toFixed(2);
}

function wrapText(text, maxChars = 90) {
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

function drawHeaderAndFooter(
  page,
  { title, subtitle, footerLeft, pageNum, totalPages, font, bold, logoImage },
) {
  const { width, height } = page.getSize();

  // Top obsidian banner
  page.drawRectangle({ x: 0, y: height - 74, width, height: 74, color: COL_OBSIDIAN });
  page.drawRectangle({ x: 0, y: height - 77, width, height: 3, color: COL_ORANGE });

  if (logoImage) {
    const dims = logoImage.scale(0.088);
    page.drawImage(logoImage, {
      x: 34,
      y: height - 63,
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
    x: 118,
    y: height - 34,
    size: 11.5,
    font: bold,
    color: rgb(1, 1, 1),
  });
  page.drawText(winAnsi(subtitle), {
    x: 118,
    y: height - 51,
    size: 8.2,
    font,
    color: COL_ICE,
  });

  // Footer
  page.drawLine({
    start: { x: 36, y: 46 },
    end: { x: width - 36, y: 46 },
    thickness: 0.6,
    color: COL_BORDER,
  });
  page.drawText(winAnsi(footerLeft), {
    x: 36,
    y: 31,
    size: 7.8,
    font,
    color: COL_MUTED,
  });
  page.drawText(winAnsi(`Pagina ${pageNum} de ${totalPages}`), {
    x: width - 98,
    y: 31,
    size: 7.8,
    font: bold,
    color: COL_SLATE,
  });
}

/**
 * 1. ESPECIFICACIONES TECNICAS Y PLANILLA DE METRADOS (VIVIENDA ARQUICO - ATE VITARTE)
 * 30 partidas reales: las 29 partidas estructurales del expediente real de Ate Vitarte
 * (con metrados sustentados: 13.48 m3 cimientos, 321.47 kg acero columnas, 37.26 m3 eliminacion
 * a factor 1.25 y concreto f'c=210 kg/cm2 segun RNE E.060) + 1.2.1 Seguridad y Salud (OE.1.2).
 */
const SPEC_ITEMS = [
  // Page 2: Obras Provisionales, Preliminares y SST (8 items)
  {
    page: 2,
    chapter: 'CAPITULO 1 - OBRAS PROVISIONALES, PRELIMINARES Y SEGURIDAD (OE.1)',
    code: '1.1.1.1',
    oeRef: 'OE.1.1.1.3',
    name: 'Caseta de guardiania provisional',
    unit: 'm2',
    qty: 5.76,
    detail:
      'Detalle: Caseta desmontable de madera y calamina area 2.40x2.40 m para resguardo de materiales y planos. Ref. Norma Metrados OE.1.1.1.3 (Pag. 18).',
  },
  {
    page: 2,
    chapter: 'CAPITULO 1 - OBRAS PROVISIONALES, PRELIMINARES Y SEGURIDAD (OE.1)',
    code: '1.1.1.2',
    oeRef: 'OE.1.1.1.7',
    name: 'Cerco perimetrico de palos de eucalipto con malla arpillera',
    unit: 'm2',
    qty: 119.09,
    detail:
      'Detalle: Cerco provisional de cerramiento en perimetro del lote con postes de eucalipto y malla arpillera h=2.40 m. Ref. OE.1.1.1.7 (Pag. 19).',
  },
  {
    page: 2,
    chapter: 'CAPITULO 1 - OBRAS PROVISIONALES, PRELIMINARES Y SEGURIDAD (OE.1)',
    code: '1.1.2.1',
    oeRef: 'OE.1.1.2.1',
    name: 'Agua para la construccion',
    unit: 'glb',
    qty: 1.0,
    detail:
      'Detalle: Abastecimiento, almacenamiento temporal y distribucion de agua potable para mezclas y curado. Ref. OE.1.1.2.1 (Pag. 19).',
  },
  {
    page: 2,
    chapter: 'CAPITULO 1 - OBRAS PROVISIONALES, PRELIMINARES Y SEGURIDAD (OE.1)',
    code: '1.1.2.2',
    oeRef: 'OE.1.1.2.2',
    name: 'Desague para la construccion',
    unit: 'glb',
    qty: 1.0,
    detail:
      'Detalle: Instalacion sanitaria provisional para evacuacion de aguas servidas durante ejecucion de obra. Ref. OE.1.1.2.2 (Pag. 20).',
  },
  {
    page: 2,
    chapter: 'CAPITULO 1 - OBRAS PROVISIONALES, PRELIMINARES Y SEGURIDAD (OE.1)',
    code: '1.1.2.3',
    oeRef: 'OE.1.1.2.3',
    name: 'Energia electrica provisional',
    unit: 'glb',
    qty: 1.0,
    detail:
      'Detalle: Acometida electrica temporal con tablero protegido y puesta a tierra para herramientas y vibradores. Ref. OE.1.1.2.3 (Pag. 20).',
  },
  {
    page: 2,
    chapter: 'CAPITULO 1 - OBRAS PROVISIONALES, PRELIMINARES Y SEGURIDAD (OE.1)',
    code: '1.1.3.1',
    oeRef: 'OE.1.1.9.1',
    name: 'Trazo, niveles y replanteo preliminar',
    unit: 'm2',
    qty: 79.88,
    detail:
      'Detalle: Replanteo de ejes estructurales, cotas de cimentacion y niveles de piso en terreno de 79.88 m2. Ref. OE.1.1.9.1 (Pag. 22).',
  },
  {
    page: 2,
    chapter: 'CAPITULO 1 - OBRAS PROVISIONALES, PRELIMINARES Y SEGURIDAD (OE.1)',
    code: '1.1.3.2',
    oeRef: 'OE.1.1.7',
    name: 'Transporte de materiales y equipo de obra',
    unit: 'glb',
    qty: 1.0,
    detail:
      'Detalle: Movilizacion y desmovilizacion de equipos menores, herramientas y materiales hacia Ate Vitarte. Ref. OE.1.1.7 (Pag. 22).',
  },
  {
    page: 2,
    chapter: 'CAPITULO 1 - OBRAS PROVISIONALES, PRELIMINARES Y SEGURIDAD (OE.1)',
    code: '1.2.1',
    oeRef: 'OE.1.2',
    name: 'Seguridad y salud en el trabajo (Plan PSST, EPI, EPC y senalizacion G.050)',
    unit: 'glb',
    qty: 1.0,
    detail:
      'Detalle: Partida obligatoria segun Norma Tecnica OE.1.2 (Pag. 23) y RNE G.050. Comprende Plan PSST, equipos EPI, protecciones colectivas, senalizacion y botiquin de emergencias.',
  },

  // Page 3: Movimiento de Tierras y Concreto Simple (8 items)
  {
    page: 3,
    chapter: 'CAPITULO 2.1 - 2.2 - MOVIMIENTO DE TIERRAS Y CONCRETO SIMPLE',
    code: '2.1.1.1',
    oeRef: 'OE.2.1.2.1',
    name: 'Excavacion de zanjas para cimientos',
    unit: 'm3',
    qty: 35.53,
    detail:
      'Detalle: Excavacion manual de zanjas para cimientos corridos y zapatas en terreno normal, medido en sitio sin esponjamiento. Ref. OE.2.1.2.1 (Pag. 26).',
  },
  {
    page: 3,
    chapter: 'CAPITULO 2.1 - 2.2 - MOVIMIENTO DE TIERRAS Y CONCRETO SIMPLE',
    code: '2.1.2.1',
    oeRef: 'OE.2.1.4.1',
    name: 'Relleno con material propio compactado',
    unit: 'm3',
    qty: 5.72,
    detail:
      'Detalle: Relleno por capas compactadas con material seleccionado de la propia excavacion libre de organicos. Ref. OE.2.1.4.1 (Pag. 27).',
  },
  {
    page: 3,
    chapter: 'CAPITULO 2.1 - 2.2 - MOVIMIENTO DE TIERRAS Y CONCRETO SIMPLE',
    code: '2.1.3',
    oeRef: 'OE.2.1.5',
    name: 'Nivelacion interior y apisonado manual',
    unit: 'm2',
    qty: 68.37,
    detail:
      'Detalle: Refine, nivelacion y compactacion de subrasante interior entre sobrecimientos antes del falsopiso. Ref. OE.2.1.5 (Pag. 27).',
  },
  {
    page: 3,
    chapter: 'CAPITULO 2.1 - 2.2 - MOVIMIENTO DE TIERRAS Y CONCRETO SIMPLE',
    code: '2.1.4',
    oeRef: 'OE.2.1.6',
    name: 'Eliminacion de material excedente (factor esponjamiento 1.25)',
    unit: 'm3',
    qty: 37.26,
    detail:
      'Detalle: Acarreo y eliminacion en botadero autorizado. Volumen sustentado: (35.53 - 5.72) x 1.25 = 37.26 m3 segun tabla de esponjamiento OE.2.1.6 (Pag. 28).',
  },
  {
    page: 3,
    chapter: 'CAPITULO 2.1 - 2.2 - MOVIMIENTO DE TIERRAS Y CONCRETO SIMPLE',
    code: '2.2.1',
    oeRef: 'OE.2.2.1',
    name: 'Cimientos corridos mezcla 1:10 + 30% PG',
    unit: 'm3',
    qty: 13.48,
    detail:
      'Detalle: Concreto ciclopeo cemento-hormigon 1:10 mas 30% piedra grande max 6 pulgadas. Suma sustentada de ejes A-D y 1-4 en planilla: 3.55+2.81+5.32+1.80 = 13.48 m3. Ref. OE.2.2.1 (Pag. 29).',
  },
  {
    page: 3,
    chapter: 'CAPITULO 2.1 - 2.2 - MOVIMIENTO DE TIERRAS Y CONCRETO SIMPLE',
    code: '2.2.2.1',
    oeRef: 'OE.2.2.6.1',
    name: 'Concreto 1:8 + 25% PM para sobrecimientos',
    unit: 'm3',
    qty: 4.36,
    detail:
      'Detalle: Concreto ciclopeo proporcion 1:8 mas 25% piedra mediana max 3 pulgadas para sobrecimientos de muros portantes. Ref. OE.2.2.6.1 (Pag. 31).',
  },
  {
    page: 3,
    chapter: 'CAPITULO 2.1 - 2.2 - MOVIMIENTO DE TIERRAS Y CONCRETO SIMPLE',
    code: '2.2.2.2',
    oeRef: 'OE.2.2.6.2',
    name: 'Encofrado y desencofrado normal para sobrecimientos',
    unit: 'm2',
    qty: 58.36,
    detail:
      'Detalle: Encofrado de madera tornillo con barrotes y separadores medido por area efectiva en contacto con concreto. Ref. OE.2.2.6.2 (Pag. 31).',
  },
  {
    page: 3,
    chapter: 'CAPITULO 2.1 - 2.2 - MOVIMIENTO DE TIERRAS Y CONCRETO SIMPLE',
    code: '2.2.3',
    oeRef: 'OE.2.2.9',
    name: 'Falsopiso mezcla 1:8 espesor 0.10 m',
    unit: 'm2',
    qty: 68.37,
    detail:
      'Detalle: Losa de concreto simple mezcla cemento-hormigon 1:8 espesor 10 cm acabado regleado sobre terreno compactado. Ref. OE.2.2.9 (Pag. 32).',
  },

  // Page 4: Concreto Armado - Columnas y Vigas (6 items)
  {
    page: 4,
    chapter: 'CAPITULO 2.3 - CONCRETO ARMADO: COLUMNAS Y VIGAS (RNE E.060)',
    code: '2.3.1.1',
    oeRef: 'OE.2.3.7.1',
    name: "Concreto en columnas f'c=210 kg/cm2",
    unit: 'm3',
    qty: 4.12,
    detail:
      "Detalle: Concreto estructural resistencia minima obligatoria f'c=210 kg/cm2 segun RNE E.060 para zonas sismicas de Lima, cemento Tipo I, vibrado mecanico y curado 7 dias. Ref. OE.2.3.7.1 (Pag. 36).",
  },
  {
    page: 4,
    chapter: 'CAPITULO 2.3 - CONCRETO ARMADO: COLUMNAS Y VIGAS (RNE E.060)',
    code: '2.3.1.2',
    oeRef: 'OE.2.3.7.2',
    name: 'Encofrado y desencofrado normal en columnas',
    unit: 'm2',
    qty: 65.21,
    detail:
      'Detalle: Encofrado vertical aplomado y apuntalado en caras libres de columnas C-1 y C-2 descontando caras confinadas. Ref. OE.2.3.7.2 (Pag. 36).',
  },
  {
    page: 4,
    chapter: 'CAPITULO 2.3 - CONCRETO ARMADO: COLUMNAS Y VIGAS (RNE E.060)',
    code: '2.3.1.3',
    oeRef: 'OE.2.3.7.3',
    name: 'Acero fy=4200 kg/cm2 en columnas',
    unit: 'kg',
    qty: 321.47,
    detail:
      'Detalle: Acero corrugado ASTM A615 grado 60 sustentado en Hoja de Fierro de Columnas C-1 (321.47 kg netos con ganchos y traslapes; desperdicios van en APU). Ref. OE.2.3.7.3 (Pag. 37).',
  },
  {
    page: 4,
    chapter: 'CAPITULO 2.3 - CONCRETO ARMADO: COLUMNAS Y VIGAS (RNE E.060)',
    code: '2.3.2.1',
    oeRef: 'OE.2.3.8.1',
    name: "Concreto en vigas f'c=210 kg/cm2",
    unit: 'm3',
    qty: 4.33,
    detail:
      "Detalle: Concreto estructural f'c=210 kg/cm2 en vigas peraltadas y chatas, vibrado con aguja y control de probetas cilindricas. Ref. OE.2.3.8.1 (Pag. 37).",
  },
  {
    page: 4,
    chapter: 'CAPITULO 2.3 - CONCRETO ARMADO: COLUMNAS Y VIGAS (RNE E.060)',
    code: '2.3.2.2',
    oeRef: 'OE.2.3.8.2',
    name: 'Encofrado y desencofrado normal en vigas',
    unit: 'm2',
    qty: 28.34,
    detail:
      'Detalle: Encofrado de fondo y costados de vigas con pies derechos arriostrados y contraflecha reglamentaria. Ref. OE.2.3.8.2 (Pag. 37).',
  },
  {
    page: 4,
    chapter: 'CAPITULO 2.3 - CONCRETO ARMADO: COLUMNAS Y VIGAS (RNE E.060)',
    code: '2.3.2.3',
    oeRef: 'OE.2.3.8.3',
    name: 'Acero fy=4200 kg/cm2 en vigas',
    unit: 'kg',
    qty: 628.2,
    detail:
      'Detalle: Armadura longitudinal superior/inferior y estribos en vigas VP y VS segun planilla de fierro, acero ASTM A615 fy=4200 kg/cm2. Ref. OE.2.3.8.3 (Pag. 37).',
  },

  // Page 5: Losas Aligeradas, Escaleras y Juntas (8 items)
  {
    page: 5,
    chapter: 'CAPITULO 2.3 - 2.4 - LOSAS ALIGERADAS, ESCALERAS Y JUNTAS',
    code: '2.3.3.1',
    oeRef: 'OE.2.3.9.2.1',
    name: "Concreto en losas aligeradas f'c=210 kg/cm2",
    unit: 'm3',
    qty: 4.65,
    detail:
      "Detalle: Concreto estructural f'c=210 kg/cm2 en viguetas y losa superior e=5 cm de techo aligerado h=20 cm. Ref. OE.2.3.9.2.1 (Pag. 38).",
  },
  {
    page: 5,
    chapter: 'CAPITULO 2.3 - 2.4 - LOSAS ALIGERADAS, ESCALERAS Y JUNTAS',
    code: '2.3.3.2',
    oeRef: 'OE.2.3.9.2.2',
    name: 'Encofrado y desencofrado normal en losas aligeradas',
    unit: 'm2',
    qty: 51.67,
    detail:
      'Detalle: Entablado, soleras y pies derechos de techo aligerado medido como area total descontando vacios. Ref. OE.2.3.9.2.2 (Pag. 38).',
  },
  {
    page: 5,
    chapter: 'CAPITULO 2.3 - 2.4 - LOSAS ALIGERADAS, ESCALERAS Y JUNTAS',
    code: '2.3.3.3',
    oeRef: 'OE.2.3.9.2.3',
    name: 'Acero fy=4200 kg/cm2 en losas aligeradas',
    unit: 'kg',
    qty: 281.48,
    detail:
      'Detalle: Acero positivo, bastones negativos y malla de temperatura 1/4 pulgada cada 25 cm en losa aligerada. Ref. OE.2.3.9.2.3 (Pag. 38).',
  },
  {
    page: 5,
    chapter: 'CAPITULO 2.3 - 2.4 - LOSAS ALIGERADAS, ESCALERAS Y JUNTAS',
    code: '2.3.3.4',
    oeRef: 'OE.2.3.9.2.4',
    name: 'Ladrillo hueco de arcilla 15x30x30 cm para techo aligerado',
    unit: 'und',
    qty: 431,
    detail:
      'Detalle: Ladrillo hueco de arcilla 8 huecos 15x30x30 cm. Cantidad neta sin desperdicio (431 / 51.67 = 8.34 und/m2 conforme a OE.2.3.9.2.4, Pag. 38).',
  },
  {
    page: 5,
    chapter: 'CAPITULO 2.3 - 2.4 - LOSAS ALIGERADAS, ESCALERAS Y JUNTAS',
    code: '2.3.4.1',
    oeRef: 'OE.2.3.10.1',
    name: "Concreto en escaleras f'c=210 kg/cm2",
    unit: 'm3',
    qty: 1.79,
    detail:
      "Detalle: Concreto f'c=210 kg/cm2 en tramos inclinados, pasos, contrapasos y losa de descanso de escalera principal. Ref. OE.2.3.10.1 (Pag. 40).",
  },
  {
    page: 5,
    chapter: 'CAPITULO 2.3 - 2.4 - LOSAS ALIGERADAS, ESCALERAS Y JUNTAS',
    code: '2.3.4.2',
    oeRef: 'OE.2.3.10.2',
    name: 'Encofrado y desencofrado normal en escaleras',
    unit: 'm2',
    qty: 5.42,
    detail:
      'Detalle: Encofrado de fondo inclinado, descansos, costados y tableros de contrapasos. Ref. OE.2.3.10.2 (Pag. 41).',
  },
  {
    page: 5,
    chapter: 'CAPITULO 2.3 - 2.4 - LOSAS ALIGERADAS, ESCALERAS Y JUNTAS',
    code: '2.3.4.3',
    oeRef: 'OE.2.3.10.3',
    name: 'Acero fy=4200 kg/cm2 en escaleras',
    unit: 'kg',
    qty: 114.99,
    detail:
      'Detalle: Armadura longitudinal, acero transversal de reparticion y anclajes de escalera fy=4200 kg/cm2. Ref. OE.2.3.10.3 (Pag. 41).',
  },
  {
    page: 5,
    chapter: 'CAPITULO 2.3 - 2.4 - LOSAS ALIGERADAS, ESCALERAS Y JUNTAS',
    code: '2.4.1',
    oeRef: 'OE.2.6.1',
    name: 'Juntas de dilatacion de 1 pulgada',
    unit: 'ml',
    qty: 5.96,
    detail:
      'Detalle: Junta sismica de separacion con poliestireno expandido e=1 pulgada y sellador elastomerico. Nota normativa: alinear codigo a OE.2.6.1 (Pag. 48).',
  },
];

/**
 * 2. PRESUPUESTO PRELIMINAR DE ESTRUCTURAS (CONTRATISTA - ATE VITARTE)
 * Preserva fielmente las 29 partidas del Excel original del cliente con precios unitarios
 * referenciales Lima 2026 (S/) y todas las inconsistencias reales para demostrar OBRA ZERO en vivo:
 *  - Omite 1.2.1 Seguridad y Salud (OE.1.2, Pag. 23)
 *  - Exceso +9.90 m3 en 2.2.1 Cimientos corridos (23.38 vs 13.48 m3)
 *  - Exceso +205.25 kg en 2.3.1.3 Acero columnas (526.72 vs 321.47 kg)
 *  - Exceso +4.91 m3 en 2.1.4 Eliminacion (42.17 vs 37.26 m3 -> esponjamiento 1.41 > 1.35)
 *  - Degradacion estructural f'c=175 kg/cm2 (vs 210 kg/cm2 RNE E.060) en 4 partidas de concreto armado
 *  - Codigo desalineado 2.4.1 en Juntas (corresponde OE.2.6.1)
 */
const CONTRACTOR_BUDGET_ITEMS = [
  // Page 1 (15 items)
  { page: 1, code: '1.1.1.1', name: 'Caseta de guardiania provisional', unit: 'm2', qty: 5.76, unitPrice: 145.0 },
  { page: 1, code: '1.1.1.2', name: 'Cerco perimetrico de palos de eucalipto con malla arpillera', unit: 'm2', qty: 119.09, unitPrice: 24.5 },
  { page: 1, code: '1.1.2.1', name: 'Agua para la construccion', unit: 'glb', qty: 1.0, unitPrice: 650.0 },
  { page: 1, code: '1.1.2.2', name: 'Desague para la construccion', unit: 'glb', qty: 1.0, unitPrice: 480.0 },
  { page: 1, code: '1.1.2.3', name: 'Energia electrica provisional', unit: 'glb', qty: 1.0, unitPrice: 590.0 },
  { page: 1, code: '1.1.3.1', name: 'Trazo, niveles y replanteo preliminar', unit: 'm2', qty: 79.88, unitPrice: 4.8 },
  { page: 1, code: '1.1.3.2', name: 'Transporte de materiales y equipo de obra', unit: 'glb', qty: 1.0, unitPrice: 1450.0 },
  { page: 1, code: '2.1.1.1', name: 'Excavacion de zanjas para cimientos', unit: 'm3', qty: 35.53, unitPrice: 46.0 },
  { page: 1, code: '2.1.2.1', name: 'Relleno con material propio compactado', unit: 'm3', qty: 5.72, unitPrice: 34.0 },
  { page: 1, code: '2.1.3', name: 'Nivelacion interior y apisonado manual', unit: 'm2', qty: 68.37, unitPrice: 12.5 },
  { page: 1, code: '2.1.4', name: 'Eliminacion de material excedente', unit: 'm3', qty: 42.17, unitPrice: 38.0 },
  { page: 1, code: '2.2.1', name: 'Cimientos corridos mezcla 1:10 + 30% PG', unit: 'm3', qty: 23.38, unitPrice: 268.0 },
  { page: 1, code: '2.2.2.1', name: 'Concreto 1:8 + 25% PM para sobrecimientos', unit: 'm3', qty: 4.36, unitPrice: 315.0 },
  { page: 1, code: '2.2.2.2', name: 'Encofrado y desencofrado normal para sobrecimientos', unit: 'm2', qty: 58.36, unitPrice: 54.0 },
  { page: 1, code: '2.2.3', name: 'Falsopiso mezcla 1:8 espesor 0.10 m', unit: 'm2', qty: 68.37, unitPrice: 48.0 },
  // Page 2 (14 items + financial summary)
  { page: 2, code: '2.3.1.1', name: "Concreto en columnas f'c=175 kg/cm2", unit: 'm3', qty: 4.12, unitPrice: 395.0 },
  { page: 2, code: '2.3.1.2', name: 'Encofrado y desencofrado normal en columnas', unit: 'm2', qty: 65.21, unitPrice: 64.0 },
  { page: 2, code: '2.3.1.3', name: 'Acero fy=4200 kg/cm2 en columnas', unit: 'kg', qty: 526.72, unitPrice: 5.8 },
  { page: 2, code: '2.3.2.1', name: "Concreto en vigas f'c=175 kg/cm2", unit: 'm3', qty: 4.33, unitPrice: 395.0 },
  { page: 2, code: '2.3.2.2', name: 'Encofrado y desencofrado normal en vigas', unit: 'm2', qty: 28.34, unitPrice: 68.0 },
  { page: 2, code: '2.3.2.3', name: 'Acero fy=4200 kg/cm2 en vigas', unit: 'kg', qty: 628.2, unitPrice: 5.8 },
  { page: 2, code: '2.3.3.1', name: "Concreto en losas aligeradas f'c=175 kg/cm2", unit: 'm3', qty: 4.65, unitPrice: 385.0 },
  { page: 2, code: '2.3.3.2', name: 'Encofrado y desencofrado normal en losas aligeradas', unit: 'm2', qty: 51.67, unitPrice: 56.0 },
  { page: 2, code: '2.3.3.3', name: 'Acero fy=4200 kg/cm2 en losas aligeradas', unit: 'kg', qty: 281.48, unitPrice: 5.8 },
  { page: 2, code: '2.3.3.4', name: 'Ladrillo hueco de arcilla 15x30x30 cm para techo aligerado', unit: 'und', qty: 431, unitPrice: 3.9 },
  { page: 2, code: '2.3.4.1', name: "Concreto en escaleras f'c=175 kg/cm2", unit: 'm3', qty: 1.79, unitPrice: 410.0 },
  { page: 2, code: '2.3.4.2', name: 'Encofrado y desencofrado normal en escaleras', unit: 'm2', qty: 5.42, unitPrice: 74.0 },
  { page: 2, code: '2.3.4.3', name: 'Acero fy=4200 kg/cm2 en escaleras', unit: 'kg', qty: 114.99, unitPrice: 5.8 },
  { page: 2, code: '2.4.1', name: 'Juntas de dilatacion de 1 pulgada', unit: 'ml', qty: 5.96, unitPrice: 26.0 },
];

/**
 * 3. PRESUPUESTO CORREGIDO 100% NORMA TECNICA OE (MVCS PERU) - ATE VITARTE
 * Codificacion oficial OE.1 / OE.2, Seguridad y Salud G.050 incorporada, concreto f'c=210 kg/cm2
 * restituido (RNE E.060), cimientos 13.48 m3, acero columnas 321.47 kg, eliminacion 37.26 m3.
 */
const CORRECTED_OE_ITEMS = [
  // Page 1 (16 items)
  { page: 1, code: 'OE.1.1.1.3', name: 'Caseta de guardiania provisional', unit: 'm2', qty: 5.76, unitPrice: 145.0 },
  { page: 1, code: 'OE.1.1.1.7', name: 'Cerco perimetrico de palos de eucalipto con malla arpillera', unit: 'm2', qty: 119.09, unitPrice: 24.5 },
  { page: 1, code: 'OE.1.1.2.1', name: 'Agua para la construccion', unit: 'glb', qty: 1.0, unitPrice: 650.0 },
  { page: 1, code: 'OE.1.1.2.2', name: 'Desague para la construccion', unit: 'glb', qty: 1.0, unitPrice: 480.0 },
  { page: 1, code: 'OE.1.1.2.3', name: 'Energia electrica provisional', unit: 'glb', qty: 1.0, unitPrice: 590.0 },
  { page: 1, code: 'OE.1.1.9.1', name: 'Trazo, niveles y replanteo preliminar', unit: 'm2', qty: 79.88, unitPrice: 4.8 },
  { page: 1, code: 'OE.1.1.7', name: 'Movilizacion y transporte de materiales y equipo de obra', unit: 'glb', qty: 1.0, unitPrice: 1450.0 },
  { page: 1, code: 'OE.1.2.1', name: 'Seguridad y salud: Plan PSST, EPI, EPC y senalizacion (G.050)', unit: 'glb', qty: 1.0, unitPrice: 2450.0 },
  { page: 1, code: 'OE.1.2.2', name: 'Recursos para respuestas ante emergencias en SST (G.050)', unit: 'glb', qty: 1.0, unitPrice: 800.0 },
  { page: 1, code: 'OE.2.1.2.1', name: 'Excavacion de zanjas para cimientos', unit: 'm3', qty: 35.53, unitPrice: 46.0 },
  { page: 1, code: 'OE.2.1.4.1', name: 'Relleno con material propio compactado', unit: 'm3', qty: 5.72, unitPrice: 34.0 },
  { page: 1, code: 'OE.2.1.5', name: 'Nivelacion interior y apisonado manual', unit: 'm2', qty: 68.37, unitPrice: 12.5 },
  { page: 1, code: 'OE.2.1.6', name: 'Eliminacion de material excedente (factor esponj. 1.25)', unit: 'm3', qty: 37.26, unitPrice: 38.0 },
  { page: 1, code: 'OE.2.2.1', name: 'Cimientos corridos mezcla 1:10 + 30% PG (metrado conciliado)', unit: 'm3', qty: 13.48, unitPrice: 268.0 },
  { page: 1, code: 'OE.2.2.6.1', name: 'Concreto 1:8 + 25% PM para sobrecimientos', unit: 'm3', qty: 4.36, unitPrice: 315.0 },
  { page: 1, code: 'OE.2.2.6.2', name: 'Encofrado y desencofrado normal para sobrecimientos', unit: 'm2', qty: 58.36, unitPrice: 54.0 },
  // Page 2 (15 items)
  { page: 2, code: 'OE.2.2.9', name: 'Falsopiso mezcla 1:8 espesor 0.10 m', unit: 'm2', qty: 68.37, unitPrice: 48.0 },
  { page: 2, code: 'OE.2.3.7.1', name: "Concreto en columnas f'c=210 kg/cm2 (RNE E.060)", unit: 'm3', qty: 4.12, unitPrice: 430.0 },
  { page: 2, code: 'OE.2.3.7.2', name: 'Encofrado y desencofrado normal en columnas', unit: 'm2', qty: 65.21, unitPrice: 64.0 },
  { page: 2, code: 'OE.2.3.7.3', name: 'Acero fy=4200 kg/cm2 en columnas (Hoja Fierro conciliada)', unit: 'kg', qty: 321.47, unitPrice: 5.8 },
  { page: 2, code: 'OE.2.3.8.1', name: "Concreto en vigas f'c=210 kg/cm2 (RNE E.060)", unit: 'm3', qty: 4.33, unitPrice: 430.0 },
  { page: 2, code: 'OE.2.3.8.2', name: 'Encofrado y desencofrado normal en vigas', unit: 'm2', qty: 28.34, unitPrice: 68.0 },
  { page: 2, code: 'OE.2.3.8.3', name: 'Acero fy=4200 kg/cm2 en vigas', unit: 'kg', qty: 628.2, unitPrice: 5.8 },
  { page: 2, code: 'OE.2.3.9.2.1', name: "Concreto en losas aligeradas f'c=210 kg/cm2 (RNE E.060)", unit: 'm3', qty: 4.65, unitPrice: 420.0 },
  { page: 2, code: 'OE.2.3.9.2.2', name: 'Encofrado y desencofrado normal en losas aligeradas', unit: 'm2', qty: 51.67, unitPrice: 56.0 },
  { page: 2, code: 'OE.2.3.9.2.3', name: 'Acero fy=4200 kg/cm2 en losas aligeradas', unit: 'kg', qty: 281.48, unitPrice: 5.8 },
  { page: 2, code: 'OE.2.3.9.2.4', name: 'Ladrillo hueco de arcilla 15x30x30 cm para techo aligerado', unit: 'und', qty: 431, unitPrice: 3.9 },
  { page: 2, code: 'OE.2.3.10.1', name: "Concreto en escaleras f'c=210 kg/cm2 (RNE E.060)", unit: 'm3', qty: 1.79, unitPrice: 445.0 },
  { page: 2, code: 'OE.2.3.10.2', name: 'Encofrado y desencofrado normal en escaleras', unit: 'm2', qty: 5.42, unitPrice: 74.0 },
  { page: 2, code: 'OE.2.3.10.3', name: 'Acero fy=4200 kg/cm2 en escaleras', unit: 'kg', qty: 114.99, unitPrice: 5.8 },
  { page: 2, code: 'OE.2.6.1', name: 'Juntas de dilatacion de 1 pulgada (codificacion oficial OE)', unit: 'ml', qty: 5.96, unitPrice: 26.0 },
];

function computeFinancials(items) {
  const directCost = items.reduce((acc, it) => acc + it.qty * it.unitPrice, 0);
  const generalExpenses = directCost * 0.1;
  const utility = directCost * 0.08;
  const subtotal = directCost + generalExpenses + utility;
  const igv = subtotal * 0.18;
  const grandTotal = subtotal + igv;
  return { directCost, generalExpenses, utility, subtotal, igv, grandTotal };
}

async function generateSpecificationsPdf(logoBytes) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logoImage = logoBytes ? await doc.embedPng(logoBytes) : null;
  const totalPages = 5;

  // PAGE 1: Executive Cover & Technical Criteria
  {
    const page = doc.addPage([595.28, 841.89]);
    drawHeaderAndFooter(page, {
      title: 'ESPECIFICACIONES TECNICAS Y PLANILLA DE METRADOS',
      subtitle: 'CONSTRUCCION DE VIVIENDA - CLIENTE: ARQUICO | ATE VITARTE, LIMA, PERU',
      footerLeft: 'Vivienda Arquico (Sr. y Sra. Sanchez) - Ate Vitarte, Lima | Especialidad: Estructuras',
      pageNum: 1,
      totalPages,
      font,
      bold,
      logoImage,
    });

    // Metadata box
    page.drawRectangle({
      x: 36,
      y: 622,
      width: 523,
      height: 118,
      color: COL_ROW_BG,
      borderColor: COL_BORDER,
      borderWidth: 0.8,
    });
    page.drawRectangle({ x: 36, y: 622, width: 4, height: 118, color: COL_ORANGE });

    const metaLines = [
      'PROYECTO: Construccion de Vivienda Familiar (Area de Terreno / Trazo: 79.88 m2)',
      'CLIENTE: ARQUICO   |   PROPIETARIOS: Sr. y Sra. Sanchez   |   ANO: 2026',
      'UBICACION: Distrito de Ate Vitarte, Provincia de Lima, Peru',
      'ESPECIALIDAD: Estructuras (Obras Provisionales, SST, Movimiento de Tierras y Concreto)',
      'NORMATIVA: Norma Tecnica de Metrados (MVCS), RNE E.060 Concreto Armado y RNE G.050 SST',
    ];
    let my = 720;
    for (const ml of metaLines) {
      page.drawText(winAnsi(ml), {
        x: 50,
        y: my,
        size: 8.8,
        font: my === 720 ? bold : font,
        color: COL_INK,
      });
      my -= 20;
    }

    let y = 590;
    page.drawText('1. ALCANCE Y CRITERIOS DE METRADO SUSTENTADO', {
      x: 36,
      y,
      size: 10.5,
      font: bold,
      color: COL_OBSIDIAN,
    });
    y -= 19;

    const introParagraphs = [
      'El presente documento consolida las especificaciones tecnicas y metrados sustentados de la especialidad de Estructuras para la vivienda unifamiliar de los propietarios Sr. y Sra. Sanchez en Ate Vitarte, Lima.',
      'Los metrados han sido conciliados contra las planillas de ejes estructurales y la Hoja de Fierro: cimientos corridos sustentados en 13.48 m3 (ejes 3.55 + 2.81 + 5.32 + 1.80), acero en columnas C-1 en 321.47 kg netos, y eliminacion de material excedente en 37.26 m3 aplicando factor de esponjamiento 1.25 conforme a la tabla oficial de la Norma Tecnica (Pag. 28).',
      "Todo elemento de concreto armado (columnas, vigas, losas aligeradas y escaleras) exige resistencia minima f'c=210 kg/cm2 segun RNE E.060 para la zona sismica de Lima Metropolitana, e incluye obligatoriamente el capitulo OE.1.2 Seguridad y Salud en el Trabajo (RNE G.050, Pag. 23).",
    ];
    for (const para of introParagraphs) {
      for (const ln of wrapText(para, 94)) {
        page.drawText(winAnsi(ln), { x: 36, y, size: 9, font, color: COL_INK });
        y -= 14;
      }
      y -= 6;
    }

    y -= 8;
    page.drawText('2. INDICE DE CAPITULOS Y PARTIDAS (30 PARTIDAS REQUERIDAS)', {
      x: 36,
      y,
      size: 10.5,
      font: bold,
      color: COL_OBSIDIAN,
    });
    y -= 20;

    const toc = [
      'Pagina 2  -  Capitulo 1: Obras Provisionales, Preliminares y Seguridad SST (1.1.1.1 a 1.2.1)',
      'Pagina 3  -  Capitulo 2.1 - 2.2: Movimiento de Tierras y Concreto Simple (2.1.1.1 a 2.2.3)',
      'Pagina 4  -  Capitulo 2.3: Concreto Armado - Columnas y Vigas f\'c=210 (2.3.1.1 a 2.3.2.3)',
      'Pagina 5  -  Capitulo 2.3 - 2.4: Losas Aligeradas, Escaleras y Juntas (2.3.3.1 a 2.4.1)',
    ];
    for (const item of toc) {
      page.drawRectangle({ x: 36, y: y - 5, width: 523, height: 21, color: COL_ROW_BG });
      page.drawText(winAnsi(item), { x: 46, y: y + 2, size: 8.8, font: bold, color: COL_SLATE });
      y -= 26;
    }

    y -= 16;
    page.drawText('3. NOTA SOBRE PESOS NOMINALES DE ACERO CORRUGADO (ASTM A615)', {
      x: 36,
      y,
      size: 10,
      font: bold,
      color: COL_OBSIDIAN,
    });
    y -= 16;
    const note =
      'Para el computo del acero de refuerzo grado 60 (fy=4200 kg/cm2) se emplean los pesos nominales oficiales ASTM A615 / NTP 341.031: 1/4" = 0.250 kg/m, 3/8" = 0.560 kg/m, 1/2" = 0.994 kg/m, 5/8" = 1.552 kg/m, 3/4" = 2.235 kg/m y 1" = 3.973 kg/m (evitar el valor sobreestimado 4.04 kg/m).';
    for (const ln of wrapText(note, 94)) {
      page.drawText(winAnsi(ln), { x: 36, y, size: 8.6, font, color: COL_MUTED });
      y -= 13.5;
    }
  }

  // PAGES 2..5: Structured Pipe-Delimited Specification Pages
  for (const pageNum of [2, 3, 4, 5]) {
    const items = SPEC_ITEMS.filter((it) => it.page === pageNum);
    const page = doc.addPage([595.28, 841.89]);
    drawHeaderAndFooter(page, {
      title: items[0].chapter,
      subtitle: 'ESPECIFICACIONES TECNICAS Y METRADOS | VIVIENDA ARQUICO - ATE VITARTE',
      footerLeft: 'Vivienda Arquico (Sr. y Sra. Sanchez) - Ate Vitarte, Lima | Especialidad: Estructuras',
      pageNum,
      totalPages,
      font,
      bold,
      logoImage,
    });

    let y = 738;
    page.drawRectangle({ x: 36, y: y - 5, width: 523, height: 20, color: COL_SLATE });
    page.drawText('CODIGO | PARTIDA | UNIDAD | CANTIDAD REQUERIDA', {
      x: 44,
      y: y + 1,
      size: 8.4,
      font: bold,
      color: rgb(1, 1, 1),
    });
    y -= 26;

    for (const it of items) {
      const pipeLine = `${it.code} | ${it.name} | ${it.unit} | ${formatQty(it.qty)}`;
      const detailLines = wrapText(it.detail, 94);
      const blockHeight = 20 + detailLines.length * 11.5 + 10;

      page.drawRectangle({
        x: 36,
        y: y - blockHeight + 13,
        width: 523,
        height: blockHeight,
        color: COL_ROW_BG,
        borderColor: COL_BORDER,
        borderWidth: 0.6,
      });
      page.drawRectangle({
        x: 36,
        y: y - blockHeight + 13,
        width: 3,
        height: blockHeight,
        color: COL_ORANGE,
      });

      page.drawText(winAnsi(pipeLine), {
        x: 45,
        y,
        size: 8.6,
        font: bold,
        color: COL_OBSIDIAN,
      });
      y -= 14;

      for (const dl of detailLines) {
        page.drawText(winAnsi(dl), {
          x: 45,
          y,
          size: 7.8,
          font,
          color: COL_MUTED,
        });
        y -= 11.5;
      }

      y -= 16;
    }
  }

  const bytes = await doc.save();
  const outPath = path.join(OUT_DIR, 'Especificaciones_Metrados_Vivienda_Ate_Vitarte.pdf');
  const samplePath = path.join(SAMPLES_DIR, 'Especificaciones_Metrados_Vivienda_Ate_Vitarte.pdf');
  await fs.writeFile(outPath, bytes);
  await fs.writeFile(samplePath, bytes);
}

async function generateBudgetPdf({
  logoBytes,
  items,
  outFileName,
  copyToSamples,
  docTitlePage1,
  docTitlePage2,
  docSubtitle,
  headerMeta,
  footerLeft,
  comparisonNote,
}) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logoImage = logoBytes ? await doc.embedPng(logoBytes) : null;
  const totalPages = 2;
  const fin = computeFinancials(items);

  for (const pageNum of [1, 2]) {
    const pageItems = items.filter((it) => it.page === pageNum);
    const page = doc.addPage([595.28, 841.89]);
    drawHeaderAndFooter(page, {
      title: pageNum === 1 ? docTitlePage1 : docTitlePage2,
      subtitle: docSubtitle,
      footerLeft,
      pageNum,
      totalPages,
      font,
      bold,
      logoImage,
    });

    let y = 740;

    if (pageNum === 1) {
      page.drawRectangle({
        x: 36,
        y: 678,
        width: 523,
        height: 64,
        color: COL_ROW_BG,
        borderColor: COL_BORDER,
        borderWidth: 0.7,
      });
      page.drawRectangle({ x: 36, y: 678, width: 4, height: 64, color: COL_ORANGE });
      let my = 727;
      for (let idx = 0; idx < headerMeta.length; idx++) {
        page.drawText(winAnsi(headerMeta[idx]), {
          x: 48,
          y: my,
          size: idx === 0 ? 8.8 : 8.2,
          font: idx === 0 ? bold : font,
          color: idx === 0 ? COL_INK : COL_MUTED,
        });
        my -= 16;
      }
      y = 652;
    }

    page.drawRectangle({ x: 36, y: y - 5, width: 523, height: 20, color: COL_SLATE });
    page.drawText('CODIGO | PARTIDA | UNIDAD | CANTIDAD | P.U. (S/) | PARCIAL (S/)', {
      x: 42,
      y: y + 1,
      size: 8.1,
      font: bold,
      color: rgb(1, 1, 1),
    });
    y -= 24;

    for (let i = 0; i < pageItems.length; i++) {
      const it = pageItems[i];
      const partial = it.qty * it.unitPrice;
      const rowText = `${it.code} | ${it.name} | ${it.unit} | ${formatQty(it.qty)} | ${formatMoney(it.unitPrice)} | ${formatMoney(partial)}`;

      if (i % 2 === 0) {
        page.drawRectangle({ x: 36, y: y - 5, width: 523, height: 21, color: COL_ROW_BG });
      }
      page.drawLine({
        start: { x: 36, y: y - 5 },
        end: { x: 559, y: y - 5 },
        thickness: 0.4,
        color: COL_BORDER,
      });

      page.drawText(winAnsi(rowText), {
        x: 42,
        y: y + 1,
        size: 7.7,
        font,
        color: COL_INK,
      });
      y -= 23;
    }

    if (pageNum === 2) {
      y -= 10;
      const boxHeight = 132;
      page.drawRectangle({
        x: 245,
        y: y - boxHeight + 14,
        width: 314,
        height: boxHeight,
        color: COL_ROW_BG,
        borderColor: COL_BORDER,
        borderWidth: 0.8,
      });
      page.drawRectangle({
        x: 245,
        y: y - boxHeight + 14,
        width: 4,
        height: boxHeight,
        color: COL_ORANGE,
      });

      const summaryRows = [
        ['COSTO DIRECTO (CD)', `S/ ${formatMoney(fin.directCost)}`, false],
        ['GASTOS GENERALES (10.00%)', `S/ ${formatMoney(fin.generalExpenses)}`, false],
        ['UTILIDAD (8.00%)', `S/ ${formatMoney(fin.utility)}`, false],
        ['SUBTOTAL DE OBRA', `S/ ${formatMoney(fin.subtotal)}`, true],
        ['I.G.V. (18.00%)', `S/ ${formatMoney(fin.igv)}`, false],
      ];

      let sy = y - 4;
      for (const [label, val, isBold] of summaryRows) {
        page.drawText(label, {
          x: 257,
          y: sy,
          size: 8.3,
          font: isBold ? bold : font,
          color: isBold ? COL_OBSIDIAN : COL_MUTED,
        });
        page.drawText(val, {
          x: 462,
          y: sy,
          size: 8.3,
          font: isBold ? bold : font,
          color: COL_INK,
        });
        sy -= 17;
      }

      page.drawRectangle({
        x: 249,
        y: sy - 10,
        width: 310,
        height: 24,
        color: COL_OBSIDIAN,
      });
      page.drawText('PRESUPUESTO TOTAL (INC. IGV)', {
        x: 257,
        y: sy - 2,
        size: 8.6,
        font: bold,
        color: rgb(1, 1, 1),
      });
      page.drawText(`S/ ${formatMoney(fin.grandTotal)}`, {
        x: 454,
        y: sy - 2,
        size: 9.2,
        font: bold,
        color: COL_ORANGE,
      });

      if (comparisonNote) {
        let ny = y - 2;
        page.drawText(winAnsi(comparisonNote.title), {
          x: 36,
          y: ny,
          size: 7.9,
          font: bold,
          color: comparisonNote.positive ? COL_EMERALD : COL_SLATE,
        });
        ny -= 14;
        for (const bullet of comparisonNote.lines) {
          for (const ln of wrapText(bullet, 38)) {
            page.drawText(winAnsi(ln), {
              x: 36,
              y: ny,
              size: 7.3,
              font,
              color: COL_MUTED,
            });
            ny -= 10.8;
          }
          ny -= 2.5;
        }
      }
    }
  }

  const bytes = await doc.save();
  const outPath = path.join(OUT_DIR, outFileName);
  await fs.writeFile(outPath, bytes);
  if (copyToSamples) {
    await fs.writeFile(path.join(SAMPLES_DIR, outFileName), bytes);
  }
  return fin;
}

function escapeCsv(val) {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

async function generateCsvs() {
  // 1. Spec CSV
  const specRows = [
    ['codigo', 'partida', 'unidad', 'cantidad', 'norma_oe', 'especificacion'].join(','),
    ...SPEC_ITEMS.map((it) =>
      [
        escapeCsv(it.code),
        escapeCsv(it.name),
        escapeCsv(it.unit),
        escapeCsv(formatQty(it.qty)),
        escapeCsv(it.oeRef),
        escapeCsv(it.detail.replace(/^Detalle:\s*/i, '')),
      ].join(','),
    ),
  ];
  await fs.writeFile(
    path.join(OUT_DIR, 'Especificaciones_Metrados_Vivienda_Ate_Vitarte.csv'),
    '\uFEFF' + specRows.join('\n') + '\n',
    'utf8',
  );

  // 2. Contractor Budget CSV (preserves real audit discrepancies)
  const budRows = [
    ['codigo', 'partida', 'unidad', 'cantidad', 'precio_unitario', 'parcial'].join(','),
    ...CONTRACTOR_BUDGET_ITEMS.map((it) =>
      [
        escapeCsv(it.code),
        escapeCsv(it.name),
        escapeCsv(it.unit),
        escapeCsv(formatQty(it.qty)),
        escapeCsv(it.unitPrice.toFixed(2)),
        escapeCsv((it.qty * it.unitPrice).toFixed(2)),
      ].join(','),
    ),
  ];
  await fs.writeFile(
    path.join(OUT_DIR, 'Presupuesto_Estructuras_Vivienda_Ate_Vitarte.csv'),
    '\uFEFF' + budRows.join('\n') + '\n',
    'utf8',
  );

  // 3. Corrected Official OE Budget CSV
  const corrFin = computeFinancials(CORRECTED_OE_ITEMS);
  const corrRows = [
    ['codigo_oe', 'partida', 'unidad', 'cantidad', 'precio_unitario_S', 'parcial_S'].join(','),
    ...CORRECTED_OE_ITEMS.map((it) =>
      [
        escapeCsv(it.code),
        escapeCsv(it.name),
        escapeCsv(it.unit),
        escapeCsv(formatQty(it.qty)),
        escapeCsv(it.unitPrice.toFixed(2)),
        escapeCsv((it.qty * it.unitPrice).toFixed(2)),
      ].join(','),
    ),
    '',
    ['', 'COSTO DIRECTO (CD)', '', '', '', corrFin.directCost.toFixed(2)].join(','),
    ['', 'GASTOS GENERALES (10%)', '', '', '', corrFin.generalExpenses.toFixed(2)].join(','),
    ['', 'UTILIDAD (8%)', '', '', '', corrFin.utility.toFixed(2)].join(','),
    ['', 'SUBTOTAL', '', '', '', corrFin.subtotal.toFixed(2)].join(','),
    ['', 'IGV (18%)', '', '', '', corrFin.igv.toFixed(2)].join(','),
    ['', 'PRESUPUESTO TOTAL (INC. IGV)', '', '', '', corrFin.grandTotal.toFixed(2)].join(','),
  ];
  await fs.writeFile(
    path.join(OUT_DIR, 'Presupuesto_Corregido_Norma_OE_Ate_Vitarte.csv'),
    '\uFEFF' + corrRows.join('\n') + '\n',
    'utf8',
  );
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.mkdir(SAMPLES_DIR, { recursive: true });

  let logoBytes = null;
  try {
    logoBytes = await fs.readFile(LOGO_DARK_PATH);
  } catch {
    logoBytes = null;
  }

  await generateSpecificationsPdf(logoBytes);

  const prelimFin = await generateBudgetPdf({
    logoBytes,
    items: CONTRACTOR_BUDGET_ITEMS,
    outFileName: 'Presupuesto_Estructuras_Vivienda_Ate_Vitarte.pdf',
    copyToSamples: true,
    docTitlePage1: 'PRESUPUESTO DE ESTRUCTURAS - VIVIENDA ATE VITARTE',
    docTitlePage2: 'PRESUPUESTO DE ESTRUCTURAS - CONCRETO ARMADO Y RESUMEN',
    docSubtitle: 'CLIENTE: ARQUICO (SR. Y SRA. SANCHEZ) | REVISION PRELIMINAR CONTRATISTA | SOLES (S/)',
    headerMeta: [
      'PROYECTO: Construccion de Vivienda Familiar - Ate Vitarte, Lima (Especialidad: Estructuras)',
      'CLIENTE: Arquico   |   PROPIETARIOS: Sr. y Sra. Sanchez   |   DOC: PRES-ATE-2026-REV01',
      'BASE DE PRECIOS: Mercado Lima Metropolitana 2026 (S/)   |   PARTIDAS COTIZADAS: 29',
    ],
    footerLeft: 'Vivienda Arquico - Ate Vitarte | Presupuesto Preliminar Contratista (REV-01)',
    comparisonNote: {
      title: 'NOTAS DE REVISION PRELIMINAR (REV-01)',
      positive: false,
      lines: [
        '* Presupuesto estructurado sobre la planilla preliminar de 29 partidas.',
        '* Sujeto a auditoria cruzada contra planilla de metrados sustentados, Hoja de Fierro y Norma Tecnica MVCS (OE.1 - OE.2).',
        '* Verificar resistencia f\'c de concreto armado (RNE E.060) y capitulo SST (RNE G.050).',
      ],
    },
  });

  const corrFinPreview = computeFinancials(CORRECTED_OE_ITEMS);
  const corrFin = await generateBudgetPdf({
    logoBytes,
    items: CORRECTED_OE_ITEMS,
    outFileName: 'Presupuesto_Corregido_Norma_OE_Ate_Vitarte.pdf',
    copyToSamples: false,
    docTitlePage1: 'PRESUPUESTO CORREGIDO - NORMA TECNICA OE (MVCS PERU)',
    docTitlePage2: 'PRESUPUESTO CORREGIDO OE - CONCRETO ARMADO Y CONCILIACION',
    docSubtitle: 'VIVIENDA ARQUICO - ATE VITARTE, LIMA | 100% RNE E.060 / G.050 / METRADOS OE | SOLES (S/)',
    headerMeta: [
      'PROYECTO: Construccion de Vivienda Familiar - Ate Vitarte, Lima (Presupuesto Conciliado OE)',
      'CLIENTE: Arquico   |   PROPIETARIOS: Sr. y Sra. Sanchez   |   DOC: PRES-ATE-2026-OE-FINAL',
      'CUMPLIMIENTO NORMATIVO: Norma Tecnica de Metrados MVCS (OE.1 - OE.2), RNE E.060 y RNE G.050',
    ],
    footerLeft: 'Vivienda Arquico - Ate Vitarte | Presupuesto Corregido Norma Tecnica OE (MVCS)',
    comparisonNote: {
      title: 'CONCILIACION (REV-01 -> OE FINAL)',
      positive: true,
      lines: [
        `- Ahorro por sobrecosto detectado en Cimientos (-9.90 m3), Acero Col. (-205.25 kg) y Eliminacion (-4.91 m3): -S/ 4,030.23 en CD.`,
        `+ Incorporacion obligatoria OE.1.2 Seguridad SST (G.050): +S/ 3,250.00 en CD.`,
        `+ Mejora estructural f'c=175 -> 210 kg/cm2 (14.89 m3, RNE E.060): +S/ 521.15 en CD.`,
        `= Resultado neto en Costo Directo: S/ ${formatMoney(corrFinPreview.directCost)} (ahorro neto S/ ${formatMoney(prelimFin.directCost - corrFinPreview.directCost)} + obra segura y normada).`,
      ],
    },
  });

  await generateCsvs();

  console.log('Documentos Ate Vitarte generados correctamente:');
  console.log(`- Preliminar CD: S/ ${formatMoney(prelimFin.directCost)} | Total c/IGV: S/ ${formatMoney(prelimFin.grandTotal)}`);
  console.log(`- Corregido OE CD: S/ ${formatMoney(corrFin.directCost)} | Total c/IGV: S/ ${formatMoney(corrFin.grandTotal)}`);
  console.log(`- Ahorro neto CD (incluyendo SST G.050 + concreto f'c=210!): S/ ${formatMoney(prelimFin.directCost - corrFin.directCost)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
