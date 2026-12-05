import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Building2,
  FileCheck2,
  FileSpreadsheet,
  FolderKanban,
  History,
  Home,
  LayoutDashboard,
  Menu,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '@/app/AppProvider';
import { EvidenceDrawer } from '@/components/EvidenceDrawer';
import { ObraZeroLogo } from '@/components/ObraZeroLogo';
import { RfiModal } from '@/components/RfiModal';

const NAV_ITEMS = [
  { to: '/app', label: 'Panel general', icon: LayoutDashboard, end: true },
  { to: '/app/projects', label: 'Proyectos', icon: FolderKanban, end: false },
  { to: '/app/zero', label: 'Auditoría Zero', icon: FileSpreadsheet, end: false },
  { to: '/app/shield', label: 'Obra Shield', icon: ShieldCheck, end: false },
  { to: '/app/evidence', label: 'Evidencias', icon: FileCheck2, end: false },
  { to: '/app/reports', label: 'Informes', icon: Building2, end: false },
  { to: '/app/history', label: 'Historial', icon: History, end: false },
];

export function AppLayout() {
  const location = useLocation();
  const isZeroRoute = location.pathname === '/app/zero';
  const {
    ready,
    projects,
    activeProjectId,
    setActiveProjectId,
    authWarning,
    resetDemoWorkspace,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentProject = projects.find((p) => p.id === activeProjectId);

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#0B1014] text-[#EEF4FA] flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-xs space-y-5 text-center">
          <div className="flex justify-center">
            <ObraZeroLogo variant="dark" size="lg" layout="full" />
          </div>
          <div className="h-[2px] w-full bg-[#2E3E4B]/50 overflow-hidden rounded-full">
            <div className="h-full w-1/2 bg-[#EE690B] animate-pulse rounded-full mx-auto" />
          </div>
          <p className="font-mono-tech text-xs text-[#BBD3EB]/75">
            Cargando expediente OBRA ZERO...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex bg-[#F3F2EE] text-[#0B1014] overflow-x-clip">
      {/* Desktop Sidebar — Pinned 100vh Obsidian Navigation Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 xl:w-64 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto bg-[#0B1014] text-[#EEF4FA] shrink-0 border-r border-[#2E3E4B]/50 no-print">
        <div className="h-14 px-4 flex items-center border-b border-[#2E3E4B]/45">
          <Link to="/" className="flex items-center">
            <ObraZeroLogo variant="dark" size="sm" />
          </Link>
        </div>

        {/* Active Project Selector */}
        <div className="p-4 border-b border-[#2E3E4B]/45">
          <label htmlFor="sidebar-project" className="block text-xs text-[#BBD3EB]/70 mb-2">
            Obra activa
          </label>
          <select
            id="sidebar-project"
            value={activeProjectId}
            onChange={(e) => setActiveProjectId(e.target.value)}
            className="w-full h-9 rounded-lg bg-[#141D25] border border-[#2E3E4B] px-2.5 text-xs text-[#EEF4FA] focus:outline-none focus:border-[#EE690B]"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} — {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 px-3 pt-6 pb-4">
          <div className="px-2.5 mb-2 text-xs text-[#BBD3EB]/60">Espacio de trabajo</div>
          <nav className="space-y-1" aria-label="Navegación principal">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `h-9 flex items-center gap-2.5 px-2.5 rounded-lg text-[13px] transition-colors ${
                      isActive
                        ? 'bg-[#1A242E] text-white font-medium border-l-2 border-[#EE690B]'
                        : 'text-[#BBD3EB]/75 hover:bg-[#141D25] hover:text-white font-normal'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#EE690B]' : 'text-[#7F95AB]'}`}
                        strokeWidth={1.5}
                      />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Clean Engine V2 Workspace Footer */}
        <div className="p-4 border-t border-[#2E3E4B]/45 space-y-3 text-xs">
          <div className="space-y-0.5">
            <div className="flex items-center justify-between gap-2 text-[#EEF4FA] font-medium">
              <span className="truncate">OBRA ZERO Engine V2.0</span>
              <span className="h-2 w-2 rounded-full bg-[#4ADE80] shrink-0" title="Motor activo" />
            </div>
            <div className="text-[11px] text-[#BBD3EB]/70 truncate">
              RD 073-2010 · RNE E.060 / G.050
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={resetDemoWorkspace}
              className="btn-press h-8 inline-flex items-center justify-center gap-1.5 rounded-md border border-[#2E3E4B] bg-[#141D25] hover:bg-[#1E2A36] text-[#BBD3EB] hover:text-white text-[11px]"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
              Ate Vitarte
            </button>
            <Link
              to="/"
              className="btn-press h-8 inline-flex items-center justify-center gap-1.5 rounded-md border border-[#2E3E4B] bg-[#141D25] hover:bg-[#1E2A36] text-[#BBD3EB] hover:text-white text-[11px]"
            >
              <Home className="w-3.5 h-3.5" strokeWidth={1.5} />
              Portada
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Quiet 52px Architectural Header Bar */}
        <header className="sticky top-0 z-30 bg-[#F3F2EE]/95 backdrop-blur-sm border-b border-[#0B1014]/10 px-4 sm:px-6 xl:px-8 h-[52px] flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#0B1014]/15 bg-white text-[#0B1014]"
              aria-label="Abrir menú de navegación"
            >
              <Menu className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <Link to="/" className="lg:hidden flex items-center">
              <ObraZeroLogo variant="light" size="sm" />
            </Link>
            <div className="hidden sm:flex items-center gap-2.5 text-[13px] text-[#5C6B78] truncate">
              <span className="cite-tag">{currentProject?.code ?? 'OBRA'}</span>
              <span className="font-medium text-[#0B1014] truncate">
                {currentProject?.name ?? 'Proyecto activo'}
              </span>
              <span className="text-[#0B1014]/25">/</span>
              <span className="text-[#5C6B78] truncate">{currentProject?.location}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/"
              className="btn-press h-8 inline-flex items-center gap-1.5 px-2.5 rounded-md border border-[#0B1014]/12 bg-white hover:bg-[#EAE8E2] text-[#2E3E4B] hover:text-[#0B1014] text-xs font-medium"
            >
              <Home className="w-3.5 h-3.5 text-[#5C6B78]" strokeWidth={1.5} />
              <span className="hidden md:inline">Portada</span>
            </Link>
            {!isZeroRoute && (
              <Link
                to="/app/zero"
                className="btn-press h-8 inline-flex items-center px-3 rounded-md bg-[#0B1014] hover:bg-[#1E2A36] text-white text-xs font-medium"
              >
                Abrir auditoría
              </Link>
            )}
          </div>
        </header>

        {authWarning && (
          <div className="bg-[#EAE8E2] border-b border-[#0B1014]/10 px-6 lg:px-8 py-2 text-xs text-[#2E3E4B] no-print">
            {authWarning}
          </div>
        )}

        <main className="flex-1 px-4 sm:px-6 xl:px-8 py-5 max-w-[1440px] w-full mx-auto min-w-0">
          <Suspense
            fallback={
              <div className="py-20 flex flex-col items-center justify-center gap-3 text-xs font-mono-tech text-[#5C6B78]">
                <div className="h-[2px] w-32 bg-[#0B1014]/10 overflow-hidden rounded-full">
                  <div className="h-full w-1/2 bg-[#EE690B] animate-pulse rounded-full mx-auto" />
                </div>
                <span>Cargando vista...</span>
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-black/45 no-print">
          <div className="w-68 bg-[#0B1014] text-[#EEF4FA] h-full flex flex-col p-4">
            <div className="flex items-center justify-between pb-4 border-b border-[#2E3E4B]/45">
              <ObraZeroLogo variant="dark" size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-[#BBD3EB]"
                aria-label="Cerrar menú"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <div className="py-4 border-b border-[#2E3E4B]/45">
              <select
                value={activeProjectId}
                onChange={(e) => setActiveProjectId(e.target.value)}
                className="w-full h-9 rounded-lg bg-[#141D25] border border-[#2E3E4B] px-2.5 text-xs text-[#EEF4FA]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </div>
            <nav className="flex-1 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `h-10 flex items-center gap-2.5 px-3 rounded-lg text-sm ${
                        isActive
                          ? 'bg-[#1A242E] text-white font-medium border-l-2 border-[#EE690B]'
                          : 'text-[#BBD3EB]/80'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 text-[#7F95AB]" strokeWidth={1.5} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="pt-3 border-t border-[#2E3E4B]/45 flex items-center justify-between gap-2 text-xs">
              <span className="text-[#BBD3EB]/75 truncate">OBRA ZERO V2.0</span>
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#141D25] border border-[#2E3E4B] text-[#EEF4FA]"
              >
                <Home className="w-3.5 h-3.5" strokeWidth={1.5} />
                Portada
              </Link>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      <EvidenceDrawer />
      <RfiModal />
    </div>
  );
}
