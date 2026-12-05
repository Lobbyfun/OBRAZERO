import type { PdfPageText } from '@/core/parsers/pdfParser';

export interface OcrReadabilityAssessment {
  readableTextDetected: boolean;
  ocrRequired: boolean;
  ocrEngineAvailable: boolean;
  totalCharacters: number;
  unreadablePageNumbers: number[];
  status: 'texto_seleccionable' | 'requiere_ocr_externo';
  note: string;
}

/**
 * Servicio de evaluación de legibilidad y frontera OCR (Sección 07 y Regla 14).
 * NUNCA simula un OCR inexistente: cuando un PDF es escaneado/imagen sin texto seleccionable,
 * lo declara explícitamente como "requiere_ocr_externo" / "No verificable".
 */
export function assessPdfOcrRequirement(
  pages: PdfPageText[],
  fileName: string,
  ocrProviderAvailable = false,
): OcrReadabilityAssessment {
  const unreadablePageNumbers: number[] = [];
  let totalCharacters = 0;

  for (const p of pages) {
    const cleanLen = p.text.replace(/\s+/g, '').length;
    totalCharacters += cleanLen;
    if (cleanLen < 20) {
      unreadablePageNumbers.push(p.pageNumber);
    }
  }

  const readableTextDetected = totalCharacters >= 30;
  const ocrRequired = !readableTextDetected || unreadablePageNumbers.length === pages.length;

  if (ocrRequired) {
    return {
      readableTextDetected: false,
      ocrRequired: true,
      ocrEngineAvailable: ocrProviderAvailable,
      totalCharacters,
      unreadablePageNumbers,
      status: 'requiere_ocr_externo',
      note: ocrProviderAvailable
        ? `"${fileName}" parece un PDF escaneado sin texto seleccionable; se requiere procesamiento OCR verificado antes de auditar.`
        : `No verificable con la documentación disponible: "${fileName}" no contiene texto seleccionable (${totalCharacters} caracteres) y no hay servicio OCR activo en este entorno. Carga un PDF con texto, Excel (.xlsx) o CSV.`,
    };
  }

  return {
    readableTextDetected: true,
    ocrRequired: false,
    ocrEngineAvailable: ocrProviderAvailable,
    totalCharacters,
    unreadablePageNumbers,
    status: 'texto_seleccionable',
    note:
      unreadablePageNumbers.length > 0
        ? `Texto seleccionable detectado en "${fileName}", pero las páginas ${unreadablePageNumbers.join(', ')} tienen contenido mínimo o escaneado.`
        : `Texto seleccionable íntegro en las ${pages.length} página(s) de "${fileName}".`,
  };
}
