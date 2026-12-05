import type { NormativeReference, ShieldQuestionnaire } from '@/types/domain';

/**
 * Catálogo de referencias orientativas al Reglamento Nacional de Edificaciones (RNE - MVCS, Perú).
 * Regla de rigor (Sección 10): no inventar artículos específicos sin verificación del texto oficial;
 * citar únicamente el alcance verificable de cada norma y recomendar confirmación con un especialista.
 */
export const VERIFIED_NORMATIVE_SOURCES: Record<string, NormativeReference> = {
  'RNE-E070': {
    id: 'RNE-E070',
    code: 'RNE Norma E.070 — Albañilería',
    title: 'Requisitos de diseño, construcción, control e inspección en muros de albañilería',
    authority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS — Perú)',
    scopeSummary:
      'Establece los requisitos mínimos para análisis, diseño, materiales, construcción y control de calidad de edificaciones de albañilería confinada y armada.',
    verificationNote:
      'Referencia orientativa general. Verificar versión vigente y pertinencia de capítulos específicos con un ingeniero civil colegiado.',
    url: 'https://www.gob.pe/vivienda',
  },
  'RNE-E060': {
    id: 'RNE-E060',
    code: 'RNE Norma E.060 — Concreto Armado',
    title: 'Requisitos de diseño, durabilidad, recubrimientos y evaluación en concreto armado',
    authority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS — Perú)',
    scopeSummary:
      'Define exigencias para elementos de concreto armado (columnas, vigas, losas), durabilidad frente a corrosión de armaduras, recubrimientos y evaluación estructural.',
    verificationNote:
      'Referencia orientativa general. Confirmar vigencia y criterios aplicables mediante evaluación profesional en sitio.',
    url: 'https://www.gob.pe/vivienda',
  },
  'RNE-E030': {
    id: 'RNE-E030',
    code: 'RNE Norma E.030 — Diseño Sismorresistente',
    title: 'Condiciones mínimas para comportamiento sísmico y evaluación post-evento',
    authority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS — Perú)',
    scopeSummary:
      'Establece principios de diseño sismorresistente para proteger vidas y asegurar la continuidad y desempeño estructural frente a sismos.',
    verificationNote:
      'Referencia orientativa general. Ante grietas aparecidas tras un sismo, se requiere inspección técnica presencial.',
    url: 'https://www.gob.pe/vivienda',
  },
  'RNE-E080': {
    id: 'RNE-E080',
    code: 'RNE Norma E.080 — Diseño y Construcción con Tierra Reforzada',
    title: 'Lineamientos técnicos para edificaciones existentes o nuevas de adobe y tierra',
    authority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS — Perú)',
    scopeSummary:
      'Contiene criterios técnicos de reforzamiento, protección contra humedad y seguridad en muros de tierra o adobe.',
    verificationNote:
      'Referencia orientativa general. Edificaciones de adobe con fisuras o humedad requieren evaluación presencial prioritaria.',
    url: 'https://www.gob.pe/vivienda',
  },
  'RNE-GE040': {
    id: 'RNE-GE040',
    code: 'RNE Norma GE.040 — Uso y Mantenimiento',
    title: 'Obligaciones de mantenimiento, inspección periódica y conservación de edificaciones',
    authority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS — Perú)',
    scopeSummary:
      'Establece responsabilidades sobre el uso adecuado, conservación, registro de reparaciones y mantenimiento preventivo de edificaciones.',
    verificationNote:
      'Referencia orientativa general. Verificar versión vigente en el compendio oficial del RNE.',
    url: 'https://www.gob.pe/vivienda',
  },
  'RNE-METRADOS': {
    id: 'RNE-METRADOS',
    code: 'Norma Técnica de Metrados para Obras de Edificación y Habilitaciones Urbanas (MVCS)',
    title: 'Criterios uniformes de medición y unidades de partida en presupuestos de edificación',
    authority: 'Ministerio de Vivienda, Construcción y Saneamiento (MVCS — Perú)',
    scopeSummary:
      'Uniformiza la nomenclatura, alcance y unidades de medida de partidas de arquitectura, estructuras e instalaciones para evitar ambigüedades entre planos y presupuestos.',
    verificationNote:
      'Referencia orientativa para auditoría de metrados en OBRA ZERO. Contrastar siempre contra las bases contractuales del proyecto.',
    url: 'https://www.gob.pe/vivienda',
  },
};

export function selectNormativeReferencesForShield(
  q: ShieldQuestionnaire,
  extraIds: string[] = [],
): NormativeReference[] {
  const ids = new Set<string>(['RNE-GE040']);

  if (q.material === 'albanileria_ladrillo') ids.add('RNE-E070');
  if (q.material === 'concreto_armado' || q.elementType === 'columna' || q.elementType === 'viga' || q.elementType === 'losa_techo') {
    ids.add('RNE-E060');
  }
  if (q.material === 'adobe_tapial') ids.add('RNE-E080');
  if (q.onsetAndEvolution === 'tras_sismo_o_lluvia' || q.elementType === 'muro_portante' || q.elementType === 'columna') {
    ids.add('RNE-E030');
  }

  for (const id of extraIds) {
    if (VERIFIED_NORMATIVE_SOURCES[id]) {
      ids.add(id);
    }
  }

  return Array.from(ids)
    .map((id) => VERIFIED_NORMATIVE_SOURCES[id])
    .filter(Boolean);
}

export function getZeroNormativeReferences(): NormativeReference[] {
  return [VERIFIED_NORMATIVE_SOURCES['RNE-METRADOS']];
}
