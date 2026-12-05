import type { ProjectAuditContext } from './types';

export type NormValidityStatus =
  | 'vigente'
  | 'vigente_con_modificatorias'
  | 'regimen_transitorio'
  | 'derogada'
  | 'no_verificable_sin_consulta_oficial';

export type NormScopeTarget = 'edificacion' | 'habilitacion_urbana' | 'ambos';
export type NormSectorScope = 'privado' | 'publico' | 'ambos';

export interface NormModificationRecord {
  document: string;
  publishedDate: string;
  summary: string;
  officialUrl: string;
}

/**
 * Registro versionado de normativa oficial peruana (Secciones 04, 05 y 06).
 * Solo fuentes oficiales autorizadas (MVCS, SENCICO, SPIJ, El Peruano, Congreso, MTPE, OECE, Contraloría).
 */
export interface OfficialNormVersionRecord {
  id: string;
  code: string;
  officialName: string;
  issuingAuthority: string;
  approvalDocument: string;
  publishedDate: string | null; // ISO YYYY-MM-DD cuando está verificado; null si no se afirma sin fuente
  effectiveDate: string | null;
  modifications: NormModificationRecord[];
  transitionalProvisions: string | null;
  validityStatus: NormValidityStatus;
  scopeTarget: NormScopeTarget;
  sectorScope: NormSectorScope;
  officialUrl: string;
  physicalPdfPages: number | null;
  printedNumberingNote: string | null;
  evidenceSummary: string;
  /** SHA-256 real si el archivo oficial fue verificado localmente; null si aún no fue hasheado */
  documentSha256: string | null;
  lastVerifiedDate: string; // YYYY-MM-DD
}

export const OFFICIAL_NORMATIVE_LIBRARY: Record<string, OfficialNormVersionRecord> = {
  // =========================================================================
  // METRADOS — RESOLUCIÓN DIRECTORAL N.º 073-2010-VIVIENDA/VMCS-DNC
  // =========================================================================
  'MVCS-RD-073-2010': {
    id: 'MVCS-RD-073-2010',
    code: 'Norma Técnica de Metrados (OE.1–OE.7 / HU)',
    officialName: 'Norma Técnica: Metrados para Obras de Edificación y Habilitaciones Urbanas',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS — DNC)',
    approvalDocument: 'Resolución Directoral N.º 073-2010-VIVIENDA/VMCS-DNC',
    publishedDate: '2010-05-18',
    effectiveDate: '2010-05-19',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'ambos',
    sectorScope: 'ambos',
    officialUrl: 'https://spij.minjus.gob.pe/Graficos/Peru/2011/Mayo/18/RD-073-2010-VIVIENDA-VMCS-DNC.pdf',
    physicalPdfPages: 154,
    printedNumberingNote: 'Numeración física del PDF oficial de 154 páginas (incluye OE.1–OE.7 y HU.1–HU.6).',
    evidenceSummary:
      'Uniformiza criterios de medición, nomenclatura y unidades reglamentarias para Obras de Edificación (OE.1–OE.7) y Habilitaciones Urbanas (HU).',
    documentSha256: null, // Se calcula cuando se ingesta el binario local del PDF oficial
    lastVerifiedDate: '2026-12-05',
  },

  // =========================================================================
  // REGLAMENTO NACIONAL DE EDIFICACIONES (RNE) — TÍTULO I Y III
  // =========================================================================
  'RNE-G010': {
    id: 'RNE-G010',
    code: 'RNE G.010',
    officialName: 'Norma G.010 — Consideraciones Básicas',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'D.S. N.º 011-2006-VIVIENDA y modificatorias',
    publishedDate: '2006-05-08',
    effectiveDate: '2006-06-09',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'ambos',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/vivienda/informes-publicaciones/2309793-reglamento-nacional-de-edificaciones-rne',
    physicalPdfPages: null,
    printedNumberingNote: 'Consultar texto vigente publicado en el compendio oficial del RNE (MVCS/SENCICO).',
    evidenceSummary: 'Define objeto, seguridad, funcionalidad, habitabilidad y adecuación al entorno de las edificaciones.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'RNE-G020': {
    id: 'RNE-G020',
    code: 'RNE G.020',
    officialName: 'Norma G.020 — Principios Generales',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'D.S. N.º 011-2006-VIVIENDA',
    publishedDate: '2006-05-08',
    effectiveDate: '2006-06-09',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'ambos',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/vivienda/informes-publicaciones/2309793-reglamento-nacional-de-edificaciones-rne',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary: 'Establece principios de seguridad de las personas, calidad de vida, seguridad jurídica y diseño universal.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'RNE-G030': {
    id: 'RNE-G030',
    code: 'RNE G.030',
    officialName: 'Norma G.030 — Derechos y Responsabilidades',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'D.S. N.º 011-2006-VIVIENDA',
    publishedDate: '2006-05-08',
    effectiveDate: '2006-06-09',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'ambos',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/vivienda/informes-publicaciones/2309793-reglamento-nacional-de-edificaciones-rne',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary:
      'Regula derechos y responsabilidades del propietario, proyectista, residente, supervisor y constructor en el proceso edificatorio.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'RNE-G040': {
    id: 'RNE-G040',
    code: 'RNE G.040',
    officialName: 'Norma G.040 — Definiciones',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'R.M. N.º 029-2021-VIVIENDA (actualización)',
    publishedDate: '2021-01-29',
    effectiveDate: '2021-01-30',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'ambos',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/vivienda/informes-publicaciones/2309793-reglamento-nacional-de-edificaciones-rne',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary: 'Glosario oficial único de términos edificatorios y de habilitación urbana en el Perú.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'RNE-G050': {
    id: 'RNE-G050',
    code: 'RNE G.050',
    officialName: 'Norma G.050 — Seguridad durante la Construcción',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'D.S. N.º 010-2009-VIVIENDA',
    publishedDate: '2009-05-09',
    effectiveDate: '2009-05-10',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'ambos',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/sencico/informes-publicaciones/887225-normas-delreglamento-nacional-deedificaciones-rne',
    physicalPdfPages: null,
    printedNumberingNote: 'Concordada con OE.1.2 (Norma Técnica de Metrados, pág. física 23) y D.S. 011-2019-TR.',
    evidenceSummary:
      'Establece requisitos mínimos de seguridad y salud en obra: Plan de SST, EPI/EPP, protecciones colectivas, señalización y respuesta ante emergencias.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'RNE-E020': {
    id: 'RNE-E020',
    code: 'RNE E.020',
    officialName: 'Norma E.020 — Cargas',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'D.S. N.º 011-2006-VIVIENDA',
    publishedDate: '2006-05-08',
    effectiveDate: '2006-06-09',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'edificacion',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/sencico/informes-publicaciones/887225-normas-delreglamento-nacional-deedificaciones-rne',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary: 'Define cargas muertas, vivas, de viento y combinaciones mínimas de diseño estructural.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'RNE-E030': {
    id: 'RNE-E030',
    code: 'RNE E.030',
    officialName: 'Norma E.030 — Diseño Sismorresistente',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'R.M. N.º 355-2018-VIVIENDA y modificatorias 2026',
    publishedDate: '2018-10-23',
    effectiveDate: '2018-10-24',
    modifications: [
      {
        document: 'R.M. N.º 183-2026-VIVIENDA',
        publishedDate: '2026',
        summary: 'Modificación de la Norma Técnica E.030 Diseño Sismorresistente (verificar fecha de entrada en vigor y régimen transitorio del expediente).',
        officialUrl: 'https://busquedas.elperuano.pe/',
      },
      {
        document: 'R.M. N.º 217-2026-VIVIENDA',
        publishedDate: '2026',
        summary: 'Precisiones y modificación complementaria a la actualización 2026 de la Norma E.030.',
        officialUrl: 'https://www.gob.pe/institucion/vivienda/normas-legales/8219609-217-2026-vivienda',
      },
    ],
    transitionalProvisions:
      'Verificar fecha de presentación del expediente y disposiciones transitorias de la R.M. 183-2026-VIVIENDA y R.M. 217-2026-VIVIENDA antes de emitir conclusión definitiva sobre E.030.',
    validityStatus: 'vigente_con_modificatorias',
    scopeTarget: 'edificacion',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/vivienda/normas-legales/8219609-217-2026-vivienda',
    physicalPdfPages: null,
    printedNumberingNote: 'Historial preservado: R.M. 355-2018-VIVIENDA → R.M. 183-2026-VIVIENDA → R.M. 217-2026-VIVIENDA.',
    evidenceSummary:
      'Establece condiciones mínimas de diseño sismorresistente. Su aplicación exige comprobar la versión vigente a la fecha de trámite del proyecto.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'RNE-E050': {
    id: 'RNE-E050',
    code: 'RNE E.050',
    officialName: 'Norma E.050 — Suelos y Cimentaciones',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'R.M. N.º 406-2018-VIVIENDA',
    publishedDate: '2018-12-03',
    effectiveDate: '2018-12-04',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'edificacion',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/sencico/informes-publicaciones/887225-normas-delreglamento-nacional-deedificaciones-rne',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary: 'Requisitos para Estudios de Mecánica de Suelos (EMS), capacidad portante y cimentaciones.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'RNE-E060': {
    id: 'RNE-E060',
    code: 'RNE E.060',
    officialName: 'Norma E.060 — Concreto Armado',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'D.S. N.º 010-2009-VIVIENDA',
    publishedDate: '2009-05-09',
    effectiveDate: '2009-05-10',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'edificacion',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/sencico/informes-publicaciones/887225-normas-delreglamento-nacional-deedificaciones-rne',
    physicalPdfPages: null,
    printedNumberingNote: 'Concordar resistencia especificada f\'c en planos, especificaciones técnicas y presupuestos.',
    evidenceSummary:
      'Establece requisitos de materiales, resistencia especificada a compresión f\'c, recubrimientos, detallado sísmico y control de concreto armado.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'RNE-E070': {
    id: 'RNE-E070',
    code: 'RNE E.070',
    officialName: 'Norma E.070 — Albañilería',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'D.S. N.º 011-2006-VIVIENDA y modificatorias',
    publishedDate: '2006-05-08',
    effectiveDate: '2006-06-09',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'edificacion',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/sencico/informes-publicaciones/887225-normas-delreglamento-nacional-deedificaciones-rne',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary: 'Requisitos de diseño, materiales, construcción y control de muros de albañilería confinada y armada.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'RNE-E090': {
    id: 'RNE-E090',
    code: 'RNE E.090',
    officialName: 'Norma E.090 — Estructuras Metálicas',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'D.S. N.º 011-2006-VIVIENDA',
    publishedDate: '2006-05-08',
    effectiveDate: '2006-06-09',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'edificacion',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/sencico/informes-publicaciones/887225-normas-delreglamento-nacional-deedificaciones-rne',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary: 'Criterios para diseño, fabricación y montaje de estructuras de acero.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'RNE-A010': {
    id: 'RNE-A010',
    code: 'RNE A.010',
    officialName: 'Norma A.010 — Condiciones Generales de Diseño',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'R.M. N.º 191-2021-VIVIENDA',
    publishedDate: '2021-07-08',
    effectiveDate: '2021-07-09',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'edificacion',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/vivienda/informes-publicaciones/2309793-reglamento-nacional-de-edificaciones-rne',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary: 'Criterios arquitectónicos generales de funcionalidad, seguridad, circulación y ventilación.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'RNE-A020': {
    id: 'RNE-A020',
    code: 'RNE A.020',
    officialName: 'Norma A.020 — Vivienda',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'R.M. N.º 188-2021-VIVIENDA',
    publishedDate: '2021-07-07',
    effectiveDate: '2021-07-08',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'edificacion',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/vivienda/informes-publicaciones/2309793-reglamento-nacional-de-edificaciones-rne',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary: 'Condiciones mínimas de diseño para edificaciones de uso residencial.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'RNE-A120': {
    id: 'RNE-A120',
    code: 'RNE A.120',
    officialName: 'Norma A.120 — Accesibilidad Universal en Edificaciones',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'R.M. N.º 075-2023-VIVIENDA',
    publishedDate: '2023-02-23',
    effectiveDate: '2023-02-24',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'edificacion',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/vivienda/informes-publicaciones/2309793-reglamento-nacional-de-edificaciones-rne',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary: 'Requisitos de accesibilidad universal en edificaciones públicas y privadas.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'RNE-A130': {
    id: 'RNE-A130',
    code: 'RNE A.130',
    officialName: 'Norma A.130 — Requisitos de Seguridad',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'D.S. N.º 011-2006-VIVIENDA y modificatorias',
    publishedDate: '2006-05-08',
    effectiveDate: '2006-06-09',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'edificacion',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/vivienda/informes-publicaciones/2309793-reglamento-nacional-de-edificaciones-rne',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary: 'Sistemas de evacuación, señalización y protección contra incendios en edificaciones.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'RNE-IS010': {
    id: 'RNE-IS010',
    code: 'RNE IS.010',
    officialName: 'Norma IS.010 — Instalaciones Sanitarias para Edificaciones',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'D.S. N.º 011-2006-VIVIENDA y modificatorias',
    publishedDate: '2006-05-08',
    effectiveDate: '2006-06-09',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'edificacion',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/sencico/informes-publicaciones/887225-normas-delreglamento-nacional-deedificaciones-rne',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary: 'Requisitos técnicos para agua fría, agua caliente, desagüe, ventilación y almacenamiento.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'RNE-EM010': {
    id: 'RNE-EM010',
    code: 'RNE EM.010',
    officialName: 'Norma EM.010 — Instalaciones Eléctricas Interiores',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'R.M. N.º 083-2019-VIVIENDA',
    publishedDate: '2019-03-11',
    effectiveDate: '2019-03-12',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'edificacion',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/sencico/informes-publicaciones/887225-normas-delreglamento-nacional-deedificaciones-rne',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary: 'Requisitos para instalaciones eléctricas interiores, iluminación y puesta a tierra en edificaciones.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },

  // =========================================================================
  // LEGISLACIÓN COMPLEMENTARIA (SST, LICENCIAS, CONTRATACIONES PÚBLICAS)
  // =========================================================================
  'LEY-29783': {
    id: 'LEY-29783',
    code: 'Ley N.º 29783',
    officialName: 'Ley de Seguridad y Salud en el Trabajo (y modificatorias)',
    issuingAuthority: 'Congreso de la República del Perú',
    approvalDocument: 'Ley N.º 29783 y Reglamento D.S. N.º 005-2012-TR',
    publishedDate: '2011-08-20',
    effectiveDate: '2011-08-21',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'ambos',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/congreso-de-la-republica/normas-legales/462576-29783',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary: 'Marco general obligatorio de prevención de riesgos laborales aplicable a obras públicas y privadas.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'DS-011-2019-TR': {
    id: 'DS-011-2019-TR',
    code: 'D.S. N.º 011-2019-TR',
    officialName: 'Reglamento de Seguridad y Salud en el Trabajo para el Sector Construcción',
    issuingAuthority: 'Ministerio de Trabajo y Promoción del Empleo (MTPE)',
    approvalDocument: 'Decreto Supremo N.º 011-2019-TR',
    publishedDate: '2019-07-11',
    effectiveDate: '2019-07-12',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'ambos',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/mtpe/normas-legales/284237-011-2019-tr',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary: 'Disposiciones específicas de gestión de SST, plan de seguridad y presupuestos de prevención para construcción.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'DS-029-2019-VIVIENDA': {
    id: 'DS-029-2019-VIVIENDA',
    code: 'D.S. N.º 029-2019-VIVIENDA',
    officialName: 'Reglamento de Licencias de Habilitación Urbana y Licencias de Edificación (Ley 29090)',
    issuingAuthority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS)',
    approvalDocument: 'D.S. N.º 029-2019-VIVIENDA (TUO Ley N.º 29090)',
    publishedDate: '2019-11-06',
    effectiveDate: '2019-11-07',
    modifications: [],
    transitionalProvisions: null,
    validityStatus: 'vigente',
    scopeTarget: 'ambos',
    sectorScope: 'ambos',
    officialUrl: 'https://www.gob.pe/institucion/vivienda/normas-legales/354318-029-2019-vivienda',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary: 'Procedimientos administrativos y requisitos técnicos de licencias de edificación y habilitación urbana.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
  'LEY-32069': {
    id: 'LEY-32069',
    code: 'Ley N.º 32069 y D.S. N.º 009-2025-EF',
    officialName: 'Ley General de Contrataciones Públicas y su Reglamento',
    issuingAuthority: 'OECE / Ministerio de Economía y Finanzas (MEF)',
    approvalDocument: 'Ley N.º 32069 y Reglamento D.S. N.º 009-2025-EF',
    publishedDate: '2024-06-24',
    effectiveDate: '2025-04-22',
    modifications: [],
    transitionalProvisions:
      'Aplica ÚNICAMENTE a contrataciones del sector público según fecha de convocatoria y régimen transitorio respecto a la Ley 30225. NUNCA aplicar automáticamente a obras privadas.',
    validityStatus: 'regimen_transitorio',
    scopeTarget: 'ambos',
    sectorScope: 'publico',
    officialUrl: 'https://www.gob.pe/institucion/oece/colecciones/45029-ley-n-32069-ley-general-de-contrataciones-publicas-y-su-reglamento',
    physicalPdfPages: null,
    printedNumberingNote: null,
    evidenceSummary:
      'Regula expedientes técnicos, metrados, presupuestos y control en contrataciones públicas del Estado peruano.',
    documentSha256: null,
    lastVerifiedDate: '2026-12-05',
  },
};

export interface ApplicabilityDecision {
  applicable: 'si' | 'no' | 'indeterminado';
  reason: string;
  norm: OfficialNormVersionRecord;
}

/**
 * Determina la aplicabilidad real de una norma según naturaleza (pública/privada),
 * tipo de proyecto (edificación/HU) y fecha/régimen transitorio (Secciones 05 y 06).
 */
export function evaluateNormApplicability(
  normId: string,
  context: ProjectAuditContext,
): ApplicabilityDecision | null {
  const norm = OFFICIAL_NORMATIVE_LIBRARY[normId];
  if (!norm) return null;

  if (norm.validityStatus === 'derogada') {
    return {
      applicable: 'no',
      reason: `La norma ${norm.code} se encuentra derogada y no debe aplicarse.`,
      norm,
    };
  }

  if (norm.validityStatus === 'no_verificable_sin_consulta_oficial') {
    return {
      applicable: 'indeterminado',
      reason: `No se pudo confirmar la vigencia oficial de ${norm.code}; conclusión normativa suspendida.`,
      norm,
    };
  }

  // Critical rule (Section 05): Never apply public procurement law to private projects
  if (norm.sectorScope === 'publico') {
    if (context.nature === 'privado') {
      return {
        applicable: 'no',
        reason: `${norm.code} rige exclusivamente contrataciones públicas y no es aplicable a proyectos privados.`,
        norm,
      };
    }
    if (context.nature === 'desconocido') {
      return {
        applicable: 'indeterminado',
        reason: `Naturaleza del proyecto (público/privado) no declarada; no se puede determinar la aplicabilidad de ${norm.code}.`,
        norm,
      };
    }
  }

  // Edificación vs Habilitación Urbana
  if (
    norm.scopeTarget !== 'ambos' &&
    context.category !== 'mixto' &&
    context.category !== 'desconocido' &&
    norm.scopeTarget !== context.category
  ) {
    return {
      applicable: 'no',
      reason: `${norm.code} aplica a ${norm.scopeTarget}, mientras que el proyecto está clasificado como ${context.category}.`,
      norm,
    };
  }

  // Check effective date vs project date if both are valid ISO dates
  if (norm.effectiveDate && /^\d{4}-\d{2}-\d{2}$/.test(context.projectDateIso)) {
    if (context.projectDateIso < norm.effectiveDate) {
      return {
        applicable: 'no',
        reason: `Fecha del proyecto (${context.projectDateIso}) anterior a la entrada en vigor de ${norm.code} (${norm.effectiveDate}).`,
        norm,
      };
    }
  }

  return {
    applicable: 'si',
    reason: norm.transitionalProvisions
      ? `Aplicable sujeto a verificación transitoria: ${norm.transitionalProvisions}`
      : `Vigente y aplicable al ámbito del proyecto (${context.category} / ${context.nature}).`,
    norm,
  };
}

export function isOfficialNormId(normId: string): boolean {
  return Boolean(OFFICIAL_NORMATIVE_LIBRARY[normId]);
}

export function isAuthorizedOfficialUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const allowedPrefixes = [
    'https://www.gob.pe/',
    'https://spij.minjus.gob.pe/',
    'https://busquedas.elperuano.pe/',
  ];
  return allowedPrefixes.some((p) => url.startsWith(p));
}
