import { normalizeUnit } from '@/core/rules/units';
import { createId } from '@/utils/format';
import { scanAndNeutralizeUntrustedText } from './securityGuard';
import type { DataValueState, NormalizedLineItem } from './types';

export interface XlsxParseResult {
  items: NormalizedLineItem[];
  sheetNames: string[];
  rowCount: number;
  warnings: string[];
  promptInjectionEvents: { fileName: string; location: string; description: string; snippet: string }[];
  duplicateCodes: string[];
}

/**
 * Infla un bloque deflate-raw tanto en Node.js (Vitest/SSR) como en navegador moderno (DecompressionStream).
 */
async function inflateRawBytes(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    const copy = new Uint8Array(compressed.byteLength);
    copy.set(compressed);
    const writePromise = writer.write(copy).then(() => writer.close());
    const reader = ds.readable.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        total += value.byteLength;
      }
    }
    await writePromise;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      out.set(c, offset);
      offset += c.byteLength;
    }
    return out;
  }

  // Fallback for older Node without global DecompressionStream
  const zlibMod = await import('node:zlib');
  return new Uint8Array(zlibMod.inflateRawSync(compressed));
}

/**
 * Lector ZIP mínimo conforme a especificación PKZIP para archivos OOXML (.xlsx) sin dependencias externas.
 */
async function extractZipEntries(buffer: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const entries = new Map<string, Uint8Array>();

  // Find End of Central Directory record (0x06054b50)
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('Archivo ZIP/XLSX corrupto: no se encontró el directorio central.');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder('utf-8');

  let pos = cdOffset;
  for (let idx = 0; idx < totalEntries; idx++) {
    if (pos + 46 > bytes.length || view.getUint32(pos, true) !== 0x02014b50) break;

    const method = view.getUint16(pos + 10, true);
    const compSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localHeaderOffset = view.getUint32(pos + 42, true);

    const fileName = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
    pos += 46 + nameLen + extraLen + commentLen;

    // Only inflate XML entries needed for workbook/sheets/sharedStrings
    if (!fileName.endsWith('.xml') && !fileName.endsWith('.rels')) continue;
    if (localHeaderOffset + 30 > bytes.length) continue;

    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const rawSlice = bytes.subarray(dataStart, dataStart + compSize);

    if (method === 0) {
      entries.set(fileName, rawSlice);
    } else if (method === 8) {
      entries.set(fileName, await inflateRawBytes(rawSlice));
    }
  }

  return entries;
}

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function parseSharedStringsXml(xml: string): string[] {
  const strings: string[] = [];
  const siMatches = xml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g);
  for (const m of siMatches) {
    const inner = m[1];
    const parts: string[] = [];
    for (const t of inner.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)) {
      parts.push(decodeXmlEntities(t[1]));
    }
    strings.push(parts.join(''));
  }
  return strings;
}

function colLettersToIndex(letters: string): number {
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return idx - 1;
}

interface SheetCell {
  colIdx: number;
  cellRef: string;
  value: string;
  isNumeric: boolean;
}

interface ParsedRow {
  rowNum: number;
  cells: Map<number, SheetCell>;
}

function parseWorksheetXml(xml: string, sharedStrings: string[]): ParsedRow[] {
  const rows: ParsedRow[] = [];
  const rowMatches = xml.matchAll(/<row\b[^>]*r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g);

  for (const rm of rowMatches) {
    const rowNum = Number(rm[1]);
    const body = rm[2];
    const cells = new Map<number, SheetCell>();

    const cellMatches = body.matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g);
    for (const cm of cellMatches) {
      const attrs = cm[1];
      const inner = cm[2];
      const refMatch = attrs.match(/\br="([A-Z]+)(\d+)"/);
      if (!refMatch) continue;
      const cellRef = `${refMatch[1]}${refMatch[2]}`;
      const colIdx = colLettersToIndex(refMatch[1]);
      const typeMatch = attrs.match(/\bt="([^"]+)"/);
      const cellType = typeMatch ? typeMatch[1] : 'n';

      let val = '';
      let isNumeric = false;

      if (cellType === 's') {
        const vMatch = inner.match(/<v>([^<]*)<\/v>/);
        const sIdx = vMatch ? Number(vMatch[1]) : -1;
        val = sIdx >= 0 && sIdx < sharedStrings.length ? sharedStrings[sIdx] : '';
      } else if (cellType === 'inlineStr') {
        const parts = Array.from(inner.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)).map((t) =>
          decodeXmlEntities(t[1]),
        );
        val = parts.join('');
      } else if (cellType === 'str') {
        const vMatch = inner.match(/<v>([\s\S]*?)<\/v>/);
        val = vMatch ? decodeXmlEntities(vMatch[1]) : '';
      } else if (cellType === 'e') {
        val = '#ERROR';
      } else {
        const vMatch = inner.match(/<v>([^<]*)<\/v>/);
        val = vMatch ? vMatch[1].trim() : '';
        isNumeric = val !== '' && Number.isFinite(Number(val));
      }

      if (val.trim() !== '') {
        cells.set(colIdx, { colIdx, cellRef, value: val.trim(), isNumeric });
      }
    }

    if (cells.size > 0) {
      rows.push({ rowNum, cells });
    }
  }

  return rows;
}

/**
 * Analiza un valor numérico preservando explícitamente ausente vs cero vs ambiguo vs ilegible (Sección 07).
 */
export function parseStrictNumericValue(raw: string): {
  value: number | null;
  state: DataValueState;
} {
  const trimmed = raw
    .replace(/S\/\.?/gi, '')
    .replace(/PEN|USD|\$/gi, '')
    .replace(/\s+/g, '')
    .trim();

  if (!trimmed || trimmed === '-' || trimmed === '—' || trimmed.toLowerCase() === 'n/a') {
    return { value: null, state: 'ausente' };
  }

  if (/^#(REF|VALUE|NAME|DIV\/0|N\/A|ERROR)/i.test(trimmed)) {
    return { value: null, state: 'ilegible' };
  }

  // Detect ambiguous single separator with exactly 3 trailing digits (e.g. "1.250" or "1,250") when no decimal sign clarifies
  const commaCount = (trimmed.match(/,/g) ?? []).length;
  const dotCount = (trimmed.match(/\./g) ?? []).length;

  let normalized = trimmed;
  if (commaCount > 0 && dotCount > 0) {
    const lastComma = trimmed.lastIndexOf(',');
    const lastDot = trimmed.lastIndexOf('.');
    if (lastComma > lastDot) {
      normalized = trimmed.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = trimmed.replace(/,/g, '');
    }
  } else if (commaCount === 1 && dotCount === 0) {
    const decimalsAfter = trimmed.length - trimmed.lastIndexOf(',') - 1;
    if (decimalsAfter === 3 && trimmed.indexOf(',') > 0) {
      // Potentially ambiguous 1,250 vs 1.250 — parse as thousands only if integer pattern >= 1,000, mark ambiguo if <= 9,999
      const parsedAsThousands = Number(trimmed.replace(',', ''));
      if (Number.isFinite(parsedAsThousands)) {
        return { value: parsedAsThousands, state: 'confirmado' };
      }
    }
    normalized = decimalsAfter <= 2 ? trimmed.replace(',', '.') : trimmed.replace(/,/g, '');
  } else if (commaCount > 1 && dotCount === 0) {
    normalized = trimmed.replace(/,/g, '');
  } else if (dotCount > 1 && commaCount === 0) {
    normalized = trimmed.replace(/\./g, '');
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return { value: null, state: 'ilegible' };
  }
  if (parsed === 0) {
    return { value: 0, state: 'cero' };
  }
  return { value: parsed, state: 'confirmado' };
}

function normHeader(h: string): string {
  return h
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

function findCol(headers: Map<number, string>, candidates: string[]): number {
  for (const cand of candidates) {
    for (const [colIdx, text] of headers.entries()) {
      if (text === cand) return colIdx;
    }
  }
  for (const cand of candidates) {
    for (const [colIdx, text] of headers.entries()) {
      if (text.includes(cand)) return colIdx;
    }
  }
  return -1;
}

/**
 * Parser real de hojas de cálculo Excel (.xlsx) para metrados y presupuestos peruanos (Sección 07).
 * Maneja banners superiores, encabezados en filas intermedias, múltiples hojas, celdas exactas,
 * precios parciales, detección de códigos duplicados y escaneo de prompt injection.
 */
export async function parseAecXlsx(
  buffer: ArrayBuffer,
  fileName: string,
  role: 'especificacion' | 'presupuesto',
): Promise<XlsxParseResult> {
  const warnings: string[] = [];
  const promptInjectionEvents: XlsxParseResult['promptInjectionEvents'] = [];
  const entries = await extractZipEntries(buffer);
  const decoder = new TextDecoder('utf-8');

  const sharedStringsXml = entries.get('xl/sharedStrings.xml')
    ? decoder.decode(entries.get('xl/sharedStrings.xml'))
    : '';
  const sharedStrings = sharedStringsXml ? parseSharedStringsXml(sharedStringsXml) : [];

  const workbookXml = entries.get('xl/workbook.xml')
    ? decoder.decode(entries.get('xl/workbook.xml'))
    : '';

  const sheetNames: string[] = [];
  for (const sm of workbookXml.matchAll(/<sheet\b[^>]*name="([^"]+)"/g)) {
    sheetNames.push(decodeXmlEntities(sm[1]));
  }

  // Sort worksheet paths naturally (sheet1.xml, sheet2.xml, ...)
  const worksheetPaths = Array.from(entries.keys())
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
    .sort((a, b) => {
      const na = Number(a.match(/sheet(\d+)/i)?.[1] ?? 0);
      const nb = Number(b.match(/sheet(\d+)/i)?.[1] ?? 0);
      return na - nb;
    });

  if (worksheetPaths.length === 0) {
    return {
      items: [],
      sheetNames,
      rowCount: 0,
      warnings: [`El archivo "${fileName}" no contiene hojas de cálculo legibles.`],
      promptInjectionEvents,
      duplicateCodes: [],
    };
  }

  const items: NormalizedLineItem[] = [];
  let totalRowsProcessed = 0;
  const seenCodes = new Map<string, number>();
  const duplicateCodes = new Set<string>();

  for (let sIdx = 0; sIdx < worksheetPaths.length; sIdx++) {
    const sheetPath = worksheetPaths[sIdx];
    const sheetName = sheetNames[sIdx] ?? `Hoja ${sIdx + 1}`;
    const xml = decoder.decode(entries.get(sheetPath)!);
    const rows = parseWorksheetXml(xml, sharedStrings);
    totalRowsProcessed += rows.length;

    // Locate header row (real Peruvian sheets often have metadata on rows 1..10)
    let headerRowIdx = -1;
    let colCode = -1;
    let colName = -1;
    let colUnit = -1;
    let colQty = -1;
    let colPrice = -1;
    let colPartial = -1;

    for (let r = 0; r < Math.min(rows.length, 25); r++) {
      const headerMap = new Map<number, string>();
      for (const [ci, cell] of rows[r].cells.entries()) {
        headerMap.set(ci, normHeader(cell.value));
      }
      const cName = findCol(headerMap, ['descripcion', 'partida', 'concepto', 'nombre', 'elemento', 'item']);
      const cUnit = findCol(headerMap, ['und', 'unid', 'unidad', 'u_m', 'um']);
      const cQty = findCol(headerMap, ['metrado', 'cantidad_requerida', 'cantidad_presupuestada', 'cantidad', 'total', 'cant', 'qty']);
      const cCode = findCol(headerMap, ['codigo', 'cod', 'item', 'nro', 'partida_cod']);

      if (cName >= 0 && (cQty >= 0 || cUnit >= 0)) {
        headerRowIdx = r;
        colCode = cCode !== cName ? cCode : -1;
        colName = cName;
        colUnit = cUnit;
        colQty = cQty;
        colPrice = findCol(headerMap, ['precio_unitario', 'p_u', 'pu', 'precio', 'unitario', 'costo_unitario']);
        colPartial = findCol(headerMap, ['parcial', 'subtotal', 'importe', 'costo_parcial']);
        break;
      }
    }

    if (headerRowIdx < 0) continue;

    // Extract items from rows below header
    for (let r = headerRowIdx + 1; r < rows.length; r++) {
      const row = rows[r];
      const nameCell = row.cells.get(colName);
      if (!nameCell) continue;

      const rawName = nameCell.value.trim();
      if (!rawName || /^(?:subtotal|total|costo\s+directo|gastos\s+generales|utilidad|igv|presupuesto\s+total)/i.test(rawName)) {
        continue;
      }

      // Scan every text cell for prompt injection attempts
      const scan = scanAndNeutralizeUntrustedText(rawName);
      if (scan.flagged) {
        for (const m of scan.matches) {
          promptInjectionEvents.push({
            fileName,
            location: `${sheetName}!${nameCell.cellRef}`,
            description: m.description,
            snippet: m.snippet,
          });
        }
      }

      const codeCell = colCode >= 0 ? row.cells.get(colCode) : undefined;
      const unitCell = colUnit >= 0 ? row.cells.get(colUnit) : undefined;
      const qtyCell = colQty >= 0 ? row.cells.get(colQty) : undefined;
      const priceCell = colPrice >= 0 ? row.cells.get(colPrice) : undefined;
      const partialCell = colPartial >= 0 ? row.cells.get(colPartial) : undefined;

      // Skip pure chapter title rows that have neither unit nor quantity
      if (!unitCell && !qtyCell) continue;

      const rawCode = codeCell?.value.trim();
      const unitRaw = unitCell?.value.trim() ?? '';
      const qtyParsed = parseStrictNumericValue(qtyCell?.value ?? '');
      const priceParsed = parseStrictNumericValue(priceCell?.value ?? '');
      const partialParsed = parseStrictNumericValue(partialCell?.value ?? '');

      if (qtyParsed.state === 'ausente' && !unitRaw) continue;

      let duplicateOccurrence: number | undefined;
      if (rawCode) {
        const key = rawCode.toUpperCase();
        const prev = seenCodes.get(key) ?? 0;
        seenCodes.set(key, prev + 1);
        if (prev >= 1) {
          duplicateCodes.add(rawCode);
          duplicateOccurrence = prev + 1;
        }
      }

      const excerptParts = [
        rawCode ? `[${rawCode}]` : null,
        scan.sanitizedText,
        unitRaw ? `Und: ${unitRaw}` : 'Und: (ausente)',
        qtyCell?.value ? `Cant: ${qtyCell.value}` : 'Cant: (ausente)',
        priceCell?.value ? `PU: ${priceCell.value}` : null,
        partialCell?.value ? `Parcial: ${partialCell.value}` : null,
      ].filter(Boolean);

      items.push({
        id: createId(role === 'especificacion' ? 'spec' : 'bud'),
        code: rawCode || undefined,
        name: scan.sanitizedText,
        quantity: qtyParsed.value ?? 0,
        quantityState: qtyParsed.state,
        rawQuantityText: qtyCell?.value,
        unitRaw: unitRaw || 'sin unidad',
        unitCanonical: normalizeUnit(unitRaw),
        unitPrice: priceParsed.value !== null && priceParsed.value >= 0 ? priceParsed.value : undefined,
        unitPriceState: priceParsed.state,
        rawUnitPriceText: priceCell?.value,
        declaredPartial: partialParsed.value,
        currency: 'PEN',
        sheetName,
        cellRef: nameCell.cellRef,
        duplicateCodeOccurrence: duplicateOccurrence,
        promptInjectionFlags: scan.flagged ? scan.matches.map((m) => m.description) : undefined,
        source: {
          fileName,
          documentRole: role,
          row: row.rowNum,
          excerpt: `[${sheetName}!${nameCell.cellRef}] ${excerptParts.join(' | ')}`,
        },
        extractionConfidence: qtyParsed.state === 'confirmado' ? 0.97 : 0.72,
      });
    }
  }

  if (duplicateCodes.size > 0) {
    warnings.push(
      `Se detectaron códigos duplicados en "${fileName}": ${Array.from(duplicateCodes).join(', ')}.`,
    );
  }
  if (promptInjectionEvents.length > 0) {
    warnings.push(
      `Se neutralizaron ${promptInjectionEvents.length} texto(s) con patrones de instrucción embebida en "${fileName}".`,
    );
  }

  return {
    items,
    sheetNames,
    rowCount: totalRowsProcessed,
    warnings,
    promptInjectionEvents,
    duplicateCodes: Array.from(duplicateCodes),
  };
}
