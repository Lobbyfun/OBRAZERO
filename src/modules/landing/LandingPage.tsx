import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { BuildingGlyphCanvas } from '@/components/BuildingGlyphCanvas';
import { ObraZeroLogo } from '@/components/ObraZeroLogo';
import { useLandingMotion } from '@/core/motion/useMotionSystem';

type WorkbenchTab = 'zero' | 'incompatible' | 'shield';

export function LandingPage() {
  const pageRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('zero');

  useLandingMotion(pageRef);

  return (
    <div ref={pageRef} className="min-h-screen bg-[#F3F2EE] text-[#0B1014]">
      {/* Dark Obsidian (#0B1014) Hero Scene — Balanced Two-Column Grid with Centered Skyscraper Stage */}
      <div className="relative bg-[#0B1014] text-[#EEF4FA] overflow-hidden">
        {/* Quiet Top Navigation — Direct Zero-Friction Access */}
        <header className="relative z-20 border-b border-[#BBD3EB]/12 bg-[#0B1014]/80 backdrop-blur-sm">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
            <Link to="/" className="flex items-center">
              <ObraZeroLogo variant="dark" size="md" />
            </Link>

            <nav
              className="hidden md:flex items-center gap-8 text-[14px] text-[#BBD3EB]/85"
              aria-label="Secciones"
            >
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

        {/* Centered 12-Column Architectural Hero Stage */}
        <section className="relative z-20 max-w-[1280px] mx-auto px-6 lg:px-8 pt-10 sm:pt-14 pb-8 sm:pb-10">
          <div className="grid lg:grid-cols-12 items-center gap-8 lg:gap-10">
            <div className="lg:col-span-6 space-y-6">
              <h1
                aria-label="Verifica cada partida antes de construir"
                className="text-[38px] sm:text-[52px] lg:text-[60px] font-medium tracking-[-0.03em] leading-[1.04] text-[#EEF4FA]"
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
                className="text-[17px] sm:text-[18px] leading-[1.55] text-[#BBD3EB]/80 max-w-[33rem] font-normal"
              >
                Construcción segura e inteligente. Cruza especificaciones técnicas contra presupuestos
                con citas por página exacta y estructura fotografías de obra para revisión profesional.
              </p>

              {/* Primary OBRA ZERO Orange CTA + Quiet Steel Secondary CTA */}
              <div data-hero-fade className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/app"
                  className="group btn-press h-12 inline-flex items-center gap-2 px-5 rounded-[10px] bg-[#EE690B] hover:bg-[#D45B06] text-white text-[14px] font-medium"
                >
                  Ir al panel de obra
                  <ArrowRight className="w-4 h-4 cta-arrow" strokeWidth={1.5} />
                </Link>
                <Link
                  to="/app/zero"
                  className="btn-press h-12 inline-flex items-center px-5 rounded-[10px] bg-[#2E3E4B]/70 hover:bg-[#2E3E4B] border border-[#BBD3EB]/20 text-[#EEF4FA] text-[14px] font-medium"
                >
                  Auditar documentos
                </Link>
              </div>
            </div>

            {/* Centered Skyscraper Stage aligned cleanly within the 1280px right column */}
            <div className="lg:col-span-6 flex items-center justify-center">
              <div className="relative w-full max-w-[460px] h-[300px] sm:h-[370px] lg:h-[420px] mx-auto">
                <BuildingGlyphCanvas imageSrc="/images/hero-skyscraper.jpg" />
              </div>
            </div>
          </div>
        </section>

        {/* Rising Real Product Window — Bridges Dark Concrete Hero into Light Page */}
        <div className="relative z-20 max-w-[1280px] mx-auto px-6 lg:px-8 pb-0">
          <div
            data-hero-frame
            className="rounded-t-[16px] border border-b-0 border-white/12 bg-[#11141C] shadow-[0_24px_64px_rgba(0,0,0,0.45)] overflow-hidden"
          >
            {/* Window Top Bar */}
            <div className="px-5 py-3.5 bg-[#0E1118] border-b border-white/8 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="cite-tag-dark">ATE-2026</span>
                <span className="text-[13px] font-medium text-[#EEF0F5]">
                  Vivienda Familiar Ate Vitarte · Estructuras (RD 073-2010 / RNE)
                </span>
              </div>

              <div className="flex items-center gap-1 bg-[#1A1E28] p-1 rounded-lg border border-white/8 text-xs">
                {(
                  [
                    { id: 'zero', label: 'Auditoría Zero' },
                    { id: 'incompatible', label: 'Control RNE E.060' },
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

            {/* Real Product Content inside Window — Ate Vitarte Structural Audit */}
            {activeTab === 'zero' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-white/8 text-xs text-[#7A8296] bg-[#0E1118]/60">
                      <th className="py-3 px-5 font-normal">Partida estructural</th>
                      <th className="py-3 px-4 font-normal">Fuentes y Norma OE</th>
                      <th className="py-3 px-4 font-normal text-right">Sustentado</th>
                      <th className="py-3 px-4 font-normal text-right">Presup.</th>
                      <th className="py-3 px-4 font-normal text-right">ΔQ (Qp−Qr)</th>
                      <th className="py-3 px-5 font-normal text-right">Exposición CD</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6">
                    <tr className="bg-[#1A1E28]/60">
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-[#EEF0F5]">2.2.1 Cimientos corridos 1:10 + 30% PG</div>
                        <div className="font-mono-tech text-xs text-[#7A8296] mt-0.5">
                          (23.38 − 13.48) × S/ 268.00 = +S/ 2,653.20
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="cite-tag-dark">ET-Ate · p. 3</span>
                          <span className="cite-tag-dark">OE.2.2.1 · p. 29</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#EEF0F5]">
                        13.48 m³
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#A3A9B8]">
                        23.38 m³
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#FB923C]">
                        +9.90 m³
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono-tech text-xs font-medium text-[#EEF0F5]">
                        S/ 2,653.20
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-[#EEF0F5]">2.3.1.3 Acero fy=4200 en columnas</div>
                        <div className="font-mono-tech text-xs text-[#7A8296] mt-0.5">
                          (526.72 − 321.47) × S/ 5.80 = +S/ 1,190.45
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="cite-tag-dark">ET-Ate · p. 4</span>
                          <span className="cite-tag-dark">OE.2.3.7.3 · p. 37</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#EEF0F5]">
                        321.47 kg
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#A3A9B8]">
                        526.72 kg
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#FB923C]">
                        +205.25 kg
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono-tech text-xs font-medium text-[#EEF0F5]">
                        S/ 1,190.45
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-5 font-medium text-[#EEF0F5]">
                        2.3.3.4 Ladrillo hueco 15×30×30 techo alig.
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="cite-tag-dark">ET-Ate · p. 5</span>
                          <span className="cite-tag-dark">OE.2.3.9.2.4 · p. 38</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#EEF0F5]">
                        431 und
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#A3A9B8]">
                        431 und
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tech text-xs text-[#4CC38A]">
                        0 und (8.34/m²)
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono-tech text-xs text-[#7A8296]">
                        S/ 0.00
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'incompatible' && (
              <div className="p-6 grid md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-7 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#E5484D]" />
                    <span className="text-xs font-medium text-[#F87171]">
                      No conformidad documental crítica · RNE E.060 y G.050
                    </span>
                  </div>
                  <h2 className="text-lg font-medium text-[#EEF0F5]">
                    Concreto estructural degradado (f&apos;c=210 → 175 kg/cm²) y omisión OE.1.2
                  </h2>
                  <p className="text-[13px] text-[#A3A9B8] leading-relaxed">
                    OBRA ZERO detecta la reducción de resistencia en columnas, vigas, losa y escalera
                    frente a las especificaciones, además de verificar la cobertura obligatoria de
                    Seguridad y Salud en el Trabajo (OE.1.2, pág. física 23) antes de iniciar compras.
                  </p>
                </div>
                <div className="md:col-span-5 grid grid-cols-2 gap-3 font-mono-tech">
                  <div className="rounded-lg bg-[#1A1E28] border border-white/8 p-4 space-y-1">
                    <div className="text-xs text-[#7A8296]">Especificación E.060</div>
                    <div className="text-lg font-medium text-[#EEF0F5]">f&apos;c = 210</div>
                    <div className="text-xs text-[#A3A9B8]">ET-Ate · p. 4–5</div>
                  </div>
                  <div className="rounded-lg bg-[#1A1E28] border border-[#E5484D]/35 p-4 space-y-1">
                    <div className="text-xs text-[#F87171]">Presupuesto REV-01</div>
                    <div className="text-lg font-medium text-[#EEF0F5]">f&apos;c = 175</div>
                    <div className="text-xs text-[#A3A9B8]">PRES-Ate · p. 2</div>
                  </div>
                </div>
              </div>
            )}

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
                  <h2 className="text-lg font-medium text-[#EEF0F5]">
                    Fisura diagonal escalonada junto a vano de ventana
                  </h2>
                  <p className="text-[13px] text-[#A3A9B8] leading-relaxed">
                    Observación visible estructurada y lista de datos faltantes por medir en sitio
                    (abertura en mm y continuidad en ambas caras). No diagnostica ni certifica
                    seguridad; deriva a inspección presencial de un ingeniero civil.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section 1: Two Complementary Modules */}
      <section id="modulos" className="max-w-[1280px] mx-auto px-6 lg:px-8 py-24">
        <div data-reveal className="max-w-xl space-y-3 mb-14">
          <h2 className="text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#171717]">
            Dos módulos sobre un mismo contrato de evidencia
          </h2>
          <p className="text-[15px] text-[#525252] leading-relaxed">
            Auditoría cuantitativa para oficina técnica y orientación preventiva para campo, sin
            resultados opacos ni aprobaciones automáticas.
          </p>
        </div>

        <div data-reveal-group className="grid lg:grid-cols-12 gap-6">
          {/* Auditoría Zero — 7 cols */}
          <article
            data-reveal-item
            className="lg:col-span-7 surface-card rounded-2xl p-8 flex flex-col justify-between gap-8"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#737373]">
                <span className="font-mono-tech text-[#171717]">Módulo Zero</span>
                <span>Oficina técnica y supervisión</span>
              </div>

              <h3 className="text-2xl font-medium tracking-[-0.02em] text-[#171717]">
                Auditoría de especificaciones, metrados y presupuestos
              </h3>

              <p className="text-sm text-[#525252] leading-relaxed">
                Extrae partidas desde PDF con texto o CSV, normaliza unidades y calcula diferencias
                con cita directa de archivo y página. Desde el panel de evidencia puedes abrir y
                ampliar la página exacta del PDF original y emitir la solicitud de aclaración (RFI).
              </p>

              <div className="pt-2 grid sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg bg-[#FAFAFA] border border-[#171717]/8 p-3.5 space-y-1">
                  <div className="font-medium text-[#171717]">Visor PDF en vivo</div>
                  <div className="text-[#737373]">Página exacta renderizada en navegador</div>
                </div>
                <div className="rounded-lg bg-[#FAFAFA] border border-[#171717]/8 p-3.5 space-y-1">
                  <div className="font-medium text-[#171717]">Rigor de unidades</div>
                  <div className="text-[#737373]">Bloquea restas entre unidades distintas</div>
                </div>
                <div className="rounded-lg bg-[#FAFAFA] border border-[#171717]/8 p-3.5 space-y-1">
                  <div className="font-medium text-[#171717]">Salida contractual</div>
                  <div className="text-[#737373]">RFI listo, informe PDF y CSV Excel</div>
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
            className="lg:col-span-5 surface-card rounded-2xl p-8 flex flex-col justify-between gap-8"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#737373]">
                <span className="font-mono-tech text-[#171717]">Módulo Shield</span>
                <span>Propietarios y técnicos</span>
              </div>

              <h3 className="text-2xl font-medium tracking-[-0.02em] text-[#171717]">
                Orientación visual ante señales en obra
              </h3>

              <p className="text-sm text-[#525252] leading-relaxed">
                Combina una fotografía con retícula de foco y un cuestionario guiado. Señala qué
                medir en sitio, enlaza referencias del RNE y activa alerta inmediata ante signos de
                peligro crítico.
              </p>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <img
                  src="/samples/shield/fisura_diagonal_muro.jpg"
                  alt="Fisura diagonal en muro de albañilería"
                  loading="lazy"
                  className="h-24 w-full object-cover rounded-lg border border-[#171717]/8"
                />
                <img
                  src="/samples/shield/humedad_armadura_viga.jpg"
                  alt="Humedad y acero de refuerzo expuesto en viga"
                  loading="lazy"
                  className="h-24 w-full object-cover rounded-lg border border-[#171717]/8"
                />
                <img
                  src="/samples/shield/fisura_superficial_tarrajeo.jpg"
                  alt="Microfisura superficial en tarrajeo"
                  loading="lazy"
                  className="h-24 w-full object-cover rounded-lg border border-[#171717]/8"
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

      {/* Section 2: Natural Engineering Workflow */}
      <section id="como-funciona" className="border-y border-[#171717]/8 bg-white py-24">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div data-reveal className="max-w-xl space-y-3 mb-14">
            <h2 className="text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#171717]">
              Un proceso diseñado para rigor técnico, no suposiciones
            </h2>
            <p className="text-[15px] text-[#525252] leading-relaxed">
              Cada resultado se respalda en la página exacta de tu expediente y pasa por controles
              de unidades y seguridad antes de llegar a tus manos.
            </p>
          </div>

          <div
            data-reveal-group
            className="grid sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#171717]/8 border border-[#171717]/8 rounded-2xl overflow-hidden bg-[#FAFAFA]"
          >
            {[
              {
                index: '01',
                name: 'Lectura de expedientes',
                detail:
                  'Procesa especificaciones técnicas y presupuestos en PDF o planillas CSV conservando página, fila y texto literal de cada partida.',
              },
              {
                index: '02',
                name: 'Control exacto de metrados',
                detail:
                  'Normaliza unidades, calcula diferencias e impacto económico referencial y detiene cualquier cruce entre unidades incompatibles.',
              },
              {
                index: '03',
                name: 'Prevención visual en campo',
                detail:
                  'Combina fotografía con marcador de zona y cuestionario técnico para estructurar señales visibles, datos faltantes y alertas de seguridad.',
              },
              {
                index: '04',
                name: 'Salida lista para obra',
                detail:
                  'Genera solicitudes de aclaración (RFI), exportación a Excel, informes imprimibles y seguimiento ordenado por cada proyecto.',
              },
            ].map((item) => (
              <div key={item.index} data-reveal-item className="p-6 space-y-3 bg-white">
                <span className="cite-tag">{item.index}</span>
                <h3 className="text-base font-medium text-[#171717]">{item.name}</h3>
                <p className="text-[13px] text-[#525252] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: Core Guarantees & Closing */}
      <section id="garantias" className="max-w-[1280px] mx-auto px-6 lg:px-8 py-24 space-y-16">
        <div data-reveal-group className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              figure: '100%',
              label: 'Trazabilidad documental',
              note: 'Cada hallazgo cita archivo, página y texto literal',
            },
            {
              figure: '0',
              label: 'Equivalencias inventadas',
              note: 'Bloqueo estricto cuando difieren unidades como m² y gal',
            },
            {
              figure: 'RNE',
              label: 'Marco normativo Perú',
              note: 'Referencias orientativas E.030, E.060, E.070, E.080 y GE.040',
            },
            {
              figure: '2 en 1',
              label: 'Oficina y campo',
              note: 'Auditoría de expedientes y prevención visual integradas',
            },
          ].map((stat) => (
            <div key={stat.label} data-reveal-item className="surface-card rounded-xl p-5 space-y-2">
              <div className="text-[13px] text-[#525252]">{stat.label}</div>
              <div className="text-[30px] leading-none font-medium tabular-nums text-[#171717]">
                {stat.figure}
              </div>
              <div className="text-xs text-[#737373]">{stat.note}</div>
            </div>
          ))}
        </div>

        <div
          data-reveal
          className="rounded-2xl bg-[#0B1014] text-[#EEF4FA] border border-[#2E3E4B] p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8"
        >
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl sm:text-[30px] leading-[1.2] font-medium tracking-[-0.02em]">
              La tecnología asiste, las reglas verifican y el profesional decide
            </h2>
            <p className="text-sm text-[#BBD3EB]/80">
              Ingresa al panel de obra para cruzar tus expedientes en PDF o CSV, revisar páginas
              originales en vivo y emitir solicitudes de aclaración al instante.
            </p>
          </div>
          <Link
            to="/app"
            className="group btn-press h-12 inline-flex items-center gap-2 px-6 rounded-[10px] bg-[#EE690B] hover:bg-[#D45B06] text-white text-sm font-medium shrink-0"
          >
            Ir al panel de obra
            <ArrowRight className="w-4 h-4 cta-arrow" strokeWidth={1.5} />
          </Link>
        </div>

        <footer className="pt-8 border-t border-[#171717]/8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#737373]">
          <div className="flex items-center gap-3">
            <ObraZeroLogo variant="light" size="sm" />
            <span>· Construcción segura e inteligente</span>
          </div>
          <div>Auditoría documental · Prevención en campo · Normativa RNE Perú</div>
        </footer>
      </section>
    </div>
  );
}
