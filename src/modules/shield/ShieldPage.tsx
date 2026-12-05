import { useMemo, useRef, useState } from 'react';
import { AlertOctagon, Camera, Loader2, ShieldAlert } from 'lucide-react';
import { useApp } from '@/app/AppProvider';
import {
  ShieldPhotoInspector,
  type PhotoAnnotationPin,
} from '@/components/ShieldPhotoInspector';
import { CategoryBadge, EngineBadge } from '@/components/ui/Badges';
import { runShieldAnalysis, type SyntheticShieldCasePreset } from '@/core/ai/rumiVision';
import { SYNTHETIC_SHIELD_CASES } from '@/core/demo/sampleData';
import { useWorkbenchEnter } from '@/core/motion/useMotionSystem';
import { selectNormativeReferencesForShield } from '@/core/rules/normativeSources';
import { evaluateImmediateDanger, MANDATORY_SHIELD_LIMITATION } from '@/core/rules/shieldRules';
import { useActiveProjectData } from '@/hooks/useActiveProject';
import type { ShieldInspection, ShieldQuestionnaire } from '@/types/domain';
import { fileToDataUrl } from '@/utils/format';

const DEFAULT_QUESTIONNAIRE: ShieldQuestionnaire = {
  elementType: 'muro_portante',
  material: 'albanileria_ladrillo',
  buildingAge: 'entre_15_30',
  onsetAndEvolution: 'tras_sismo_o_lluvia',
  locationContext: '',
  additionalNotes: '',
  immediateDangerSignals: {
    activeDetachment: false,
    visibleTiltOrDeformation: false,
    crackingSounds: false,
    primaryColumnOrBeamDamage: false,
    severeDampWithExposedRebar: false,
  },
};

export function ShieldPage() {
  const pageRef = useRef<HTMLDivElement | null>(null);
  const { runtime, recordShieldInspection, setSelectedFinding, setRfiModalFinding, findings } = useApp();
  const { project, projectInspections, projectRuns } = useActiveProjectData();
  const documentaryRisks = projectRuns[0]?.v2?.shieldDocumentaryRisks ?? [];
  useWorkbenchEnter(pageRef, [project?.id]);

  const [title, setTitle] = useState('Inspección preventiva en vivienda');
  const [photoFile, setPhotoFile] = useState<File | undefined>(undefined);
  const [photoName, setPhotoName] = useState<string>('');
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string>('');
  const [photoMimeType, setPhotoMimeType] = useState<string>('image/jpeg');
  const [photoPin, setPhotoPin] = useState<PhotoAnnotationPin | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<SyntheticShieldCasePreset | undefined>(
    undefined,
  );
  const [questionnaire, setQuestionnaire] = useState<ShieldQuestionnaire>(DEFAULT_QUESTIONNAIRE);
  const [running, setRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<ShieldInspection | null>(
    projectInspections[0] ?? null,
  );

  const liveDanger = useMemo(() => evaluateImmediateDanger(questionnaire), [questionnaire]);

  function applyPreset(preset: SyntheticShieldCasePreset) {
    setErrorMsg(null);
    setSelectedPreset(preset);
    setPhotoFile(undefined);
    setPhotoName(preset.photoName);
    setPhotoPreviewUrl(preset.photoUrl);
    setPhotoMimeType('image/jpeg');
    setTitle(preset.defaultTitle);
    setQuestionnaire(preset.defaultQuestionnaire);
    setPhotoPin({
      xPct: 52,
      yPct: 46,
      estimatedWidthMm: preset.id === 'shield-case-plaster' ? '0.3' : '',
    });
  }

  async function handleFileSelect(file: File | undefined) {
    if (!file) return;
    setErrorMsg(null);
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Selecciona una imagen en formato JPG, PNG o WebP.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('La fotografía supera 10 MB. Selecciona una imagen más ligera.');
      return;
    }
    const preview = await fileToDataUrl(file);
    setSelectedPreset(undefined);
    setPhotoFile(file);
    setPhotoName(file.name);
    setPhotoPreviewUrl(preview);
    setPhotoMimeType(file.type || 'image/jpeg');
    if (title === 'Inspección preventiva en vivienda' || selectedPreset) {
      setTitle(`Observación visual — ${file.name.replace(/\.[^.]+$/, '')}`);
    }
  }

  async function handleAnalyze() {
    if (!photoPreviewUrl || !project) {
      setErrorMsg('Carga una fotografía o elige uno de los casos de prueba.');
      return;
    }

    setRunning(true);
    setErrorMsg(null);

    const enrichedQuestionnaire: ShieldQuestionnaire = photoPin
      ? {
          ...questionnaire,
          additionalNotes: [
            questionnaire.additionalNotes.trim(),
            `[Marcador X:${photoPin.xPct}% Y:${photoPin.yPct}%${photoPin.estimatedWidthMm ? `, abertura aprox. ${photoPin.estimatedWidthMm} mm` : ''}]`,
          ]
            .filter(Boolean)
            .join(' '),
        }
      : questionnaire;

    try {
      const res = await runShieldAnalysis({
        ownerUid: runtime.uid,
        projectId: project.id,
        title: title.trim() || 'Inspección visual Obra Shield',
        photoFile,
        photoName,
        photoPreviewUrl,
        photoMimeType,
        questionnaire: enrichedQuestionnaire,
        syntheticPreset: selectedPreset,
      });

      if (!res.ok) {
        setErrorMsg(res.message);
        return;
      }

      await recordShieldInspection(res.inspection, res.finding);
      setActiveResult(res.inspection);
    } catch (err) {
      setErrorMsg(
        `No se pudo completar el análisis: ${err instanceof Error ? err.message : 'Error inesperado'}.`,
      );
    } finally {
      setRunning(false);
    }
  }

  const activeFinding = activeResult
    ? findings.find((f) => f.id === activeResult.findingId) ?? null
    : null;
  const activeNorms = activeResult
    ? selectNormativeReferencesForShield(
        activeResult.questionnaire,
        activeResult.observation.normativeIds,
      )
    : [];

  return (
    <div ref={pageRef} className="space-y-8">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-[28px] leading-[1.15] font-medium tracking-[-0.02em] text-[#171717]">
          Obra Shield · Orientación preventiva visual
        </h1>
        <p className="text-sm text-[#525252]">
          Fotografía de campo y cuestionario técnico para estructurar observaciones y priorizar revisión profesional
        </p>
      </div>

      {/* Quiet Scope Notice */}
      <div className="rounded-md border border-[#0B1014]/12 bg-[#FAF9F6] px-4 py-3 flex items-start gap-2.5 text-xs text-[#2E3E4B]">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#5C6B78]" strokeWidth={1.5} />
        <p>{MANDATORY_SHIELD_LIMITATION}</p>
      </div>

      {/* Obra Shield V2: Documentary Preventive Risk Indicators (Section 17) */}
      {documentaryRisks.length > 0 && (
        <section className="bg-white rounded-md border border-[#0B1014]/12 overflow-hidden">
          <div className="px-5 py-3 bg-[#FAF9F6] border-b border-[#0B1014]/10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h2 className="text-[13px] font-medium text-[#0B1014]">
                Indicios preventivos documentales (expediente activo)
              </h2>
              <span className="cite-tag">{documentaryRisks.length}</span>
            </div>
            <span className="font-mono-tech text-[11px] text-[#5C6B78]">
              Revisión obligatoria por ingeniero colegiado
            </span>
          </div>
          <div className="divide-y divide-[#0B1014]/8">
            {documentaryRisks.map((risk) => {
              const barCls =
                risk.severity === 'CRITICA'
                  ? 'border-l-[#DC2626]'
                  : risk.severity === 'ALTA'
                    ? 'border-l-[#EE690B]'
                    : 'border-l-[#5C6B78]';
              return (
                <div
                  key={risk.id}
                  className={`px-5 py-3 border-l-[3px] ${barCls} grid md:grid-cols-[132px_1fr_92px] gap-2 md:gap-4 items-baseline text-xs`}
                >
                  <div className="font-mono-tech text-[11px] text-[#0B1014] font-medium">
                    {risk.normativeCode ?? 'Control interno'}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-medium text-[#0B1014]">{risk.title}</div>
                    <p className="text-[#5C6B78] leading-relaxed">{risk.detail}</p>
                    <p className="text-[11px] text-[#5C6B78]">{risk.limitation}</p>
                  </div>
                  <div
                    className={`md:text-right font-mono-tech text-[11px] font-medium ${
                      risk.severity === 'CRITICA'
                        ? 'text-[#B91C1C]'
                        : risk.severity === 'ALTA'
                          ? 'text-[#83371D]'
                          : 'text-[#5C6B78]'
                    }`}
                  >
                    {risk.severity}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Deterministic Emergency Banner (only when triggered) */}
      {liveDanger.triggered && (
        <div
          role="alert"
          className="rounded-xl border border-[#DC2626]/40 bg-[#FEF2F2] p-4 flex items-start gap-3 text-sm text-[#991B1B]"
        >
          <AlertOctagon className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" strokeWidth={1.5} />
          <div className="space-y-1.5">
            <div className="font-medium text-[#991B1B]">
              Indicio de peligro inmediato reportado
            </div>
            <p className="text-xs leading-relaxed">{liveDanger.bannerMessage}</p>
            <ul className="list-disc pl-4 text-xs">
              {liveDanger.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Reference Cases */}
      <section data-stagger className="space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[#171717]">Casos de referencia en obra</span>
          <span className="text-[#737373]">Haz clic para cargar foto y cuestionario</span>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {SYNTHETIC_SHIELD_CASES.map((preset) => {
            const isSelected = selectedPreset?.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`text-left rounded-xl border overflow-hidden transition-colors flex flex-col bg-white ${
                  isSelected
                    ? 'border-[#EE690B] ring-1 ring-[#EE690B]/25'
                    : 'border-[#171717]/10 hover:border-[#171717]/25'
                }`}
              >
                <img
                  src={preset.photoUrl}
                  alt={preset.label}
                  className="h-28 w-full object-cover border-b border-[#171717]/8"
                />
                <div className="p-3 space-y-0.5">
                  <div className="text-[13px] font-medium text-[#171717] leading-snug">
                    {preset.label}
                  </div>
                  <div className="text-xs text-[#737373] line-clamp-1">{preset.defaultTitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Photo + Form */}
        <section className="lg:col-span-6 surface-card rounded-xl p-6 space-y-6">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[#171717]">
                Fotografía e inspector de campo
              </span>
              {photoPreviewUrl && (
                <label className="text-xs font-medium text-[#EE690B] hover:underline cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={(e) => void handleFileSelect(e.target.files?.[0])}
                  />
                  Cambiar foto
                </label>
              )}
            </div>

            {photoPreviewUrl ? (
              <ShieldPhotoInspector
                photoUrl={photoPreviewUrl}
                photoName={photoName}
                pin={photoPin}
                onPinChange={setPhotoPin}
              />
            ) : (
              <label className="block rounded-lg border border-dashed border-[#171717]/20 hover:border-[#171717]/40 bg-[#FAFAFA] p-6 cursor-pointer transition-colors text-center space-y-2">
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={(e) => void handleFileSelect(e.target.files?.[0])}
                />
                <Camera className="w-5 h-5 text-[#737373] mx-auto" strokeWidth={1.5} />
                <div className="text-[13px] font-medium text-[#171717]">
                  Subir fotografía o usar cámara móvil
                </div>
                <div className="text-xs text-[#737373]">JPG, PNG o WebP hasta 10 MB</div>
              </label>
            )}
          </div>

          <div className="space-y-4 text-xs">
            <div className="text-[13px] font-medium text-[#171717]">Cuestionario contextual</div>

            <div>
              <label htmlFor="shield-title" className="block text-[#525252] mb-1.5">
                Ubicación o referencia
              </label>
              <input
                id="shield-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-9 rounded-lg border border-[#171717]/12 bg-white px-3 text-[13px] text-[#171717]"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="shield-element" className="block text-[#525252] mb-1.5">
                  Elemento observado
                </label>
                <select
                  id="shield-element"
                  value={questionnaire.elementType}
                  onChange={(e) =>
                    setQuestionnaire((q) => ({
                      ...q,
                      elementType: e.target.value as ShieldQuestionnaire['elementType'],
                    }))
                  }
                  className="w-full h-9 rounded-lg border border-[#171717]/12 px-2.5 text-xs bg-white text-[#171717]"
                >
                  <option value="muro_portante">Muro portante o exterior</option>
                  <option value="tabique">Tabique divisorio</option>
                  <option value="columna">Columna</option>
                  <option value="viga">Viga</option>
                  <option value="losa_techo">Losa o techo</option>
                  <option value="piso_cimentacion">Piso o cimentación</option>
                  <option value="desconocido">No estoy seguro</option>
                </select>
              </div>

              <div>
                <label htmlFor="shield-material" className="block text-[#525252] mb-1.5">
                  Material predominante
                </label>
                <select
                  id="shield-material"
                  value={questionnaire.material}
                  onChange={(e) =>
                    setQuestionnaire((q) => ({
                      ...q,
                      material: e.target.value as ShieldQuestionnaire['material'],
                    }))
                  }
                  className="w-full h-9 rounded-lg border border-[#171717]/12 px-2.5 text-xs bg-white text-[#171717]"
                >
                  <option value="albanileria_ladrillo">Albañilería (ladrillo o bloque)</option>
                  <option value="concreto_armado">Concreto armado</option>
                  <option value="adobe_tapial">Adobe o tapial</option>
                  <option value="mixto_drywall">Mixto o drywall</option>
                  <option value="desconocido">Desconocido</option>
                </select>
              </div>

              <div>
                <label htmlFor="shield-age" className="block text-[#525252] mb-1.5">
                  Antigüedad aproximada
                </label>
                <select
                  id="shield-age"
                  value={questionnaire.buildingAge}
                  onChange={(e) =>
                    setQuestionnaire((q) => ({
                      ...q,
                      buildingAge: e.target.value as ShieldQuestionnaire['buildingAge'],
                    }))
                  }
                  className="w-full h-9 rounded-lg border border-[#171717]/12 px-2.5 text-xs bg-white text-[#171717]"
                >
                  <option value="menor_5">Menos de 5 años</option>
                  <option value="entre_5_15">5 a 15 años</option>
                  <option value="entre_15_30">15 a 30 años</option>
                  <option value="mayor_30">Más de 30 años</option>
                  <option value="desconocida">Desconocida</option>
                </select>
              </div>

              <div>
                <label htmlFor="shield-evol" className="block text-[#525252] mb-1.5">
                  Aparición y evolución
                </label>
                <select
                  id="shield-evol"
                  value={questionnaire.onsetAndEvolution}
                  onChange={(e) =>
                    setQuestionnaire((q) => ({
                      ...q,
                      onsetAndEvolution: e.target.value as ShieldQuestionnaire['onsetAndEvolution'],
                    }))
                  }
                  className="w-full h-9 rounded-lg border border-[#171717]/12 px-2.5 text-xs bg-white text-[#171717]"
                >
                  <option value="tras_sismo_o_lluvia">Apareció tras sismo o lluvia intensa</option>
                  <option value="creciendo_progresivamente">Ha crecido o se ha ensanchado</option>
                  <option value="estable_sin_cambios">Estable sin cambios aparentes</option>
                  <option value="desconocida">Evolución desconocida</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="shield-notes" className="block text-[#525252] mb-1.5">
                Notas de contexto
              </label>
              <textarea
                id="shield-notes"
                rows={2}
                value={questionnaire.additionalNotes}
                onChange={(e) =>
                  setQuestionnaire((q) => ({ ...q, additionalNotes: e.target.value }))
                }
                placeholder="Piso, cercanía a vanos o filtraciones"
                className="w-full rounded-lg border border-[#171717]/12 px-3 py-2 text-xs text-[#171717]"
              />
            </div>

            <div className="rounded-lg border border-[#171717]/10 bg-[#FAFAFA] p-4 space-y-2.5">
              <div className="font-medium text-[#171717]">Señales de peligro inmediato</div>
              {(
                [
                  ['activeDetachment', 'Desprendimiento activo de concreto o ladrillo'],
                  ['visibleTiltOrDeformation', 'Inclinación, pandeo o desplome visible'],
                  ['crackingSounds', 'Sonidos o crujidos recientes'],
                  ['primaryColumnOrBeamDamage', 'Fisura gruesa o rotura en columna o viga principal'],
                  ['severeDampWithExposedRebar', 'Humedad severa con acero de refuerzo expuesto'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-start gap-2.5 cursor-pointer text-[#525252]">
                  <input
                    type="checkbox"
                    checked={questionnaire.immediateDangerSignals[key]}
                    onChange={(e) =>
                      setQuestionnaire((q) => ({
                        ...q,
                        immediateDangerSignals: {
                          ...q.immediateDangerSignals,
                          [key]: e.target.checked,
                        },
                      }))
                    }
                    className="mt-0.5 rounded border-[#171717]/30"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-[#DC2626]/25 bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            disabled={running || !photoPreviewUrl}
            onClick={() => void handleAnalyze()}
            className="btn-press w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg bg-[#EE690B] hover:bg-[#D45B06] text-white text-[13px] font-medium disabled:opacity-40"
          >
            {running ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                Analizando evidencia...
              </>
            ) : (
              'Evaluar evidencia y generar orientación'
            )}
          </button>
        </section>

        {/* Right: Structured Result */}
        <section className="lg:col-span-6">
          {!activeResult ? (
            <div className="surface-card rounded-xl p-10 text-center space-y-2">
              <h2 className="text-[15px] font-medium text-[#171717]">Sin evaluación activa</h2>
              <p className="text-xs text-[#737373] max-w-sm mx-auto leading-relaxed">
                Selecciona uno de los casos de referencia o sube una foto para estructurar las
                observaciones visibles, los datos faltantes y las referencias del RNE.
              </p>
            </div>
          ) : (
            <div className="surface-card rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#171717]/8">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <CategoryBadge category={activeResult.observation.urgencyLevel} />
                    <EngineBadge engine={activeResult.engineUsed} />
                    {activeResult.isSyntheticSample && (
                      <span className="cite-tag">Caso de referencia</span>
                    )}
                  </div>
                  <h2 className="text-base font-medium text-[#171717]">{activeResult.title}</h2>
                </div>

                {activeFinding && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedFinding(activeFinding)}
                      className="btn-press h-8 px-2.5 rounded-lg border border-[#171717]/12 bg-white hover:bg-[#F4F4F5] text-xs font-medium text-[#171717]"
                    >
                      Ficha
                    </button>
                    <button
                      type="button"
                      onClick={() => setRfiModalFinding(activeFinding)}
                      className="btn-press h-8 px-2.5 rounded-lg bg-[#EE690B] hover:bg-[#D45B06] text-white text-xs font-medium"
                    >
                      Derivar
                    </button>
                  </div>
                )}
              </div>

              {activeResult.immediateDangerTriggered && activeResult.emergencyBannerMessage && (
                <div className="rounded-lg bg-[#DC2626] text-white p-3.5 text-xs leading-relaxed">
                  {activeResult.emergencyBannerMessage}
                </div>
              )}

              <div className="rounded-lg bg-[#FAFAFA] border border-[#171717]/8 p-4 space-y-1">
                <div className="text-xs font-medium text-[#171717]">Orientación preliminar</div>
                <p className="text-[13px] text-[#525252] leading-relaxed">
                  {activeResult.observation.preliminaryOrientation}
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-medium text-[#171717]">Observaciones visibles</h3>
                <ul className="space-y-1.5 text-[13px] text-[#525252] list-disc pl-4">
                  {activeResult.observation.visibleObservations.map((obs, i) => (
                    <li key={i}>{obs}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-medium text-[#171717]">
                  Información faltante por medir en sitio
                </h3>
                <ul className="space-y-1.5 text-xs text-[#525252] bg-[#FAFAFA] border border-[#171717]/8 rounded-lg p-3.5 list-disc pl-6">
                  {activeResult.observation.missingInformation.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-medium text-[#171717]">Acciones recomendadas</h3>
                <ol className="space-y-1.5 text-[13px] text-[#171717] list-decimal pl-4">
                  {activeResult.observation.recommendedActions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ol>
              </div>

              {activeNorms.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-medium text-[#171717]">
                    Referencias orientativas · RNE Perú
                  </h3>
                  <div className="space-y-2">
                    {activeNorms.map((norm) => (
                      <div key={norm.id} className="rounded-lg border border-[#171717]/8 bg-[#FAFAFA] p-3 text-xs space-y-1">
                        <div className="font-medium text-[#171717]">{norm.code}</div>
                        <p className="text-[#525252]">{norm.scopeSummary}</p>
                        <p className="text-[#737373]">{norm.verificationNote}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-[#171717]/8 text-xs text-[#737373] space-y-1">
                {activeResult.observation.limitations.map((lim, i) => (
                  <p key={i}>{lim}</p>
                ))}
                <p className="font-mono-tech pt-1">
                  {activeResult.observation.confidenceNote} · {activeResult.durationMs} ms
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
