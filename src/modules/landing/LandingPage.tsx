import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import { BuildingGlyphCanvas } from '@/components/BuildingGlyphCanvas';
import { ObraZeroLogo } from '@/components/ObraZeroLogo';
import { useLandingMotion } from '@/core/motion/useMotionSystem';

type WorkbenchTab = 'zero' | 'incompatible' | 'rag' | 'shield';

export function LandingPage() {
  const pageRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('zero');

  useLandingMotion(pageRef);

  return (
    <div ref={pageRef} className="min-h-screen bg-[#F3F2EE] text-[#0B1014]">
      {/* Dark Obsidian (#0B1014) Hero Scene — Monumental Centered Skyscraper + LiDAR Scan */}
      <div className="relative bg-[#0B1014] text-[#EEF4FA] overflow-hidden">
        <BuildingGlyphCanvas imageSrc="/images/hero-skyscraper.jpg" />

        {/* Quiet Top Navigation — Direct Zero-Friction Access */}
        <header className="relative z-20 border-b border-[#BBD3EB]/12 bg-[#0B1014]/70 backdrop-blur-md">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
            <Link to="/" className="flex items-center">
              <ObraZeroLogo variant="dark" size="md" />
            </Link>

            <nav
              className="hidden md:flex items-center gap-8 text-[13.5px] text-[#BBD3EB]/85"
              aria-label="Secciones"
            >
              <a href="#caso-real" className="hover:text-white transition-colors">
                Caso real
              </a>
              <a href="#modulos" className="hover:text-white transition-colors">
                Módulos
              </a>
              <a href="#como-funciona" className="hover:text-white transition-colors">
                Cómo funciona
              </a>
              <a href="#garantias" className="hover:text-white transition-colors">
                Garantías
              </a>
            </nav>

            <div className="flex items-center gap-3">
              <Link
                to="/app/zero"
                className="btn-press h-9 inline-flex items-center px-4 rounded-md bg-[#EE690B] hover:bg-[#D45B06] text-white text-[13px] font-medium"
              >
                Abrir OBRA ZERO
              </Link>
            </div>
          </div>
        </header>

        {/* Centered Monumental Hero Stage */}
        <section className="relative z-20 max-w-[1280px] mx-auto px-6 lg:px-8 pt-20 sm:pt-28 lg:pt-32 pb-16 sm:pb-20 lg:pb-24">
          {/* Quiet CAD Elevation Margin Markers (Desktop XL only) */}
          <div
            aria-hidden="true"
            className="hidden xl:flex flex-col gap-20 absolute left-8 top-28 font-mono-tech text-[10px] tracking-[0.14em] text-[#BBD3EB]/30 select-none"
          >
            <span>EL. +42.00</span>
            <span>EJE 00 · N</span>
            <span>RD 073-2010</span>
          </div>
          <div
            aria-hidden="true"
            className="hidden xl:flex flex-col items-end gap-20 absolute right-8 top-28 font-mono-tech text-[10px] tracking-[0.14em] text-[#BBD3EB]/30 select-none"
          >
            <span>RNE E.060</span>
            <span>RNE G.050</span>
            <span>ENGINE V2.0</span>
          </div>

          <div className="max-w-3xl mx-auto text-center space-y-6">
            {/* Disciplined Architectural Eyebrow */}
            <div
              data-hero-fade
              className="inline-flex items-center gap-3 font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#BBD3EB]/80"
            >
              <span className="h-px w-6 bg-[#EE690B]" />
              <span>Auditoría técnica preventiva · MVCS Perú · RNE</span>
              <span className="h-px w-6 bg-[#EE690B]" />
            </div>

            <h1
              aria-label="Verifica cada partida antes de construir"
              className="text-[40px] sm:text-[58px] lg:text-[70px] font-medium tracking-[-0.035em] leading-[1.02] text-[#EEF4FA] [text-shadow:0_8px_36px_rgba(11,16,20,0.9)]"
            >
              <span className="motion-line-mask" aria-hidden="true">
                <span data-hero-line className="motion-line">
                  Verifica cada partida
                </span>
              </span>
              <span className="motion-line-mask" aria-hidden="true">
                <span data-hero-line className="motion-line text-[#BBD3EB]">
                  antes de construir
                </span>
              </span>
            </h1>

            <p
              data-hero-fade
              className="text-[16.5px] sm:text-[18.5px] leading-[1.58] text-[#EEF4FA]/90 max-w-2xl mx-auto font-normal [text-shadow:0_2px_20px_rgba(11,16,20,0.92)]"
            >
              Cruza especificaciones técnicas, planillas Excel y presupuestos con citas por página
              exacta, consulta normativa oficial verificable y prevención visual en campo.
            </p>

            {/* Primary OBRA ZERO Orange CTA + Quiet Steel Secondary CTA */}
            <div data-hero-fade className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to="/app/zero"
                className="group btn-press h-12 inline-flex items-center gap-2 px-6 rounded-[10px] bg-[#EE690B] hover:bg-[#D45B06] text-white text-[14px] font-medium shadow-[0_12px_32px_rgba(238,105,11,0.28)]"
              >
                Auditar expediente ahora
                <ArrowRight className="w-4 h-4 cta-arrow" strokeWidth={1.5} />
              </Link>
              <Link
                to="/app"
                className="btn-press h-12 inline-flex items-center px-6 rounded-[10px] bg-[#0B1014]/75 hover:bg-[#2E3E4B] border border-[#BBD3EB]/25 backdrop-blur-sm text-[#EEF4FA] text-[14px] font-medium"
              >
                Ir al panel de obra
              </Link>
            </div>

            {/* Quiet Real-Evidence Proof Ribbon */}
            <div
              data-hero-fade
              className="pt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12px] font-mono-tech text-[#BBD3EB]/80"
            >
              <span>
                <strong className="text-[#EEF4FA] font-medium">S/ 4,030.23</strong> detectados en Ate Vitarte
              </span>
              <span className="hidden sm:inline text-[#BBD3EB]/25">|</span>
              <span>
                <strong className="text-[#EEF4FA] font-medium">22</strong> normas oficiales peruanas
              </span>
              <span className="hidden sm:inline text-[#BBD3EB]/25">|</span>
              <span>
                <strong className="text-[#EEF4FA] font-medium">100 %</strong> trazable por página y celda
              </span>
            </div>
          </div>
        </section>

        {/* Rising Interactive Product Window — Bridges Obsidian Hero into Warm Drafting Page */}
        <div className="relative z-20 max-w-[1280px] mx-auto px-6 lg:px-8 pb-0">
          <div
            data-hero-frame
            className="rounded-t-[14px] border border-b-0 border-[#BBD3EB]/16 bg-[#0E1319]/95 backdrop-blur-md shadow-[0_28px_72px_rgba(0,0,0,0.55)] overflow-hidden"
          >
            {/* Console Top Bar */}
            <div className="px-5 py-3.5 bg-[#0A0F14] border-b border-white/8 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="cite-tag-dark">ATE-2026</span>
                <span className="text-[13px] font-medium text-[#EEF4FA] truncate">
                  Vivienda Familiar Ate Vitarte · Estructuras (RD 073-2010 / RNE)
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1 bg-[#141C24] p-1 rounded-lg border border-white/8 text-xs">
                {(
                  [
                    { id: 'zero', label: 'Auditoría Zero' },
                    { id: 'incompatible', label: 'Control RNE E.060' },
                    { id: 'rag', label: 'Consultor RAG' },
                    { id: 'shield', label: 'Prevención Shield' },
                  ] as { id: WorkbenchTab; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`h-7 px-3 rounded-md font-medium transition-colors ${
                      activeTab === t.id
                        ? 'bg-[#EE690B] text-white'
                        : 'text-[#BBD3EB]/80 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tab 1: Ate Vitarte Structural Audit */}
            {activeTab === 'zero' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-white/8 text-xs text-[#7F95AB] bg-[#0B1014]/70">
                      <th className="py-3 px-5 font-normal">Partida estructural</th>
                      <th className="py-3 px-4 font-normal">Fuentes y Norma OE</th>
                      <th className="py-3 px-4 font-normal text-right">Sustentado</th>
                      <th className="py-3 px-4 font-normal text-right">Presup.</th>
                      <th className="py-3 px-4 font-normal text-right">ΔQ (Qp−Qr)</th>
                      <th className="py-3 px-5 font-normal text-right">Exposición CD</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6">
                    <tr className="bg-[#141D26]/55">
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-[#EEF4FA]">
                          2.2.1 Cimientos corridos 1:10 + 30% PG
                        </div>
                        <div className="font-mono-tech text-xs text-[#7F95AB] mt-0.5">
                          (23.38 − 13.48) × S/ 268.00 = +S/ 2,653.20
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="cite-tag-dark">ET-Ate · p. 3</span>
                          <span className="cite-tag-dark">OE.2.2.1 · p. 29</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#EEF4FA]">
                        13.48 m³
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#BBD3EB]/80">
                        23.38 m³
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#FB923C]">
                        +9.90 m³
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono-tech text-xs font-medium text-[#EEF4FA]">
                        S/ 2,653.20
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-[#EEF4FA]">
                          2.3.1.3 Acero fy=4200 en columnas
                        </div>
                        <div className="font-mono-tech text-xs text-[#7F95AB] mt-0.5">
                          (526.72 − 321.47) × S/ 5.80 = +S/ 1,190.45
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="cite-tag-dark">ET-Ate · p. 4</span>
                          <span className="cite-tag-dark">OE.2.3.7.3 · p. 37</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#EEF4FA]">
                        321.47 kg
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#BBD3EB]/80">
                        526.72 kg
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#FB923C]">
                        +205.25 kg
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono-tech text-xs font-medium text-[#EEF4FA]">
                        S/ 1,190.45
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5 font-medium text-[#EEF4FA]">
                        2.3.3.4 Ladrillo hueco 15×30×30 techo alig.
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="cite-tag-dark">ET-Ate · p. 5</span>
                          <span className="cite-tag-dark">OE.2.3.9.2.4 · p. 38</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#EEF4FA]">
                        431 und
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#BBD3EB]/80">
                        431 und
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#4CC38A]">
                        0 und (8.34/m²)
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono-tech text-xs text-[#7F95AB]">
                        S/ 0.00
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* Tab 2: Normative Control RNE E.060 / G.050 */}
            {activeTab === 'incompatible' && (
              <div className="p-6 grid md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-7 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#E5484D]" />
                    <span className="text-xs font-medium text-[#F87171]">
                      No conformidad documental crítica · RNE E.060 y G.050
                    </span>
                  </div>
                  <h2 className="text-lg font-medium text-[#EEF4FA]">
                    Concreto estructural degradado (f&apos;c=210 → 175 kg/cm²) y omisión OE.1.2
                  </h2>
                  <p className="text-[13px] text-[#BBD3EB]/80 leading-relaxed">
                    OBRA ZERO detecta la reducción de resistencia en columnas, vigas, losa y escalera
                    frente a las especificaciones, además de verificar la cobertura obligatoria de
                    Seguridad y Salud en el Trabajo (OE.1.2, pág. física 23) antes de iniciar compras.
                  </p>
                </div>
                <div className="md:col-span-5 grid grid-cols-2 gap-3 font-mono-tech">
                  <div className="rounded-lg bg-[#141D26] border border-white/8 p-4 space-y-1">
                    <div className="text-xs text-[#7F95AB]">Especificación E.060</div>
                    <div className="text-lg font-medium text-[#EEF4FA]">f&apos;c = 210</div>
                    <div className="text-xs text-[#BBD3EB]/75">ET-Ate · p. 4–5</div>
                  </div>
                  <div className="rounded-lg bg-[#141D26] border border-[#E5484D]/35 p-4 space-y-1">
                    <div className="text-xs text-[#F87171]">Presupuesto REV-01</div>
                    <div className="text-lg font-medium text-[#EEF4FA]">f&apos;c = 175</div>
                    <div className="text-xs text-[#BBD3EB]/75">PRES-Ate · p. 2</div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Grounded RAG Consultant */}
            {activeTab === 'rag' && (
              <div className="p-6 grid md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-8 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tech text-[11px] px-2 py-0.5 rounded bg-[#15803D]/20 text-[#4ADE80] border border-[#4ADE80]/30">
                      VERIFICADO_CON_FUENTES
                    </span>
                    <span className="cite-tag-dark">RD 073-2010 · Pág. 48</span>
                    <span className="cite-tag-dark">SPIJ · gob.pe</span>
                  </div>
                  <h2 className="text-lg font-medium text-[#EEF4FA]">
                    «¿Cómo se mide la partida OE.2.6.1 Juntas y cómo evita alucinaciones el RAG?»
                  </h2>
                  <p className="text-[13px] text-[#BBD3EB]/80 leading-relaxed">
                    El Consultor RAG recupera primero fragmentos del expediente y de la biblioteca
                    oficial de 22 normas peruanas, valida vigencia y enlaces oficiales y responde{' '}
                    <span className="font-mono-tech text-[#EEF4FA]">NO_VERIFICABLE</span> o{' '}
                    <span className="font-mono-tech text-[#FB923C]">ABSTENCION_SEGURIDAD</span> ante
                    preguntas sin respaldo o intentos de inyección de instrucciones.
                  </p>
                </div>
                <div className="md:col-span-4 rounded-lg bg-[#141D26] border border-white/10 p-4 space-y-2.5 text-xs">
                  <div className="font-mono-tech text-[11px] text-[#7F95AB]">
                    CANDADO ANTI-ALUCINACIÓN
                  </div>
                  <div className="flex items-start gap-2 text-[#EEF4FA]">
                    <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                    <span>Citas validadas contra dominios oficiales gob.pe y SPIJ</span>
                  </div>
                  <div className="flex items-start gap-2 text-[#EEF4FA]">
                    <ShieldAlert className="w-4 h-4 text-[#EE690B] shrink-0 mt-0.5" />
                    <span>Neutralización automática de prompt injection en PDFs y consultas</span>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 4: Obra Shield Visual Prevention */}
            {activeTab === 'shield' && (
              <div className="p-6 grid md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-4">
                  <img
                    src="/samples/shield/fisura_diagonal_muro.jpg"
                    alt="Fisura diagonal escalonada en muro de albañilería"
                    className="w-full h-44 object-cover rounded-lg border border-white/10"
                  />
                </div>
                <div className="md:col-span-8 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="cite-tag-dark">RNE E.070</span>
                    <span className="cite-tag-dark">RNE E.030</span>
                    <span className="cite-tag-dark">RNE GE.040</span>
                  </div>
                  <h2 className="text-lg font-medium text-[#EEF4FA]">
                    Fisura diagonal escalonada junto a vano de ventana
                  </h2>
                  <p className="text-[13px] text-[#BBD3EB]/80 leading-relaxed">
                    Observación visible estructurada y lista de datos faltantes por medir en sitio
                    (abertura en mm y continuidad en ambas caras). No diagnostica ni certifica
                    seguridad; deriva a inspección presencial de un ingeniero civil.
                  </p>
                </div>
              </div>
            )}

            {/* Console Bottom Summary Strip */}
            <div className="px-5 py-2.5 bg-[#0A0F14] border-t border-white/8 flex flex-wrap items-center justify-between gap-3 text-xs font-mono-tech">
              <div className="flex flex-wrap items-center gap-4 text-[#BBD3EB]/80">
                <span>
                  Exposición CD: <strong className="text-[#EE690B]">S/ 4,030.23</strong>
                </span>
                <span className="hidden sm:inline text-white/15">·</span>
                <span>
                  Concreto restituido: <strong className="text-[#EEF4FA]">f&apos;c = 210 kg/cm²</strong>
                </span>
                <span className="hidden sm:inline text-white/15">·</span>
                <span>
                  Ahorro neto final: <strong className="text-[#4ADE80]">S/ 360.74</strong>
                </span>
              </div>
              <Link
                to="/app/zero"
                className="group inline-flex items-center gap-1.5 text-[#EE690B] hover:text-[#FB923C]"
              >
                Abrir expediente completo
                <ArrowRight className="w-3.5 h-3.5 cta-arrow" strokeWidth={1.75} />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Section 1: Real Case Proof — Vivienda Familiar Ate Vitarte (Before / After) */}
      <section id="caso-real" className="border-b border-[#0B1014]/10 bg-[#FAF9F6] py-20">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div data-reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl space-y-2.5">
              <div className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#EE690B]">
                Caso real auditado · Ate Vitarte, Lima
              </div>
              <h2 className="text-[30px] sm:text-[34px] leading-[1.12] font-medium tracking-[-0.025em] text-[#0B1014]">
                Detectar el sobremetrado financia la seguridad y mejora la estructura
              </h2>
            </div>
            <p className="text-[14px] text-[#5C6B78] max-w-md leading-relaxed">
              Auditando planillas estructurales reales (30 partidas requeridas frente a 29
              presupuestadas) bajo la Norma Técnica de Metrados{' '}
              <span className="font-mono-tech text-[#2E3E4B]">RD 073-2010</span>.
            </p>
          </div>

          <div data-reveal-group className="grid lg:grid-cols-12 gap-5 items-stretch">
            {/* Before Card */}
            <div
              data-reveal-item
              className="lg:col-span-5 bg-white rounded-xl border border-[#0B1014]/12 p-6 sm:p-7 flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="cite-tag">PRELIMINAR · REV-01</span>
                  <span className="font-mono-tech text-xs text-[#B91C1C]">5 observaciones críticas</span>
                </div>
                <div>
                  <div className="text-xs text-[#5C6B78]">Presupuesto Total (con GG, U e IGV)</div>
                  <div className="font-mono-tech text-[34px] font-medium tracking-tight text-[#0B1014] tabular-nums mt-1">
                    S/ 72,064.63
                  </div>
                </div>
                <ul className="space-y-2.5 text-[13px] text-[#2E3E4B] border-t border-[#0B1014]/8 pt-4">
                  <li className="flex items-center justify-between gap-3">
                    <span>Sobremetrados ocultos en Costo Directo</span>
                    <span className="font-mono-tech text-[#B91C1C] font-medium">S/ 4,030.23</span>
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span>Seguridad y Salud en Obra (OE.1.2 / G.050)</span>
                    <span className="font-mono-tech text-[#B91C1C]">Omitida</span>
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span>Resistencia concreto armado (RNE E.060)</span>
                    <span className="font-mono-tech text-[#B91C1C]">f&apos;c = 175</span>
                  </li>
                </ul>
              </div>
              <div className="text-xs text-[#5C6B78]">
                Cimientos corridos (<span className="font-mono-tech text-[#0B1014]">+9.90 m³</span>),
                acero en columnas (<span className="font-mono-tech text-[#0B1014]">+205.25 kg</span>) y
                eliminación excedente.
              </div>
            </div>

            {/* After Card — Obsidian Precision Plate */}
            <div
              data-reveal-item
              className="lg:col-span-7 drafting-grid-dark rounded-xl border border-[#2E3E4B] border-l-[3px] border-l-[#EE690B] text-[#EEF4FA] p-6 sm:p-7 flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="cite-tag-dark">CORREGIDO CON OBRA ZERO · NORMA OE</span>
                  <span className="font-mono-tech text-xs text-[#4ADE80]">
                    Ahorro neto verificado: S/ 360.74
                  </span>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#BBD3EB]/70">Presupuesto Total Corregido</div>
                    <div className="font-mono-tech text-[34px] font-medium tracking-tight text-white tabular-nums mt-1">
                      S/ 71,703.89
                    </div>
                  </div>
                  <div className="font-mono-tech text-xs text-[#BBD3EB]/80 bg-[#141D26] border border-[#BBD3EB]/15 rounded-md px-3 py-2">
                    CD: S/ 51,755.70 → <strong className="text-white">S/ 51,496.62</strong>
                  </div>
                </div>
                <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-[#BBD3EB]/12 text-xs">
                  <div className="rounded-md bg-[#111922] border border-[#BBD3EB]/10 p-3 space-y-1">
                    <div className="font-mono-tech text-[#4ADE80]">+ OE.1.2 (G.050)</div>
                    <div className="text-[#EEF4FA] font-medium">Seguridad 100 % financiada</div>
                    <div className="text-[#7F95AB]">Plan PSST, EPI/EPP y EPC</div>
                  </div>
                  <div className="rounded-md bg-[#111922] border border-[#BBD3EB]/10 p-3 space-y-1">
                    <div className="font-mono-tech text-[#EE690B]">RNE E.060</div>
                    <div className="text-[#EEF4FA] font-medium">Concreto f&apos;c = 210 kg/cm²</div>
                    <div className="text-[#7F95AB]">Columnas, vigas y losas</div>
                  </div>
                  <div className="rounded-md bg-[#111922] border border-[#BBD3EB]/10 p-3 space-y-1">
                    <div className="font-mono-tech text-[#BBD3EB]">OE.2.6.1</div>
                    <div className="text-[#EEF4FA] font-medium">Codificación alineada</div>
                    <div className="text-[#7F95AB]">Trazabilidad por página</div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[#BBD3EB]/70">
                  Misma obra, menor costo total, mayor seguridad estructural y laboral.
                </span>
                <Link
                  to="/app/zero"
                  className="group inline-flex items-center gap-1.5 text-xs font-medium text-[#EE690B] hover:text-[#FB923C]"
                >
                  Reproducir auditoría en vivo
                  <ArrowRight className="w-3.5 h-3.5 cta-arrow" strokeWidth={1.75} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Two Complementary Modules */}
      <section id="modulos" className="max-w-[1280px] mx-auto px-6 lg:px-8 py-24">
        <div data-reveal className="max-w-xl space-y-3 mb-14">
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#5C6B78]">
            Plataforma integrada
          </div>
          <h2 className="text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#0B1014]">
            Dos módulos sobre un mismo contrato de evidencia
          </h2>
          <p className="text-[15px] text-[#5C6B78] leading-relaxed">
            Auditoría cuantitativa para oficina técnica y orientación preventiva para campo, sin
            resultados opacos ni aprobaciones automáticas.
          </p>
        </div>

        <div data-reveal-group className="grid lg:grid-cols-12 gap-6">
          {/* Auditoría Zero — 7 cols */}
          <article
            data-reveal-item
            className="lg:col-span-7 surface-card border-t-2 border-t-[#EE690B] rounded-xl p-8 flex flex-col justify-between gap-8"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#5C6B78]">
                <span className="cite-tag">MÓDULO ZERO · ENGINE V2</span>
                <span>Oficina técnica y supervisión</span>
              </div>

              <h3 className="text-2xl font-medium tracking-[-0.02em] text-[#0B1014]">
                Auditoría de expedientes y Consultor Técnico RAG
              </h3>

              <p className="text-sm text-[#2E3E4B] leading-relaxed">
                Procesa especificaciones, metrados y presupuestos en PDF con texto, Excel nativo
                (<span className="font-mono-tech text-xs">.xlsx</span> con coordenadas{' '}
                <span className="font-mono-tech text-xs">Hoja!Celda</span>) o CSV. Calcula
                diferencias con aritmética exacta, audita reglas MVCS/RNE y permite consultar el
                expediente con enlaces oficiales <span className="font-mono-tech text-xs">gob.pe</span>.
              </p>

              <div className="pt-2 grid sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg bg-[#F3F2EE]/80 border border-[#0B1014]/8 p-3.5 space-y-1">
                  <div className="font-medium text-[#0B1014]">Visor PDF en vivo</div>
                  <div className="text-[#5C6B78]">Página exacta renderizada en navegador</div>
                </div>
                <div className="rounded-lg bg-[#F3F2EE]/80 border border-[#0B1014]/8 p-3.5 space-y-1">
                  <div className="font-medium text-[#0B1014]">Rigor dimensional</div>
                  <div className="text-[#5C6B78]">Bloquea cruces inválidos como m² vs gal</div>
                </div>
                <div className="rounded-lg bg-[#F3F2EE]/80 border border-[#0B1014]/8 p-3.5 space-y-1">
                  <div className="font-medium text-[#0B1014]">Salida contractual</div>
                  <div className="text-[#5C6B78]">RFI formal, informe PDF y Excel V2</div>
                </div>
              </div>
            </div>

            <div>
              <Link
                to="/app/zero"
                className="group inline-flex items-center gap-1.5 text-sm font-medium text-[#EE690B] hover:text-[#83371D]"
              >
                Abrir Auditoría Zero
                <ArrowRight className="w-4 h-4 cta-arrow" strokeWidth={1.5} />
              </Link>
            </div>
          </article>

          {/* Obra Shield — 5 cols */}
          <article
            data-reveal-item
            className="lg:col-span-5 surface-card border-t-2 border-t-[#2E3E4B] rounded-xl p-8 flex flex-col justify-between gap-8"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#5C6B78]">
                <span className="cite-tag">MÓDULO SHIELD</span>
                <span>Campo y prevención</span>
              </div>

              <h3 className="text-2xl font-medium tracking-[-0.02em] text-[#0B1014]">
                Orientación visual y riesgos documentales
              </h3>

              <p className="text-sm text-[#2E3E4B] leading-relaxed">
                Cruza alertas automáticas del expediente con inspección fotográfica guiada en campo.
                Señala qué medir en sitio, enlaza referencias del RNE y activa protocolo inmediato
                ante señales críticas de peligro.
              </p>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <img
                  src="/samples/shield/fisura_diagonal_muro.jpg"
                  alt="Fisura diagonal en muro de albañilería"
                  loading="lazy"
                  className="h-24 w-full object-cover rounded-lg border border-[#0B1014]/10"
                />
                <img
                  src="/samples/shield/humedad_armadura_viga.jpg"
                  alt="Humedad y acero de refuerzo expuesto en viga"
                  loading="lazy"
                  className="h-24 w-full object-cover rounded-lg border border-[#0B1014]/10"
                />
                <img
                  src="/samples/shield/fisura_superficial_tarrajeo.jpg"
                  alt="Microfisura superficial en tarrajeo"
                  loading="lazy"
                  className="h-24 w-full object-cover rounded-lg border border-[#0B1014]/10"
                />
              </div>
            </div>

            <div>
              <Link
                to="/app/shield"
                className="group inline-flex items-center gap-1.5 text-sm font-medium text-[#EE690B] hover:text-[#83371D]"
              >
                Abrir Obra Shield
                <ArrowRight className="w-4 h-4 cta-arrow" strokeWidth={1.5} />
              </Link>
            </div>
          </article>
        </div>
      </section>

      {/* Section 3: Hybrid Engineering Pipeline */}
      <section id="como-funciona" className="border-y border-[#0B1014]/10 bg-white py-24">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div data-reveal className="max-w-xl space-y-3 mb-14">
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#5C6B78]">
              Arquitectura híbrida
            </div>
            <h2 className="text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#0B1014]">
              La IA interpreta, las reglas verifican y el ingeniero decide
            </h2>
            <p className="text-[15px] text-[#5C6B78] leading-relaxed">
              Separamos la comprensión documental del cálculo matemático y normativo para eliminar
              alucinaciones y sostener cada hallazgo en evidencia verificable.
            </p>
          </div>

          <div
            data-reveal-group
            className="grid sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#0B1014]/10 border border-[#0B1014]/12 rounded-xl overflow-hidden bg-[#FAF9F6]"
          >
            {[
              {
                index: '01',
                name: 'Ingesta PDF, XLSX y CSV',
                detail:
                  'Valida firmas de archivo, neutraliza instrucciones incrustadas y conserva página, fila o celda exacta de cada partida.',
              },
              {
                index: '02',
                name: 'Cálculo exacto y unidades',
                detail:
                  'Aritmética entera escalada (BigInt), desglose separado de excesos/déficits y bloqueo estricto de unidades incompatibles.',
              },
              {
                index: '03',
                name: 'Normativa versionada y RAG',
                detail:
                  'Evalúa RD 073-2010 y RNE según naturaleza pública o privada, con citas oficiales a gob.pe y abstención si falta evidencia.',
              },
              {
                index: '04',
                name: 'Prevención y salida a obra',
                detail:
                  'Integra alertas de Obra Shield, genera RFI formales, informes imprimibles y exportación Excel V2 de 30 campos.',
              },
            ].map((item) => (
              <div key={item.index} data-reveal-item className="p-6 space-y-3 bg-white">
                <span className="cite-tag">{item.index}</span>
                <h3 className="text-base font-medium text-[#0B1014]">{item.name}</h3>
                <p className="text-[13px] text-[#5C6B78] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Verified Guarantees & Closing Band */}
      <section id="garantias" className="max-w-[1280px] mx-auto px-6 lg:px-8 py-24 space-y-16">
        <div data-reveal-group className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              figure: '100%',
              label: 'Trazabilidad documental',
              note: 'Cada hallazgo cita archivo, página o celda y texto literal',
            },
            {
              figure: '0',
              label: 'Equivalencias inventadas',
              note: 'Bloqueo estricto cuando difieren unidades como m² y gal',
            },
            {
              figure: '22',
              label: 'Normas oficiales Perú',
              note: 'RD 073-2010, RNE G.010–EM.010, E.030 (2026) y Ley 29783',
            },
            {
              figure: '35 / 35',
              label: 'Pruebas automatizadas',
              note: 'Suite Vitest de precisión matemática, RAG y seguridad',
            },
          ].map((stat) => (
            <div key={stat.label} data-reveal-item className="surface-card rounded-xl p-5 space-y-2">
              <div className="text-[13px] text-[#5C6B78]">{stat.label}</div>
              <div className="font-mono-tech text-[30px] leading-none font-medium tabular-nums text-[#0B1014]">
                {stat.figure}
              </div>
              <div className="text-xs text-[#5C6B78] leading-relaxed">{stat.note}</div>
            </div>
          ))}
        </div>

        <div
          data-reveal
          className="drafting-grid-dark rounded-xl text-[#EEF4FA] border border-[#2E3E4B] border-l-[3px] border-l-[#EE690B] p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8"
        >
          <div className="space-y-2.5 max-w-2xl">
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#EE690B]">
              Acceso directo sin registro
            </div>
            <h2 className="text-2xl sm:text-[30px] leading-[1.2] font-medium tracking-[-0.02em]">
              Cero suposiciones. Decisiones de ingeniería con evidencia.
            </h2>
            <p className="text-sm text-[#BBD3EB]/80 leading-relaxed">
              Entra a la mesa técnica para auditar el caso real de Ate Vitarte o cargar tus propios
              archivos en PDF, Excel (.xlsx) o CSV con verificación normativa al instante.
            </p>
          </div>
          <Link
            to="/app/zero"
            className="group btn-press h-12 inline-flex items-center gap-2 px-6 rounded-[10px] bg-[#EE690B] hover:bg-[#D45B06] text-white text-sm font-medium shrink-0"
          >
            Abrir Auditoría Zero
            <ArrowRight className="w-4 h-4 cta-arrow" strokeWidth={1.5} />
          </Link>
        </div>

        <footer className="pt-8 border-t border-[#0B1014]/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#5C6B78]">
          <div className="flex items-center gap-3">
            <ObraZeroLogo variant="light" size="sm" />
            <span>· Construcción segura e inteligente</span>
          </div>
          <div>
            Asistencia técnica preventiva · No sustituye planos aprobados ni firma profesional colegiada
          </div>
        </footer>
      </section>
    </div>
  );
}
