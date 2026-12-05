import type {
  CanonicalUnit,
  ExtractedLineItem,
  NormativeComplianceIssue,
  NormativeComplianceReport,
  NormativeReference,
} from '@/types/domain';
import { formatCanonicalUnit } from './units';

export interface MetradosCatalogEntry {
  oeCode: string;
  title: string;
  specialty: 'OE.1 Obras Provisionales y SST' | 'OE.2 Estructuras' | 'OE.3 Arquitectura' | 'OE.4 Sanitarias' | 'OE.5 Eléctricas y Mecánicas';
  allowedUnits: CanonicalUnit[];
  officialUnitLabel: string;
  normaPage: number;
  measurementRule: string;
  keywords: string[];
  mandatory?: boolean;
}

/**
 * Catálogo determinista verificado directamente desde la:
 * "Norma Técnica: Metrados para Obras de Edificación y Habilitaciones Urbanas"
 * (Ministerio de Vivienda, Construcción y Saneamiento — Perú, 154 págs.).
 */
export const METRADOS_OE_CATALOG: MetradosCatalogEntry[] = [
  // OE.1 OBRAS PROVISIONALES, TRABAJOS PRELIMINARES, SEGURIDAD Y SALUD
  {
    oeCode: 'OE.1.1.1.3',
    title: 'Caseta de guardianía',
    specialty: 'OE.1 Obras Provisionales y SST',
    allowedUnits: ['m2', 'und'],
    officialUnitLabel: 'm² (área techada) o Und. (prefabricada)',
    normaPage: 18,
    measurementRule: 'Se mide el área techada u ocupada (m²), o por unidad si es módulo prefabricado integral (Pág. 18–19).',
    keywords: ['caseta', 'guardiania', 'guardian'],
  },
  {
    oeCode: 'OE.1.1.1.7',
    title: 'Cercos provisionales',
    specialty: 'OE.1 Obras Provisionales y SST',
    allowedUnits: ['m2', 'ml'],
    officialUnitLabel: 'm o m²',
    normaPage: 19,
    measurementRule: 'Se mide por longitud neta del cerco (m) o área neta del cerco (m²), incluyendo puertas y elementos complementarios.',
    keywords: ['cerco', 'perimetrico', 'arpillera'],
  },
  {
    oeCode: 'OE.1.1.1.8',
    title: 'Carteles de obra',
    specialty: 'OE.1 Obras Provisionales y SST',
    allowedUnits: ['und'],
    officialUnitLabel: 'Und.',
    normaPage: 19,
    measurementRule: 'Se mide por unidades según dimensiones establecidas en las especificaciones técnicas.',
    keywords: ['cartel', 'obra'],
  },
  {
    oeCode: 'OE.1.1.2.1',
    title: 'Agua para la construcción',
    specialty: 'OE.1 Obras Provisionales y SST',
    allowedUnits: ['glb'],
    officialUnitLabel: 'Glb.',
    normaPage: 19,
    measurementRule: 'Valor global considerando obtención del servicio, almacenamiento y distribución en obra.',
    keywords: ['agua', 'construccion'],
  },
  {
    oeCode: 'OE.1.1.2.2',
    title: 'Desagüe para la construcción',
    specialty: 'OE.1 Obras Provisionales y SST',
    allowedUnits: ['glb'],
    officialUnitLabel: 'Glb.',
    normaPage: 20,
    measurementRule: 'Valor global comprendiendo red y sistema de eliminación de aguas residuales provisionales.',
    keywords: ['desague', 'construccion'],
  },
  {
    oeCode: 'OE.1.1.2.3',
    title: 'Energía eléctrica provisional',
    specialty: 'OE.1 Obras Provisionales y SST',
    allowedUnits: ['glb'],
    officialUnitLabel: 'Glb.',
    normaPage: 20,
    measurementRule: 'Valor global comprendiendo conexión, instalación, consumo y mantenimiento provisional.',
    keywords: ['energia', 'electrica', 'provisional'],
  },
  {
    oeCode: 'OE.1.1.3.1',
    title: 'Limpieza del terreno',
    specialty: 'OE.1 Obras Provisionales y SST',
    allowedUnits: ['m2', 'm3'],
    officialUnitLabel: 'm² (maleza) o m³ (elementos sueltos)',
    normaPage: 20,
    measurementRule: 'Eliminación de basura/elementos sueltos en m³ y maleza/arbustos superficiales en m².',
    keywords: ['limpieza', 'terreno', 'desbroce'],
  },
  {
    oeCode: 'OE.1.1.7',
    title: 'Movilización de campamento, maquinaria y herramientas',
    specialty: 'OE.1 Obras Provisionales y SST',
    allowedUnits: ['glb'],
    officialUnitLabel: 'Glb.',
    normaPage: 22,
    measurementRule: 'Traslado de equipo, materiales, campamento y herramientas al inicio y fin de obra en global (Glb.).',
    keywords: ['movilizacion', 'transporte', 'materiales', 'maquinaria', 'equipo'],
  },
  {
    oeCode: 'OE.1.1.9.1',
    title: 'Trazo, niveles y replanteo preliminar',
    specialty: 'OE.1 Obras Provisionales y SST',
    allowedUnits: ['m2', 'glb'],
    officialUnitLabel: 'm² (preliminar) o Glb. (durante proceso)',
    normaPage: 22,
    measurementRule: 'Se mide el área del terreno ocupada por el trazo en primera planta (m²); replanteo en proceso en m² o Glb. (Pág. 22–23).',
    keywords: ['trazo', 'niveles', 'replanteo'],
  },
  {
    oeCode: 'OE.1.2',
    title: 'Seguridad y Salud en el Trabajo (PSST — Norma G.050)',
    specialty: 'OE.1 Obras Provisionales y SST',
    allowedUnits: ['glb', 'und'],
    officialUnitLabel: 'Glb. (PSST/EPC/Señalización) y Und. (EPI)',
    normaPage: 23,
    measurementRule: 'OBLIGATORIA en todo expediente técnico de edificación en concordancia con la Norma RNE G.050 (Págs. 23–25).',
    keywords: ['seguridad', 'salud', 'psst', 'epi', 'epc', 'proteccion', 'g.050', 'g050'],
    mandatory: true,
  },

  // OE.2 ESTRUCTURAS
  {
    oeCode: 'OE.2.1.2.1',
    title: 'Excavaciones simples / zanjas',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['m3'],
    officialUnitLabel: 'm³',
    normaPage: 26,
    measurementRule: 'Volumen geométrico en sitio (largo × ancho × altura desde fondo de cimentación hasta terreno natural), sin esponjamiento.',
    keywords: ['excavacion', 'excavaciones', 'zanja', 'zanjas'],
  },
  {
    oeCode: 'OE.2.1.4.1',
    title: 'Relleno con material propio',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['m3'],
    officialUnitLabel: 'm³',
    normaPage: 27,
    measurementRule: 'Volumen compactado igual al volumen de excavación menos el volumen ocupado por el cimiento o elemento enterrado.',
    keywords: ['relleno', 'material', 'propio', 'prestamo'],
  },
  {
    oeCode: 'OE.2.1.5',
    title: 'Nivelación interior y apisonado',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['m2'],
    officialUnitLabel: 'm²',
    normaPage: 27,
    measurementRule: 'Área efectiva comprendida entre elementos de fundación o sobrecimientos (Pág. 27–28).',
    keywords: ['nivelacion', 'interior', 'apisonado'],
  },
  {
    oeCode: 'OE.2.1.6',
    title: 'Eliminación de material excedente',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['m3'],
    officialUnitLabel: 'm³',
    normaPage: 28,
    measurementRule: 'Volumen excavado menos relleno propio necesario, afectado por factor de esponjamiento según tabla oficial (1.15–1.35 en suelos comunes).',
    keywords: ['eliminacion', 'material', 'excedente', 'desmonte'],
  },
  {
    oeCode: 'OE.2.2.1',
    title: 'Cimientos corridos',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['m3'],
    officialUnitLabel: 'm³',
    normaPage: 29,
    measurementRule: 'Suma del volumen de cada tramo; en tramos que se cruzan se mide la intersección una sola vez.',
    keywords: ['cimiento', 'cimientos', 'corrido', 'corridos'],
  },
  {
    oeCode: 'OE.2.2.6.1',
    title: 'Sobrecimientos — Concreto',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['m3'],
    officialUnitLabel: 'm³',
    normaPage: 31,
    measurementRule: 'Suma de volúmenes de cada tramo sin duplicar intersecciones ni incluir el volumen de base de columnas.',
    keywords: ['concreto', 'sobrecimiento', 'sobrecimientos'],
  },
  {
    oeCode: 'OE.2.2.6.2',
    title: 'Sobrecimientos — Encofrado y desencofrado',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['m2'],
    officialUnitLabel: 'm²',
    normaPage: 31,
    measurementRule: 'Suma de áreas por cara en contacto efectivo con el concreto del sobrecimiento.',
    keywords: ['encofrado', 'sobrecimiento', 'sobrecimientos'],
  },
  {
    oeCode: 'OE.2.2.9',
    title: 'Falsopiso',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['m2'],
    officialUnitLabel: 'm²',
    normaPage: 32,
    measurementRule: 'Superficie comprendida entre caras interiores de muros o sobrecimientos sin revestir.',
    keywords: ['falsopiso', 'falso', 'piso'],
  },
  {
    oeCode: 'OE.2.3.7.1',
    title: 'Columnas — Concreto',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['m3'],
    officialUnitLabel: 'm³',
    normaPage: 36,
    measurementRule: 'Volumen de todas las columnas desde cara superior de cimentación (sin sobrecimiento) hasta cara superior de entrepiso.',
    keywords: ['concreto', 'columna', 'columnas', 'placas'],
  },
  {
    oeCode: 'OE.2.3.7.2',
    title: 'Columnas — Encofrado y desencofrado',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['m2'],
    officialUnitLabel: 'm²',
    normaPage: 36,
    measurementRule: 'Área efectiva en contacto con el concreto; las caras empotradas en muros deben descontarse (Pág. 36–37).',
    keywords: ['encofrado', 'columna', 'columnas'],
  },
  {
    oeCode: 'OE.2.3.7.3',
    title: 'Columnas — Armadura de acero',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['kg'],
    officialUnitLabel: 'kg',
    normaPage: 37,
    measurementRule: 'Peso neto en kg según longitudes de planos (incluye ganchos, dobleces y traslapes; sin desperdicios ni alambre).',
    keywords: ['acero', 'fierro', 'armadura', 'columna', 'columnas'],
  },
  {
    oeCode: 'OE.2.3.8.1',
    title: 'Vigas — Concreto',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['m3'],
    officialUnitLabel: 'm³',
    normaPage: 37,
    measurementRule: 'Longitud medida entre caras de columnas; en encuentros de losa con viga la altura incluye el espesor empotrado de la losa.',
    keywords: ['concreto', 'viga', 'vigas'],
  },
  {
    oeCode: 'OE.2.3.8.2',
    title: 'Vigas — Encofrado y desencofrado',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['m2'],
    officialUnitLabel: 'm²',
    normaPage: 37,
    measurementRule: 'Superficie de contacto efectivo con el concreto (fondo y costados libres de cada viga).',
    keywords: ['encofrado', 'viga', 'vigas'],
  },
  {
    oeCode: 'OE.2.3.8.3',
    title: 'Vigas — Armadura de acero',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['kg'],
    officialUnitLabel: 'kg',
    normaPage: 37,
    measurementRule: 'Peso neto en kg incluyendo longitudes empotradas en apoyos y ganchos; desperdicios van en el APU.',
    keywords: ['acero', 'fierro', 'armadura', 'viga', 'vigas'],
  },
  {
    oeCode: 'OE.2.3.9.2.1',
    title: 'Losas aligeradas convencionales — Concreto',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['m3'],
    officialUnitLabel: 'm³',
    normaPage: 38,
    measurementRule: 'Volumen total de losa como maciza menos el volumen ocupado por los ladrillos huecos (≈ 0.0875 m³/m² en losa e=20 cm).',
    keywords: ['concreto', 'losa', 'losas', 'aligerada', 'aligeradas'],
  },
  {
    oeCode: 'OE.2.3.9.2.2',
    title: 'Losas aligeradas convencionales — Encofrado',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['m2'],
    officialUnitLabel: 'm²',
    normaPage: 38,
    measurementRule: 'Área total de la losa como si fuera maciza (incluye superficie de ladrillo hueco), descontando vacíos.',
    keywords: ['encofrado', 'losa', 'losas', 'aligerada', 'aliger'],
  },
  {
    oeCode: 'OE.2.3.9.2.3',
    title: 'Losas aligeradas convencionales — Armadura de acero',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['kg'],
    officialUnitLabel: 'kg',
    normaPage: 38,
    measurementRule: 'Peso neto de viguetas, bastones empotrados en apoyos y acero de temperatura en kg.',
    keywords: ['acero', 'fierro', 'armadura', 'losa', 'aligerada'],
  },
  {
    oeCode: 'OE.2.3.9.2.4',
    title: 'Losas aligeradas — Ladrillos o bloques huecos',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['und'],
    officialUnitLabel: 'Und.',
    normaPage: 38,
    measurementRule: 'Cantidad neta de unidades (≈ 8.33 und/m² en ladrillo 15×30×30) sin considerar desperdicios (van en el APU).',
    keywords: ['ladrillo', 'hueco', 'bloque', 'aliger', 'techo'],
  },
  {
    oeCode: 'OE.2.3.10.1',
    title: 'Escaleras — Concreto',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['m3'],
    officialUnitLabel: 'm³',
    normaPage: 40,
    measurementRule: 'Suma de volúmenes de tramos en pendiente y losas de descanso (Pág. 40–41).',
    keywords: ['concreto', 'escalera', 'escaleras'],
  },
  {
    oeCode: 'OE.2.3.10.2',
    title: 'Escaleras — Encofrado y desencofrado',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['m2'],
    officialUnitLabel: 'm²',
    normaPage: 41,
    measurementRule: 'Área de fondo en pendiente, descansos, costados, contrapasos y frisos.',
    keywords: ['encofrado', 'escalera', 'escaleras'],
  },
  {
    oeCode: 'OE.2.3.10.3',
    title: 'Escaleras — Armadura de acero',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['kg'],
    officialUnitLabel: 'kg',
    normaPage: 41,
    measurementRule: 'Peso neto en kg de armadura en tramos, descansos y anclajes.',
    keywords: ['acero', 'fierro', 'armadura', 'escalera', 'escaleras'],
  },
  {
    oeCode: 'OE.2.6.1',
    title: 'Juntas (dilatación, expansión, contracción)',
    specialty: 'OE.2 Estructuras',
    allowedUnits: ['ml'],
    officialUnitLabel: 'm',
    normaPage: 48,
    measurementRule: 'Se computa por metro lineal (m) según planos y especificaciones. Código oficial OE.2.6.1 (no OE.2.4).',
    keywords: ['junta', 'juntas', 'dilatacion', 'sismica'],
  },

  // OE.3 ARQUITECTURA
  {
    oeCode: 'OE.3.1.1',
    title: 'Muros de ladrillo King Kong de arcilla',
    specialty: 'OE.3 Arquitectura',
    allowedUnits: ['m2'],
    officialUnitLabel: 'm²',
    normaPage: 49,
    measurementRule: 'Área neta descontando vanos de puertas, ventanas y mamparas.',
    keywords: ['muro', 'ladrillo', 'king', 'kong', 'albanileria'],
  },
  {
    oeCode: 'OE.3.2.2',
    title: 'Tarrajeo en interiores / frotachado',
    specialty: 'OE.3 Arquitectura',
    allowedUnits: ['m2'],
    officialUnitLabel: 'm²',
    normaPage: 51,
    measurementRule: 'Áreas netas a vestir o revocar descontando vanos y aberturas.',
    keywords: ['tarrajeo', 'frotachado', 'revoque', 'muros'],
  },
  {
    oeCode: 'OE.3.4.2.20',
    title: 'Pisos de porcelanato',
    specialty: 'OE.3 Arquitectura',
    allowedUnits: ['m2'],
    officialUnitLabel: 'm²',
    normaPage: 61,
    measurementRule: 'Área neta entre muros sin revestir; no se descuentan columnas o huecos menores a 0.25 m².',
    keywords: ['porcelanato', 'piso', 'pisos'],
  },
  {
    oeCode: 'OE.3.4.2.21',
    title: 'Pisos cerámicos',
    specialty: 'OE.3 Arquitectura',
    allowedUnits: ['m2'],
    officialUnitLabel: 'm²',
    normaPage: 61,
    measurementRule: 'Área neta entre muros sin revestir; partidas separadas según calidad y formato.',
    keywords: ['ceramico', 'ceramica', 'piso', 'antideslizante'],
  },
  {
    oeCode: 'OE.3.6.4',
    title: 'Coberturas — Material impermeabilizante',
    specialty: 'OE.3 Arquitectura',
    allowedUnits: ['m2'],
    officialUnitLabel: 'm²',
    normaPage: 64,
    measurementRule: 'Área neta efectivamente cubierta (m²) sin descontar vacíos menores de 0.50 m². No se metra en galones.',
    keywords: ['impermeabilizante', 'elastomerico', 'azotea', 'cobertura'],
  },
  {
    oeCode: 'OE.3.7.1',
    title: 'Carpintería de madera — Puertas',
    specialty: 'OE.3 Arquitectura',
    allowedUnits: ['und', 'm2'],
    officialUnitLabel: 'Und. o m²',
    normaPage: 65,
    measurementRule: 'Se cuenta por piezas iguales en espesor, dimensiones y características (incluye marco, hoja y cerrajería).',
    keywords: ['puerta', 'puertas', 'madera', 'cedro', 'contraplacada'],
  },
  {
    oeCode: 'OE.3.8.4',
    title: 'Carpintería metálica — Ventanas de aluminio',
    specialty: 'OE.3 Arquitectura',
    allowedUnits: ['m2', 'und'],
    officialUnitLabel: 'm² o Und.',
    normaPage: 69,
    measurementRule: 'Suma de áreas (m²) cuando son de diseño similar o por piezas (Und.) según características.',
    keywords: ['ventana', 'ventanas', 'aluminio'],
  },
  {
    oeCode: 'OE.3.11.1',
    title: 'Pintura de cielos rasos, vigas, columnas y paredes',
    specialty: 'OE.3 Arquitectura',
    allowedUnits: ['m2'],
    officialUnitLabel: 'm²',
    normaPage: 75,
    measurementRule: 'Áreas netas a pintar (m²) concordantes con revoques; el rendimiento de galones pertenece al APU (Pág. 75–76).',
    keywords: ['pintura', 'latex', 'satinado', 'oleo'],
  },

  // OE.4 SANITARIAS Y OE.5 ELÉCTRICAS / MECÁNICAS
  {
    oeCode: 'OE.4.2.6',
    title: 'Almacenamiento de agua (cisterna / tanque prefabricado)',
    specialty: 'OE.4 Sanitarias',
    allowedUnits: ['glb', 'und'],
    officialUnitLabel: 'Glb. o Und.',
    normaPage: 81,
    measurementRule: 'Depósitos prefabricados (HDPE/polietileno) incluyendo accesorios y controles de nivel; obras civiles van aparte.',
    keywords: ['cisterna', 'tanque', 'prefabricada', 'almacenamiento'],
  },
  {
    oeCode: 'OE.5.5.1',
    title: 'Artefactos de iluminación — Lámparas / luminarias',
    specialty: 'OE.5 Eléctricas y Mecánicas',
    allowedUnits: ['und'],
    officialUnitLabel: 'Und.',
    normaPage: 93,
    measurementRule: 'Cantidad de unidades por cada tipo indicando potencia y características.',
    keywords: ['luminaria', 'luminarias', 'lampara', 'led', 'panel'],
  },
  {
    oeCode: 'OE.5.6.1',
    title: 'Equipos eléctricos y mecánicos — Bomba para agua',
    specialty: 'OE.5 Eléctricas y Mecánicas',
    allowedUnits: ['und'],
    officialUnitLabel: 'Und.',
    normaPage: 93,
    measurementRule: 'Cada equipo suministrado, instalado y probado en funcionamiento (Und.).',
    keywords: ['electrobomba', 'bomba', 'bombeo', 'hidroneumatico'],
  },
];

function normalizeSearch(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9.\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Encuentra la partida oficial OE.* de la Norma Técnica de Metrados que mejor corresponde
 * a una partida del expediente usando tokens discriminantes (material + elemento).
 */
export function matchNormaCatalogEntry(
  itemName: string,
  itemCode?: string,
): MetradosCatalogEntry | null {
  if (itemCode) {
    const cleanCode = itemCode.trim().toUpperCase();
    if (cleanCode.startsWith('OE.')) {
      const direct = METRADOS_OE_CATALOG.find((e) => e.oeCode === cleanCode);
      if (direct) return direct;
    }
  }

  const norm = normalizeSearch(itemName);
  const tokens = new Set(norm.split(' ').filter((t) => t.length >= 2));

  // Discriminating groups to avoid confusing "Concreto en columnas" vs "Acero en columnas" vs "Encofrado en columnas"
  const isConcrete = tokens.has('concreto') || norm.includes("f c");
  const isFormwork = tokens.has('encofrado') || tokens.has('desencofrado');
  const isSteel = tokens.has('acero') || tokens.has('fierro') || tokens.has('armadura');

  let best: { entry: MetradosCatalogEntry; score: number } | null = null;

  for (const entry of METRADOS_OE_CATALOG) {
    const entryNorm = normalizeSearch(entry.title);
    const entryIsConcrete = entryNorm.includes('concreto') && !entryNorm.includes('encofrado');
    const entryIsFormwork = entryNorm.includes('encofrado');
    const entryIsSteel = entryNorm.includes('acero') || entryNorm.includes('armadura');

    if (isConcrete && (entryIsFormwork || entryIsSteel)) continue;
    if (isFormwork && (entryIsConcrete || entryIsSteel)) continue;
    if (isSteel && (entryIsConcrete || entryIsFormwork)) continue;

    let hits = 0;
    for (const kw of entry.keywords) {
      if (norm.includes(kw)) hits++;
    }
    if (hits === 0) continue;

    // Require strong match (>=2 keywords, or 1 highly specific keyword like falsopiso/pintura/porcelanato/cisterna/junta)
    const specificSingles = new Set([
      'falsopiso',
      'pintura',
      'porcelanato',
      'ceramico',
      'impermeabilizante',
      'cisterna',
      'electrobomba',
      'tarrajeo',
      'junta',
      'juntas',
      'luminaria',
      'luminarias',
      'puerta',
      'puertas',
      'ventana',
      'ventanas',
      'excavacion',
      'excavaciones',
      'caseta',
      'cerco',
    ]);
    const hasSpecificSingle = entry.keywords.some((kw) => specificSingles.has(kw) && norm.includes(kw));
    if (hits < 2 && !hasSpecificSingle) continue;

    const score = hits * 10 + (hasSpecificSingle ? 4 : 0) - Math.abs(entry.keywords.length - hits);
    if (!best || score > best.score) {
      best = { entry, score };
    }
  }

  return best?.entry ?? null;
}

export function buildNormativeRefForCatalogEntry(entry: MetradosCatalogEntry): NormativeReference {
  return {
    id: `MVCS-${entry.oeCode}`,
    code: `${entry.oeCode} — ${entry.title} (Norma Técnica de Metrados, Pág. ${entry.normaPage})`,
    title: `${entry.specialty} · Unidad reglamentaria: ${entry.officialUnitLabel}`,
    authority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS — Perú)',
    scopeSummary: entry.measurementRule,
    verificationNote: `Contrastar con los planos vigentes y el expediente contractual. Fuente: Norma Técnica de Metrados OE, Pág. ${entry.normaPage}.`,
    url: 'https://www.gob.pe/vivienda',
  };
}

function extractConcreteFc(text: string): number | null {
  const m = text.match(/f\s*['’]?\s*c\s*=?\s*(\d{3})\s*kg/i);
  if (!m) return null;
  const val = Number(m[1]);
  return Number.isFinite(val) ? val : null;
}

/**
 * Ejecuta la auditoría normativa integral frente a la Norma Técnica de Metrados (MVCS)
 * y criterios básicos de consistencia física de obra (RNE E.060 / G.050).
 */
export function evaluateMetradosCompliance(
  specItems: ExtractedLineItem[],
  budgetItems: ExtractedLineItem[],
): NormativeComplianceReport {
  const issues: NormativeComplianceIssue[] = [];
  const allItems = [...specItems, ...budgetItems];
  let checkedItems = 0;
  let unitCompliantCount = 0;

  // 1. Validate units & OE code alignment on every matched catalog item
  const seenUnitAlerts = new Set<string>();
  const seenCodeAlerts = new Set<string>();

  for (const item of allItems) {
    const entry = matchNormaCatalogEntry(item.name, item.code);
    if (!entry) continue;
    checkedItems++;

    if (entry.allowedUnits.includes(item.unitCanonical)) {
      unitCompliantCount++;
    } else {
      const key = `${entry.oeCode}-${item.unitRaw}-${item.source.documentRole}`;
      if (!seenUnitAlerts.has(key)) {
        seenUnitAlerts.add(key);
        issues.push({
          id: `norm-unit-${issues.length + 1}`,
          severity: 'critica',
          oeCode: entry.oeCode,
          normaPage: entry.normaPage,
          title: `Unidad fuera de norma en "${item.name}" (${formatCanonicalUnit(item.unitCanonical, item.unitRaw)})`,
          detail: `En ${item.source.documentRole === 'presupuesto' ? 'Presupuesto' : 'Especificaciones'} figura en "${item.unitRaw}", pero la Norma Técnica de Metrados (${entry.oeCode}, Pág. ${entry.normaPage}) establece "${entry.officialUnitLabel}".`,
          recommendation: `Homogeneizar la unidad a ${entry.officialUnitLabel} y respaldar cualquier rendimiento comercial dentro del Análisis de Precio Unitario (APU).`,
          relatedItemName: item.name,
        });
      }
    }

    // Specific coding collision check: Juntas coded as 2.4.x instead of OE.2.6.1
    if (entry.oeCode === 'OE.2.6.1' && item.code && /^2\.4\b/.test(item.code.trim())) {
      if (!seenCodeAlerts.has('juntas-24')) {
        seenCodeAlerts.add('juntas-24');
        issues.push({
          id: `norm-code-${issues.length + 1}`,
          severity: 'alerta',
          oeCode: 'OE.2.6.1',
          normaPage: 48,
          title: `Codificación desalineada en "${item.name}" (código ${item.code})`,
          detail: `La partida utiliza el código ${item.code}, pero en la Norma Técnica el capítulo OE.2.4 corresponde a Estructuras Metálicas (Pág. 44). Las Juntas corresponden a OE.2.6.1 (Pág. 48).`,
          recommendation: 'Alinear el presupuesto a la codificación oficial OE.2.6.1 para evitar observaciones en licitación o supervisión.',
          relatedItemName: item.name,
        });
      }
    }
  }

  // 2. Mandatory check: OE.1.2 Seguridad y Salud en el Trabajo (Norma G.050, Pág. 23)
  const hasBuildingWorks = allItems.some((it) => {
    const n = normalizeSearch(it.name);
    return (
      n.includes('concreto') ||
      n.includes('excavacion') ||
      n.includes('cimento') ||
      n.includes('cimiento') ||
      n.includes('caseta') ||
      n.includes('trazo')
    );
  });
  const hasSafetyInBudget = budgetItems.some((it) => {
    const n = normalizeSearch(`${it.code ?? ''} ${it.name}`);
    return (
      n.includes('seguridad') ||
      n.includes('psst') ||
      n.includes('g.050') ||
      n.includes('proteccion individual') ||
      n.includes('oe.1.2') ||
      /^1\.2\b/.test((it.code ?? '').trim())
    );
  });

  if (hasBuildingWorks && !hasSafetyInBudget) {
    issues.push({
      id: `norm-sst-${issues.length + 1}`,
      severity: 'critica',
      oeCode: 'OE.1.2',
      normaPage: 23,
      title: 'Omisión obligatoria de Seguridad y Salud en el Trabajo en Presupuesto',
      detail:
        'El presupuesto de obra no incluye subpartidas de Seguridad y Salud (Plan PSST, EPI, EPC, señalización ni recursos de emergencia). La Norma Técnica (OE.1.2, Pág. 23) exige incluirlas obligatoriamente en todo expediente técnico de edificación conforme a RNE G.050.',
      recommendation:
        'Incorporar el capítulo OE.1.2 (OE.1.2.1 Plan PSST, EPI, EPC, Señalización, Capacitación y OE.1.2.2 Respuesta ante Emergencias) antes de aprobar el presupuesto.',
    });
  }

  // 3. Structural concrete strength downgrade check (Spec f'c vs Budget f'c — RNE E.060)
  for (const spec of specItems) {
    const specFc = extractConcreteFc(`${spec.name} ${spec.description ?? ''}`);
    if (!specFc) continue;
    const matchBud = budgetItems.find(
      (b) =>
        (spec.code && b.code && spec.code.trim() === b.code.trim()) ||
        normalizeSearch(b.name).includes(normalizeSearch(spec.name).split(' ').slice(0, 3).join(' ')),
    );
    if (!matchBud) continue;
    const budFc = extractConcreteFc(`${matchBud.name} ${matchBud.description ?? ''}`);
    if (budFc !== null && budFc < specFc) {
      issues.push({
        id: `norm-fc-${issues.length + 1}`,
        severity: 'critica',
        oeCode: 'RNE E.060',
        normaPage: 32,
        title: `Reducción de resistencia de concreto en "${spec.name}" (f'c=${specFc} → ${budFc} kg/cm²)`,
        detail: `La especificación exige concreto f'c=${specFc} kg/cm², mientras que el presupuesto cotiza f'c=${budFc} kg/cm². La Norma Técnica (OE.2.3, Pág. 32) y RNE E.060 exigen respetar estrictamente la resistencia estructural f'c especificada en planos.`,
        recommendation: `Corregir el presupuesto y los APU a f'c=${specFc} kg/cm² antes de iniciar compras o vaciado en obra.`,
        relatedItemName: spec.name,
      });
    }
  }

  // 4. Physical consistency check: Earthworks bulking factor (OE.2.1.6, Pág. 28)
  const excBud = budgetItems.find((i) => normalizeSearch(i.name).includes('excavacion'));
  const fillBud = budgetItems.find((i) => normalizeSearch(i.name).includes('relleno'));
  const dispBud = budgetItems.find((i) => normalizeSearch(i.name).includes('eliminacion'));

  if (excBud && fillBud && dispBud && excBud.quantity > fillBud.quantity) {
    const netExc = excBud.quantity - fillBud.quantity;
    const impliedBulking = dispBud.quantity / netExc;
    if (impliedBulking > 1.38) {
      issues.push({
        id: `norm-bulking-${issues.length + 1}`,
        severity: 'alerta',
        oeCode: 'OE.2.1.6',
        normaPage: 28,
        title: `Factor de esponjamiento elevado en eliminación (${impliedBulking.toFixed(2)})`,
        detail: `Con excavación (${excBud.quantity} m³), relleno (${fillBud.quantity} m³) y eliminación (${dispBud.quantity} m³), el esponjamiento implícito es ${impliedBulking.toFixed(2)}. La tabla de la Norma (Pág. 28) indica 1.15–1.35 para arena/grava/mezcla; valores >1.40 corresponden a roca volada.`,
        recommendation:
          'Sustentar técnicamente el tipo de suelo según la tabla de esponjamiento (Pág. 28) o recalcular el volumen de eliminación (con factor 1.25 sería ' +
          `${(netExc * 1.25).toFixed(2)} m³).`,
        relatedItemName: dispBud.name,
      });
    }
  }

  // 5. Physical consistency check: Hollow brick density in ribbed slab (OE.2.3.9.2.4, Pág. 38)
  const slabForm = budgetItems.find(
    (i) => normalizeSearch(i.name).includes('encofrado') && normalizeSearch(i.name).includes('losa'),
  );
  const slabBricks = budgetItems.find(
    (i) => normalizeSearch(i.name).includes('ladrillo') && normalizeSearch(i.name).includes('hueco'),
  );
  if (slabForm && slabBricks && slabForm.quantity > 0) {
    const ratio = slabBricks.quantity / slabForm.quantity;
    if (ratio >= 8.0 && ratio <= 8.65) {
      issues.push({
        id: `norm-bricks-ok-${issues.length + 1}`,
        severity: 'conforme',
        oeCode: 'OE.2.3.9.2.4',
        normaPage: 38,
        title: `Ratio neto de ladrillo hueco en losa aligerada conforme (${ratio.toFixed(2)} und/m²)`,
        detail: `Para ${slabForm.quantity} m² de encofrado y ${slabBricks.quantity} und de ladrillo 15×30×30, la densidad resulta ${ratio.toFixed(2)} und/m² (teórico neto 8.33 und/m² sin desperdicio, conforme a Pág. 38).`,
        recommendation: 'Correcto: mantener el porcentaje de desperdicio únicamente dentro del Análisis de Precio Unitario (APU).',
        relatedItemName: slabBricks.name,
      });
    } else {
      issues.push({
        id: `norm-bricks-warn-${issues.length + 1}`,
        severity: 'alerta',
        oeCode: 'OE.2.3.9.2.4',
        normaPage: 38,
        title: `Ratio atípico de ladrillo hueco en losa (${ratio.toFixed(2)} und/m²)`,
        detail: `Para una losa aligerada convencional de ladrillo 30×30 cm (OE.2.3.9.2.4, Pág. 38), el ratio neto esperado es ~8.33 und/m² sin incluir desperdicios.`,
        recommendation: 'Verificar si se incluyó desperdicio en el metrado (la Norma indica incluirlo solo en el APU) o si existen ensanches/macizados.',
        relatedItemName: slabBricks.name,
      });
    }
  }

  // 6. Missing or zero unit prices in budget
  const zeroPriceItems = budgetItems.filter((b) => b.unitPrice === undefined || b.unitPrice <= 0);
  if (budgetItems.length > 0 && zeroPriceItems.length > 0) {
    issues.push({
      id: `norm-pu-${issues.length + 1}`,
      severity: zeroPriceItems.length === budgetItems.length ? 'critica' : 'alerta',
      oeCode: 'EXP-PU',
      normaPage: 5,
      title: `${zeroPriceItems.length} partida(s) del presupuesto sin precio unitario`,
      detail:
        zeroPriceItems.length === budgetItems.length
          ? 'Todas las partidas del presupuesto tienen precio unitario S/ 0.00 o vacío, impidiendo cuantificar el impacto económico.'
          : `Faltan precios unitarios válidos en ${zeroPriceItems.length} partida(s) (${zeroPriceItems
              .slice(0, 3)
              .map((z) => z.name)
              .join(', ')}).`,
      recommendation: 'Completar los Análisis de Precios Unitarios (APU) vigentes antes de cerrar el valor referencial del expediente.',
    });
  }

  // Compute compliance score (0..100)
  const unitScore = checkedItems > 0 ? (unitCompliantCount / checkedItems) * 100 : 100;
  const criticalCount = issues.filter((i) => i.severity === 'critica').length;
  const alertCount = issues.filter((i) => i.severity === 'alerta').length;
  const complianceScore = Math.max(
    0,
    Math.min(100, Math.round(unitScore - criticalCount * 12 - alertCount * 5)),
  );

  return {
    normaTitle: 'Norma Técnica: Metrados para Obras de Edificación y Habilitaciones Urbanas (MVCS — Perú)',
    checkedItems,
    unitCompliantCount,
    complianceScore,
    issues,
  };
}
