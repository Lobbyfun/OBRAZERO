import { useState, type FormEvent } from 'react';
import { Check, MapPin } from 'lucide-react';
import { useApp } from '@/app/AppProvider';
import { ProjectFormSchema } from '@/core/validation/schemas';
import { formatDateTime } from '@/utils/format';

export function ProjectsPage() {
  const { projects, activeProjectId, setActiveProjectId, findings, createProject } = useApp();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [location, setLocation] = useState('Lima, Perú');
  const [type, setType] = useState('Edificación residencial');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = ProjectFormSchema.safeParse({ code, name, location, type, description });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Completa los campos obligatorios.');
      return;
    }

    setCreating(true);
    try {
      await createProject(parsed.data);
      setCode('');
      setName('');
      setDescription('');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-[28px] leading-[1.15] font-medium tracking-[-0.02em] text-[#171717]">
          Proyectos
        </h1>
        <p className="text-sm text-[#525252]">
          Organiza expedientes, hallazgos e inspecciones de manera privada por cada obra
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          {projects.map((p) => {
            const projFindings = findings.filter((f) => f.projectId === p.id);
            const pending = projFindings.filter((f) => f.status === 'pendiente').length;
            const isActive = p.id === activeProjectId;

            return (
              <div
                key={p.id}
                className={`surface-card rounded-xl p-5 transition-colors ${
                  isActive ? 'border-[#EE690B]/60' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="cite-tag">{p.code}</span>
                      <span className="text-xs text-[#737373]">{p.type}</span>
                    </div>
                    <h2 className="text-base font-medium text-[#171717]">{p.name}</h2>
                    <div className="flex items-center gap-1.5 text-xs text-[#737373]">
                      <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>{p.location}</span>
                      <span>·</span>
                      <span>{formatDateTime(p.createdAt)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveProjectId(p.id)}
                    className={`btn-press h-8 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-medium shrink-0 ${
                      isActive
                        ? 'bg-[#F4F4F5] text-[#171717] border border-[#171717]/10'
                        : 'bg-[#171717] hover:bg-[#262626] text-white'
                    }`}
                  >
                    {isActive ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#16A34A]" strokeWidth={1.5} />
                        Activa
                      </>
                    ) : (
                      'Seleccionar'
                    )}
                  </button>
                </div>

                {p.description && (
                  <p className="mt-3 text-xs text-[#525252] leading-relaxed">{p.description}</p>
                )}

                <div className="mt-4 pt-3 border-t border-[#171717]/8 flex items-center gap-6 text-xs font-mono-tech text-[#525252]">
                  <span>Hallazgos {projFindings.length}</span>
                  <span className={pending > 0 ? 'text-[#C2410C]' : ''}>
                    Pendientes {pending}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <section className="lg:col-span-5 surface-card rounded-xl p-6 space-y-5">
          <h2 className="text-[15px] font-medium text-[#171717]">Registrar obra</h2>

          {error && (
            <div className="rounded-lg border border-[#DC2626]/25 bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
              {error}
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="proj-code" className="block text-[#525252] mb-1.5">
                  Código
                </label>
                <input
                  id="proj-code"
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="EDIF-B02"
                  required
                  className="w-full h-9 rounded-lg border border-[#171717]/12 bg-white px-3 text-[13px] font-mono-tech text-[#171717]"
                />
              </div>
              <div className="col-span-2">
                <label htmlFor="proj-name" className="block text-[#525252] mb-1.5">
                  Nombre de la obra
                </label>
                <input
                  id="proj-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Edificio Residencial Los Cedros"
                  required
                  className="w-full h-9 rounded-lg border border-[#171717]/12 bg-white px-3 text-[13px] text-[#171717]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="proj-location" className="block text-[#525252] mb-1.5">
                  Ubicación
                </label>
                <input
                  id="proj-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                  className="w-full h-9 rounded-lg border border-[#171717]/12 bg-white px-3 text-[13px] text-[#171717]"
                />
              </div>
              <div>
                <label htmlFor="proj-type" className="block text-[#525252] mb-1.5">
                  Tipología
                </label>
                <input
                  id="proj-type"
                  type="text"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  required
                  className="w-full h-9 rounded-lg border border-[#171717]/12 bg-white px-3 text-[13px] text-[#171717]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="proj-desc" className="block text-[#525252] mb-1.5">
                Alcance
              </label>
              <textarea
                id="proj-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descripción de la etapa constructiva"
                className="w-full rounded-lg border border-[#171717]/12 bg-white px-3 py-2 text-xs text-[#171717]"
              />
            </div>

            <button
              type="submit"
              disabled={creating}
              className="btn-press w-full h-10 rounded-lg bg-[#EE690B] hover:bg-[#D45B06] text-white text-[13px] font-medium disabled:opacity-50"
            >
              {creating ? 'Creando obra...' : 'Crear y activar obra'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
