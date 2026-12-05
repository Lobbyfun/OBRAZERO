import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseAecCsv } from '@/core/parsers/csvParser';
import { extractPdfPages, parseDeterministicPdfPages } from '@/core/parsers/pdfParser';
import { evaluateMetradosCompliance, matchNormaCatalogEntry } from '@/core/rules/metradosNorma';
import { runZeroVerificationEngine } from '@/core/rules/zeroEngine';
import type { ExtractedLineItem } from '@/types/domain';

function makeItem(
  partial: Partial<ExtractedLineItem> & {
    id: string;
    name: string;
    quantity: number;
    unitRaw: string;
    unitCanonical: ExtractedLineItem['unitCanonical'];
    role: 'especificacion' | 'presupuesto';
  },
): ExtractedLineItem {
  return {
    id: partial.id,
    code: partial.code,
    name: partial.name,
    description: partial.description,
    quantity: partial.quantity,
    unitRaw: partial.unitRaw,
    unitCanonical: partial.unitCanonical,
    unitPrice: partial.unitPrice,
    extractionConfidence: 0.96,
    source: {
      fileName: partial.role === 'especificacion' ? 'spec.pdf' : 'budget.pdf',
      documentRole: partial.role,
      page: 1,
      excerpt: partial.name,
    },
  };
}

describe('Norma Técnica de Metrados (MVCS — Perú)', () => {
  it('detecta unidad fuera de norma en pintura (OE.3.11.1, Pág. 75: gal vs m²)', () => {
    const spec = [
      makeItem({
        id: 's1',
        code: '03.01',
        name: 'Pintura látex satinado en muros interiores',
        quantity: 200,
        unitRaw: 'm2',
        unitCanonical: 'm2',
        role: 'especificacion',
      }),
    ];
    const budget = [
      makeItem({
        id: 'b1',
        code: '03.01',
        name: 'Pintura látex satinado en muros interiores',
        quantity: 12,
        unitRaw: 'gal',
        unitCanonical: 'gal',
        unitPrice: 95,
        role: 'presupuesto',
      }),
    ];

    const report = evaluateMetradosCompliance(spec, budget);
    const unitIssue = report.issues.find((i) => i.oeCode === 'OE.3.11.1' && i.severity === 'critica');
    expect(unitIssue).toBeDefined();
    expect(unitIssue?.normaPage).toBe(75);
  });

  it('no confunde códigos personalizados de contratista (1.1.3.1 Trazo) con OE.1.1.3.1 Limpieza', () => {
    const entry = matchNormaCatalogEntry('Trazo, niveles y replanteo preliminar', '1.1.3.1');
    expect(entry?.oeCode).toBe('OE.1.1.9.1');
    expect(entry?.normaPage).toBe(22);

    const directOe = matchNormaCatalogEntry('Cualquier glosa', 'OE.2.6.1');
    expect(directOe?.oeCode).toBe('OE.2.6.1');
  });

  it('audita end-to-end el caso real de Vivienda Arquico (Ate Vitarte, Lima) en PDF y CSV', async () => {
    const specBuf = fs.readFileSync(
      path.resolve(process.cwd(), 'public/samples/Especificaciones_Metrados_Vivienda_Ate_Vitarte.pdf'),
    );
    const budBuf = fs.readFileSync(
      path.resolve(process.cwd(), 'public/samples/Presupuesto_Estructuras_Vivienda_Ate_Vitarte.pdf'),
    );

    const specPdf = await extractPdfPages(
      specBuf.buffer.slice(specBuf.byteOffset, specBuf.byteOffset + specBuf.byteLength),
    );
    const budPdf = await extractPdfPages(
      budBuf.buffer.slice(budBuf.byteOffset, budBuf.byteOffset + budBuf.byteLength),
    );

    expect(specPdf.pageCount).toBe(5);
    expect(budPdf.pageCount).toBe(2);

    const specItems = parseDeterministicPdfPages(
      specPdf.pages,
      'Especificaciones_Metrados_Vivienda_Ate_Vitarte.pdf',
      'especificacion',
    );
    const budgetItems = parseDeterministicPdfPages(
      budPdf.pages,
      'Presupuesto_Estructuras_Vivienda_Ate_Vitarte.pdf',
      'presupuesto',
    );

    expect(specItems).toHaveLength(30);
    expect(budgetItems).toHaveLength(29);

    const audit = runZeroVerificationEngine({
      ownerUid: 'u1',
      projectId: 'proj-ate',
      runId: 'run-ate-pdf',
      specItems,
      budgetItems,
    });

    // Real quantitative findings:
    // 1 omitted (1.2.1 Seguridad SST OE.1.2) + 3 surpluses (Cimientos +9.90 m3, Acero Col. +205.25 kg, Eliminacion +4.91 m3) + 26 matches
    expect(audit.summary.unmatchedOrAmbiguous).toBe(1);
    expect(audit.summary.surpluses).toBe(3);
    expect(audit.summary.deficits).toBe(0);
    expect(audit.summary.matches).toBe(26);
    expect(audit.summary.traceablePercent).toBe(100);
    expect(audit.summary.estimatedTotalImpact).toBeCloseTo(4030.23, 2);

    // Normative compliance checks (MVCS + RNE E.060 + RNE G.050)
    const norm = audit.normativeAudit;
    expect(norm.issues.some((i) => i.oeCode === 'OE.1.2' && i.severity === 'critica')).toBe(true);
    expect(norm.issues.filter((i) => i.oeCode === 'RNE E.060' && i.severity === 'critica')).toHaveLength(4);
    expect(norm.issues.some((i) => i.oeCode === 'OE.2.1.6' && i.severity === 'alerta')).toBe(true);
    expect(norm.issues.some((i) => i.oeCode === 'OE.2.6.1' && i.severity === 'alerta')).toBe(true);
    expect(norm.issues.some((i) => i.oeCode === 'OE.2.3.9.2.4' && i.severity === 'conforme')).toBe(true);
    expect(norm.complianceScore).toBeLessThan(40);

    // Verify Excel-ready CSV pair produces the exact same audit results
    const specCsv = parseAecCsv(
      fs.readFileSync(
        path.resolve(process.cwd(), 'documentos_obra/ate_vitarte/Especificaciones_Metrados_Vivienda_Ate_Vitarte.csv'),
        'utf8',
      ),
      'Especificaciones_Metrados_Vivienda_Ate_Vitarte.csv',
      'especificacion',
    );
    const budCsv = parseAecCsv(
      fs.readFileSync(
        path.resolve(process.cwd(), 'documentos_obra/ate_vitarte/Presupuesto_Estructuras_Vivienda_Ate_Vitarte.csv'),
        'utf8',
      ),
      'Presupuesto_Estructuras_Vivienda_Ate_Vitarte.csv',
      'presupuesto',
    );
    expect(specCsv.items).toHaveLength(30);
    expect(budCsv.items).toHaveLength(29);

    const auditCsv = runZeroVerificationEngine({
      ownerUid: 'u1',
      projectId: 'proj-ate',
      runId: 'run-ate-csv',
      specItems: specCsv.items,
      budgetItems: budCsv.items,
    });
    expect(auditCsv.summary.estimatedTotalImpact).toBeCloseTo(4030.23, 2);
  });

  it('valida el Presupuesto Corregido 100% Norma OE (Ate Vitarte) con 31 partidas OE.* y 100% cumplimiento', async () => {
    const corrBuf = fs.readFileSync(
      path.resolve(process.cwd(), 'documentos_obra/ate_vitarte/Presupuesto_Corregido_Norma_OE_Ate_Vitarte.pdf'),
    );
    const corrPdf = await extractPdfPages(
      corrBuf.buffer.slice(corrBuf.byteOffset, corrBuf.byteOffset + corrBuf.byteLength),
    );

    expect(corrPdf.pageCount).toBe(2);
    const corrItems = parseDeterministicPdfPages(
      corrPdf.pages,
      'Presupuesto_Corregido_Norma_OE_Ate_Vitarte.pdf',
      'presupuesto',
    );

    expect(corrItems).toHaveLength(31);
    expect(corrItems.every((it) => it.code?.startsWith('OE.'))).toBe(true);

    const compliance = evaluateMetradosCompliance(corrItems, corrItems);
    expect(compliance.complianceScore).toBe(100);
    expect(compliance.issues.filter((i) => i.severity === 'critica')).toHaveLength(0);
    expect(compliance.issues.filter((i) => i.severity === 'alerta')).toHaveLength(0);
    expect(compliance.issues.some((i) => i.oeCode === 'OE.2.3.9.2.4' && i.severity === 'conforme')).toBe(true);
  });
});
