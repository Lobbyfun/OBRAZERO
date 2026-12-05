import { normalizeUnit } from '@/core/rules/units';
import { registerPdfBuffer } from './pdfBufferStore';
import type { ExtractedLineItem } from '@/types/domain';
import { createId, parseLocalizedNumber } from '@/utils/format';

export interface PdfPageText {
  pageNumber: number;
  text: string;
  lines: string[];
}

export interface PdfExtractResult {
  pages: PdfPageText[];
  pageCount: number;
  fullText: string;
}

let pdfWorkerConfigured = false;

async function getPdfJs() {
  const pdfjs = await import('pdfjs-dist');
  if (!pdfWorkerConfigured && typeof window !== 'undefined') {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url,
    ).toString();
    pdfWorkerConfigured = true;
  }
  return pdfjs;
}

/**
 * Extrae texto real página por página con PDF.js preservando referencias exactas de página y línea.
 */
export async function extractPdfPages(file: File | ArrayBuffer): Promise<PdfExtractResult> {
  const pdfjs = await getPdfJs();
  const buffer = file instanceof ArrayBuffer ? file : await file.arrayBuffer();
  if (!(file instanceof ArrayBuffer) && file.name) {
    registerPdfBuffer(file.name, buffer);
  }
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const pages: PdfPageText[] = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const textContent = await page.getTextContent();

    // Group PDF text items by Y coordinate to reconstruct faithful lines
    const lineBuckets = new Map<number, { x: number; str: string }[]>();

    for (const rawItem of textContent.items) {
      if (!('str' in rawItem) || !rawItem.str.trim()) continue;
      const y = Math.round(rawItem.transform[5] / 4) * 4;
      const x = rawItem.transform[4];
      const bucket = lineBuckets.get(y) ?? [];
      bucket.push({ x, str: rawItem.str });
      lineBuckets.set(y, bucket);
    }

    const sortedYs = Array.from(lineBuckets.keys()).sort((a, b) => b - a);
    const lines = sortedYs
      .map((y) => {
        const items = lineBuckets.get(y) ?? [];
        items.sort((a, b) => a.x - b.x);
        return items.map((it) => it.str).join(' ').replace(/\s+/g, ' ').trim();
      })
      .filter(Boolean);

    pages.push({
      pageNumber: p,
      lines,
      text: lines.join('\n'),
    });
  }

  const fullText = pages
    .map((p) => `--- PAGINA ${p.pageNumber} ---\n${p.text}`)
    .join('\n\n');

  return {
    pages,
    pageCount: pdf.numPages,
    fullText,
  };
}

/**
 * Extractor determinista de partidas para PDFs tabulares (pipe-separated o columnas estructuradas).
 * Se usa en modo verificación local (sin credenciales Firebase) o como respaldo auditado.
 */
export function parseDeterministicPdfPages(
  pages: PdfPageText[],
  fileName: string,
  role: 'especificacion' | 'presupuesto',
): ExtractedLineItem[] {
  const pipeItems: ExtractedLineItem[] = [];
  const looseItems: ExtractedLineItem[] = [];

  for (const page of pages) {
    for (let lineIdx = 0; lineIdx < page.lines.length; lineIdx++) {
      const line = page.lines[lineIdx];

      // Pattern 1: Pipe-delimited technical table:
      // Spec:   "01.01 | Puertas de madera | und | 20" or "OE.2.2.1 | Cimientos corridos | m3 | 13.48"
      // Budget: "01.01 | Puertas de madera | und | 15 | 450.00 | 6,750.00"
      if (line.includes('|')) {
        const cols = line.split('|').map((c) => c.trim());
        const firstIsCode = /^(?:OE\.)?\d{1,3}(?:\.\d{1,3}){1,4}$/i.test(cols[0] ?? '');
        if (firstIsCode && cols.length >= 4) {
          const code = cols[0];
          const name = cols[1];
          const unitRaw = cols[2];
          const qty = parseLocalizedNumber(cols[3]);
          const unitPrice = cols.length >= 5 ? parseLocalizedNumber(cols[4]) : null;

          if (name && qty !== null) {
            const nextDetail =
              page.lines[lineIdx + 1]?.startsWith('Detalle:') ? page.lines[lineIdx + 1] : '';
            pipeItems.push({
              id: createId(role === 'especificacion' ? 'spec' : 'bud'),
              code,
              name,
              description: nextDetail ? nextDetail.replace(/^Detalle:\s*/i, '') : undefined,
              quantity: qty,
              unitRaw,
              unitCanonical: normalizeUnit(unitRaw),
              unitPrice: unitPrice !== null && unitPrice >= 0 ? unitPrice : undefined,
              source: {
                fileName,
                documentRole: role,
                page: page.pageNumber,
                excerpt: nextDetail ? `${line} — ${nextDetail}` : line,
              },
              extractionConfidence: 0.96,
            });
            continue;
          }
        }
      }

      // Skip narrative detail/note lines so Pattern 2 never extracts technical prose (e.g. f'c=210 kg/cm2)
      if (/^(?:Detalle|Nota|Norma|Fuente|Obs|Referencia|Resumen|Subtotal|Total|Costo|IGV)\b/i.test(line)) {
        continue;
      }

      // Pattern 2: Compact AEC row "01.01 Puertas de madera ... 20 und" or "Puertas de madera: 20 und"
      const looseMatch = line.match(
        /^(?:((?:OE\.)?\d{1,3}(?:\.\d{1,3}){1,4})\s+)?([A-Za-zÁÉÍÓÚÑáéíóúñ0-9\s/-]{4,70}?)[\s:]+(\d+(?:[.,]\d+)?)\s*(und\.?|unid\.?|unidades?|m2|m²|m3|m³|ml|kg|glb|pto|jgo|gal|bol)(?![/\w])(?:\s+S\/\.?\s*(\d+(?:[.,]\d+)?))?/i,
      );
      if (looseMatch) {
        const [, code, rawName, qtyStr, unitRaw, priceStr] = looseMatch;
        const qty = parseLocalizedNumber(qtyStr);
        const unitPrice = priceStr ? parseLocalizedNumber(priceStr) : null;
        const cleanName = rawName.trim().replace(/[-–—:]$/, '').trim();
        if (qty !== null && cleanName.length >= 3 && !/^pagina|^subtotal|^total/i.test(cleanName)) {
          looseItems.push({
            id: createId(role === 'especificacion' ? 'spec' : 'bud'),
            code: code || undefined,
            name: cleanName,
            quantity: qty,
            unitRaw,
            unitCanonical: normalizeUnit(unitRaw),
            unitPrice: unitPrice !== null && unitPrice >= 0 ? unitPrice : undefined,
            source: {
              fileName,
              documentRole: role,
              page: page.pageNumber,
              excerpt: line,
            },
            extractionConfidence: 0.84,
          });
        }
      }
    }
  }

  // If structured pipe-delimited rows exist, prefer them exclusively so cover/note prose never creates false items
  return pipeItems.length > 0 ? pipeItems : looseItems;
}
