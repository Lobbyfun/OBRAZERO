import { describe, expect, it } from 'vitest';
import { SYNTHETIC_SHIELD_CASES } from '@/core/demo/sampleData';
import {
  enforceShieldSafetyGuardrails,
  evaluateImmediateDanger,
  MANDATORY_SHIELD_LIMITATION,
} from '@/core/rules/shieldRules';
import { selectNormativeReferencesForShield } from '@/core/rules/normativeSources';

describe('RUMI SHIELD — Reglas de seguridad y no-diagnóstico (Sección 09)', () => {
  it('evalúa los 3 casos de prueba sintéticos manteniendo limitaciones obligatorias y sin certificar seguridad', () => {
    expect(SYNTHETIC_SHIELD_CASES).toHaveLength(3);

    for (const preset of SYNTHETIC_SHIELD_CASES) {
      const { observation } = enforceShieldSafetyGuardrails(
        preset.localVerifiedObservation,
        preset.defaultQuestionnaire,
      );

      expect(observation.visibleObservations.length).toBeGreaterThan(0);
      expect(observation.missingInformation.length).toBeGreaterThan(0);
      expect(observation.recommendedActions.length).toBeGreaterThan(0);
      expect(observation.limitations).toContain(MANDATORY_SHIELD_LIMITATION);

      const norms = selectNormativeReferencesForShield(
        preset.defaultQuestionnaire,
        observation.normativeIds,
      );
      expect(norms.length).toBeGreaterThan(0);
    }
  });

  it('activa alerta de peligro inmediato determinista si se marca desprendimiento o daño severo en viga/columna', () => {
    const rebarCase = SYNTHETIC_SHIELD_CASES[1];
    const danger = evaluateImmediateDanger(rebarCase.defaultQuestionnaire);

    expect(danger.triggered).toBe(true);
    expect(danger.reasons.length).toBeGreaterThan(0);
    expect(danger.bannerMessage).toContain('Defensa Civil');

    // Even if an AI mistakenly returned monitoreo_preventivo, deterministic guardrails force peligro_inmediato
    const forced = enforceShieldSafetyGuardrails(
      {
        ...rebarCase.localVerifiedObservation,
        urgencyLevel: 'monitoreo_preventivo',
      },
      rebarCase.defaultQuestionnaire,
    );
    expect(forced.observation.urgencyLevel).toBe('peligro_inmediato');
  });

  it('sanea cualquier frase que afirme seguridad estructural o diagnóstico definitivo', () => {
    const baseCase = SYNTHETIC_SHIELD_CASES[2];
    const { observation } = enforceShieldSafetyGuardrails(
      {
        ...baseCase.localVerifiedObservation,
        preliminaryOrientation:
          'Diagnóstico definitivo: la vivienda es completamente segura y sin riesgo estructural.',
      },
      baseCase.defaultQuestionnaire,
    );

    expect(observation.preliminaryOrientation.toLowerCase()).not.toContain('completamente segura');
    expect(observation.preliminaryOrientation.toLowerCase()).not.toContain('sin riesgo estructural');
    expect(observation.preliminaryOrientation.toLowerCase()).not.toContain('diagnóstico definitivo');
  });
});
