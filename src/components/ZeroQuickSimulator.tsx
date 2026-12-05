import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { CategoryBadge } from '@/components/ui/Badges';
import { normalizeUnit } from '@/core/rules/units';
import { runZeroVerificationEngine } from '@/core/rules/zeroEngine';
import { formatPen } from '@/utils/format';

interface Preset {
  label: string;
  name: string;
  reqQty: string;
  reqUnit: string;
  budQty: string;
  budUnit: string;
  unitPrice: string;
}

const PRESETS: Preset[] = [
  {
    label: 'Cimientos (+9.90 m³)',
    name: 'Cimientos corridos mezcla 1:10 + 30% PG',
    reqQty: '13.48',
    reqUnit: 'm3',
    budQty: '23.38',
    budUnit: 'm3',
    unitPrice: '268',
  },
  {
    label: 'Pintura (m² vs gal)',
    name: 'Pintura látex satinado dos manos',
    reqQty: '185.5',
    reqUnit: 'm2',
    budQty: '18',
    budUnit: 'gal',
    unitPrice: '95',
  },
  {
    label: 'Acero columnas (+205 kg)',
    name: 'Acero fy=4200 kg/cm2 en columnas',
    reqQty: '321.47',
    reqUnit: 'kg',
    budQty: '526.72',
    budUnit: 'kg',
    unitPrice: '5.80',
  },
  {
    label: 'Luminarias (conforme)',
    name: 'Luminarias LED empotradas 18W',
    reqQty: '30',
    reqUnit: 'und',
    budQty: '30',
    budUnit: 'unidades',
    unitPrice: '85',
  },
];

export function ZeroQuickSimulator() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(PRESETS[0].name);
  const [reqQty, setReqQty] = useState(PRESETS[0].reqQty);
  const [reqUnit, setReqUnit] = useState(PRESETS[0].reqUnit);
  const [budQty, setBudQty] = useState(PRESETS[0].budQty);
  const [budUnit, setBudUnit] = useState(PRESETS[0].budUnit);
  const [unitPrice, setUnitPrice] = useState(PRESETS[0].unitPrice);

  function loadPreset(p: Preset) {
    setName(p.name);
    setReqQty(p.reqQty);
    setReqUnit(p.reqUnit);
    setBudQty(p.budQty);
    setBudUnit(p.budUnit);
    setUnitPrice(p.unitPrice);
  }

  const liveFinding = useMemo(() => {
    const rq = Number(reqQty);
    const bq = Number(budQty);
    const pu = unitPrice.trim() === '' ? undefined : Number(unitPrice);
    if (!name.trim() || !Number.isFinite(rq) || !Number.isFinite(bq) || rq < 0 || bq < 0) {
      return null;
    }

    const res = runZeroVerificationEngine({
      ownerUid: 'sim',
      projectId: 'sim',
      runId: 'sim',
      specItems: [
        {
          id: 'sim-s',
          code: 'SIM.01',
          name,
          quantity: rq,
          unitRaw: reqUnit,
          unitCanonical: normalizeUnit(reqUnit),
          extractionConfidence: 1,
          source: {
            fileName: 'simulador.especificacion',
            documentRole: 'especificacion',
            row: 1,
            excerpt: `${name} | ${rq} ${reqUnit}`,
          },
        },
      ],
      budgetItems: [
        {
          id: 'sim-b',
          code: 'SIM.01',
          name,
          quantity: bq,
          unitRaw: budUnit,
          unitCanonical: normalizeUnit(budUnit),
          unitPrice: pu !== undefined && Number.isFinite(pu) && pu >= 0 ? pu : undefined,
          extractionConfidence: 1,
          source: {
            fileName: 'simulador.presupuesto',
            documentRole: 'presupuesto',
            row: 1,
            excerpt: `${name} | ${bq} ${budUnit}${pu !== undefined ? ` | PU S/ ${pu}` : ''}`,
          },
        },
      ],
    });

    return res.findings[0] ?? null;
  }, [name, reqQty, reqUnit, budQty, budUnit, unitPrice]);

  return (
    <section className="bg-white rounded-md border border-[#0B1014]/12 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-5 py-3 bg-[#FAF9F6] hover:bg-[#F3F2EE] flex items-center justify-between gap-4 text-left transition-colors"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="cite-tag">APU / Unidades</span>
          <span className="text-[13px] font-medium text-[#0B1014]">
            Calculadora de verificación rápida por partida
          </span>
          <span className="text-xs text-[#5C6B78] hidden sm:inline">
            Prueba sensibilidad de metrados, precios unitarios y bloqueo de unidades incompatibles
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2E3E4B] shrink-0">
          {open ? 'Ocultar' : 'Abrir'}
          {open ? (
            <ChevronUp className="w-4 h-4 text-[#5C6B78]" strokeWidth={1.5} />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#5C6B78]" strokeWidth={1.5} />
          )}
        </span>
      </button>

      {open && (
        <div className="p-5 border-t border-[#0B1014]/10 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => loadPreset(p)}
                className="btn-press h-7 px-2.5 rounded-[4px] text-xs border border-[#0B1014]/12 bg-[#FAF9F6] hover:bg-[#EAE8E2] text-[#2E3E4B] hover:text-[#0B1014]"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-xs">
            <div className="col-span-2">
              <label className="block text-[#5C6B78] mb-1">Partida</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-9 rounded-[4px] border border-[#0B1014]/15 bg-white px-3 text-[13px] text-[#0B1014]"
              />
            </div>
            <div>
              <label className="block text-[#5C6B78] mb-1">Requerido</label>
              <input
                type="number"
                min="0"
                step="any"
                value={reqQty}
                onChange={(e) => setReqQty(e.target.value)}
                className="w-full h-9 rounded-[4px] border border-[#0B1014]/15 bg-white px-3 text-[13px] font-mono-tech text-[#0B1014]"
              />
            </div>
            <div>
              <label className="block text-[#5C6B78] mb-1">Unidad esp.</label>
              <input
                type="text"
                value={reqUnit}
                onChange={(e) => setReqUnit(e.target.value)}
                className="w-full h-9 rounded-[4px] border border-[#0B1014]/15 bg-white px-3 text-[13px] font-mono-tech text-[#0B1014]"
              />
            </div>
            <div>
              <label className="block text-[#5C6B78] mb-1">Presupuestado</label>
              <input
                type="number"
                min="0"
                step="any"
                value={budQty}
                onChange={(e) => setBudQty(e.target.value)}
                className="w-full h-9 rounded-[4px] border border-[#0B1014]/15 bg-white px-3 text-[13px] font-mono-tech text-[#0B1014]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[#5C6B78] mb-1">Unid. pres.</label>
                <input
                  type="text"
                  value={budUnit}
                  onChange={(e) => setBudUnit(e.target.value)}
                  className="w-full h-9 rounded-[4px] border border-[#0B1014]/15 bg-white px-2.5 text-[13px] font-mono-tech text-[#0B1014]"
                />
              </div>
              <div>
                <label className="block text-[#5C6B78] mb-1">PU (S/)</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  className="w-full h-9 rounded-[4px] border border-[#0B1014]/15 bg-white px-2.5 text-[13px] font-mono-tech text-[#0B1014]"
                />
              </div>
            </div>
          </div>

          {liveFinding && (
            <div className="rounded-[4px] drafting-grid-dark text-[#EEF4FA] border border-[#2E3E4B] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <CategoryBadge category={liveFinding.category} />
                  <span className="text-[13px] font-medium text-white">{liveFinding.title}</span>
                </div>
                <p className="text-xs text-[#BBD3EB]/80 leading-relaxed">
                  {liveFinding.evidenceSummary}
                </p>
                <div className="font-mono-tech text-xs text-[#7F95AB]">
                  {liveFinding.calculation
                    ? liveFinding.calculation.formula
                    : 'Cálculo bloqueado por seguridad de unidades — se exige APU verificado'}
                </div>
              </div>

              <div className="md:text-right shrink-0 border-t md:border-t-0 md:border-l border-[#BBD3EB]/15 pt-3 md:pt-0 md:pl-5">
                <div className="text-[11px] text-[#7F95AB]">Impacto calculado</div>
                {liveFinding.calculation?.estimatedImpact !== undefined ? (
                  <div className="font-mono-tech text-xl font-medium text-white mt-0.5 tabular-nums">
                    {formatPen(liveFinding.calculation.estimatedImpact)}
                  </div>
                ) : liveFinding.category === 'conforme' ? (
                  <div className="text-sm font-medium text-[#4ADE80] mt-0.5">Conforme</div>
                ) : (
                  <div className="text-sm font-medium text-[#F87171] mt-0.5">Revisión requerida</div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
