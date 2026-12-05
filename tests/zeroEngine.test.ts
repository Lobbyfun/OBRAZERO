import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseAecCsv } from '@/core/parsers/csvParser';
import { runZeroVerificationEngine } from '@/core/rules/zeroEngine';
import type { ExtractedLineItem } from '@/types/domain';

function makeItem(partial: Partial<ExtractedLineItem> & {
  id: string;
  name: string;
  quantity: number;
  unitRaw: string;
  unitCanonical: ExtractedLineItem['unitCanonical'];
  role: 'especificacion' | 'presupuesto';
}): ExtractedLineItem {
  return {
    id: partial.id,
    code: partial.code,
    name: partial.name,
    quantity: partial.quantity,
    unitRaw: partial.unitRaw,
    unitCanonical: partial.unitCanonical,
    unitPrice: partial.unitPrice,
    extractionConfidence: 0.99,
    source: partial.source ?? {
      fileName: partial.role === 'especificacion' ? 'spec.pdf' : 'budget.pdf',
      documentRole: partial.role,
      page: 1,
      excerpt: `${partial.name} | ${partial.quantity} ${partial.unitRaw}`,
    },
  };
}

describe('RUMI ZERO — Motor determinista de auditoría (Sección 09)', () => {
  it('detecta déficit de 5 puertas (20 vs 15), cita fuentes y estima S/ 2,250.00 a S/ 450/und', () => {
    const spec = [
      makeItem({
        id: 's1',
        code: '01.01',
        name: 'Puertas de madera',
        quantity: 20,
        unitRaw: 'und',
        unitCanonical: 'und',
        role: 'especificacion',
        source: {
          fileName: 'ET-A01.pdf',
          documentRole: 'especificacion',
          page: 2,
          excerpt: '01.01 | Puertas de madera | und | 20',
        },
      }),
    ];
    const budget = [
      makeItem({
        id: 'b1',
        code: '01.01',
        name: 'Puertas de madera',
        quantity: 15,
        unitRaw: 'und',
        unitCanonical: 'und',
        unitPrice: 450,
        role: 'presupuesto',
        source: {
          fileName: 'PRES-A01.pdf',
          documentRole: 'presupuesto',
          page: 1,
          excerpt: '01.01 | Puertas de madera | und | 15 | 450.00',
        },
      }),
    ];

    const res = runZeroVerificationEngine({
      ownerUid: 'u1',
      projectId: 'p1',
      runId: 'r1',
      specItems: spec,
      budgetItems: budget,
    });

    expect(res.findings).toHaveLength(1);
    const finding = res.findings[0];
    expect(finding.category).toBe('deficit');
    expect(finding.quantities?.difference).toBe(5);
    expect(finding.calculation?.estimatedImpact).toBe(2250);
    expect(finding.calculation?.isEstimated).toBe(true);
    expect(finding.sources).toHaveLength(2);
    expect(finding.sources[0].page).toBe(2);
    expect(finding.sources[1].page).toBe(1);
    expect(res.summary.deficits).toBe(1);
    expect(res.summary.traceablePercent).toBe(100);
  });

  it('no genera alerta de diferencia cuando las cantidades coinciden (30 vs 30)', () => {
    const spec = [
      makeItem({
        id: 's2',
        code: '01.03',
        name: 'Luminarias LED 18W',
        quantity: 30,
        unitRaw: 'und',
        unitCanonical: 'und',
        role: 'especificacion',
      }),
    ];
    const budget = [
      makeItem({
        id: 'b2',
        code: '01.03',
        name: 'Luminarias LED 18W',
        quantity: 30,
        unitRaw: 'unidades',
        unitCanonical: 'und',
        unitPrice: 85,
        role: 'presupuesto',
      }),
    ];

    const res = runZeroVerificationEngine({
      ownerUid: 'u1',
      projectId: 'p1',
      runId: 'r2',
      specItems: spec,
      budgetItems: budget,
    });

    expect(res.findings[0].category).toBe('conforme');
    expect(res.findings[0].requiresHumanReview).toBe(false);
    expect(res.findings[0].quantities?.difference).toBe(0);
    expect(res.summary.deficits).toBe(0);
    expect(res.summary.surpluses).toBe(0);
    expect(res.summary.matches).toBe(1);
  });

  it('bloquea cálculo automático ante unidades incompatibles (m2 vs gal) y exige revisión', () => {
    const spec = [
      makeItem({
        id: 's3',
        code: '02.02',
        name: 'Pintura látex satinado',
        quantity: 185.5,
        unitRaw: 'm2',
        unitCanonical: 'm2',
        role: 'especificacion',
      }),
    ];
    const budget = [
      makeItem({
        id: 'b3',
        code: '02.02',
        name: 'Pintura látex satinado',
        quantity: 18,
        unitRaw: 'gal',
        unitCanonical: 'gal',
        unitPrice: 95,
        role: 'presupuesto',
      }),
    ];

    const res = runZeroVerificationEngine({
      ownerUid: 'u1',
      projectId: 'p1',
      runId: 'r3',
      specItems: spec,
      budgetItems: budget,
    });

    const f = res.findings[0];
    expect(f.category).toBe('unidad_incompatible');
    expect(f.requiresHumanReview).toBe(true);
    expect(f.calculation).toBeUndefined();
    expect(res.summary.incompatibleUnits).toBe(1);
    expect(res.summary.estimatedTotalImpact).toBe(0);
  });

  it('marca partida ambigua para revisión humana cuando el emparejamiento es incierto', () => {
    const spec = [
      makeItem({
        id: 's4',
        name: 'Mueble bajo melamine cocina',
        quantity: 4,
        unitRaw: 'ml',
        unitCanonical: 'ml',
        role: 'especificacion',
      }),
    ];
    const budget = [
      makeItem({
        id: 'b4',
        name: 'Mueble melamine dormitorio',
        quantity: 3,
        unitRaw: 'ml',
        unitCanonical: 'ml',
        unitPrice: 320,
        role: 'presupuesto',
      }),
    ];

    const res = runZeroVerificationEngine({
      ownerUid: 'u1',
      projectId: 'p1',
      runId: 'r4',
      specItems: spec,
      budgetItems: budget,
    });

    expect(res.findings[0].category).toBe('partida_ambigua');
    expect(res.findings[0].requiresHumanReview).toBe(true);
    expect(res.findings[0].calculation).toBeUndefined();
  });

  it('audita de extremo a extremo el conjunto CSV sintético Vivienda A-01 con 100% de trazabilidad', () => {
    const specCsv = fs.readFileSync(
      path.resolve(process.cwd(), 'public/samples/especificacion_tecnica_vivienda_A01.csv'),
      'utf8',
    );
    const budgetCsv = fs.readFileSync(
      path.resolve(process.cwd(), 'public/samples/presupuesto_obra_vivienda_A01.csv'),
      'utf8',
    );

    const parsedSpec = parseAecCsv(specCsv, 'especificacion_tecnica_vivienda_A01.csv', 'especificacion');
    const parsedBudget = parseAecCsv(budgetCsv, 'presupuesto_obra_vivienda_A01.csv', 'presupuesto');

    expect(parsedSpec.items).toHaveLength(7);
    expect(parsedBudget.items).toHaveLength(6);

    const audit = runZeroVerificationEngine({
      ownerUid: 'u1',
      projectId: 'proj-a01',
      runId: 'run-csv-a01',
      specItems: parsedSpec.items,
      budgetItems: parsedBudget.items,
    });

    // Expected: 2 deficits (Puertas 5*450=2250, Ventanas 2*680=1360), 1 surplus (Ceramico 6*72=432),
    // 2 conformes (Luminarias, Tarrajeo), 1 incompatible (Pintura m2 vs gal), 1 omitted (Cisterna)
    expect(audit.summary.deficits).toBe(2);
    expect(audit.summary.surpluses).toBe(1);
    expect(audit.summary.matches).toBe(2);
    expect(audit.summary.incompatibleUnits).toBe(1);
    expect(audit.summary.unmatchedOrAmbiguous).toBe(1);
    expect(audit.summary.estimatedTotalImpact).toBe(4042);
    expect(audit.summary.traceablePercent).toBe(100);
  });
});
