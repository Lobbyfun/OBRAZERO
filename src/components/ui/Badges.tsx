import type { FindingCategory, ReviewStatus } from '@/types/domain';

const CATEGORY_META: Record<
  FindingCategory,
  { label: string; dot: string; text: string }
> = {
  deficit: {
    label: 'Déficit',
    dot: 'bg-[#EE690B]',
    text: 'text-[#83371D]',
  },
  exceso: {
    label: 'Exceso',
    dot: 'bg-[#2E3E4B]',
    text: 'text-[#2E3E4B]',
  },
  conforme: {
    label: 'Conforme',
    dot: 'bg-[#15803D]',
    text: 'text-[#166534]',
  },
  unidad_incompatible: {
    label: 'Unidad incompatible',
    dot: 'bg-[#DC2626]',
    text: 'text-[#991B1B]',
  },
  partida_ambigua: {
    label: 'Partida ambigua',
    dot: 'bg-[#B45309]',
    text: 'text-[#83371D]',
  },
  sin_correspondencia_presupuesto: {
    label: 'Omitida',
    dot: 'bg-[#DC2626]',
    text: 'text-[#991B1B]',
  },
  sin_correspondencia_especificacion: {
    label: 'Sin respaldo',
    dot: 'bg-[#B45309]',
    text: 'text-[#83371D]',
  },
  peligro_inmediato: {
    label: 'Peligro inmediato',
    dot: 'bg-[#DC2626]',
    text: 'text-[#991B1B]',
  },
  inspeccion_prioritaria: {
    label: 'Inspección prioritaria',
    dot: 'bg-[#EE690B]',
    text: 'text-[#83371D]',
  },
  evaluacion_programada: {
    label: 'Evaluación programada',
    dot: 'bg-[#2E3E4B]',
    text: 'text-[#2E3E4B]',
  },
  monitoreo_preventivo: {
    label: 'Monitoreo preventivo',
    dot: 'bg-[#5C6B78]',
    text: 'text-[#5C6B78]',
  },
};

export function CategoryBadge({ category }: { category: FindingCategory }) {
  const meta = CATEGORY_META[category];
  if (category === 'peligro_inmediato') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium rounded-[3px] bg-[#DC2626] text-white whitespace-nowrap">
        <span className="h-1.5 w-1.5 rounded-full bg-white" />
        {meta.label}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium rounded-[3px] bg-[#F3F2EE] border border-[#0B1014]/12 whitespace-nowrap ${meta.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

const STATUS_META: Record<ReviewStatus, { label: string; dot: string; text: string }> = {
  pendiente: {
    label: 'Pendiente',
    dot: 'bg-[#EE690B]',
    text: 'text-[#2E3E4B]',
  },
  revisado: {
    label: 'Revisado',
    dot: 'bg-[#15803D]',
    text: 'text-[#2E3E4B]',
  },
  descartado: {
    label: 'Descartado',
    dot: 'bg-[#94A3B8]',
    text: 'text-[#5C6B78]',
  },
};

export function ReviewStatusBadge({ status }: { status: ReviewStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-normal whitespace-nowrap ${meta.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function EngineBadge({
  engine,
}: {
  engine: 'gemini-ai-logic' | 'parser-determinista' | 'reglas-locales-demo';
}) {
  const isLive = engine === 'gemini-ai-logic';
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-tech text-[#BBD3EB] bg-[#16202A] border border-[#BBD3EB]/18 px-2 py-0.5 rounded-[3px]">
      <span className={`h-1.5 w-1.5 rounded-full ${isLive ? 'bg-[#4ADE80]' : 'bg-[#EE690B]'}`} />
      {isLive
        ? 'Lectura asistida verificada'
        : engine === 'parser-determinista'
          ? 'Verificación directa'
          : 'Evaluación preventiva'}
    </span>
  );
}
