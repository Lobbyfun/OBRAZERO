import {
  isAuthorizedOfficialUrl,
  OFFICIAL_NORMATIVE_LIBRARY,
} from './regulatoryLibrary';
import type { AuditObservationV2 } from './types';

export interface EvidenceValidationOutcome {
  validatedObservations: AuditObservationV2[];
  rejectedCitationsCount: number;
  ungroundedObservationsCount: number;
}

/**
 * Validador automático de citas y evidencias (Secciones 12, 13 y 21).
 * Garantiza:
 * - Cero referencias normativas inventadas o con páginas fuera de rango físico.
 * - Cero URLs no oficiales (solo gob.pe, spij.minjus.gob.pe, busquedas.elperuano.pe).
 * - Toda observación sin evidencia textual válida es degradada a NO_VERIFICABLE y marcada para revisión.
 */
export function validateObservationsEvidence(
  observations: AuditObservationV2[],
): EvidenceValidationOutcome {
  let rejectedCitationsCount = 0;
  let ungroundedObservationsCount = 0;

  const knownNormCodes = Object.values(OFFICIAL_NORMATIVE_LIBRARY);

  const validatedObservations = observations.map((obs) => {
    const clone: AuditObservationV2 = { ...obs };
    let valid = true;
    const issues: string[] = [];

    // 1. Evidence text must exist and have minimal real substance
    if (!clone.evidencia_textual || clone.evidencia_textual.trim().length < 8) {
      valid = false;
      ungroundedObservationsCount++;
      issues.push('Evidencia textual ausente o insuficiente.');
    }

    // 2. If an official URL is attached, it must be an authorized official domain
    if (clone.url_oficial !== null && !isAuthorizedOfficialUrl(clone.url_oficial)) {
      valid = false;
      rejectedCitationsCount++;
      clone.url_oficial = null;
      issues.push('URL rechazada por no pertenecer a una fuente oficial peruana autorizada.');
    }

    // 3. If a norm is cited, verify it matches a known official record and is not derogada
    if (clone.norma !== null) {
      const matchedRecord = knownNormCodes.find(
        (rec) =>
          clone.norma!.includes(rec.code) ||
          clone.norma!.includes(rec.id) ||
          clone.norma!.includes(rec.officialName),
      );

      if (!matchedRecord) {
        valid = false;
        rejectedCitationsCount++;
        clone.norma = null;
        clone.version_normativa = null;
        clone.numeral = null;
        clone.pagina_normativa = null;
        clone.url_oficial = null;
        issues.push('Cita normativa inexistente en la biblioteca oficial verificada; removida automáticamente.');
      } else {
        if (matchedRecord.validityStatus === 'derogada') {
          valid = false;
          rejectedCitationsCount++;
          issues.push(`La norma citada (${matchedRecord.code}) se encuentra derogada.`);
        }
        // Check physical PDF page bounds when known (e.g. RD 073-2010 has 154 physical pages)
        if (
          clone.pagina_normativa !== null &&
          matchedRecord.physicalPdfPages !== null &&
          (clone.pagina_normativa < 1 || clone.pagina_normativa > matchedRecord.physicalPdfPages)
        ) {
          valid = false;
          rejectedCitationsCount++;
          clone.pagina_normativa = null;
          issues.push(
            `Número de página normativa fuera de rango (el documento oficial tiene ${matchedRecord.physicalPdfPages} páginas físicas).`,
          );
        }
      }
    }

    if (!valid) {
      clone.evidencia_validada = false;
      clone.estado_verificacion = 'NO_VERIFICABLE';
      clone.necesidad_revision_profesional = true;
      clone.limitaciones = `${clone.limitaciones} [Control de integridad: ${issues.join(' ')}]`.trim();
    } else {
      clone.evidencia_validada = true;
    }

    return clone;
  });

  return {
    validatedObservations,
    rejectedCitationsCount,
    ungroundedObservationsCount,
  };
}
