import { normalizeUnit } from '@/core/rules/units';
import type { ExtractedLineItem } from '@/types/domain';
import { createId, parseLocalizedNumber } from '@/utils/format';

export interface CsvParseResult {
  items: ExtractedLineItem[];
  rowCount: number;
  warnings: string[];
  rawPreviewLines: string[];
}

function detectDelimiter(headerLine: string): ',' | ';' | '\t' {
  const counts = {
    ',': (headerLine.match(/,/g) ?? []).length,
    ';': (headerLine.match(/;/g) ?? []).length,
    '\t': (headerLine.match(/\t/g) ?? []).length,
  };
  if (counts[';'] > counts[','] && counts[';'] >= counts['\t']) return ';';
  if (counts['\t'] > counts[','] && counts['\t'] > counts[';']) return '\t';
  return ',';
}

/**
 * Parser RFC-4180 compatible con separadores coma, punto y coma (Excel LATAM) y tabulador.
 */
export function parseCsvMatrix(content: string): string[][] {
  const clean = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const firstNonEmpty = clean.split('\n').find((l) => l.trim().length > 0) ?? '';
  const delimiter = detectDelimiter(firstNonEmpty);

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) {
        rows.push(row);
      }
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c.length > 0)) {
      rows.push(row);
    }
  }

  return rows;
}

function normalizeHeader(h: string): string {
  return h
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_');
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  for (const cand of candidates) {
    const exact = headers.findIndex((h) => h === cand);
    if (exact >= 0) return exact;
  }
  for (const cand of candidates) {
    const partial = headers.findIndex((h) => h.includes(cand));
    if (partial >= 0) return partial;
  }
  return -1;
}

export function parseAecCsv(
  content: string,
  fileName: string,
  role: 'especificacion' | 'presupuesto',
): CsvParseResult {
  const warnings: string[] = [];
  const matrix = parseCsvMatrix(content);

  if (matrix.length < 2) {
    return {
      items: [],
      rowCount: matrix.length,
      warnings: [`El archivo ${fileName} no contiene encabezados y filas de partidas válidas.`],
      rawPreviewLines: matrix.map((r) => r.join(' | ')),
    };
  }

  const normalizedHeaders = matrix[0].map(normalizeHeader);

  const colCode = findColumnIndex(normalizedHeaders, ['codigo', 'cod', 'item_code', 'nro', 'id']);
  const colName = findColumnIndex(normalizedHeaders, ['partida', 'concepto', 'nombre', 'item', 'elemento', 'descripcion']);
  const colDesc = findColumnIndex(normalizedHeaders, ['descripcion', 'detalle', 'especificacion', 'observacion']);
  const colUnit = findColumnIndex(normalizedHeaders, ['unidad', 'und', 'unid', 'u_m', 'um', 'unit']);
  const colQty = findColumnIndex(
    normalizedHeaders,
    role === 'especificacion'
      ? ['cantidad_requerida', 'requerido', 'metrado', 'cantidad', 'cant', 'qty']
      : ['cantidad_presupuestada', 'presupuestado', 'cantidad', 'metrado', 'cant', 'qty'],
  );
  const colPrice = findColumnIndex(normalizedHeaders, ['precio_unitario', 'p_u', 'pu', 'precio', 'unitario', 'costo_unitario']);

  if (colName < 0 || colQty < 0) {
    return {
      items: [],
      rowCount: matrix.length,
      warnings: [
        `No se identificaron columnas obligatorias (partida/descripción y cantidad) en ${fileName}. Encabezados detectados: ${matrix[0].join(', ')}.`,
      ],
      rawPreviewLines: matrix.slice(0, 12).map((r) => r.join(' | ')),
    };
  }

  const items: ExtractedLineItem[] = [];

  for (let idx = 1; idx < matrix.length; idx++) {
    const row = matrix[idx];
    const rowNumber = idx + 1; // 1-based including header row
    const name = (row[colName] ?? '').trim();
    const qtyRaw = (row[colQty] ?? '').trim();
    const qty = parseLocalizedNumber(qtyRaw);

    if (!name) {
      warnings.push(`Fila ${rowNumber} de ${fileName} omitida: nombre de partida vacío.`);
      continue;
    }

    if (qty === null || qty < 0) {
      warnings.push(`Fila ${rowNumber} ("${name}") omitida: cantidad inválida ("${qtyRaw}").`);
      continue;
    }

    const unitRaw = colUnit >= 0 ? (row[colUnit] ?? '').trim() : '';
    const unitCanonical = normalizeUnit(unitRaw);
    const priceRaw = colPrice >= 0 ? (row[colPrice] ?? '').trim() : '';
    const parsedPrice = priceRaw ? parseLocalizedNumber(priceRaw) : null;

    const code = colCode >= 0 ? (row[colCode] ?? '').trim() : undefined;
    const description =
      colDesc >= 0 && colDesc !== colName ? (row[colDesc] ?? '').trim() : undefined;

    const excerptParts = [
      code ? `[${code}]` : null,
      name,
      `Cantidad: ${qtyRaw}`,
      unitRaw ? `Unidad: ${unitRaw}` : 'Unidad: (sin especificar)',
      parsedPrice !== null ? `PU: S/ ${parsedPrice.toFixed(2)}` : null,
    ].filter(Boolean);

    items.push({
      id: createId(role === 'especificacion' ? 'spec' : 'bud'),
      code: code || undefined,
      name,
      description: description || undefined,
      quantity: qty,
      unitRaw: unitRaw || 'sin unidad',
      unitCanonical,
      unitPrice: parsedPrice !== null && parsedPrice >= 0 ? parsedPrice : undefined,
      source: {
        fileName,
        documentRole: role,
        row: rowNumber,
        excerpt: excerptParts.join(' | '),
      },
      extractionConfidence: 0.99,
    });
  }

  return {
    items,
    rowCount: matrix.length - 1,
    warnings,
    rawPreviewLines: matrix.slice(0, 20).map((r, i) => `Fila ${i + 1}: ${r.join(' | ')}`),
  };
}
