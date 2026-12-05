import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseAecCsv } from '@/core/parsers/csvParser';
import { extractPdfPages, parseDeterministicPdfPages } from '@/core/parsers/pdfParser';
import { runZeroVerificationEngine } from '@/core/rules/zeroEngine';

describe('Extracción real con PDF.js sobre los PDFs multipágina de prueba (Vivienda A-01)', () => {
  it('extrae páginas exactas y audita ambos PDFs reales sin perder partidas ni trazabilidad', async () => {
    const specBuf = fs.readFileSync(
      path.resolve(process.cwd(), 'public/samples/especificacion_tecnica_vivienda_A01.pdf'),
    );
    const budgetBuf = fs.readFileSync(
      path.resolve(process.cwd(), 'public/samples/presupuesto_obra_vivienda_A01.pdf'),
    );

    const specAb = specBuf.buffer.slice(specBuf.byteOffset, specBuf.byteOffset + specBuf.byteLength);
    const budgetAb = budgetBuf.buffer.slice(
      budgetBuf.byteOffset,
      budgetBuf.byteOffset + budgetBuf.byteLength,
    );

    const specPdf = await extractPdfPages(specAb);
    const budgetPdf = await extractPdfPages(budgetAb);

    expect(specPdf.pageCount).toBe(5);
    expect(budgetPdf.pageCount).toBe(2);

    const specItems = parseDeterministicPdfPages(
      specPdf.pages,
      'especificacion_tecnica_vivienda_A01.pdf',
      'especificacion',
    );
    const budgetItems = parseDeterministicPdfPages(
      budgetPdf.pages,
      'presupuesto_obra_vivienda_A01.pdf',
      'presupuesto',
    );

    expect(specItems).toHaveLength(7);
    expect(budgetItems).toHaveLength(6);

    const doorsSpec = specItems.find((i) => i.code === '01.01');
    const doorsBudget = budgetItems.find((i) => i.code === '01.01');
    expect(doorsSpec?.source.page).toBe(2);
    expect(doorsBudget?.source.page).toBe(1);
    expect(doorsBudget?.unitPrice).toBe(450);

    const audit = runZeroVerificationEngine({
      ownerUid: 'u1',
      projectId: 'proj-a01',
      runId: 'run-pdf-e2e',
      specItems,
      budgetItems,
    });

    expect(audit.summary.deficits).toBe(2);
    expect(audit.summary.surpluses).toBe(1);
    expect(audit.summary.matches).toBe(2);
    expect(audit.summary.incompatibleUnits).toBe(1);
    expect(audit.summary.unmatchedOrAmbiguous).toBe(1);
    expect(audit.summary.estimatedTotalImpact).toBe(4042);
    expect(audit.summary.traceablePercent).toBe(100);
  });

  it('audita exactamente los nuevos PDFs y CSVs de Edificio Residencial Los Cedros (10 partidas)', async () => {
    const specBuf = fs.readFileSync(
      path.resolve(process.cwd(), 'documentos_obra/Especificaciones_Tecnicas_Edificio_Los_Cedros.pdf'),
    );
    const budgetBuf = fs.readFileSync(
      path.resolve(process.cwd(), 'documentos_obra/Presupuesto_Obra_Edificio_Los_Cedros.pdf'),
    );

    const specPdf = await extractPdfPages(
      specBuf.buffer.slice(specBuf.byteOffset, specBuf.byteOffset + specBuf.byteLength),
    );
    const budgetPdf = await extractPdfPages(
      budgetBuf.buffer.slice(budgetBuf.byteOffset, budgetBuf.byteOffset + budgetBuf.byteLength),
    );

    expect(specPdf.pageCount).toBe(5);
    expect(budgetPdf.pageCount).toBe(2);

    const specItems = parseDeterministicPdfPages(
      specPdf.pages,
      'Especificaciones_Tecnicas_Edificio_Los_Cedros.pdf',
      'especificacion',
    );
    const budgetItems = parseDeterministicPdfPages(
      budgetPdf.pages,
      'Presupuesto_Obra_Edificio_Los_Cedros.pdf',
      'presupuesto',
    );

    expect(specItems).toHaveLength(10);
    expect(budgetItems).toHaveLength(9);

    const auditPdf = runZeroVerificationEngine({
      ownerUid: 'u1',
      projectId: 'proj-cedros',
      runId: 'run-cedros-pdf',
      specItems,
      budgetItems,
    });

    expect(auditPdf.summary.deficits).toBe(4);
    expect(auditPdf.summary.surpluses).toBe(1);
    expect(auditPdf.summary.matches).toBe(3);
    expect(auditPdf.summary.incompatibleUnits).toBe(1);
    expect(auditPdf.summary.unmatchedOrAmbiguous).toBe(1);
    expect(auditPdf.summary.estimatedTotalImpact).toBe(27522.5);
    expect(auditPdf.summary.traceablePercent).toBe(100);

    // Also verify the Excel-ready CSV pair produces the exact same audit result
    const specCsv = parseAecCsv(
      fs.readFileSync(
        path.resolve(process.cwd(), 'documentos_obra/Especificaciones_Tecnicas_Edificio_Los_Cedros.csv'),
        'utf8',
      ),
      'Especificaciones_Tecnicas_Edificio_Los_Cedros.csv',
      'especificacion',
    );
    const budgetCsv = parseAecCsv(
      fs.readFileSync(
        path.resolve(process.cwd(), 'documentos_obra/Presupuesto_Obra_Edificio_Los_Cedros.csv'),
        'utf8',
      ),
      'Presupuesto_Obra_Edificio_Los_Cedros.csv',
      'presupuesto',
    );

    expect(specCsv.items).toHaveLength(10);
    expect(budgetCsv.items).toHaveLength(9);

    const auditCsv = runZeroVerificationEngine({
      ownerUid: 'u1',
      projectId: 'proj-cedros',
      runId: 'run-cedros-csv',
      specItems: specCsv.items,
      budgetItems: budgetCsv.items,
    });

    expect(auditCsv.summary.estimatedTotalImpact).toBe(27522.5);
    expect(auditCsv.summary.traceablePercent).toBe(100);
  });
});
