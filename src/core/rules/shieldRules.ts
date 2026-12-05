import { selectNormativeReferencesForShield } from './normativeSources';
import type {
  Finding,
  ShieldObservationResult,
  ShieldQuestionnaire,
  ShieldUrgencyLevel,
} from '@/types/domain';
import { createId } from '@/utils/format';

export const MANDATORY_SHIELD_LIMITATION =
  'Obra Shield (OBRA ZERO) no diagnostica la causa estructural, no certifica seguridad ni sustituye una inspección presencial realizada por un ingeniero civil colegiado.';

export const EMERGENCY_PROTOCOL_MESSAGE =
  'ATENCIÓN — INDICIO DE PELIGRO INMEDIATO REPORTADO: Si observas desprendimientos activos, inclinación/desplome, crujidos o daño severo en columnas/vigas, aléjate de la zona afectada, restringe el paso de ocupantes y comunícate de inmediato con emergencias, Defensa Civil (INDECI / municipalidad local) y un ingeniero civil.';

export interface ImmediateDangerEvaluation {
  triggered: boolean;
  reasons: string[];
  bannerMessage?: string;
}

/**
 * Regla determinista de seguridad (RUMI VERIFY para SHIELD).
 * Se ejecuta SIEMPRE de forma independiente a la IA para garantizar respuesta inmediata ante peligro.
 */
export function evaluateImmediateDanger(q: ShieldQuestionnaire): ImmediateDangerEvaluation {
  const reasons: string[] = [];
  const s = q.immediateDangerSignals;

  if (s.activeDetachment) reasons.push('Desprendimiento activo de concreto, ladrillo o recubrimiento');
  if (s.visibleTiltOrDeformation) reasons.push('Inclinación, desplome o deformación visible del elemento');
  if (s.crackingSounds) reasons.push('Sonidos o crujidos recientes en la estructura');
  if (s.primaryColumnOrBeamDamage) reasons.push('Afectación severa en columna o viga principal');
  if (s.severeDampWithExposedRebar) reasons.push('Humedad severa con acero de refuerzo expuesto y corroído');

  const triggered = reasons.length > 0;
  return {
    triggered,
    reasons,
    bannerMessage: triggered ? EMERGENCY_PROTOCOL_MESSAGE : undefined,
  };
}

/**
 * Sanea cualquier salida de SHIELD (IA o reglas) para impedir lenguaje diagnóstico definitivo
 * o falsas garantías de seguridad estructural.
 */
export function enforceShieldSafetyGuardrails(
  raw: ShieldObservationResult,
  q: ShieldQuestionnaire,
): { observation: ShieldObservationResult; danger: ImmediateDangerEvaluation } {
  const danger = evaluateImmediateDanger(q);

  let urgencyLevel: ShieldUrgencyLevel = raw.urgencyLevel;
  if (danger.triggered) {
    urgencyLevel = 'peligro_inmediato';
  } else if (
    (q.elementType === 'columna' || q.elementType === 'viga' || q.elementType === 'muro_portante') &&
    (q.onsetAndEvolution === 'tras_sismo_o_lluvia' || q.onsetAndEvolution === 'creciendo_progresivamente') &&
    urgencyLevel === 'monitoreo_preventivo'
  ) {
    urgencyLevel = 'inspeccion_prioritaria';
  }

  const forbiddenClaims = [
    /es\s+completamente\s+segur[oa]/gi,
    /no\s+hay\s+ning[uú]n\s+peligro/gi,
    /sin\s+riesgo\s+estructural/gi,
    /certificamos\s+que/gi,
    /diagn[oó]stico\s+definitivo/gi,
  ];

  const sanitize = (text: string) => {
    let clean = text.trim();
    for (const pattern of forbiddenClaims) {
      clean = clean.replace(pattern, 'requiere verificación presencial profesional');
    }
    return clean;
  };

  const limitations = Array.from(
    new Set([MANDATORY_SHIELD_LIMITATION, ...raw.limitations.map(sanitize)]),
  );

  const recommendedActions = raw.recommendedActions.map(sanitize);
  if (danger.triggered) {
    recommendedActions.unshift(
      'Evacuar o restringir el acceso a la zona afectada y contactar de inmediato a Defensa Civil / emergencias y a un ingeniero civil.',
    );
  }

  return {
    danger,
    observation: {
      ...raw,
      urgencyLevel,
      preliminaryOrientation: sanitize(raw.preliminaryOrientation),
      visibleObservations: raw.visibleObservations.map(sanitize),
      missingInformation: raw.missingInformation.map(sanitize),
      recommendedActions: Array.from(new Set(recommendedActions)),
      limitations,
      confidenceNote: sanitize(raw.confidenceNote),
    },
  };
}

export function buildShieldFinding(params: {
  ownerUid: string;
  projectId: string;
  inspectionId: string;
  title: string;
  photoName: string;
  photoPreviewUrl: string;
  questionnaire: ShieldQuestionnaire;
  observation: ShieldObservationResult;
}): Finding {
  const now = new Date().toISOString();
  const norms = selectNormativeReferencesForShield(
    params.questionnaire,
    params.observation.normativeIds,
  );

  const severityMap: Record<ShieldUrgencyLevel, Finding['severity']> = {
    peligro_inmediato: 'alta',
    inspeccion_prioritaria: 'alta',
    evaluacion_programada: 'media',
    monitoreo_preventivo: 'baja',
  };

  return {
    id: createId('fnd-s'),
    ownerUid: params.ownerUid,
    projectId: params.projectId,
    runId: params.inspectionId,
    module: 'shield',
    category: params.observation.urgencyLevel,
    title: params.title,
    severity: severityMap[params.observation.urgencyLevel],
    requiresHumanReview: true,
    sources: [
      {
        fileName: params.photoName,
        documentRole: 'fotografia',
        excerpt: params.observation.visibleObservations.join(' · '),
      },
    ],
    evidenceSummary: params.observation.preliminaryOrientation,
    normativeSources: norms,
    limitation: params.observation.limitations.join(' '),
    suggestedAction: params.observation.recommendedActions[0] ?? 'Solicitar inspección de un ingeniero civil.',
    status: 'pendiente',
    photoPreviewUrl: params.photoPreviewUrl,
    createdAt: now,
    updatedAt: now,
  };
}
