import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useApp } from '@/app/AppProvider';
import { CategoryBadge, ReviewStatusBadge } from '@/components/ui/Badges';
import { useActiveProjectData } from '@/hooks/useActiveProject';
import type { ModuleKind, ReviewStatus } from '@/types/domain';
import { formatPen } from '@/utils/format';

export function EvidencePage() {
  const { setSelectedFinding, setRfiModalFinding } = useApp();
  const { project, projectFindings } = useActiveProjectData();

  const [queryText, setQueryText] = useState('');
  const [moduleFilter, setModuleFilter] = useState<'all' | ModuleKind>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ReviewStatus>('all');

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return projectFindings.filter((f) => {
      if (moduleFilter !== 'all' && f.module !== moduleFilter) return false;
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;
      if (!q) return true;
      return (
        f.title.toLowerCase().includes(q) ||
        f.evidenceSummary.toLowerCase().includes(q) ||
        f.sources.some(
          (s) => s.fileName.toLowerCase().includes(q) || s.excerpt.toLowerCase().includes(q),
        )
      );
    });
  }, [projectFindings, queryText, moduleFilter, statusFilter]);

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-[28px] leading-[1.15] font-medium tracking-[-0.02em] text-[#171717]">
          Evidencias
        </h1>
        <p className="text-sm text-[#525252]">
          Registro trazable de {project?.name}: fragmentos literales, cálculos y limitaciones técnicas
        </p>
      </div>

      {/* Filters */}
      <div className="surface-card rounded-xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Buscar partida o documento"
            className="w-full h-9 rounded-lg border border-[#171717]/12 bg-white pl-9 pr-3 text-[13px] text-[#171717]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Filtrar por módulo"
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value as 'all' | ModuleKind)}
            className="h-9 rounded-lg border border-[#171717]/12 px-2.5 bg-white text-[#171717]"
          >
            <option value="all">Todos los módulos</option>
            <option value="zero">Auditoría Zero</option>
            <option value="shield">Obra Shield</option>
          </select>

          <select
            aria-label="Filtrar por estado de revisión"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ReviewStatus)}
            className="h-9 rounded-lg border border-[#171717]/12 px-2.5 bg-white text-[#171717]"
          >
            <option value="all">Todos los estados</option>
            <option value="pendiente">Pendiente</option>
            <option value="revisado">Revisado</option>
            <option value="descartado">Descartado</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card rounded-xl p-10 text-center text-sm text-[#737373]">
          Sin hallazgos para los filtros actuales
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((f) => (
            <article key={f.id} className="surface-card rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="cite-tag">
                      {f.module === 'zero' ? 'Auditoría Zero' : 'Obra Shield'}
                    </span>
                    <CategoryBadge category={f.category} />
                    <ReviewStatusBadge status={f.status} />
                  </div>
                  <h2 className="text-[15px] font-medium text-[#171717]">{f.title}</h2>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedFinding(f)}
                    className="btn-press h-8 px-3 rounded-lg border border-[#171717]/12 bg-white hover:bg-[#F4F4F5] text-xs font-medium text-[#171717]"
                  >
                    Inspeccionar
                  </button>
                  {f.category !== 'conforme' && (
                    <button
                      type="button"
                      onClick={() => setRfiModalFinding(f)}
                      className="btn-press h-8 px-3 rounded-lg bg-[#171717] hover:bg-[#262626] text-white text-xs font-medium"
                    >
                      Emitir acción
                    </button>
                  )}
                </div>
              </div>

              <p className="text-[13px] text-[#525252] leading-relaxed">{f.evidenceSummary}</p>

              <div className="grid md:grid-cols-2 gap-3">
                {f.sources.map((src, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-[#171717]/8 bg-[#FAFAFA] p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#171717] truncate">{src.fileName}</span>
                      <span className="cite-tag">
                        {src.page ? `p. ${src.page}` : src.row ? `fila ${src.row}` : src.documentRole}
                      </span>
                    </div>
                    <div className="font-mono-tech text-xs text-[#525252] line-clamp-2">
                      “{src.excerpt}”
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#171717]/8 text-xs text-[#737373]">
                <span className="truncate max-w-2xl">{f.limitation}</span>
                {f.calculation?.estimatedImpact !== undefined && (
                  <span className="font-mono-tech font-medium text-[#171717]">
                    {formatPen(f.calculation.estimatedImpact)}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
